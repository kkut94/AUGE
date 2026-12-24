/**
 * Locally unique IDs (spec §17.2 uses text IDs). Time-ordered prefix plus
 * randomness; uniqueness only has to hold on this one phone.
 */
let counter = 0;

export function newId(prefix: string): string {
  const time = Date.now().toString(36);
  const seq = (counter++ % 1_679_616).toString(36).padStart(4, '0');
  const rand = Math.floor(Math.random() * 2_176_782_336).toString(36).padStart(6, '0');
  return `${prefix}_${time}${seq}${rand}`;
}
