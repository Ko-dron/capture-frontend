/**
 * Capture brand logo components.
 *
 * LogoIcon — aperture symbol only, for favicons, small spaces, mobile nav.
 * LogoFull — icon + "Capture" wordmark, for headers, login/register, sidebar.
 *
 * variant="dark" (default) — dark navy + indigo on light backgrounds
 * variant="light" — white + light indigo on dark backgrounds
 */

const COLORS = {
  dark: { primary: '#1A1A2E', accent: '#4F46E5' },
  light: { primary: '#FFFFFF', accent: '#818CF8' },
};

export function LogoIcon({ size = 32, variant = 'dark', className = '' }) {
  const c = COLORS[variant] || COLORS.dark;

  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      className={className}
    >
      <circle cx="24" cy="24" r="22" stroke={c.primary} strokeWidth="3" />
      <path d="M24 6 L32 16 L24 14 Z" fill={c.accent} />
      <path d="M38.7 12.3 L36 24 L30 18 Z" fill={c.primary} />
      <path d="M38.7 35.7 L28 32 L34 26 Z" fill={c.primary} />
      <path d="M24 42 L16 32 L24 34 Z" fill={c.primary} />
      <path d="M9.3 35.7 L12 24 L18 30 Z" fill={c.primary} />
      <path d="M9.3 12.3 L20 16 L14 22 Z" fill={c.accent} />
      <circle cx="24" cy="24" r="7" stroke={c.primary} strokeWidth="2" />
    </svg>
  );
}

export function LogoFull({ iconSize = 32, variant = 'dark', className = '' }) {
  return (
    <div className={`flex items-center gap-2.5 ${className}`}>
      <LogoIcon size={iconSize} variant={variant} />
      <span
        className={`font-bold ${variant === 'light' ? 'text-white' : 'text-primary'}`}
        style={{ fontSize: iconSize * 0.56 }}
      >
        Capture
      </span>
    </div>
  );
}
