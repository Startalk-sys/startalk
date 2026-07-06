/** @type {import('tailwindcss').Config} */
const tokens = require('./src/styles/design-tokens');

module.exports = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // Primary — Rocket Red
        primary:   tokens.colors.primary,

        // Secondary — Light Red
        secondary: tokens.colors.secondary,

        // Light mode surfaces
        light: tokens.colors.light,

        // Dark mode surfaces
        dark: tokens.colors.dark,

        // Semantic
        success: tokens.colors.success,
        warning: tokens.colors.warning,
        error:   tokens.colors.error,
        info:    tokens.colors.info,

        // Legacy brand alias (keeps existing pages from breaking)
        brand: {
          50:  tokens.colors.primary[50],
          100: tokens.colors.primary[100],
          500: tokens.colors.primary[500],
          600: tokens.colors.primary[500],
          700: tokens.colors.primary[600],
          900: tokens.colors.primary[900],
        },
      },

      fontFamily: {
        heading: ['Space Grotesk', 'sans-serif'],
        sans:    ['DM Sans', 'sans-serif'],
        body:    ['DM Sans', 'sans-serif'],
      },

      fontSize: tokens.typography.scale,

      fontWeight: tokens.typography.weight,

      lineHeight: {
        tight:   tokens.typography.lineHeight.tight,
        snug:    tokens.typography.lineHeight.snug,
        normal:  tokens.typography.lineHeight.normal,
        relaxed: tokens.typography.lineHeight.relaxed,
      },

      borderRadius: {
        none: tokens.radius.none,
        sm:   tokens.radius.sm,
        DEFAULT: tokens.radius.md,
        md:   tokens.radius.md,
        lg:   tokens.radius.lg,
        xl:   tokens.radius.xl,
        '2xl':tokens.radius['2xl'],
        full: tokens.radius.full,
      },

      boxShadow: {
        card:       tokens.shadows.card,
        'card-hover': tokens.shadows.cardHover,
        modal:      tokens.shadows.modal,
        btn:        tokens.shadows.button,
        'card-dark': tokens.shadows.cardDark,
        'card-hover-dark': tokens.shadows.cardHoverDark,
      },

      maxWidth: {
        feed:    tokens.layout.maxWidth,
        sidebar: tokens.layout.sidebarWidth,
      },

      height: {
        nav:        tokens.layout.navHeight,
        'nav-mobile': tokens.layout.mobileNavHeight,
      },

      transitionDuration: {
        fast:   '150',
        normal: '250',
        slow:   '400',
      },

      spacing: {
        'nav':  tokens.layout.navHeight,
      },
    },
  },
  plugins: [],
};
