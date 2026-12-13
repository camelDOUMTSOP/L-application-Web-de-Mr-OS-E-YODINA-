import {
  EXPERIENCE_LEVELS,
  MAIN_OBJECTIVES,
  MOTIVATIONS,
  WEEKLY_AVAILABILITIES,
} from '@yodina/shared';
import { useDict } from '../../../i18n';
import { ChoiceGroup, TextAreaField, TextField } from '../../../components/forms/fields';
import type { StepProps } from './types';

export function StepMotivation({ values, set, err }: StepProps) {
  const d = useDict().form;
  const f = d.fields;
  return (
    <div className="grid gap-8">
      <ChoiceGroup
        name="motivations"
        multiple
        number={1}
        legend={f.motivations.legend}
        hint={d.common.multipleHint}
        options={MOTIVATIONS.map((value) => ({ value, label: d.options.motivations[value] }))}
        value={values.motivations}
        onChange={(v) => set('motivations', v as typeof values.motivations)}
        error={err('motivations', 'choice')}
      >
        {values.motivations.includes('other') ? (
          <div className="mt-4">
            <TextField
              id="f-motivationsOther"
              name="motivationsOther"
              label={f.motivationsOther.label}
              optionalText={d.common.optional}
              placeholder={f.motivationsOther.placeholder}
              value={values.motivationsOther}
              onChange={(v) => set('motivationsOther', v)}
              error={err('motivationsOther')}
              maxLength={200}
            />
          </div>
        ) : null}
      </ChoiceGroup>

      <ChoiceGroup
        name="mainObjective"
        number={2}
        legend={f.mainObjective.legend}
        hint={f.mainObjective.hint}
        options={MAIN_OBJECTIVES.map((value) => ({ value, label: d.options.mainObjective[value] }))}
        value={values.mainObjective}
        onChange={(v) => set('mainObjective', v as typeof values.mainObjective)}
        error={err('mainObjective', 'choice')}
      >
        <div className="mt-4">
          <TextAreaField
            id="f-objectiveDetails"
            name="objectiveDetails"
            label={f.objectiveDetails.label}
            optionalText={d.common.optional}
            placeholder={f.objectiveDetails.placeholder}
            value={values.objectiveDetails}
            onChange={(v) => set('objectiveDetails', v)}
            error={err('objectiveDetails')}
            rows={3}
            maxLength={1000}
          />
        </div>
      </ChoiceGroup>

      <ChoiceGroup
        name="experienceLevel"
        number={3}
        legend={f.experienceLevel.legend}
        hint={d.common.singleHint}
        options={EXPERIENCE_LEVELS.map((value) => ({ value, label: d.options.experienceLevel[value] }))}
        value={values.experienceLevel}
        onChange={(v) => set('experienceLevel', v as typeof values.experienceLevel)}
        error={err('experienceLevel', 'choice')}
      />

      <ChoiceGroup
        name="weeklyAvailability"
        number={4}
        legend={f.weeklyAvailability.legend}
        hint={d.common.singleHint}
        options={WEEKLY_AVAILABILITIES.map((value) => ({ value, label: d.options.weeklyAvailability[value] }))}
        value={values.weeklyAvailability}
        onChange={(v) => set('weeklyAvailability', v as typeof values.weeklyAvailability)}
        error={err('weeklyAvailability', 'choice')}
      />

      <TextAreaField
        id="f-twelveMonthGoal"
        name="twelveMonthGoal"
        label={
          <>
            <span className="mr-1.5 text-sky-700">5.</span>
            {f.twelveMonthGoal.label}
          </>
        }
        hint={f.twelveMonthGoal.hint}
        placeholder={f.twelveMonthGoal.placeholder}
        value={values.twelveMonthGoal}
        onChange={(v) => set('twelveMonthGoal', v)}
        error={err('twelveMonthGoal')}
        rows={5}
        maxLength={2000}
      />
    </div>
  );
}
