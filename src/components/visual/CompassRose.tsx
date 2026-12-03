/**
 * The One Way compass motif as a precision-drafting SVG: bearing ring,
 * degree ticks and an eight-point star, drawn with 1px strokes and
 * square linecaps only (never a filled clip-art compass). Recovered
 * from the pre-V3 component (deleted in the Selah redesign) for V4.
 *
 * Colour: the ring + ticks take `currentColor` (callers set it via
 * CSS `color` — deep teal on light surfaces, gold on dark ones); the
 * star/needle takes the `needle` colour (gold by default, per the V4
 * gold ledger: gold needle, ring deep teal on light / gold on dark).
 */

const CENTER = 100;

function polar(deg: number, r: number): [number, number] {
  const rad = (deg * Math.PI) / 180;
  return [CENTER + r * Math.sin(rad), CENTER - r * Math.cos(rad)];
}

function fmt(n: number): string {
  return String(Math.round(n * 10) / 10);
}

/** One star point: a slim kite from the centre to `tip` radius. */
function kite(deg: number, tip: number, base: number, halfWidth: number): string {
  const [tx, ty] = polar(deg, tip);
  const [cx, cy] = polar(deg, base);
  const rad = (deg * Math.PI) / 180;
  const px = Math.cos(rad);
  const py = Math.sin(rad);
  const b1: [number, number] = [cx + halfWidth * px, cy + halfWidth * py];
  const b2: [number, number] = [cx - halfWidth * px, cy - halfWidth * py];
  const [ex, ey] = polar(deg + 180, 7);
  return `${fmt(tx)},${fmt(ty)} ${fmt(b1[0])},${fmt(b1[1])} ${fmt(ex)},${fmt(ey)} ${fmt(b2[0])},${fmt(b2[1])}`;
}

interface CompassRoseProps {
  size?: number;
  className?: string;
  opacity?: number;
  /** Stroke colour for the star/needle; defaults to currentColor. */
  needle?: string;
  /** Stroke width in viewBox units (1 = the hairline drafting look). */
  strokeWidth?: number;
}

export default function CompassRose({
  size = 320,
  className = "",
  opacity,
  needle,
  strokeWidth = 1,
}: CompassRoseProps) {
  const ticks = Array.from({ length: 24 }, (_, i) => i * 15);
  const cardinals = [0, 90, 180, 270];
  const ordinals = [45, 135, 225, 315];
  const needleStroke = needle ?? "currentColor";

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 200 200"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="square"
      vectorEffect="non-scaling-stroke"
      aria-hidden="true"
      focusable="false"
      className={className}
      style={opacity !== undefined ? { opacity } : undefined}
    >
      <circle cx={CENTER} cy={CENTER} r={97} />
      <circle cx={CENTER} cy={CENTER} r={80} />
      {ticks.map((deg) => {
        const [x1, y1] = polar(deg, deg % 90 === 0 ? 84 : 90);
        const [x2, y2] = polar(deg, 97);
        return (
          <line
            key={deg}
            x1={fmt(x1)}
            y1={fmt(y1)}
            x2={fmt(x2)}
            y2={fmt(y2)}
          />
        );
      })}
      <g stroke={needleStroke}>
        {ordinals.map((deg) => (
          <polygon key={deg} points={kite(deg, 52, 13, 4.5)} />
        ))}
        {cardinals.map((deg) => (
          <polygon key={deg} points={kite(deg, 74, 15, 5.5)} />
        ))}
      </g>
      <circle cx={CENTER} cy={CENTER} r={4} stroke={needleStroke} />
    </svg>
  );
}
