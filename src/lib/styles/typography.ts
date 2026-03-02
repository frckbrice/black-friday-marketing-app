/**
 * Modern Typography Configuration
 *
 * This file contains typography utilities and configurations
 * following modern web standards for optimal readability and ergonomics.
 */

export const typography = {
  // Font families
  fontFamily: {
    sans: [
      'Inter',
      '-apple-system',
      'BlinkMacSystemFont',
      'Segoe UI',
      'Roboto',
      'Oxygen',
      'Ubuntu',
      'Cantarell',
      'sans-serif',
    ],
    mono: [
      'JetBrains Mono',
      'Fira Code',
      'Monaco',
      'Consolas',
      'Liberation Mono',
      'Courier New',
      'monospace',
    ],
  },

  // Font sizes with proper scaling
  fontSize: {
    xs: ['0.75rem', { lineHeight: '1rem', letterSpacing: '0.025em' }], // 12px
    sm: ['0.875rem', { lineHeight: '1.25rem', letterSpacing: '0.025em' }], // 14px
    base: ['1rem', { lineHeight: '1.5rem', letterSpacing: '0.025em' }], // 16px
    lg: ['1.125rem', { lineHeight: '1.75rem', letterSpacing: '0.025em' }], // 18px
    xl: ['1.25rem', { lineHeight: '1.75rem', letterSpacing: '0.025em' }], // 20px
    '2xl': ['1.5rem', { lineHeight: '2rem', letterSpacing: '0.025em' }], // 24px
    '3xl': ['1.875rem', { lineHeight: '2.25rem', letterSpacing: '0.025em' }], // 30px
    '4xl': ['2.25rem', { lineHeight: '2.5rem', letterSpacing: '0.025em' }], // 36px
    '5xl': ['3rem', { lineHeight: '1', letterSpacing: '0.025em' }], // 48px
    '6xl': ['3.75rem', { lineHeight: '1', letterSpacing: '0.025em' }], // 60px
    '7xl': ['4.5rem', { lineHeight: '1', letterSpacing: '0.025em' }], // 72px
    '8xl': ['6rem', { lineHeight: '1', letterSpacing: '0.025em' }], // 96px
    '9xl': ['8rem', { lineHeight: '1', letterSpacing: '0.025em' }], // 128px
  },

  // Font weights
  fontWeight: {
    thin: '100',
    extralight: '200',
    light: '300',
    normal: '400',
    medium: '500',
    semibold: '600',
    bold: '700',
    extrabold: '800',
    black: '900',
  },

  // Letter spacing
  letterSpacing: {
    tighter: '-0.05em',
    tight: '-0.025em',
    normal: '0em',
    wide: '0.025em',
    wider: '0.05em',
    widest: '0.1em',
  },

  // Line heights
  lineHeight: {
    none: '1',
    tight: '1.25',
    snug: '1.375',
    normal: '1.5',
    relaxed: '1.625',
    loose: '2',
  },

  // Typography utilities
  utilities: {
    // Headings
    h1: 'text-4xl md:text-5xl font-bold tracking-tight leading-tight',
    h2: 'text-3xl md:text-4xl font-bold tracking-tight leading-tight',
    h3: 'text-2xl md:text-3xl font-semibold tracking-tight leading-snug',
    h4: 'text-xl md:text-2xl font-semibold tracking-tight leading-snug',
    h5: 'text-lg md:text-xl font-medium tracking-wide leading-snug',
    h6: 'text-base md:text-lg font-medium tracking-wide leading-snug',

    // Body text
    body: 'text-base leading-relaxed tracking-wide',
    bodyLarge: 'text-lg leading-relaxed tracking-wide',
    bodySmall: 'text-sm leading-relaxed tracking-wide',

    // UI text
    button: 'text-sm font-semibold tracking-wide uppercase',
    buttonLarge: 'text-base font-semibold tracking-wide uppercase',
    caption: 'text-xs leading-relaxed tracking-wide',
    label: 'text-sm font-medium tracking-wide',

    // Special text
    code: 'text-sm font-mono leading-relaxed',
    quote: 'text-lg italic leading-relaxed tracking-wide',
  },
};

// CSS classes for common typography patterns
export const typographyClasses = {
  // Headings
  heading1: 'text-4xl md:text-5xl font-bold tracking-tight leading-tight',
  heading2: 'text-3xl md:text-4xl font-bold tracking-tight leading-tight',
  heading3: 'text-2xl md:text-3xl font-semibold tracking-tight leading-snug',
  heading4: 'text-xl md:text-2xl font-semibold tracking-tight leading-snug',
  heading5: 'text-lg md:text-xl font-medium tracking-wide leading-snug',
  heading6: 'text-base md:text-lg font-medium tracking-wide leading-snug',

  // Body text
  body: 'text-base leading-relaxed tracking-wide font-normal',
  bodyLarge: 'text-lg leading-relaxed tracking-wide font-normal',
  bodySmall: 'text-sm leading-relaxed tracking-wide font-normal',

  // UI elements
  button: 'text-sm font-semibold tracking-wide uppercase',
  buttonLarge: 'text-base font-semibold tracking-wide uppercase',
  caption: 'text-xs leading-relaxed tracking-wide font-normal',
  label: 'text-sm font-medium tracking-wide',

  // Special
  code: 'text-sm font-mono leading-relaxed',
  quote: 'text-lg italic leading-relaxed tracking-wide font-normal',

  // Interactive elements
  link: 'text-base font-medium tracking-wide underline-offset-4 hover:underline transition-all duration-200',
  linkLarge:
    'text-lg font-medium tracking-wide underline-offset-4 hover:underline transition-all duration-200',
};

// Responsive typography utilities
export const responsiveTypography = {
  // Mobile-first approach
  mobile: {
    h1: 'text-3xl font-bold tracking-tight leading-tight',
    h2: 'text-2xl font-bold tracking-tight leading-tight',
    h3: 'text-xl font-semibold tracking-tight leading-snug',
    h4: 'text-lg font-semibold tracking-tight leading-snug',
    body: 'text-sm leading-relaxed tracking-wide font-normal',
    bodyLarge: 'text-base leading-relaxed tracking-wide font-normal',
  },

  // Tablet and up
  tablet: {
    h1: 'md:text-4xl md:font-bold md:tracking-tight md:leading-tight',
    h2: 'md:text-3xl md:font-bold md:tracking-tight md:leading-tight',
    h3: 'md:text-2xl md:font-semibold md:tracking-tight md:leading-snug',
    h4: 'md:text-xl md:font-semibold md:tracking-tight md:leading-snug',
    body: 'md:text-base md:leading-relaxed md:tracking-wide md:font-normal',
    bodyLarge: 'md:text-lg md:leading-relaxed md:tracking-wide md:font-normal',
  },

  // Desktop and up
  desktop: {
    h1: 'lg:text-5xl lg:font-bold lg:tracking-tight lg:leading-tight',
    h2: 'lg:text-4xl lg:font-bold lg:tracking-tight lg:leading-tight',
    h3: 'lg:text-3xl lg:font-semibold lg:tracking-tight lg:leading-snug',
    h4: 'lg:text-2xl lg:font-semibold lg:tracking-tight lg:leading-snug',
    body: 'lg:text-base lg:leading-relaxed lg:tracking-wide lg:font-normal',
    bodyLarge: 'lg:text-lg lg:leading-relaxed lg:tracking-wide lg:font-normal',
  },
};

export default typography;
