export function LogoMark({ size = 28, className = '', tone = 'light' }) {
  const ring = tone === 'dark' ? '#FFF5EE' : '#2B7E7A';
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" className={className}>
      <circle cx="16" cy="16" r="13" fill="none" stroke={ring} strokeWidth="3.5" />
      <circle cx="16" cy="16" r="5" fill="#FF6B4A" />
    </svg>
  );
}

export default function Logo({ size = 26, className = '', tone = 'light' }) {
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <LogoMark size={size} tone={tone} />
      <span className="font-display font-bold tracking-[-0.03em]" style={{ fontSize: size * 0.92 }}>ora</span>
    </span>
  );
}
