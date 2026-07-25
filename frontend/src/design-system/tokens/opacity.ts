/** Named opacity tiers — keeps disabled/overlay/scrim treatments consistent. */
export const opacity = {
  disabled: 0.6, // matches Button's disabled:opacity-60
  overlay: 0.8, // modal/drawer scrim over ivory background
  muted: 0.7, // placeholder text, subtle icons
  hairline: 0.4, // decorative dividers/botanical line art
} as const;
