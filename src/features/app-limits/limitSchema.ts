import { z } from 'zod';

export const MIN_BUDGET_SECONDS = 60;
export const MAX_BUDGET_SECONDS = 24 * 3600;

/** Preset daily allowances (spec §7.4). */
export const budgetPresets = [5, 10, 15, 20, 30, 45, 60, 90, 120].map((m) => m * 60);
/** Warning options; 0 = off (spec §9.3). */
export const warningPresets = [0, 60, 5 * 60, 10 * 60, 15 * 60];

/** Validates a limit before it is saved (spec §7.4: no zero, negative or invalid durations). */
export const limitFormSchema = z
  .object({
    dailyBudgetSeconds: z
      .number({ error: 'Choose a daily allowance' })
      .int()
      .min(MIN_BUDGET_SECONDS, 'Allowance must be at least 1 minute')
      .max(MAX_BUDGET_SECONDS, 'Allowance can be at most 24 hours'),
    warningThresholdSeconds: z.number().int().min(0),
    enforcementEnabled: z.boolean(),
  })
  .refine((v) => v.warningThresholdSeconds === 0 || v.warningThresholdSeconds < v.dailyBudgetSeconds, {
    message: 'The warning must come before the allowance runs out',
    path: ['warningThresholdSeconds'],
  });

export type LimitForm = z.infer<typeof limitFormSchema>;

/**
 * Parse the custom "hours" + "minutes" text fields into seconds.
 * Returns null for anything that isn't a whole, non-negative number.
 */
export function parseCustomDuration(hoursText: string, minutesText: string): number | null {
  const parse = (t: string) => {
    const trimmed = t.trim();
    if (trimmed === '') return 0;
    if (!/^\d{1,4}$/.test(trimmed)) return null;
    return Number(trimmed);
  };
  const h = parse(hoursText);
  const m = parse(minutesText);
  if (h === null || m === null) return null;
  return h * 3600 + m * 60;
}

/** First validation message per field, for showing under inputs. */
export function validateLimitForm(form: LimitForm): { ok: true; value: LimitForm } | { ok: false; errors: Partial<Record<keyof LimitForm, string>> } {
  const result = limitFormSchema.safeParse(form);
  if (result.success) return { ok: true, value: result.data };
  const errors: Partial<Record<keyof LimitForm, string>> = {};
  for (const issue of result.error.issues) {
    const key = issue.path[0] as keyof LimitForm | undefined;
    if (key && !errors[key]) errors[key] = issue.message;
  }
  return { ok: false, errors };
}
