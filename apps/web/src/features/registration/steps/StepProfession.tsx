import { PROFESSIONS } from '@yodina/shared';
import { useDict } from '../../../i18n';
import { ChoiceGroup, TextField } from '../../../components/forms/fields';
import type { StepProps } from './types';

export function StepProfession({ values, set, err }: StepProps) {
  const d = useDict().form;
  const options = PROFESSIONS.map((value) => ({ value, label: d.options.profession[value] }));
  return (
    <ChoiceGroup
      name="profession"
      legend={d.fields.profession.legend}
      hint={d.common.singleHint}
      options={options}
      value={values.profession}
      onChange={(v) => set('profession', v as typeof values.profession)}
      error={err('profession', 'choice')}
    >
      {values.profession === 'other' ? (
        <div className="mt-4" data-testid="profession-other-wrap">
          <TextField
            id="f-professionOther"
            name="professionOther"
            label={d.fields.professionOther.label}
            placeholder={d.fields.professionOther.placeholder}
            value={values.professionOther}
            onChange={(v) => set('professionOther', v)}
            error={err('professionOther')}
            maxLength={100}
          />
        </div>
      ) : null}
    </ChoiceGroup>
  );
}
