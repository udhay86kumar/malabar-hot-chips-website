import React from 'react';

/** Icon from the page's SVG sprite (public/index.html). */
export function Icon({ name, className = '' }) {
  return <svg className={`icon ${className}`} aria-hidden="true"><use href={`#i-${name}`} /></svg>;
}

/* ---------- small floating snack pieces (hero decoration) ---------- */
export function ChipPiece({ size = 56 }) {
  return (
    <svg width={size} height={size} viewBox="-30 -30 60 60" aria-hidden="true">
      <defs>
        <radialGradient id="hm-chip" cx="38%" cy="32%" r="75%">
          <stop offset="0" stopColor="#FDE68A" /><stop offset=".6" stopColor="#F2BE3A" /><stop offset="1" stopColor="#C98314" />
        </radialGradient>
      </defs>
      <ellipse rx="26" ry="20" fill="url(#hm-chip)" stroke="#B7791F" strokeWidth="1" />
      <ellipse rx="14" ry="10" fill="none" stroke="#9A5A0C" strokeOpacity=".25" strokeWidth="2" />
      <circle cx="5" cy="-4" r="1.6" fill="#9A5A0C" opacity=".35" />
    </svg>
  );
}

export function LeafPiece({ size = 54 }) {
  return (
    <svg width={size} height={size * 0.5} viewBox="0 -14 60 28" aria-hidden="true">
      <path d="M2 0c16-14 40-14 56 0-16 14-40 14-56 0z" fill="#16A34A" />
      <path d="M4 0h52" stroke="#14532D" strokeWidth="1.4" opacity=".55" />
    </svg>
  );
}

export function ChilliPiece({ size = 64 }) {
  return (
    <svg width={size} height={size * 0.45} viewBox="0 0 70 30" aria-hidden="true">
      <path d="M12 14c16-8 40-6 56 8-22 6-44 4-56-8z" fill="#DC2626" />
      <path d="M22 13c10-3 22-2 32 2" stroke="#fff" strokeOpacity=".35" strokeWidth="2" fill="none" strokeLinecap="round" />
      <path d="M12 14c-4-4-6-9-3-13" stroke="#15803D" strokeWidth="3.5" fill="none" strokeLinecap="round" />
    </svg>
  );
}

export function MurukkuPiece({ size = 70 }) {
  return (
    <svg width={size} height={size} viewBox="-34 -34 68 68" aria-hidden="true">
      <path d="M0 0m-4 0a4 4 0 1 1 8 0a8 8 0 1 1-16 0a12 12 0 1 1 24 0a16 16 0 1 1-32 0a20 20 0 1 1 40 0a24 24 0 1 1-48 0"
        fill="none" stroke="#C2410C" strokeWidth="7" strokeLinecap="round" />
      <path d="M0 0m-4 0a4 4 0 1 1 8 0a8 8 0 1 1-16 0a12 12 0 1 1 24 0a16 16 0 1 1-32 0a20 20 0 1 1 40 0a24 24 0 1 1-48 0"
        fill="none" stroke="#F59E0B" strokeWidth="3.5" strokeLinecap="round" strokeDasharray="2 4" />
    </svg>
  );
}

export function PeanutPiece({ size = 30 }) {
  return (
    <svg width={size} height={size} viewBox="-12 -12 24 24" aria-hidden="true">
      <path d="M-8-3c0-6 7-7 8-3 1-4 8-3 8 3s-7 7-8 3c-1 4-8 3-8-3z" fill="#B45309" stroke="#7C2D12" strokeWidth="1" transform="rotate(-20)" />
    </svg>
  );
}

/* ---------- How it works illustrations (viewBox 240×200) ---------- */
function Phone({ children }) {
  return (
    <>
      <rect x="66" y="10" width="108" height="184" rx="18" fill="#3B2414" />
      <rect x="72" y="18" width="96" height="168" rx="13" fill="#FFF8EC" />
      <rect x="104" y="22" width="32" height="5" rx="2.5" fill="#3B2414" opacity=".5" />
      {children}
    </>
  );
}

export function StepChoose() {
  const tiles = [[80, 40, '#FDE68A'], [122, 40, '#FED7AA'], [80, 92, '#FECACA'], [122, 92, '#FEF3C7']];
  return (
    <svg viewBox="0 0 240 200" aria-hidden="true">
      <circle cx="120" cy="104" r="92" fill="#FDE9BF" />
      <Phone>
        {tiles.map(([x, y, c], i) => (
          <g key={i}>
            <rect x={x} y={y} width="38" height="46" rx="8" fill={c} />
            <circle cx={x + 19} cy={y + 18} r="10" fill="#F2BE3A" stroke="#C98314" />
            <rect x={x + 6} y={y + 34} width="26" height="4" rx="2" fill="#C2410C" opacity=".5" />
          </g>
        ))}
        <rect x="80" y="150" width="80" height="22" rx="11" fill="#EA580C" />
        <text x="120" y="165" textAnchor="middle" fontSize="10" fontWeight="700" fill="#fff" fontFamily="system-ui, sans-serif">Add to cart</text>
      </Phone>
      <g className="hm-bob">
        <circle cx="186" cy="56" r="18" fill="#EA580C" />
        <path d="M178 56h16M186 48v16" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" />
      </g>
    </svg>
  );
}

export function StepChooseType() {
  return (
    <svg viewBox="0 0 240 200" aria-hidden="true">
      <circle cx="120" cy="104" r="92" fill="#FDE9BF" />
      <rect x="34" y="58" width="172" height="48" rx="24" fill="#3B2414" />
      <rect x="120" y="63" width="81" height="38" rx="19" fill="#EA580C" className="hm-toggle" />
      <text x="77" y="87" textAnchor="middle" fontSize="12" fontWeight="700" fill="#F5E6CC" fontFamily="system-ui, sans-serif">Ready-made</text>
      <text x="160" y="87" textAnchor="middle" fontSize="12" fontWeight="800" fill="#fff" fontFamily="system-ui, sans-serif">Fresh</text>
      <g transform="translate(120 150)">
        <path d="M-40 0h80l-8 26h-64z" fill="#3B2F2A" />
        <ellipse cy="0" rx="42" ry="9" fill="#F2BE3A" />
        <g className="hm-flicker" transform="translate(0 34)">
          <path d="M-14 0c-6-6-6-14 0-22 6 8 6 16 0 22zM0 2c-7-7-7-17 0-26 7 9 7 19 0 26zM14 0c-6-6-6-14 0-22 6 8 6 16 0 22z" fill="#F97316" />
        </g>
      </g>
      <g className="hm-steam" fill="none" stroke="#C2410C" strokeOpacity=".35" strokeWidth="3" strokeLinecap="round">
        <path d="M106 132c-6-6 6-10 0-16" /><path d="M134 132c-6-6 6-10 0-16" />
      </g>
    </svg>
  );
}

export function StepDeliver() {
  return (
    <svg viewBox="0 0 240 200" aria-hidden="true">
      <circle cx="120" cy="104" r="92" fill="#FDE9BF" />
      <path d="M22 160h196" stroke="#D6B47A" strokeWidth="4" strokeLinecap="round" strokeDasharray="10 10" />
      <g transform="translate(176 92)">
        <path d="M-28 20l28-24 28 24v44h-56z" fill="#FFF8EC" stroke="#3B2414" strokeWidth="3" />
        <path d="M-34 24l34-30 34 30" fill="none" stroke="#C2410C" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="-9" y="38" width="18" height="26" rx="2" fill="#EA580C" />
      </g>
      <g className="hm-ride">
        <g transform="translate(70 128)">
          <rect x="-30" y="-36" width="30" height="26" rx="5" fill="#EA580C" />
          <path d="M-20 -36v-6h10v6" stroke="#3B2414" strokeWidth="2.5" fill="none" />
          <path d="M-34 -8h44l12-18h8" fill="none" stroke="#3B2414" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M-36 -10c6-10 30-10 36 0z" fill="#F59E0B" />
          <circle cx="-30" cy="22" r="11" fill="#3B2414" /><circle cx="-30" cy="22" r="4" fill="#FDE68A" />
          <circle cx="28" cy="22" r="11" fill="#3B2414" /><circle cx="28" cy="22" r="4" fill="#FDE68A" />
          <path d="M-30 22l12-30h30l16 30" fill="none" stroke="#3B2414" strokeWidth="4" strokeLinejoin="round" />
        </g>
      </g>
      <g transform="translate(176 40)" className="hm-bob">
        <path d="M0 22c-10-12-14-18-14-24a14 14 0 1 1 28 0c0 6-4 12-14 24z" fill="#DC2626" />
        <circle cy="-2" r="5" fill="#fff" />
      </g>
    </svg>
  );
}
