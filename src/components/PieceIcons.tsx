import type { Player, SubBoardWinner } from "../engine/types";

interface PieceProps {
  className?: string;
  ghost?: boolean;
  animate?: boolean;
}

export function PieceX({ className = "w-full h-full", ghost = false, animate = false }: PieceProps) {
  return (
    <svg
      viewBox="0 0 100 100"
      className={`${className} ${animate ? "animate-piece-pop" : ""} ${ghost ? "opacity-25" : ""}`}
      aria-label="X"
    >
      <line x1="22" y1="22" x2="78" y2="78" stroke="#0F172A" strokeWidth="21" strokeLinecap="round" />
      <line x1="78" y1="22" x2="22" y2="78" stroke="#0F172A" strokeWidth="21" strokeLinecap="round" />
      <line x1="22" y1="22" x2="78" y2="78" stroke="#3B82F6" strokeWidth="13" strokeLinecap="round" />
      <line x1="78" y1="22" x2="22" y2="78" stroke="#3B82F6" strokeWidth="13" strokeLinecap="round" />
    </svg>
  );
}

export function PieceO({ className = "w-full h-full", ghost = false, animate = false }: PieceProps) {
  return (
    <svg
      viewBox="0 0 100 100"
      className={`${className} ${animate ? "animate-piece-pop" : ""} ${ghost ? "opacity-25" : ""}`}
      aria-label="O"
    >
      <circle cx="50" cy="50" r="35" fill="none" stroke="#0F172A" strokeWidth="12" />
      <circle cx="50" cy="50" r="35" fill="none" stroke="#EF4444" strokeWidth="7.5" />
      <circle cx="50" cy="50" r="21" fill="none" stroke="#0F172A" strokeWidth="8.5" />
      <circle cx="50" cy="50" r="21" fill="none" stroke="#EF4444" strokeWidth="4.5" />
    </svg>
  );
}

export function MacroEmblem({
  winner,
  isVariantAPlayable
}: {
  winner: SubBoardWinner;
  isVariantAPlayable: boolean;
}) {
  const opacityClass = isVariantAPlayable ? "opacity-35" : "opacity-65";
  if (winner === "X") {
    return (
      <div
        className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center transition-opacity duration-300"
        style={{ backgroundColor: "rgba(59, 130, 246, 0.16)" }}
      >
        <svg viewBox="0 0 100 100" className={`w-[74%] h-[74%] ${opacityClass} drop-shadow-sm`}>
          <line x1="18" y1="18" x2="82" y2="82" stroke="#1E3A8A" strokeWidth="20" strokeLinecap="round" />
          <line x1="82" y1="18" x2="18" y2="82" stroke="#1E3A8A" strokeWidth="20" strokeLinecap="round" />
          <line x1="18" y1="18" x2="82" y2="82" stroke="#3B82F6" strokeWidth="14" strokeLinecap="round" />
          <line x1="82" y1="18" x2="18" y2="82" stroke="#3B82F6" strokeWidth="14" strokeLinecap="round" />
        </svg>
      </div>
    );
  }
  if (winner === "O") {
    return (
      <div
        className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center transition-opacity duration-300"
        style={{ backgroundColor: "rgba(239, 68, 68, 0.16)" }}
      >
        <svg viewBox="0 0 100 100" className={`w-[74%] h-[74%] ${opacityClass} drop-shadow-sm`}>
          <circle cx="50" cy="50" r="34" fill="none" stroke="#7F1D1D" strokeWidth="13" />
          <circle cx="50" cy="50" r="34" fill="none" stroke="#EF4444" strokeWidth="8" />
          <circle cx="50" cy="50" r="20" fill="none" stroke="#7F1D1D" strokeWidth="9" />
          <circle cx="50" cy="50" r="20" fill="none" stroke="#EF4444" strokeWidth="5" />
        </svg>
      </div>
    );
  }
  if (winner === "D") {
    return (
      <div
        className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center"
        style={{ backgroundColor: "rgba(100, 116, 139, 0.24)" }}
      >
        <span className="px-2.5 py-1 rounded-md bg-slate-800/80 text-white text-xs sm:text-sm font-extrabold tracking-widest shadow">
          DRAW
        </span>
      </div>
    );
  }
  return null;
}

export function MacroVictoryLine({
  line,
  winner
}: {
  line: number[] | null;
  winner: Player;
}) {
  if (!line || line.length !== 3) return null;
  const centerOf = (idx: number) => ({
    x: (idx % 3) * 100 + 50,
    y: Math.floor(idx / 3) * 100 + 50
  });
  const p1 = centerOf(line[0]);
  const p2 = centerOf(line[2]);
  const strokeColor = winner === "X" ? "#2563EB" : "#DC2626";

  return (
    <svg viewBox="0 0 300 300" className="pointer-events-none absolute inset-0 z-30 w-full h-full">
      <line
        x1={p1.x}
        y1={p1.y}
        x2={p2.x}
        y2={p2.y}
        stroke="#0F172A"
        strokeWidth="12"
        strokeLinecap="round"
        className="animate-win-line opacity-60"
      />
      <line
        x1={p1.x}
        y1={p1.y}
        x2={p2.x}
        y2={p2.y}
        stroke={strokeColor}
        strokeWidth="7"
        strokeLinecap="round"
        className="animate-win-line"
      />
    </svg>
  );
}
