import type { NameOrder, NewRecord, PersonRecord } from '@doru/domain';
import { Avatar } from '../../atoms/display/Avatar';
import { EntityRow } from '../../patterns/entity-row/EntityRow';
import { SideBarList } from '../../patterns/side-bar-list/SideBarList';
import { initials, lifeSpan } from '../format/format';
import { personLabel } from '../labels';

export interface PersonListProps {
  persons: NewRecord<PersonRecord>[];
  onOpen: (personId: string) => void;
  /** The person whose tab is active, highlighted as the current row. */
  selectedId?: string | undefined;
  /** Person id → primary media URL, when the person has a portrait. */
  photos?: ReadonlyMap<string, string> | undefined;
  /** Which part of the name rows start with. */
  nameOrder?: NameOrder | undefined;
}

/** The People sidebar list, in the order given. Rows are real buttons with the shared card shell. */
export function PersonList({ persons, onOpen, selectedId, photos, nameOrder }: PersonListProps) {
  return (
    <SideBarList>
      {persons.map((person) => {
        const photo = photos?.get(person.id);
        return (
          <li key={person.id}>
            <EntityRow
              selected={person.id === selectedId}
              iconVariant="plain"
              icon={
                <Avatar
                  initials={initials(person)}
                  tone={person.sex === 'M' ? 'male' : person.sex === 'F' ? 'female' : 'neutral'}
                  size="md"
                  shape="circle"
                  {...(photo !== undefined ? { src: photo } : {})}
                />
              }
              title={personLabel(person, nameOrder)}
              subtitle={lifeSpan(person) !== '' ? lifeSpan(person) : null}
              onClick={() => onOpen(person.id)}
            />
          </li>
        );
      })}
    </SideBarList>
  );
}
