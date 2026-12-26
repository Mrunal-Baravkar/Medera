interface MederaLogoProps {
  className?: string;
  showWordmark?: boolean;
  tone?: 'dark' | 'light';
}

export function MederaLogo({className = '', showWordmark = true, tone = 'dark'}: MederaLogoProps) {
  const iconBg = tone === 'light' ? 'bg-white/20' : 'bg-[#E6F0E5]';
  const textColor = tone === 'light' ? 'text-white' : 'text-[#243B2B]';
  const leafColor = tone === 'light' ? '#FFFFFF' : '#4F7148';
  const crossColor = tone === 'light' ? '#243B2B' : '#FFFFFF';

  return (
    <span className={`inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 ${className}`}>
      <span className={`inline-flex items-center justify-center w-9 h-9 rounded-xl ${iconBg}`}>
        <svg viewBox="0 0 36 36" fill="none" className="w-6 h-6" aria-hidden="true">
          {/* Gentle leaf / heart emblem */}
          <path
            d="M18 31C18 31 6 24.5 6 14.5C6 9.8 9.6 6.5 14 6.5C15.9 6.5 17.3 7.4 18 8.7C18.7 7.4 20.1 6.5 22 6.5C26.4 6.5 30 9.8 30 14.5C30 24.5 18 31 18 31Z"
            fill={leafColor}
          />
          {/* Subtle leaf vein stem */}
          <path d="M18 26.5V19.5" stroke={crossColor} strokeWidth="1.8" strokeLinecap="round" opacity="0.6" />
          {/* Minimal medical cross */}
          <path
            d="M18 11.5V19.5M14 15.5H22"
            stroke={crossColor}
            strokeWidth="2.6"
            strokeLinecap="round"
          />
        </svg>
      </span>
      {showWordmark && (
        <span className={`font-display text-lg font-bold tracking-tight ${textColor}`}>MEDERA</span>
      )}
    </span>
  );
}
