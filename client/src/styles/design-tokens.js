/**
 * StarTalk Design Tokens
 * Mood: Bold / Energetic Startup
 * UI Reference: Instagram layout language
 * Imagery: Sharp/rounded hybrid
 */

const tokens = {
  colors: {
    // --- Brand ---
    primary: {
      DEFAULT: '#E8400C',   // Rocket Red
      50:  '#FFF1EC',
      100: '#FFD9CC',
      200: '#FFB299',
      300: '#FF8C66',
      400: '#FF6633',
      500: '#E8400C',       // main
      600: '#C23309',
      700: '#9B2707',
      800: '#741C05',
      900: '#4D1203',
    },

    // --- Secondary (Light Red accent) ---
    secondary: {
      DEFAULT: '#FF6B47',   // Lighter, warmer red
      50:  '#FFF4F1',
      100: '#FFE4DC',
      200: '#FFC4B3',
      300: '#FFA38A',
      400: '#FF8C73',
      500: '#FF6B47',       // main
      600: '#E8400C',       // bleeds into primary at dark end
    },

    // --- Neutrals (light mode) ---
    light: {
      bg:        '#FFFFFF',
      surface:   '#FAFAFA',
      card:      '#FFFFFF',
      border:    '#EFEFEF',
      divider:   '#DBDBDB',
      textPrimary:   '#111111',
      textSecondary: '#737373',
      textMuted:     '#C7C7C7',
    },

    // --- Neutrals (dark mode) ---
    dark: {
      bg:        '#0A0A0A',
      surface:   '#121212',
      card:      '#1E1E1E',
      border:    '#2A2A2A',
      divider:   '#333333',
      textPrimary:   '#F5F5F5',
      textSecondary: '#A8A8A8',
      textMuted:     '#555555',
    },

    // --- Semantic ---
    success: '#22C55E',
    warning: '#F59E0B',
    error:   '#EF4444',
    info:    '#3B82F6',
  },

  typography: {
    fonts: {
      heading: "'Space Grotesk', sans-serif",
      body:    "'DM Sans', sans-serif",
    },
    // Scale (rem)
    scale: {
      xs:   '0.75rem',   // 12px
      sm:   '0.875rem',  // 14px
      base: '1rem',      // 16px
      lg:   '1.125rem',  // 18px
      xl:   '1.25rem',   // 20px
      '2xl':'1.5rem',    // 24px
      '3xl':'1.875rem',  // 30px
      '4xl':'2.25rem',   // 36px
      '5xl':'3rem',      // 48px
    },
    weight: {
      normal:    400,
      medium:    500,
      semibold:  600,
      bold:      700,
      extrabold: 800,
    },
    lineHeight: {
      tight:  1.2,
      snug:   1.35,
      normal: 1.5,
      relaxed:1.65,
    },
  },

  // Sharp/rounded hybrid — Instagram-inspired
  radius: {
    none:   '0px',
    sm:     '4px',    // sharp inputs, table cells
    md:     '8px',    // buttons, small cards
    lg:     '12px',   // main cards (Instagram card radius)
    xl:     '16px',   // modals, large panels
    '2xl':  '24px',   // story bubbles, featured panels
    full:   '9999px', // avatars, pills, badges
  },

  spacing: {
    // Base-4 scale
    0:   '0px',
    1:   '4px',
    2:   '8px',
    3:   '12px',
    4:   '16px',
    5:   '20px',
    6:   '24px',
    8:   '32px',
    10:  '40px',
    12:  '48px',
    16:  '64px',
    20:  '80px',
    24:  '96px',
  },

  shadows: {
    // Light mode
    card:   '0 1px 3px rgba(0,0,0,0.08), 0 1px 2px rgba(0,0,0,0.04)',
    cardHover: '0 4px 16px rgba(232,64,12,0.12), 0 2px 6px rgba(0,0,0,0.06)',
    modal:  '0 20px 60px rgba(0,0,0,0.15)',
    button: '0 2px 8px rgba(232,64,12,0.35)',
    // Dark mode
    cardDark: '0 1px 3px rgba(0,0,0,0.4)',
    cardHoverDark: '0 4px 20px rgba(232,64,12,0.2)',
  },

  // Instagram-style layout constants
  layout: {
    maxWidth:      '935px',   // Instagram's feed max-width
    sidebarWidth:  '293px',
    navHeight:     '60px',    // top nav
    mobileNavHeight: '49px',  // bottom nav (mobile)
    cardGap:       '3px',     // Instagram grid gap (tight)
    feedGap:       '24px',    // comfortable feed gap
  },

  // Transition
  transition: {
    fast:   '150ms ease',
    normal: '250ms ease',
    slow:   '400ms ease',
  },
};

module.exports = tokens;
