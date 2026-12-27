import React, { useId } from 'react';

/**
 * Logotipo Oficial da HQs Collections — Emblema vetorial Neo-Pop alinhado à paleta Milkfed.
 * Aceita displayMode ('consulta' | 'capas' | 'capas_total') e isEditMode (boolean).
 */
export default function AppLogo({
  size = 'md',
  className = '',
  showGlow = false,
  mode = 'consulta',
  displayMode,
  isEditMode = false
}) {
  const uid = useId().replace(/:/g, '');
  const activeMode = displayMode || mode;
  const editing = isEditMode || mode === 'edicao';

  const sizeMap = {
    xs: 'w-7 h-7',
    sm: 'w-8 h-8',
    md: 'w-9 h-9',
    lg: 'w-14 h-14',
    xl: 'w-20 h-20'
  };
  const dims = sizeMap[size] || sizeMap.md;

  const ringClass = showGlow
    ? editing
      ? 'ring-2 ring-[#FF6B00]/60 rounded-xl'
      : activeMode === 'capas_total'
        ? 'ring-1 ring-[#FFE600]/40 rounded-xl'
        : ''
    : '';

  return (
    <div
      className={`relative inline-flex items-center justify-center shrink-0 select-none ${dims} ${ringClass} ${className}`}
      aria-label="HQ Collections Logo"
    >
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" fill="none" className="w-full h-full">
        <defs>
          <linearGradient id={`bg_${uid}`} x1="12" y1="8" x2="116" y2="120" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#0F1117" />
            <stop offset="100%" stopColor="#1E222D" />
          </linearGradient>
          <linearGradient id={`accent_${uid}`} x1="16" y1="16" x2="112" y2="112" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFE600" />
            <stop offset="55%" stopColor="#FF6B00" />
            <stop offset="100%" stopColor="#C2410C" />
          </linearGradient>
        </defs>

        <rect
          x="6"
          y="6"
          width="116"
          height="116"
          rx="26"
          fill={`url(#bg_${uid})`}
          stroke={`url(#accent_${uid})`}
          strokeWidth="5"
        />

        {/* Gibi aberto estilizado */}
        <path
          d="M22 34 C38 28 54 31 64 40 L64 98 C52 90 36 88 22 93 Z"
          fill="#262C36"
          stroke="#94A3B8"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <path
          d="M106 34 C90 28 74 31 64 40 L64 98 C76 90 92 88 106 93 Z"
          fill="#161922"
          stroke={`url(#accent_${uid})`}
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <line x1="64" y1="40" x2="64" y2="98" stroke="#FFE600" strokeWidth="3" strokeLinecap="round" />

        {/* Faixa de acento */}
        <path d="M20 74 L108 54 L108 72 L20 92 Z" fill="#FF6B00" opacity="0.92" />

        <text
          x="64"
          y="80"
          textAnchor="middle"
          fontFamily="Inter, system-ui, -apple-system, sans-serif"
          fontWeight="900"
          fontSize="40"
          letterSpacing="-2"
          fill="#0F1117"
          transform="translate(2.5,2.5)"
        >
          HQ
        </text>
        <text
          x="64"
          y="80"
          textAnchor="middle"
          fontFamily="Inter, system-ui, -apple-system, sans-serif"
          fontWeight="900"
          fontSize="40"
          letterSpacing="-2"
          fill="#FFE600"
          stroke="#0F1117"
          strokeWidth="1.2"
        >
          HQ
        </text>

        <path
          d="M98 14 L84 36 L94 36 L88 52 L106 28 L95 28 Z"
          fill="#FFE600"
          stroke="#0F1117"
          strokeWidth="2"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}
