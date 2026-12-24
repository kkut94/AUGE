/**
 * AUGE colour tokens (spec §4.3).
 *
 * Every screen reads colours from the active theme — never hardcode hex
 * values in components. Both palettes MUST expose exactly the same keys;
 * a unit test enforces this.
 */
export type ColorTokens = {
  /** Main screen background. */
  background: string;
  /** Secondary / grouped background. */
  backgroundSecondary: string;
  /** Brand accent for fills, icons, progress and decorative elements (≥3:1). */
  primary: string;
  /** Accent colour for TEXT (links, active labels). Meets 4.5:1 on backgrounds. */
  primaryStrong: string;
  /** Text/icon colour drawn on top of `primary`. */
  onPrimary: string;
  /** Unfilled track drawn on top of accent surfaces. */
  onPrimaryTrack: string;
  secondary: string;
  /** Soft tinted fill behind accent icons, chips, selected states. */
  primarySoft: string;
  card: string;
  elevated: string;
  text: string;
  textSecondary: string;
  textMuted: string;
  success: string;
  successSoft: string;
  warning: string;
  warningSoft: string;
  error: string;
  errorSoft: string;
  /** Brighter status colours for graphics (progress fills). Must reach 3:1 on `track`. */
  successFill: string;
  warningFill: string;
  errorFill: string;
  divider: string;
  /** Translucent fill used by glass surfaces. */
  glassFill: string;
  /** Thin highlight border on glass surfaces. */
  glassBorder: string;
  /** Top-edge inner highlight gradient start for glass. */
  glassHighlight: string;
  /** Colour of drop shadows. */
  shadow: string;
  /** Track (unfilled) colour of progress indicators. */
  track: string;
  /** Scrim behind modals. */
  overlay: string;
};

export const lightColors: ColorTokens = {
  background: '#F3EDFF',
  backgroundSecondary: '#EDE6FC',
  primary: '#946BE6', // nudged from #9870E8 to reach 3:1 on backgroundSecondary
  primaryStrong: '#6A45CF',
  onPrimary: '#FFFFFF',
  onPrimaryTrack: 'rgba(255,255,255,0.28)',
  secondary: '#8A8FF2',
  primarySoft: '#E8DEFF',
  card: '#FFFFFF',
  elevated: '#FFFFFF',
  text: '#171526',
  textSecondary: '#636177', // darkened from #77758A to pass WCAG AA (4.5:1) on all light surfaces
  textMuted: '#858296', // darkened from #A3A0B1; incidental text only (≥3:1)
  success: '#2A7356', // darkened from #69B99A for 4.5:1 text contrast
  successSoft: '#DDF3EA',
  warning: '#8C5E14', // darkened from #E9B76E for 4.5:1 text contrast
  warningSoft: '#FBEEDA',
  error: '#B23D57', // darkened from #E47C91 for 4.5:1 text contrast
  errorSoft: '#FBE3E8',
  successFill: '#34906C',
  warningFill: '#B07418',
  errorFill: '#D24F6E',
  divider: '#E9E4F1',
  glassFill: 'rgba(255,255,255,0.68)',
  glassBorder: 'rgba(255,255,255,0.9)',
  glassHighlight: 'rgba(255,255,255,0.75)',
  shadow: '#6B4FC8',
  track: '#ECE5FA',
  overlay: 'rgba(23,21,38,0.35)',
};

export const darkColors: ColorTokens = {
  background: '#11101B',
  backgroundSecondary: '#19172A',
  primary: '#A98AF5',
  primaryStrong: '#BFA6FA',
  onPrimary: '#11101B',
  onPrimaryTrack: 'rgba(17,16,27,0.18)',
  secondary: '#8996F4',
  primarySoft: '#2E2748',
  card: '#201E30',
  elevated: '#29263B',
  text: '#F7F4FF',
  textSecondary: '#B5B0C8',
  textMuted: '#8D88A3', // lightened from #827D98 for ≥4.5:1 on dark card
  success: '#76C8A5',
  successSoft: '#1D3229',
  warning: '#E9BB77',
  warningSoft: '#3A2F1F',
  error: '#F08C9D',
  errorSoft: '#3D2229',
  successFill: '#76C8A5',
  warningFill: '#E9BB77',
  errorFill: '#F08C9D',
  divider: '#373348',
  glassFill: 'rgba(41,38,59,0.72)',
  glassBorder: 'rgba(255,255,255,0.08)',
  glassHighlight: 'rgba(255,255,255,0.06)',
  shadow: '#000000',
  track: '#2F2B44',
  overlay: 'rgba(0,0,0,0.55)',
};
