/**
 * Semantic design tokens for the mobile app.
 *
 * These tokens mirror the naming conventions used in web artifacts (index.css)
 * so that multi-artifact projects share a cohesive visual identity.
 *
 * Replace the placeholder values below with values that match the project's
 * brand. If a sibling web artifact exists, read its index.css and convert the
 * HSL values to hex so both artifacts use the same palette.
 *
 * To add dark mode, add a `dark` key with the same token names.
 * The useColors() hook will automatically pick it up.
 */

const colors = {
  light: {
    text: '#101316',
    tint: '#e84a3c',
    background: '#f3f2ef',
    foreground: '#101316',
    card: '#ffffff',
    cardForeground: '#101316',
    primary: '#e84a3c',
    primaryForeground: '#ffffff',
    secondary: '#e7e5e0',
    secondaryForeground: '#24282b',
    muted: '#e8e6e1',
    mutedForeground: '#71777b',
    accent: '#f2c2a7',
    accentForeground: '#5a211c',
    destructive: '#c93632',
    destructiveForeground: '#ffffff',
    border: '#dbd9d3',
    input: '#e2e0db',
    success: '#6c9b72',
    warning: '#e3a53e',
    warningForeground: '#101316',
    overlay: 'rgba(16, 19, 22, 0.46)',
    tabBar: '#f8f7f4',
  },
  dark: {
    text: '#f6f4ef',
    tint: '#ff624f',
    background: '#101316',
    foreground: '#f6f4ef',
    card: '#1a1e21',
    cardForeground: '#f6f4ef',
    primary: '#ff624f',
    primaryForeground: '#17191b',
    secondary: '#262b2f',
    secondaryForeground: '#ede9e1',
    muted: '#212629',
    mutedForeground: '#99a0a4',
    accent: '#61332c',
    accentForeground: '#ffc5b8',
    destructive: '#ff6a62',
    destructiveForeground: '#1a1010',
    border: '#2b3135',
    input: '#252b2f',
    success: '#87bd8d',
    warning: '#f0bd58',
    warningForeground: '#101316',
    overlay: 'rgba(0, 0, 0, 0.62)',
    tabBar: '#15191c',
  },
  radius: 18,
};

/** Brand accent used by native SDK overlays and route summaries. */
export const NEON_RED = colors.dark.primary;

export default colors;
