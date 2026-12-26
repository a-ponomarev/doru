import { useId, type KeyboardEventHandler, type ReactNode } from 'react';
import { BookOpenText, Image as ImageIcon, StickyNote } from 'lucide-react';
import {
  ARCHIVE_MATCH_MARKS,
  archiveMatchOf,
  deathStatusOf,
  defaultName,
  namePayload,
  type ArchiveMatch,
  type NewRecord,
  type PersonCounts,
  type PersonRecord,
} from '@doru/domain';
import { cx } from '../../lib/cx';
import { Avatar } from '../../atoms/display/Avatar';
import { Badge } from '../../atoms/display/Badge';
import { nls } from '../../nls';
import { initials, years } from '../format/format';
import { personLabel } from '../labels';
import { ARCHIVE_MATCH_LABELS } from './archiveMatchLabels';
import styles from './PersonCardView.module.css';

/** The card tint of each status; a dashed border marks people found in archives alone. */
const MATCH_STYLES: Record<ArchiveMatch, readonly string[]> = {
  reliable: ['matchReliable'],
  probable: ['matchProbable'],
  doubtful: ['matchDoubtful'],
  onlyReliable: ['matchReliable', 'archiveOnly'],
  onlyProbable: ['matchProbable', 'archiveOnly'],
  onlyUnproven: ['matchDoubtful', 'archiveOnly'],
};

export interface PersonCardViewProps {
  person: NewRecord<PersonRecord>;
  line: 'paternal' | 'maternal' | null;
  isFocus: boolean;
  counts: PersonCounts;
  /** The primary media URL, when the person has a main photo. */
  photo?: string | undefined;
  selected?: boolean | undefined;
  isDraft?: boolean | undefined;
  isEditing?: boolean | undefined;
  /** Visually hidden description for screen readers. */
  description?: string | undefined;
  /** Accessible/draft label override (Add child, Add sibling, …). */
  label?: string | undefined;
  /** The in-card draft form shown while `isEditing` is true. */
  editingContent?: ReactNode;
  /** Keyboard focus support for the canvas; omitted in the gallery. */
  tabIndex?: number | undefined;
  onKeyDown?: KeyboardEventHandler<HTMLDivElement> | undefined;
}

const BADGES = [
  { icon: StickyNote, count: 'notes', title: 'features.tree.notes.title' },
  { icon: BookOpenText, count: 'sources', title: 'features.tree.sources.title' },
  { icon: ImageIcon, count: 'media', title: 'features.tree.media.title' },
] as const;

/**
 * Splits off a name suffix written in parentheses. It is a remark about the
 * record rather than part of the name, so the card gives it its own lines.
 */
function splitNameNote(person: NewRecord<PersonRecord>): { name: string; note: string | undefined } {
  const parts = defaultName(person.names);
  const note = parts?.nameSuffix?.trim();
  if (parts === undefined || note === undefined || !note.startsWith('(')) {
    return { name: personLabel(person), note: undefined };
  }
  const name = namePayload({ ...parts, nameSuffix: undefined });
  return name === '' ? { name: personLabel(person), note: undefined } : { name, note };
}

/** The visual person card used by the canvas and by the component gallery. */
export function PersonCardView({
  person,
  line,
  isFocus,
  counts,
  photo,
  selected = false,
  isDraft = false,
  isEditing = false,
  description,
  label,
  editingContent,
  tabIndex,
  onKeyDown,
}: PersonCardViewProps) {
  const descriptionId = useId();
  const deceased = deathStatusOf(person) === 'dead';
  const dates = years(person);
  const { name, note } = splitNameNote(person);
  const match = isDraft ? undefined : archiveMatchOf(defaultName(person.names)?.nameSuffix);
  const accessibleLabel = isDraft
    ? (label ?? nls.t('tree.canvas.addFirstPerson'))
    : deceased
      ? `${personLabel(person)}, ${nls.t('features.tree.deathStatus.dead')}`
      : personLabel(person);

  if (isEditing) {
    return (
      <div
        className={cx(styles['card'], styles['editing'])}
        role="group"
        aria-label={label ?? nls.t('tree.canvas.addFirstPerson')}
        aria-current={isFocus ? 'true' : undefined}
      >
        {editingContent}
      </div>
    );
  }

  return (
    <div
      className={cx(
        styles['card'],
        styles[person.sex === 'M' ? 'sexM' : person.sex === 'F' ? 'sexF' : 'sexU'],
        line === 'paternal' ? styles['linePaternal'] : line === 'maternal' ? styles['lineMaternal'] : false,
        ...(match === undefined ? [] : MATCH_STYLES[match].map((style) => styles[style])),
        selected && styles['selected'],
        isFocus && styles['focus'],
        isDraft && styles['draft'],
      )}
      role="group"
      aria-label={accessibleLabel}
      aria-describedby={description ? descriptionId : undefined}
      aria-current={isFocus ? 'true' : undefined}
      tabIndex={tabIndex}
      onKeyDown={onKeyDown}
    >
      <Avatar
        initials={initials(person)}
        tone={person.sex === 'M' ? 'male' : person.sex === 'F' ? 'female' : 'neutral'}
        size="md"
        shape="circle"
        {...(photo !== undefined ? { src: photo } : {})}
      />
      <div className={styles['body']}>
        <span className={styles['name']}>{isDraft ? (label ?? nls.t('tree.canvas.addFirstPerson')) : name}</span>
        {!isDraft && note !== undefined ? <span className={styles['note']}>{note}</span> : null}
        {!isDraft && (dates !== '' || deceased) ? (
          <span className={styles['vital']}>
            {dates !== '' ? <span className={styles['years']}>{dates}</span> : null}
            {deceased ? (
              <span className={styles['deceasedMark']} aria-hidden="true">
                †
              </span>
            ) : null}
          </span>
        ) : null}
      </div>
      <div className={styles['badges']}>
        {match === undefined ? null : (
          <Badge title={nls.t(ARCHIVE_MATCH_LABELS[match])}>{ARCHIVE_MATCH_MARKS[match].replace('*', '')}</Badge>
        )}
        {BADGES.map(({ icon: Icon, count, title }) =>
          counts[count] > 0 ? (
            <Badge key={count} icon={<Icon size={11} aria-hidden="true" />} title={nls.t(title)}>
              {counts[count]}
            </Badge>
          ) : null,
        )}
      </div>
      {description ? (
        <span id={descriptionId} className={styles['srOnly']}>
          {description}
        </span>
      ) : null}
    </div>
  );
}
