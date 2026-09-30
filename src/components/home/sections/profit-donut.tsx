import {
  BuildingIcon,
  CoinsIcon,
  GearIcon,
  MoneyBagIcon,
  PeopleIcon,
  PhoneIcon,
  WheatIcon,
} from "@/components/home/icons";
import { profitStructure as data } from "@/lib/home-content";

/**
 * The cost split from 44-수정후-.png, drawn rather than exported: an SVG ring
 * stays crisp at any density and each wedge carries its own label, so the
 * chart never depends on colour alone to be read.
 */

const segmentIcons = {
  wheat: WheatIcon,
  building: BuildingIcon,
  phone: PhoneIcon,
  people: PeopleIcon,
  gear: GearIcon,
  coins: CoinsIcon,
} as const;

const SIZE = 400;
const CENTER = SIZE / 2;
const OUTER = 196;
const INNER = 92;
const GAP_DEG = 0.9;

const INK = "#2a0a06";
const RED = "#b4170a";
const YELLOW = "#fdd816";
const WHITE = "#FFFFFF";

/**
 * The profit wedge is the figure the whole section argues for, so it is set
 * as a sticker: brand red, a yellow-and-ink border, a stepped yellow figure
 * and a "최대" tag. It lifts slightly out of the ring and spills past the
 * viewBox, hence the overflow-visible svg; every other wedge is untouched.
 */
const FOCUS_KEY = "profit";
const FOCUS_SHIFT = 6;
const FOCUS_OUTER = OUTER + 8;
const FOCUS_SHADOW_ID = "profit-focus-shadow";

/**
 * Rounded on purpose: Node and the browser disagree on the last bit of these
 * trig results, which React reports as a hydration mismatch on every wedge.
 * Three decimals is far below a rendered pixel and makes both sides identical.
 */
const round = (value: number) => Math.round(value * 1000) / 1000;

const polar = (radius: number, deg: number) => {
  const rad = ((deg - 90) * Math.PI) / 180;
  return [round(CENTER + radius * Math.cos(rad)), round(CENTER + radius * Math.sin(rad))] as const;
};

function wedgePath(startDeg: number, endDeg: number, outer = OUTER) {
  const s = startDeg + GAP_DEG;
  const e = endDeg - GAP_DEG;
  const large = e - s > 180 ? 1 : 0;
  const [ox1, oy1] = polar(outer, s);
  const [ox2, oy2] = polar(outer, e);
  const [ix2, iy2] = polar(INNER, e);
  const [ix1, iy1] = polar(INNER, s);

  return [
    `M ${ox1} ${oy1}`,
    `A ${outer} ${outer} 0 ${large} 1 ${ox2} ${oy2}`,
    `L ${ix2} ${iy2}`,
    `A ${INNER} ${INNER} 0 ${large} 0 ${ix1} ${iy1}`,
    "Z",
  ].join(" ");
}

type Wedge = {
  segment: (typeof data.segments)[number];
  start: number;
  end: number;
  mid: number;
};

function FocusWedge({ wedge: { segment, start, end, mid } }: { wedge: Wedge }) {
  const Icon = segmentIcons[segment.icon];
  const d = wedgePath(start, end, FOCUS_OUTER);
  const [sx, sy] = polar(FOCUS_SHIFT, mid);
  const [lx, ly] = polar((FOCUS_OUTER + INNER) / 2, mid);
  const tagDeg = end - 13;
  const [tx, ty] = polar(FOCUS_OUTER + 2, tagDeg);
  const figure = {
    textAnchor: "middle" as const,
    fontSize: 48,
    fontWeight: 900,
    letterSpacing: "-0.03em",
    stroke: INK,
    strokeWidth: 8,
    strokeLinejoin: "round" as const,
    paintOrder: "stroke",
  };

  return (
    <g transform={`translate(${round(sx - CENTER)} ${round(sy - CENTER)})`}>
      <defs>
        <filter id={FOCUS_SHADOW_ID} x="-40%" y="-40%" width="180%" height="180%">
          <feDropShadow dx="0" dy="6" stdDeviation="5" floodColor={INK} floodOpacity="0.4" />
        </filter>
      </defs>

      {/* Two strokes under the fill: the fill hides their inner halves, leaving a yellow band ringed in ink. */}
      <g filter={`url(#${FOCUS_SHADOW_ID})`}>
        <path d={d} fill="none" stroke={INK} strokeWidth={18} strokeLinejoin="round" />
        <path d={d} fill="none" stroke={YELLOW} strokeWidth={10} strokeLinejoin="round" />
        <path d={d} fill={RED} />
      </g>

      <g transform={`translate(${lx} ${ly})`} color={WHITE}>
        <Icon x={-14} y={-62} width={28} height={28} />
        <text textAnchor="middle" y={-14} fill={WHITE} fontSize="19" fontWeight="800" letterSpacing="-0.04em">
          {segment.label}
        </text>
        <text {...figure} x={3} y={36} fill={INK}>
          {segment.range}
        </text>
        <text {...figure} y={32} fill={YELLOW}>
          {segment.range}
        </text>
      </g>

      <g transform={`translate(${tx} ${ty}) rotate(${round(tagDeg - 360 - 8)})`}>
        <rect x={-32} y={-17} width={64} height={34} rx={17} fill={YELLOW} stroke={INK} strokeWidth={4} />
        <text textAnchor="middle" y={7} fill={INK} fontSize="19" fontWeight="900" letterSpacing="-0.02em">
          최대
        </text>
      </g>
    </g>
  );
}

export function ProfitDonut() {
  const total = data.segments.reduce((sum, segment) => sum + segment.share, 0);

  // Cumulative offsets computed up front so nothing mutates during render.
  const wedges: Wedge[] = data.segments.map((segment, index) => {
    const preceding = data.segments
      .slice(0, index)
      .reduce((sum, item) => sum + item.share, 0);
    const start = (preceding / total) * 360;
    const end = ((preceding + segment.share) / total) * 360;
    return { segment, start, end, mid: (start + end) / 2 };
  });

  const focus = wedges.find(({ segment }) => segment.key === FOCUS_KEY);

  return (
    <svg
      viewBox={`0 0 ${SIZE} ${SIZE}`}
      role="img"
      aria-label={`월 평균 매출 ${data.center.value}${data.center.unit} 기준 비용 구성: ${data.segments
        .map((segment) => `${segment.label} ${segment.range}`)
        .join(", ")}`}
      className="h-auto w-full overflow-visible"
    >
      {wedges.map(({ segment, start, end, mid }) => {
        if (segment === focus?.segment) return null;
        const Icon = segmentIcons[segment.icon];
        const [lx, ly] = polar((OUTER + INNER) / 2, mid);
        const light = segment.fill === "#FCBF43" || segment.fill === "#F7AE30";
        const ink = light ? INK : WHITE;

        return (
          <g key={segment.key}>
            <path d={wedgePath(start, end)} fill={segment.fill} />
            <g transform={`translate(${lx} ${ly})`} color={ink}>
              <Icon x={-14} y={-48} width={28} height={28} />
              <text
                textAnchor="middle"
                y={-2}
                fill={ink}
                fontSize="19"
                fontWeight="800"
                letterSpacing="-0.04em"
              >
                {segment.label}
              </text>
              <text
                textAnchor="middle"
                y={22}
                fill={ink}
                fontSize="22"
                fontWeight="900"
                letterSpacing="-0.03em"
              >
                {segment.range}
              </text>
            </g>
          </g>
        );
      })}

      <circle cx={CENTER} cy={CENTER} r={INNER - 4} fill={WHITE} />
      <MoneyBagIcon x={CENTER - 17} y={CENTER - 64} width={34} height={34} className="text-red-hero" />
      <text
        x={CENTER}
        y={CENTER - 6}
        textAnchor="middle"
        fill={INK}
        fontSize="17"
        fontWeight="700"
        letterSpacing="-0.03em"
      >
        {data.center.label}
      </text>
      <text x={CENTER} y={CENTER + 26} textAnchor="middle" fill={INK} letterSpacing="-0.04em">
        <tspan fontSize="32" fontWeight="900">
          {data.center.value}
        </tspan>
        <tspan fontSize="18" fontWeight="800">
          {data.center.unit}
        </tspan>
      </text>
      <text
        x={CENTER}
        y={CENTER + 48}
        textAnchor="middle"
        fill={INK}
        opacity="0.55"
        fontSize="12"
        fontWeight="600"
      >
        {data.center.note}
      </text>

      {/* Painted after the centre disc so its border, shadow and tag sit on top of everything. */}
      {focus ? <FocusWedge wedge={focus} /> : null}
    </svg>
  );
}
