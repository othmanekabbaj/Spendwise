// SpendWise — Soft Minimal Design System
// Background: #FAF9F7 | Primary: #4A7C59 sage green | Danger: #C25C3E coral
// Balance card: #1C1917 ink black

export const colors = {
  // Brand
  primary:      "#4A7C59",
  primaryDark:  "#3A6347",
  primaryLight: "#D1E8DA",
  primaryMuted: "#EAF3EE",

  // Semantic
  success:      "#4A7C59",
  danger:       "#C25C3E",
  dangerLight:  "#FDECEA",
  warning:      "#B5621E",
  warningLight: "#FDF3E8",
  info:         "#3B7CB8",
  sky:          "#3B7CB8",

  // Warm off-white surface palette
  background:   "#FAF9F7",
  surface:      "#FFFFFF",
  surfaceAlt:   "#F5F3F0",
  border:       "#E8E5DF",
  borderStrong: "#D4D0C8",

  // Text
  text:          "#1C1917",
  textSecondary: "#44403C",
  textMuted:     "#78716C",
  textFaint:     "#A8A29E",

  white: "#FFFFFF",

  // Ink-black balance card
  cardDark:        "#1C1917",
  cardDarkSurface: "#2C2926",
} as const;

export const spacing = {
  xs:   4,
  sm:   8,
  md:   16,
  lg:   20,
  xl:   24,
  xxl:  40,
  xxxl: 56,
} as const;

export const fontSize = {
  xs:  11,
  sm:  13,
  md:  15,
  lg:  17,
  xl:  22,
  xxl: 28,
} as const;

export const radius = {
  sm:   8,
  md:   12,
  lg:   16,
  xl:   20,
  full: 999,
} as const;