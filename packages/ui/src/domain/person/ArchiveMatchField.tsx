import { ARCHIVE_MATCHES, ARCHIVE_MATCH_MARKS, archiveMatchOf, type ArchiveMatch } from '@doru/domain';
import { nls } from '../../nls';
import { Field } from '../../atoms/field/Field';
import { Select } from '../../atoms/form/Select';
import { ARCHIVE_MATCH_LABELS } from './archiveMatchLabels';
import { defaultNameDraft, type NameDraft, type PersonDraft } from './draft';

/**
 * The archive match status of a person. It is stored in the suffix of the
 * displayed name, so it is locked while that suffix holds ordinary text.
 */
export function ArchiveMatchField({ draft, onChange }: { draft: PersonDraft; onChange: (names: NameDraft[]) => void }) {
  const target = defaultNameDraft(draft);
  const match = archiveMatchOf(target?.nameSuffix);
  const locked = target === undefined || (match === undefined && target.nameSuffix.trim() !== '');
  return (
    <Field label={nls.t('features.tree.field.archiveMatch')}>
      <Select
        value={match ?? ''}
        disabled={locked}
        onChange={(event) => {
          const value = event.target.value as ArchiveMatch | '';
          const nameSuffix = value === '' ? '' : ARCHIVE_MATCH_MARKS[value];
          onChange(draft.names.map((name) => (name.id === target?.id ? { ...name, nameSuffix } : name)));
        }}
      >
        <option value="">{nls.t('features.tree.archiveMatch.none')}</option>
        {ARCHIVE_MATCHES.map((value) => (
          <option key={value} value={value}>
            {nls.t(ARCHIVE_MATCH_LABELS[value])}
          </option>
        ))}
      </Select>
    </Field>
  );
}
