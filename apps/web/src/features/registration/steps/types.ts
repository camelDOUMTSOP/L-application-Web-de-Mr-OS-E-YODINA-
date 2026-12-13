import type { ErrorMap, FormValues, StepNumber } from '../model';

export interface StepProps {
  values: FormValues;
  set: <K extends keyof FormValues>(name: K, value: FormValues[K]) => void;
  errors: ErrorMap;
  /** Message d'erreur traduit d'un champ (undefined s'il n'y a pas d'erreur). */
  err: (name: string, kind?: 'text' | 'choice') => string | undefined;
  goToStep: (step: StepNumber) => void;
}
