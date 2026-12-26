import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, screen } from '@testing-library/react';
import type { FamilyRecord, NewRecord, PersonRecord } from '@doru/domain';
import { TreeCanvas } from '@doru/features/tree';
import type { TreeCanvasApi } from '../src/tree/TreeCanvas';
import { nls } from '../src/nls';
import { renderUi, stubApi } from '../../../test/ui/harness';

const person = (id: string): NewRecord<PersonRecord> => ({
  id,
  sex: 'U',
  names: [{ id: `name-${id}`, givenName: id }],
  facts: [],
});

const persons = ['Me', 'Dad', 'Sister', 'Wife', 'Son'].map(person);
const families: NewRecord<FamilyRecord>[] = [
  { id: 'F1', partners: ['Dad'], children: ['Me', 'Sister'] },
  { id: 'F2', partners: ['Me', 'Wife'], children: ['Son'] },
];

function Harness() {
  const [directOnly, setDirectOnly] = useState(false);
  const [api] = useState(() => stubApi<TreeCanvasApi>({ getPersonCounts: vi.fn(async () => ({})) }));
  return (
    <TreeCanvas
      persons={persons}
      families={families}
      api={api}
      focusPersonId="Me"
      onFocusPerson={vi.fn()}
      directOnly={directOnly}
      onDirectOnlyChange={setDirectOnly}
    />
  );
}

const shown = (): string[] =>
  persons.map((entry) => entry.id).filter((id) => screen.queryByRole('group', { name: id }) !== null);

describe('the direct relatives switch', () => {
  it('hides siblings and spouses and brings them back', () => {
    renderUi(<Harness />);
    const toggle = screen.getByRole('button', { name: nls.t('tree.canvas.directOnly') });
    expect(shown()).toEqual(['Me', 'Dad', 'Sister', 'Wife', 'Son']);

    fireEvent.click(toggle);
    expect(toggle.getAttribute('aria-pressed')).toBe('true');
    expect(shown()).toEqual(['Me', 'Dad', 'Son']);

    fireEvent.click(toggle);
    expect(shown()).toEqual(['Me', 'Dad', 'Sister', 'Wife', 'Son']);
  });
});
