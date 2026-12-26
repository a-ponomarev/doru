import { nls } from '../../nls';
import { Field } from '../../atoms/field/Field';
import { Input } from '../../atoms/form/Input';
import { defaultNameDraft, type NameDraft, type PersonDraft } from './draft';

/** The free-text status shown as the heading of the person's tree card. */
export function StatusField({ draft, onChange }: { draft: PersonDraft; onChange: (names: NameDraft[]) => void }) {
  const target = defaultNameDraft(draft) ?? draft.names.find((name) => name.type === '') ?? draft.names[0];
  return (
    <Field label={nls.t('features.tree.field.status')}>
      <Input
        name="status"
        value={target?.nameSuffix ?? ''}
        onChange={(event) => {
          const nameSuffix = event.target.value;
          onChange(draft.names.map((name) => (name.id === target?.id ? { ...name, nameSuffix } : name)));
        }}
      />
    </Field>
  );
}
