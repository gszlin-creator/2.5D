/* What the cabinet shows. All of it is switched here and nowhere else. */
export const SHOW = {
  /** Skills with no name yet, and passives nobody has written. */
  blanks: true,
  /** Skills agreed with George that have no rules in the fight yet. */
  unbuilt: true,
  /** The drawers, in order. Leave one out and it is gone, with everything in it. */
  files: ['unarmed', 'armed', 'alchemy', 'tinker', 'mend', 'trick', 'lamp', 'hob', 'arson', 'gem'] as string[],
  /** What he can turn into. The card that teaches a form goes with it. */
  forms: ['puffed', 'hob', 'fomor', 'clock'] as string[],
};
