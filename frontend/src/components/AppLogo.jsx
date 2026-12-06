import React, { useId } from 'react';

/**
 * Logotipo Oficial da HQs Collections — Estilo Quadrinhos Neo-Pop / Heroico
 * Emblema vetorial nítido com gibi aberto em leque, monograma "HQ" e raio dinâmico.
 */
export default function AppLogo({
  size = 'md',
  className = '',
  showGlow = false,
  mode = 'consulta'
}) {
  const uid = useId().replace(/:/g, '');

  const sizeMap = {
    xs: 'w-7 h-7',
    sm: 'w-8 h-8',
    md: 'w-9 h-9',
    lg: 'w-14 h-14',
    xl: 'w-20 h-20'
  };

  const dims = sizeMap[size] || sizeMap.md;

  // Ajuste sutil da aura conforme o modo ativo da aplicação
  const glowColor =
    mode === 'edicao'
      ? 'drop-shadow-[0_0_10px_rgba(34,211,238,0.5)]'
      : mode === 'capas_total'
      ? 'drop-shadow-[0_0_10px_rgba(168,85,247,0.5)]'
      : 'drop-shadow-[0_0_10px_rgba(245,158,11,0.45)]';

  return (
    <div
      className={`relative inline-flex items-center justify-center shrink-0 select-none ${dims} ${showGlow ? glowColor : ''} ${className}`}
      aria-label="HQs Collections Logo"
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 128 128"
        fill="none"
        className="w-full h-full"
      >
        <defs>
          <linearGradient id={`bg_${uid}`} x1="12" y1="8" x2="116" y2="120" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#0F172A" />
            <stop offset="60%" stopColor="#1E1B4B" />
            <stop offset="100%" stopColor="#090D16" />
          </linearGradient>
          <linearGradient id={`gold_${uid}`} x1="16" y1="16" x2="112" y2="112" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FDE047" />
            <stop offset="50%" stopColor="#F59E0B" />
            <stop offset="100%" stopColor="#EA580C" />
          </linearGradient>
          <linearGradient id={`red_${uid}`} x1="20" y1="24" x2="108" y2="96" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#F43F5E" />
            <stop offset="100%" stopColor="#BE123C" />
          </linearGradient>
          <linearGradient id={`cyan_${uid}`} x1="24" y1="90" x2="106" y2="30" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#22D3EE" />
            <stop offset="100%" stopColor="#3B82F6" />
          </linearGradient>
        </defs>

        {/* Escudo externo estilizado */}
        <rect
          x="6"
          y="6"
          width="116"
          height="116"
          rx="28"
          fill={`url(#bg_${uid})`}
          stroke={`url(#gold_${uid})`}
          strokeWidth="5"
        />

        {/* Feixes pop ao fundo */}
        <path d="M18 96 L46 20 L62 20 L34 96 Z" fill={`url(#red_${uid})`} opacity="0.22" />
        <path d="M68 106 L98 22 L110 22 L80 106 Z" fill={`url(#cyan_${uid})`} opacity="0.2" />

        {/* Gibi aberto em leque */}
        <path
          d="M22 34 C38 28 54 31 64 40 L64 98 C52 90 36 88 22 93 Z"
          fill="#1E293B"
          stroke={`url(#cyan_${uid})`}
          strokeWidth="3.2"
          strokeLinejoin="round"
        />
        <path
          d="M106 34 C90 28 74 31 64 40 L64 98 C76 90 92 88 106 93 Z"
          fill="#0F172A"
          stroke={`url(#gold_${uid})`}
          strokeWidth="3.2"
          strokeLinejoin="round"
        />
        <line x1="64" y1="40" x2="64" y2="98" stroke="#FDE047" strokeWidth="3" strokeLinecap="round" />

        {/* Faixa vermelha diagonal */}
        <path d="M20 74 L108 54 L108 72 L20 92 Z" fill={`url(#red_${uid})`} opacity="0.92" />

        {/* Monograma HQ com sombra quadrinhos */}
        <text
          x="64"
          y="80"
          textAnchor="middle"
          fontFamily="system-ui, -apple-system, 'Segoe UI', Roboto, Arial, sans-serif"
          fontWeight="900"
          fontSize="40"
          letterSpacing="-2"
          fill="#090D16"
          transform="translate(3,3)"
        >
          HQ
        </text>
        <text
          x="64"
          y="80"
          textAnchor="middle"
          fontFamily="system-ui, -apple-system, 'Segoe UI', Roboto, Arial, sans-serif"
          fontWeight="900"
          fontSize="40"
          letterSpacing="-2"
          fill={`url(#gold_${uid})`}
          stroke="#FFFFFF"
          strokeWidth="1.2"
        >
          HQ
        </text>

        {/* Raio dinâmico no canto superior direito */}
        <path
          d="M98 14 L84 36 L94 36 L88 52 L106 28 L95 28 Z"
          fill="#FDE047"
          stroke="#090D16"
          strokeWidth="2"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}
