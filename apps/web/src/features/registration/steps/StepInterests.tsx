import { INTERESTS } from '@yodina/shared';
import { useDict } from '../../../i18n';
import { ChoiceGroup, TextField } from '../../../components/forms/fields';
import type { StepProps } from './types';

export function StepInterests({ values, set, err }: StepProps) {
  const d = useDict().form;
  const options = INTERESTS.map((value) => ({ value, label: d.options.interests[value] }));
  return (
    <ChoiceGroup
      name="interests"
      multiple
      legend={d.fields.interests.legend}
      hint={d.common.multipleHint}
      options={options}
      value={values.interests}
      onChange={(v) => set('interests', v as typeof values.interests)}
      error={err('interests', 'choice')}
    >
      {values.interests.includes('other') ? (
        <div className="mt-4">
          <TextField
            id="f-interestsOther"
            name="interestsOther"
            label={d.fields.interestsOther.label}
            optionalText={d.common.optional}
            placeholder={d.fields.interestsOther.placeholder}
            value={values.interestsOther}
            onChange={(v) => set('interestsOther', v)}
            error={err('interestsOther')}
            maxLength={100}
          />
        </div>
      ) : null}
    </ChoiceGroup>
  );
}
