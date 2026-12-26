import { useCallback, useState } from 'react';

export const PEOPLE_SORTS = ['closeness', 'generation', 'givenName', 'surname'] as const;
export type PeopleSort = (typeof PEOPLE_SORTS)[number];

const SORT_KEY = 'doru.people.sort';
const DIRECT_ONLY_KEY = 'doru.tree.directOnly';
const rootKey = (projectPath: string): string => `doru.rootPerson:${projectPath}`;

function readSort(): PeopleSort {
  const stored = localStorage.getItem(SORT_KEY);
  return PEOPLE_SORTS.find((sort) => sort === stored) ?? 'closeness';
}

/**
 * Who the tree belongs to ("this is me"), how the People list is ordered and
 * whether the tree shows only the direct line. They live in localStorage: the upstream app rejects unknown settings.json
 * keys and resets the whole file, and the tree file stays compatible with it.
 */
export function usePeoplePreferences(projectPath: string | null | undefined) {
  const [sort, setSortState] = useState(readSort);
  const [directOnly, setDirectOnlyState] = useState(() => localStorage.getItem(DIRECT_ONLY_KEY) === 'true');
  // Only re-renders after a write; the stored value is the source of truth.
  const [, setRevision] = useState(0);
  const rootPersonId = projectPath ? localStorage.getItem(rootKey(projectPath)) : null;

  const setSort = useCallback((next: PeopleSort) => {
    localStorage.setItem(SORT_KEY, next);
    setSortState(next);
  }, []);

  const setDirectOnly = useCallback((next: boolean) => {
    localStorage.setItem(DIRECT_ONLY_KEY, String(next));
    setDirectOnlyState(next);
  }, []);

  const setRootPerson = useCallback(
    (personId: string | null) => {
      if (!projectPath) {
        return;
      }
      if (personId === null) {
        localStorage.removeItem(rootKey(projectPath));
      } else {
        localStorage.setItem(rootKey(projectPath), personId);
      }
      setRevision((revision) => revision + 1);
    },
    [projectPath],
  );

  return { sort, setSort, directOnly, setDirectOnly, rootPersonId, setRootPerson };
}
