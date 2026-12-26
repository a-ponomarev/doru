import { describe, expect, it, vi } from 'vitest';
import { cleanup, screen, within } from '@testing-library/react';
import type { FamilyRecord, PersonRecord } from '@doru/domain';
import { nls } from '@doru/workbench';
import { SidebarView } from '../src/renderer/src/components/SidebarView';
import type { PeopleSort } from '../src/renderer/src/hooks/usePeoplePreferences';
import { renderUi } from '../../../test/ui/harness';

function person(id: string, surname: string, givenName: string): PersonRecord {
  return {
    id,
    sex: 'U',
    names: [{ id: `${id}-n`, surname, givenName }],
    facts: [],
    createdAt: 0,
    updatedAt: 0,
  };
}

function family(id: string, partners: string[], children: string[]): FamilyRecord {
  return { id, partners, children, createdAt: 0, updatedAt: 0 };
}

function renderPeople(
  persons: PersonRecord[],
  {
    families = [],
    rootPersonId = null,
    sort = 'closeness',
  }: { families?: FamilyRecord[]; rootPersonId?: string | null; sort?: PeopleSort } = {},
) {
  renderUi(
    <SidebarView
      activeView="people"
      canCreate
      searchFocusNonce={0}
      activeTabId={null}
      persons={persons}
      families={families}
      facts={[]}
      sources={[]}
      media={[]}
      citations={[]}
      places={[]}
      repositories={[]}
      tasks={[]}
      targetPhotos={new Map()}
      rootPersonId={rootPersonId}
      peopleSort={sort}
      onPeopleSortChange={vi.fn()}
      onOpenPerson={vi.fn()}
      onOpenMedia={vi.fn()}
      onOpenFamily={vi.fn()}
      onOpenSource={vi.fn()}
      onOpenPlace={vi.fn()}
      onOpenRepository={vi.fn()}
      onNewPerson={vi.fn()}
      onNewPlace={vi.fn()}
      onNewMedia={vi.fn()}
      onNewMediaUrl={vi.fn(async () => undefined)}
      onNewSource={vi.fn()}
      onNewRepository={vi.fn()}
      onOpenTask={vi.fn()}
      onNewTask={vi.fn()}
    />,
  );
  return screen.getAllByRole('list').flatMap((list) => within(list).getAllByRole('button'));
}

describe('SidebarView people order', () => {
  it('sorts people by surname and given name', () => {
    const rows = renderPeople([
      person('P1', 'Ivanov', 'Ivan'),
      person('P2', 'Yablokova', 'Anna'),
      person('P3', 'Abramov', 'Boris'),
    ]);
    expect(rows[0]?.textContent).toContain('Boris Abramov');
    expect(rows[1]?.textContent).toContain('Ivan Ivanov');
    expect(rows[2]?.textContent).toContain('Anna Yablokova');
  });

  it('sorts before applying the people list limit', () => {
    const persons = Array.from({ length: 501 }, (_, index) => person(`P${index}`, 'Ivanov', `Person ${500 - index}`));
    const rows = renderPeople(persons);
    expect(rows).toHaveLength(500);
    expect(rows[0]?.textContent).toContain('Person 0');
    expect(rows[499]?.textContent).toContain('Person 499');
    expect(screen.getByText(nls.t('tree.people.listLimit', 500, 501))).toBeInTheDocument();
  });

  const relatives = [
    person('aunt', 'Abramova', 'Aunt'),
    person('father', 'Ivanov', 'Father'),
    person('grandma', 'Belova', 'Grandma'),
    person('me', 'Yakovlev', 'Me'),
    person('stranger', 'Aaronov', 'Stranger'),
  ];
  const families = [family('F1', ['grandma'], ['father', 'aunt']), family('F2', ['father'], ['me'])];

  it('puts the root person first and unconnected people last', () => {
    const rows = renderPeople(relatives, { families, rootPersonId: 'me' });
    const names = ['Me', 'Father', 'Grandma', 'Aunt', 'Stranger'];
    expect(rows).toHaveLength(names.length);
    names.forEach((name, index) => expect(rows[index]?.textContent).toContain(name));
    expect(screen.getByRole('heading', { name: nls.t('tree.people.unconnected') })).toBeInTheDocument();
  });

  it('lists relatives by marriage in their own group after all blood relatives', () => {
    const rows = renderPeople([...relatives, person('uncle', 'Abramov', 'Uncle')], {
      families: [...families, family('F3', ['uncle', 'aunt'], [])],
      rootPersonId: 'me',
    });
    expect(rows[3]?.textContent).toContain('Aunt');
    const marriage = screen.getByRole('region', { name: nls.t('tree.people.byMarriage') });
    expect(within(marriage).getByRole('button').textContent).toContain('Uncle');
  });

  it('groups people by generation', () => {
    renderPeople(relatives, { families, rootPersonId: 'me', sort: 'generation' });
    const parents = screen.getByRole('region', { name: nls.t('tree.people.generation.parents') });
    expect(within(parents).getAllByRole('button')).toHaveLength(2);
  });

  it('falls back to surnames and explains how to set the root when nobody is marked', () => {
    const rows = renderPeople(relatives, { families, rootPersonId: 'deleted' });
    expect(rows[0]?.textContent).toContain('Stranger');
    expect(screen.getByText(nls.t('tree.people.rootHint', nls.t('tree.person.thisIsMe')))).toBeInTheDocument();
  });

  it('starts rows with the part of the name the list is sorted by', () => {
    const persons = [person('P1', 'Abramov', 'Boris'), person('P2', 'Yakovlev', 'Anna'), person('P3', 'Belov', 'Anna')];
    const surnameRows = renderPeople(persons, { sort: 'surname' }).map((row) => row.textContent);
    expect(surnameRows[0]).toContain('Abramov Boris');
    expect(surnameRows[1]).toContain('Belov Anna');
    cleanup();
    const givenRows = renderPeople(persons, { sort: 'givenName' }).map((row) => row.textContent);
    expect(givenRows[0]).toContain('Anna Belov');
    expect(givenRows[1]).toContain('Anna Yakovlev');
    expect(givenRows[2]).toContain('Boris Abramov');
  });
});
