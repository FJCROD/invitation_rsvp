interface BranchProps {
  className?: string;
  flip?: boolean;
}

/** Rama de olivo minimalista (trazo fino, verde oliva). */
export function OliveBranch({ className = "", flip = false }: BranchProps) {
  const leaves: Array<[number, number, number, number]> = [
    // [x, y, rotación, escala]
    [58, 118, -40, 1],
    [72, 98, 38, 1],
    [88, 84, -42, 0.95],
    [100, 68, 36, 0.9],
    [114, 56, -38, 0.85],
    [124, 42, 34, 0.8],
  ];
  return (
    <svg
      viewBox="0 0 180 150"
      fill="none"
      aria-hidden="true"
      className={className}
      style={flip ? { transform: "scaleX(-1)" } : undefined}
    >
      <path
        d="M20 138 C 60 120, 90 88, 148 22"
        stroke="#78816A"
        strokeWidth="1"
        strokeLinecap="round"
      />
      {leaves.map(([x, y, r, s], i) => (
        <path
          key={i}
          d="M0 0 C 6 -8, 18 -8, 26 0 C 18 8, 6 8, 0 0 Z"
          transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`}
          stroke="#78816A"
          strokeWidth="0.9"
          fill="#78816A"
          fillOpacity="0.14"
        />
      ))}
      <path
        d="M148 22 C 152 14, 160 12, 166 16 C 162 24, 154 26, 148 22 Z"
        stroke="#78816A"
        strokeWidth="0.9"
        fill="#78816A"
        fillOpacity="0.14"
      />
    </svg>
  );
}

/** Pequeño detalle floral/ramita para separar bloques. */
export function SprigDivider({ className = "" }: { className?: string }) {
  return (
    <div className={`flex items-center justify-center gap-4 ${className}`} aria-hidden="true">
      <span className="h-px w-14 bg-sand" />
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none">
        <path d="M12 21 V8" stroke="#78816A" strokeWidth="1" strokeLinecap="round" />
        <path d="M12 12 C 7 12, 5 9, 5 6 C 9 6, 12 8, 12 12 Z" stroke="#78816A" strokeWidth="1" fill="#78816A" fillOpacity="0.15" />
        <path d="M12 15 C 17 15, 19 12, 19 9 C 15 9, 12 11, 12 15 Z" stroke="#78816A" strokeWidth="1" fill="#78816A" fillOpacity="0.15" />
      </svg>
      <span className="h-px w-14 bg-sand" />
    </div>
  );
}
