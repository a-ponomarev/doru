import { describe, expect, it } from 'vitest';
import { rankByCloseness } from '../src';

const family = (partners: string[], children: string[]) => ({ partners, children });
const byId = (left: string, right: string) => left.localeCompare(right);
const rank = (root: string, families: ReturnType<typeof family>[]) => rankByCloseness(root, families, byId);

describe('rankByCloseness', () => {
  const families = [
    family(['grandpa', 'grandma'], ['father', 'aunt']),
    family(['father', 'mother'], ['me', 'sister']),
    family(['aunt', 'uncle'], ['cousin']),
    family(['uncleFather'], ['uncle']),
    family(['me', 'wife'], ['son']),
    family(['stranger'], ['strangerChild']),
  ];

  it('orders blood relatives by steps and puts relatives by marriage after all of them', () => {
    const ranked = rank('me', families);
    expect(ranked.map((entry) => entry.personId)).toEqual([
      'me',
      'son',
      'father',
      'mother',
      'sister',
      'grandma',
      'grandpa',
      'aunt',
      'cousin',
      'wife',
      'uncle',
      'uncleFather',
    ]);
    expect(ranked.filter((entry) => entry.byMarriage).map((entry) => entry.personId)).toEqual([
      'wife',
      'uncle',
      'uncleFather',
    ]);
  });

  it('reports generations relative to the root, in-laws included', () => {
    const generations = Object.fromEntries(rank('me', families).map((entry) => [entry.personId, entry.generation]));
    expect(generations).toMatchObject({ me: 0, wife: 0, cousin: 0, son: -1, father: 1, uncle: 1, uncleFather: 2 });
  });

  it('leaves out people with no connection', () => {
    expect(rank('me', families).map((entry) => entry.personId)).not.toContain('stranger');
  });

  it('connects siblings of a family without recorded parents', () => {
    expect(rank('me', [family([], ['me', 'sister'])])).toEqual([
      { personId: 'me', generation: 0, byMarriage: false },
      { personId: 'sister', generation: 0, byMarriage: false },
    ]);
  });

  it('terminates on cyclic data', () => {
    expect(rank('a', [family(['a'], ['b']), family(['b'], ['a'])])).toHaveLength(2);
  });
});
