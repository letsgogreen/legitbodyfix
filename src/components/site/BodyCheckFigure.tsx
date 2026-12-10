// Simple line illustrations for the picture-choice questions in the body check.
// Drawn in-house so the survey needs no licensed images.

export type BodyCheckVisual =
  | "neck-aligned"
  | "neck-forward"
  | "neck-far-forward"
  | "arch-high"
  | "arch-medium"
  | "arch-low"
  | "heel-outer"
  | "heel-inner"
  | "heel-straight"
  | "knee-inward"
  | "knee-front"
  | "knee-tracking"
  | "pelvis-drop"
  | "pelvis-slight"
  | "pelvis-level";

const ink = "var(--ink, currentColor)";
const body = "var(--secondary)";
const accent = "var(--accent)";
const guide = "var(--muted-foreground)";

function Neck({
  head,
  shoulder,
  back,
}: {
  head: [number, number];
  shoulder: [number, number];
  back: string;
}) {
  const [hx, hy] = head;
  const [sx, sy] = shoulder;
  return (
    <svg viewBox="0 0 120 160" aria-hidden="true">
      <line
        x1="60"
        y1="8"
        x2="60"
        y2="154"
        stroke={guide}
        strokeWidth="1.5"
        strokeDasharray="4 4"
      />
      <path d={back} fill="none" stroke={body} strokeWidth="22" strokeLinecap="round" />
      <path d={back} fill="none" stroke={ink} strokeWidth="2.5" strokeLinecap="round" />
      <line
        x1={sx}
        y1={sy}
        x2={hx - 2}
        y2={hy + 12}
        stroke={ink}
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <circle cx={hx} cy={hy} r="17" fill={body} stroke={ink} strokeWidth="2.5" />
      <path
        d={`M${hx + 16} ${hy - 2}l7 5l-6 3`}
        fill="none"
        stroke={ink}
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <circle cx={hx - 2} cy={hy} r="4.5" fill={accent} stroke={ink} strokeWidth="2" />
      <circle cx={sx} cy={sy} r="4.5" fill={accent} stroke={ink} strokeWidth="2" />
    </svg>
  );
}

function Arch({ height }: { height: number }) {
  const foot = `M18 80 Q8 66 20 54 L58 46 Q98 40 126 62 L148 72 Q156 80 146 80 L112 80 Q78 ${80 - height * 2} 40 80 Z`;
  return (
    <svg viewBox="0 0 160 100" aria-hidden="true">
      <line x1="6" y1="80" x2="154" y2="80" stroke={guide} strokeWidth="2" />
      <path d={foot} fill={body} stroke={ink} strokeWidth="2.5" strokeLinejoin="round" />
      {height > 4 ? (
        <path
          d={`M44 80 Q78 ${80 - height * 2 + 6} 108 80 Z`}
          fill={accent}
          stroke="none"
          opacity="0.9"
        />
      ) : (
        <line
          x1="44"
          y1="79"
          x2="108"
          y2="79"
          stroke={accent}
          strokeWidth="5"
          strokeLinecap="round"
        />
      )}
    </svg>
  );
}

function Heel({ tilt }: { tilt: number }) {
  // Right leg seen from behind (outer side on the right). A positive tilt swings the
  // bottom of the heel inward, so the ankle leans outward over it.
  return (
    <svg viewBox="0 0 120 150" aria-hidden="true">
      <line
        x1="60"
        y1="6"
        x2="60"
        y2="140"
        stroke={guide}
        strokeWidth="1.5"
        strokeDasharray="4 4"
      />
      <line x1="14" y1="134" x2="106" y2="134" stroke={guide} strokeWidth="2" />
      <path d="M44 8 Q40 50 50 80 L70 80 Q80 50 76 8" fill={body} stroke={ink} strokeWidth="2.5" />
      <g transform={`rotate(${tilt} 60 84)`}>
        <rect
          x="44"
          y="80"
          width="32"
          height="52"
          rx="14"
          fill={body}
          stroke={ink}
          strokeWidth="2.5"
        />
        <line x1="60" y1="60" x2="60" y2="130" stroke={ink} strokeWidth="3" strokeLinecap="round" />
        <circle cx="60" cy="84" r="5" fill={accent} stroke={ink} strokeWidth="2" />
      </g>
    </svg>
  );
}

function KneesFront({ inward }: { inward: boolean }) {
  const lk: [number, number] = inward ? [60, 82] : [43, 82];
  const rk: [number, number] = inward ? [80, 82] : [97, 82];
  const leg = (hip: [number, number], knee: [number, number], foot: [number, number]) =>
    `M${hip[0]} ${hip[1]} L${knee[0]} ${knee[1]} L${foot[0]} ${foot[1]}`;
  const legs = [leg([50, 34], lk, [42, 132]), leg([90, 34], rk, [98, 132])];
  return (
    <svg viewBox="0 0 140 150" aria-hidden="true">
      <line x1="8" y1="138" x2="132" y2="138" stroke={guide} strokeWidth="2" />
      <line
        x1="46"
        y1="34"
        x2="40"
        y2="134"
        stroke={guide}
        strokeWidth="1.5"
        strokeDasharray="4 4"
      />
      <line
        x1="94"
        y1="34"
        x2="100"
        y2="134"
        stroke={guide}
        strokeWidth="1.5"
        strokeDasharray="4 4"
      />
      <path
        d="M44 34 Q70 20 96 34"
        fill="none"
        stroke={ink}
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      {legs.map((d) => (
        <g key={d}>
          <path
            d={d}
            fill="none"
            stroke={body}
            strokeWidth="16"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d={d}
            fill="none"
            stroke={ink}
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
      ))}
      <line x1="30" y1="134" x2="52" y2="134" stroke={ink} strokeWidth="4" strokeLinecap="round" />
      <line x1="88" y1="134" x2="110" y2="134" stroke={ink} strokeWidth="4" strokeLinecap="round" />
      <circle cx={lk[0]} cy={lk[1]} r="6" fill={accent} stroke={ink} strokeWidth="2" />
      <circle cx={rk[0]} cy={rk[1]} r="6" fill={accent} stroke={ink} strokeWidth="2" />
    </svg>
  );
}

function KneeSide() {
  const d = "M36 66 L96 86 L56 130";
  return (
    <svg viewBox="0 0 140 150" aria-hidden="true">
      <line x1="8" y1="138" x2="132" y2="138" stroke={guide} strokeWidth="2" />
      <line
        x1="86"
        y1="40"
        x2="86"
        y2="138"
        stroke={guide}
        strokeWidth="1.5"
        strokeDasharray="4 4"
      />
      <path d="M36 66 L44 16" fill="none" stroke={ink} strokeWidth="2.5" strokeLinecap="round" />
      <path
        d={d}
        fill="none"
        stroke={body}
        strokeWidth="16"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d={d}
        fill="none"
        stroke={ink}
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <line x1="50" y1="134" x2="86" y2="134" stroke={ink} strokeWidth="4" strokeLinecap="round" />
      <circle cx="104" cy="88" r="7" fill={accent} stroke={ink} strokeWidth="2" />
    </svg>
  );
}

function Pelvis({ drop }: { drop: number }) {
  const left: [number, number] = [52, 64];
  const right: [number, number] = [100, 64 + drop];
  return (
    <svg viewBox="0 0 150 150" aria-hidden="true">
      <line x1="8" y1="140" x2="142" y2="140" stroke={guide} strokeWidth="2" />
      <line
        x1="36"
        y1="64"
        x2="118"
        y2="64"
        stroke={guide}
        strokeWidth="1.5"
        strokeDasharray="4 4"
      />
      <path d="M76 64 L76 18" stroke={ink} strokeWidth="2.5" strokeLinecap="round" />
      <circle cx="76" cy="12" r="9" fill={body} stroke={ink} strokeWidth="2.5" />
      <path
        d={`M${left[0]} ${left[1]} L52 102 L52 136`}
        fill="none"
        stroke={body}
        strokeWidth="16"
        strokeLinecap="round"
      />
      <path
        d={`M${left[0]} ${left[1]} L52 102 L52 136`}
        fill="none"
        stroke={ink}
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <path
        d={`M${right[0]} ${right[1]} L106 ${right[1] + 34} L96 ${right[1] + 52}`}
        fill="none"
        stroke={body}
        strokeWidth="16"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d={`M${right[0]} ${right[1]} L106 ${right[1] + 34} L96 ${right[1] + 52}`}
        fill="none"
        stroke={ink}
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <line
        x1={left[0]}
        y1={left[1]}
        x2={right[0]}
        y2={right[1]}
        stroke={ink}
        strokeWidth="9"
        strokeLinecap="round"
      />
      <line
        x1={left[0]}
        y1={left[1]}
        x2={right[0]}
        y2={right[1]}
        stroke={accent}
        strokeWidth="5"
        strokeLinecap="round"
      />
      <line x1="40" y1="138" x2="64" y2="138" stroke={ink} strokeWidth="4" strokeLinecap="round" />
    </svg>
  );
}

export function BodyCheckFigure({ visual }: { visual: BodyCheckVisual }) {
  switch (visual) {
    case "neck-aligned":
      return <Neck head={[62, 46]} shoulder={[60, 88]} back="M60 152 Q56 120 60 88" />;
    case "neck-forward":
      return <Neck head={[80, 54]} shoulder={[64, 90]} back="M60 152 Q50 122 64 90" />;
    case "neck-far-forward":
      return <Neck head={[94, 66]} shoulder={[72, 94]} back="M58 152 Q38 112 72 94" />;
    case "arch-high":
      return <Arch height={18} />;
    case "arch-medium":
      return <Arch height={9} />;
    case "arch-low":
      return <Arch height={2} />;
    case "heel-outer":
      return <Heel tilt={12} />;
    case "heel-inner":
      return <Heel tilt={-12} />;
    case "heel-straight":
      return <Heel tilt={0} />;
    case "knee-inward":
      return <KneesFront inward />;
    case "knee-tracking":
      return <KneesFront inward={false} />;
    case "knee-front":
      return <KneeSide />;
    case "pelvis-drop":
      return <Pelvis drop={16} />;
    case "pelvis-slight":
      return <Pelvis drop={7} />;
    case "pelvis-level":
      return <Pelvis drop={0} />;
  }
}
