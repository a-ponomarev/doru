import { useMemo, type ReactNode } from 'react';
import { Select, SideBarEmpty, SideBarLayout } from '@doru/ui';
import { PersonList, comparePersonsByGivenName, comparePersonsByLabel } from '@doru/ui/domain';
import type { FamilyRecord, PersonRecord } from '@doru/domain';
import { rankByCloseness } from '@doru/graph';
import type { MessageKey } from '@doru/platform';
import { nls } from '@doru/workbench';
import { PEOPLE_SORTS, type PeopleSort } from '../hooks/usePeoplePreferences';

/** Render cap for the People list on very large trees. */
const PEOPLE_LIST_LIMIT = 500;

const SORT_LABELS: Record<PeopleSort, MessageKey> = {
  closeness: 'tree.people.sort.closeness',
  generation: 'tree.people.sort.generation',
  givenName: 'tree.people.sort.givenName',
  surname: 'tree.people.sort.surname',
};

interface PeopleSection {
  key: string;
  title?: string;
  persons: PersonRecord[];
}

function generationTitle(generation: number): string {
  switch (generation) {
    case 0:
      return nls.t('tree.people.generation.own');
    case 1:
      return nls.t('tree.people.generation.parents');
    case 2:
      return nls.t('tree.people.generation.grandparents');
    case -1:
      return nls.t('tree.people.generation.children');
    case -2:
      return nls.t('tree.people.generation.grandchildren');
    default:
      return generation > 0
        ? nls.t('tree.people.generation.up', generation)
        : nls.t('tree.people.generation.down', -generation);
  }
}

/** Own generation first, then ancestors' generations upwards, then descendants'. */
const generationOrder = (generation: number): number => (generation >= 0 ? generation : 1000 - generation);

function buildSections(
  persons: readonly PersonRecord[],
  families: readonly FamilyRecord[],
  rootPersonId: string | null,
  sort: PeopleSort,
): PeopleSection[] {
  if (sort === 'givenName') {
    return [{ key: 'all', persons: [...persons].sort(comparePersonsByGivenName) }];
  }
  const bySurname = [...persons].sort(comparePersonsByLabel);
  if (sort === 'surname' || rootPersonId === null) {
    return [{ key: 'all', persons: bySurname }];
  }
  const position = new Map(bySurname.map((person, index) => [person.id, index]));
  const personById = new Map(persons.map((person) => [person.id, person]));
  const compareIds = (left: string, right: string): number => (position.get(left) ?? 0) - (position.get(right) ?? 0);
  const ranked = rankByCloseness(rootPersonId, families, compareIds);
  const connected = new Set(ranked.map((entry) => entry.personId));
  const toPersons = (ids: string[]): PersonRecord[] =>
    ids.flatMap((id) => {
      const person = personById.get(id);
      return person === undefined ? [] : [person];
    });

  const sections: PeopleSection[] = [];
  if (sort === 'closeness') {
    const idsOf = (byMarriage: boolean): string[] =>
      ranked.filter((entry) => entry.byMarriage === byMarriage).map((entry) => entry.personId);
    sections.push({ key: 'blood', persons: toPersons(idsOf(false)) });
    const inLaws = toPersons(idsOf(true));
    if (inLaws.length > 0) {
      sections.push({ key: 'marriage', title: nls.t('tree.people.byMarriage'), persons: inLaws });
    }
  } else {
    const byGeneration = new Map<number, string[]>();
    for (const { personId, generation } of ranked) {
      byGeneration.set(generation, [...(byGeneration.get(generation) ?? []), personId]);
    }
    for (const [generation, ids] of [...byGeneration].sort(
      ([left], [right]) => generationOrder(left) - generationOrder(right),
    )) {
      sections.push({
        key: `generation:${generation}`,
        title: generationTitle(generation),
        persons: toPersons(ids.sort(compareIds)),
      });
    }
  }
  const unconnected = bySurname.filter((person) => !connected.has(person.id));
  if (unconnected.length > 0) {
    sections.push({ key: 'unconnected', title: nls.t('tree.people.unconnected'), persons: unconnected });
  }
  return sections;
}

function limitSections(sections: PeopleSection[], limit: number): PeopleSection[] {
  let remaining = limit;
  return sections.flatMap((section) => {
    const persons = section.persons.slice(0, remaining);
    remaining -= persons.length;
    return persons.length === 0 ? [] : [{ ...section, persons }];
  });
}

/** The People side bar: everyone in the tree, ordered around the root person. */
export function PeopleSidebar({
  persons,
  families,
  rootPersonId,
  sort,
  onSortChange,
  selectedId,
  photos,
  onOpen,
  actions,
}: {
  persons: PersonRecord[];
  families: FamilyRecord[];
  /** The person marked as "this is me"; ids that no longer exist count as unset. */
  rootPersonId: string | null;
  sort: PeopleSort;
  onSortChange: (sort: PeopleSort) => void;
  selectedId: string | undefined;
  photos: ReadonlyMap<string, string>;
  onOpen: (personId: string) => void;
  actions: ReactNode;
}) {
  const root = rootPersonId !== null && persons.some((person) => person.id === rootPersonId) ? rootPersonId : null;
  const sections = useMemo(
    () => limitSections(buildSections(persons, families, root, sort), PEOPLE_LIST_LIMIT),
    [persons, families, root, sort],
  );

  return (
    <SideBarLayout
      title={nls.t('workbench.activityBar.people')}
      actions={actions}
      subheader={
        persons.length === 0 ? undefined : (
          <>
            <Select
              controlSize="sm"
              aria-label={nls.t('tree.people.sort.label')}
              value={sort}
              onChange={(event) => {
                const next = PEOPLE_SORTS.find((value) => value === event.target.value);
                if (next !== undefined) {
                  onSortChange(next);
                }
              }}
            >
              {PEOPLE_SORTS.map((value) => (
                <option key={value} value={value}>
                  {nls.t(SORT_LABELS[value])}
                </option>
              ))}
            </Select>
            {root === null && (sort === 'closeness' || sort === 'generation') && (
              <p className="side-bar-note">{nls.t('tree.people.rootHint', nls.t('tree.person.thisIsMe'))}</p>
            )}
          </>
        )
      }
    >
      {persons.length === 0 ? (
        <SideBarEmpty>{nls.t('features.people.placeholder')}</SideBarEmpty>
      ) : (
        <>
          {sections.map((section) => (
            <section key={section.key} aria-label={section.title}>
              {section.title !== undefined && <h4 className="side-bar-group-title">{section.title}</h4>}
              <PersonList
                persons={section.persons}
                onOpen={onOpen}
                selectedId={selectedId}
                photos={photos}
                nameOrder={sort === 'surname' ? 'surname' : 'given'}
              />
            </section>
          ))}
          {persons.length > PEOPLE_LIST_LIMIT && (
            <p className="side-bar-note">{nls.t('tree.people.listLimit', PEOPLE_LIST_LIMIT, persons.length)}</p>
          )}
        </>
      )}
    </SideBarLayout>
  );
}
