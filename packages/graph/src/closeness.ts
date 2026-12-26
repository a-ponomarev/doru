import type { FamilyRecord } from '@doru/domain';

type FamilyLinks = Pick<FamilyRecord, 'partners' | 'children'>;

/** One person in closeness order around the root person. */
export interface RankedPerson {
  personId: string;
  /** Generations above the root: 0 is the root's own, 1 the parents', -1 the children's. */
  generation: number;
  /** Whether they connect to the root only through a marriage, with no common ancestor. */
  byMarriage: boolean;
}

interface BloodRelation {
  /** Steps up from the root to the closest common ancestor. */
  up: number;
  /** Steps down from that ancestor to the person. */
  down: number;
}

/**
 * Orders everyone connected to the root by kinship. Blood relatives sort by
 * the number of parent/child steps through the closest common ancestor, the
 * nearer ancestor first (siblings before grandparents). Relatives by marriage
 * come after all of them, in the order of the blood relatives they are
 * connected through. People with no connection at all are left out. `compareIds` breaks ties.
 */
export function rankByCloseness(
  rootId: string,
  families: readonly FamilyLinks[],
  compareIds: (left: string, right: string) => number,
): RankedPerson[] {
  const asPartner = new Map<string, FamilyLinks[]>();
  const asChild = new Map<string, FamilyLinks[]>();
  const index = (map: Map<string, FamilyLinks[]>, id: string, family: FamilyLinks): void => {
    const entries = map.get(id);
    if (entries === undefined) {
      map.set(id, [family]);
    } else {
      entries.push(family);
    }
  };
  for (const family of families) {
    for (const id of family.partners) {
      index(asPartner, id, family);
    }
    for (const id of family.children) {
      index(asChild, id, family);
    }
  }

  const blood = bloodRelations(rootId, asPartner, asChild);
  const bloodOrder = [...blood].sort(
    ([leftId, left], [rightId, right]) =>
      left.up + left.down - (right.up + right.down) || left.up - right.up || compareIds(leftId, rightId),
  );

  // Breadth-first from all blood relatives at once: everyone else joins the
  // group of the blood relative that reaches them in the fewest steps.
  const bloodRelatives: RankedPerson[] = [];
  const marriageGroups: RankedPerson[][] = [];
  const queue: Array<RankedPerson & { group: RankedPerson[] }> = [];
  const seen = new Set(blood.keys());
  for (const [personId, { up, down }] of bloodOrder) {
    const entry = { personId, generation: up - down, byMarriage: false };
    const group: RankedPerson[] = [];
    bloodRelatives.push(entry);
    marriageGroups.push(group);
    queue.push({ ...entry, group });
  }
  for (const { personId, generation, group } of queue) {
    const visit = (id: string, nextGeneration: number): void => {
      if (!seen.has(id)) {
        seen.add(id);
        const entry = { personId: id, generation: nextGeneration, byMarriage: true };
        group.push(entry);
        queue.push({ ...entry, group });
      }
    };
    for (const family of asPartner.get(personId) ?? []) {
      family.partners.forEach((id) => visit(id, generation));
      family.children.forEach((id) => visit(id, generation - 1));
    }
    for (const family of asChild.get(personId) ?? []) {
      family.partners.forEach((id) => visit(id, generation + 1));
      family.children.forEach((id) => visit(id, generation));
    }
  }
  return [...bloodRelatives, ...marriageGroups.flat()];
}

function bloodRelations(
  rootId: string,
  asPartner: ReadonlyMap<string, FamilyLinks[]>,
  asChild: ReadonlyMap<string, FamilyLinks[]>,
): Map<string, BloodRelation> {
  const ancestors = new Map([[rootId, 0]]);
  for (const [id, up] of ancestors) {
    for (const family of asChild.get(id) ?? []) {
      for (const parent of family.partners) {
        if (!ancestors.has(parent)) {
          ancestors.set(parent, up + 1);
        }
      }
    }
  }

  const relations = new Map<string, BloodRelation>();
  // Relations grouped by their total number of steps, so the shortest wins.
  const byDegree: Array<Array<[string, BloodRelation]>> = [];
  const enqueue = (id: string, relation: BloodRelation): void => {
    (byDegree[relation.up + relation.down] ??= []).push([id, relation]);
  };
  for (const [id, up] of ancestors) {
    enqueue(id, { up, down: 0 });
    // Siblings count through the shared family even when no parent is recorded.
    for (const family of asChild.get(id) ?? []) {
      family.children.forEach((sibling) => enqueue(sibling, { up: up + 1, down: 1 }));
    }
  }
  for (let degree = 0; degree < byDegree.length; degree += 1) {
    const level = (byDegree[degree] ?? []).sort(([, left], [, right]) => left.up - right.up);
    for (const [id, relation] of level) {
      if (relations.has(id)) {
        continue;
      }
      relations.set(id, relation);
      for (const family of asPartner.get(id) ?? []) {
        family.children.forEach((child) => enqueue(child, { up: relation.up, down: relation.down + 1 }));
      }
    }
  }
  return relations;
}
