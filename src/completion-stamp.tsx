import { useId } from "react";
import "./completion-stamp.css";

const INK = "#D13C1D";

// 5-pointed star centered at (0, 0), outer radius 1, inner radius 0.42
const STAR_PATH =
  "M 0 -1 L 0.247 -0.34 L 0.951 -0.309 L 0.4 -0.01 L 0.588 0.809 L 0 0.42 L -0.588 0.809 L -0.4 -0.01 L -0.951 -0.309 L -0.247 -0.34 Z";

// 3 stars on the left and 3 on the right along r = 75
const SIDE_STARS: Array<{ deg: number; r: number; size: number }> = [
  { deg: 165, r: 75, size: 5.4 },
  { deg: 180, r: 75, size: 6.4 },
  { deg: 195, r: 75, size: 5.4 },
  { deg: -15, r: 75, size: 5.4 },
  { deg: 0, r: 75, size: 6.4 },
  { deg: 15, r: 75, size: 5.4 },
];

// Deterministic grunge flecks & dry-ink chips punched out of the red ink
const GRUNGE_FLECKS: Array<[number, number, number, number, number]> = [
  // [cx, cy, rx, ry, rot]
  [24, 72, 2.2, 0.8, -32],
  [36, 48, 2.8, 0.9, 41],
  [54, 29, 2.4, 0.7, -18],
  [79, 17, 3.1, 0.8, 22],
  [112, 13, 2.5, 0.9, -40],
  [144, 18, 2.9, 0.8, 15],
  [171, 34, 2.4, 0.9, -28],
  [192, 58, 3.0, 0.8, 48],
  [203, 88, 2.5, 0.8, -14],
  [205, 118, 2.8, 0.9, 36],
  [197, 149, 2.6, 0.8, -22],
  [181, 174, 3.2, 0.9, 29],
  [156, 193, 2.7, 0.8, -35],
  [126, 204, 2.4, 0.8, 14],
  [92, 205, 3.1, 0.9, -24],
  [61, 194, 2.6, 0.8, 42],
  [38, 175, 2.9, 0.9, -18],
  [22, 148, 2.4, 0.8, 33],
  [14, 116, 2.7, 0.9, -27],
  [18, 86, 2.3, 0.7, 19],
  // Text band & inner rings flecks
  [64, 52, 2.1, 0.7, -25],
  [96, 36, 2.3, 0.7, 18],
  [132, 39, 2.2, 0.8, -33],
  [162, 58, 2.0, 0.7, 26],
  [178, 92, 1.9, 0.7, -15],
  [175, 134, 2.2, 0.8, 38],
  [153, 169, 2.3, 0.7, -29],
  [118, 184, 2.4, 0.8, 17],
  [82, 181, 2.1, 0.7, -21],
  [52, 160, 2.2, 0.8, 31],
  [37, 128, 2.0, 0.7, -12],
  [41, 88, 1.9, 0.7, 44],
  // Center thumbs-up & cuff dry-ink grain
  [92, 76, 1.8, 0.7, -28],
  [104, 92, 1.7, 0.6, 21],
  [80, 114, 1.9, 0.7, -36],
  [96, 134, 2.0, 0.7, 16],
  [132, 102, 2.3, 0.8, -22],
  [139, 118, 2.5, 0.8, 34],
  [145, 134, 2.1, 0.7, -19],
  [129, 128, 1.9, 0.7, 41],
  [106, 66, 1.6, 0.6, -15],
  [158, 108, 1.8, 0.6, 28],
  [62, 108, 1.8, 0.6, -30],
];

// Fine micro-specks for paper-grain dryness
const MICRO_SPECKS: Array<[number, number, number]> = [
  [28, 60, 1.1], [44, 38, 1.0], [67, 22, 1.2], [95, 14, 1.0], [128, 15, 1.1],
  [158, 26, 1.2], [183, 45, 1.0], [198, 72, 1.1], [206, 102, 1.0], [202, 134, 1.2],
  [190, 162, 1.1], [169, 184, 1.0], [141, 200, 1.2], [109, 207, 1.0], [76, 200, 1.1],
  [48, 185, 1.2], [29, 162, 1.0], [17, 132, 1.1], [15, 100, 1.0], [33, 108, 1.1],
  [56, 66, 1.0], [84, 42, 1.1], [116, 34, 1.0], [148, 46, 1.1], [171, 74, 1.0],
  [184, 112, 1.1], [166, 152, 1.0], [136, 178, 1.1], [98, 186, 1.0], [66, 172, 1.1],
  [44, 144, 1.0], [74, 96, 1.0], [88, 126, 1.1], [116, 144, 1.0], [136, 110, 1.1],
  [142, 124, 1.0], [126, 118, 1.1], [102, 82, 1.0], [110, 56, 1.0], [154, 122, 1.0],
];

export function CompletionStamp({ label = "Good Job" }: { label?: string }) {
  const rawId = useId();
  const safeId = rawId.replace(/[^a-zA-Z0-9_-]/g, "");
  const topArcId = `stamp-top-arc-${safeId}`;
  const bottomArcId = `stamp-bot-arc-${safeId}`;
  const grungeMaskId = `stamp-grunge-${safeId}`;
  const upperLabel = label.toUpperCase();

  return (
    <div className="codex-completion-stamp" aria-hidden="true">
      <svg
        className="codex-completion-stamp-svg"
        viewBox="0 0 220 220"
        width="162"
        height="162"
        fill="none"
      >
        <defs>
          {/* Top arc: clockwise 9 o'clock -> 12 o'clock -> 3 o'clock (r = 66) */}
          <path
            id={topArcId}
            d="M 44 110 A 66 66 0 1 1 176 110"
          />
          {/* Bottom arc: counter-clockwise 9 o'clock -> 6 o'clock -> 3 o'clock (r = 83.5) */}
          <path
            id={bottomArcId}
            d="M 26.5 110 A 83.5 83.5 0 1 0 193.5 110"
          />

          {/* Crisp distressed rubber-stamp grunge mask (sharp dry-ink scratches & flecks) */}
          <mask id={grungeMaskId}>
            <rect width="220" height="220" fill="white" />

            {/* Diagonal & radial hairline ink-skip scratches */}
            <g stroke="black" strokeLinecap="round" fill="none">
              <path d="M 10 82 L 42 64" strokeWidth="1.5" opacity="0.88" />
              <path d="M 18 142 L 56 124" strokeWidth="1.4" opacity="0.82" />
              <path d="M 48 18 L 76 46" strokeWidth="1.5" opacity="0.85" />
              <path d="M 122 8 L 136 42" strokeWidth="1.6" opacity="0.9" />
              <path d="M 164 22 L 194 44" strokeWidth="1.4" opacity="0.85" />
              <path d="M 184 78 L 214 68" strokeWidth="1.5" opacity="0.88" />
              <path d="M 178 136 L 210 150" strokeWidth="1.5" opacity="0.86" />
              <path d="M 142 182 L 166 208" strokeWidth="1.6" opacity="0.88" />
              <path d="M 74 176 L 56 208" strokeWidth="1.5" opacity="0.86" />
              <path d="M 24 168 L 52 156" strokeWidth="1.3" opacity="0.8" />
              {/* Shorter sharp cracks across letters and outer border */}
              <path d="M 88 12 L 92 26" strokeWidth="1.4" opacity="0.84" />
              <path d="M 152 15 L 146 31" strokeWidth="1.3" opacity="0.82" />
              <path d="M 200 104 L 185 109" strokeWidth="1.4" opacity="0.86" />
              <path d="M 110 194 L 114 212" strokeWidth="1.5" opacity="0.85" />
              <path d="M 14 106 L 31 112" strokeWidth="1.4" opacity="0.82" />
              <path d="M 66 154 L 82 146" strokeWidth="1.2" opacity="0.76" />
              <path d="M 126 106 L 154 96" strokeWidth="1.3" opacity="0.82" />
              <path d="M 130 132 L 152 122" strokeWidth="1.2" opacity="0.78" />
              <path d="M 84 82 L 106 72" strokeWidth="1.2" opacity="0.76" />
              <path d="M 158 164 L 176 154" strokeWidth="1.3" opacity="0.82" />
              <path d="M 32 54 L 46 66" strokeWidth="1.2" opacity="0.8" />
              <path d="M 188 118 L 204 128" strokeWidth="1.3" opacity="0.82" />
              <path d="M 94 196 L 104 182" strokeWidth="1.2" opacity="0.78" />
            </g>

            {/* Irregular dry-ink chips & paper-grain flecks */}
            <g fill="black" opacity="0.86">
              {GRUNGE_FLECKS.map(([cx, cy, rx, ry, rot], idx) => (
                <ellipse
                  key={`f-${idx}`}
                  cx={cx}
                  cy={cy}
                  rx={rx}
                  ry={ry}
                  transform={`rotate(${rot} ${cx} ${cy})`}
                />
              ))}
            </g>

            {/* Fine dry-ink speckles */}
            <g fill="black" opacity="0.72">
              {MICRO_SPECKS.map(([cx, cy, r], idx) => (
                <circle key={`s-${idx}`} cx={cx} cy={cy} r={r} />
              ))}
            </g>
          </mask>
        </defs>

        {/* Subtle warm paper backing inside the stamp so it reads crisply over the corner */}
        <circle cx="110" cy="110" r="102" fill="#fffdf9" fillOpacity="0.86" />

        <g mask={`url(#${grungeMaskId})`}>
          {/* Outer double ring: thick outer + crisp inner hairline */}
          <circle cx="110" cy="110" r="98" stroke={INK} strokeWidth="7.5" />
          <circle cx="110" cy="110" r="89.5" stroke={INK} strokeWidth="2.2" />

          {/* Inner double ring framing the thumbs-up */}
          <circle cx="110" cy="110" r="60" stroke={INK} strokeWidth="2.2" />
          <circle cx="110" cy="110" r="54.5" stroke={INK} strokeWidth="3.6" />

          {/* Curved bold condensed uppercase GOOD JOB along top & bottom arcs */}
          <text
            fill={INK}
            fontSize="23.5"
            fontWeight="900"
            letterSpacing="2"
            fontFamily='"Impact", "Arial Narrow", "Roboto Condensed", "Noto Sans", sans-serif'
          >
            <textPath href={`#${topArcId}`} startOffset="50%" textAnchor="middle">
              {upperLabel}
            </textPath>
          </text>

          <text
            fill={INK}
            fontSize="23.5"
            fontWeight="900"
            letterSpacing="2"
            fontFamily='"Impact", "Arial Narrow", "Roboto Condensed", "Noto Sans", sans-serif'
          >
            <textPath href={`#${bottomArcId}`} startOffset="50%" textAnchor="middle">
              {upperLabel}
            </textPath>
          </text>

          {/* 3 five-pointed stars on the left and 3 on the right */}
          {SIDE_STARS.map((star, idx) => {
            const rad = (star.deg * Math.PI) / 180;
            const x = 110 + star.r * Math.cos(rad);
            const y = 110 + star.r * Math.sin(rad);
            return (
              <path
                key={`star-${idx}`}
                d={STAR_PATH}
                fill={INK}
                transform={`translate(${x.toFixed(2)} ${y.toFixed(2)}) scale(${star.size})`}
              />
            );
          })}

          {/* Bold vintage thumbs-up hand + solid red cuff with white cuff button */}
          <g transform="translate(110 110)">
            {/* Outlined hand silhouette: tall thumb + 4 curled fingers + palm */}
            <path
              d={[
                "M 11 -4",
                "C 7 -11, 2 -24, -1 -33",
                "C -3 -39, -9 -39, -10 -32",
                "C -11 -24, -10 -15, -13 -11",
                "L -25 -11",
                "C -31 -11, -35 -7, -34 -2",
                "C -34 1, -31 3, -27 3",
                "C -32 4, -35 7, -34 12",
                "C -33 15, -30 17, -26 17",
                "C -30 18, -32 21, -31 25",
                "C -30 28, -27 30, -23 30",
                "C -26 31, -27 35, -25 38",
                "C -23 41, -18 41, -12 40",
                "C -4 39, 5 37, 13 33",
                "Z",
              ].join(" ")}
              stroke={INK}
              strokeWidth="4.4"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />

            {/* Finger crease lines inside the fist */}
            <path
              d="M -27 3 L -16 3 M -26 17 L -16 17 M -23 30 L -15 29"
              stroke={INK}
              strokeWidth="3.2"
              strokeLinecap="round"
            />

            {/* Solid red cuff on the right side */}
            <path
              d="M 16 -6 L 34 -10 C 37 -10.5, 39 -8.5, 39.5 -5 L 43 29 C 43.5 32.5, 41.5 35, 38 35.5 L 20 38 C 17 38.5, 15 36.5, 14.5 33.5 L 12 -1 C 11.8 -3.8, 13.5 -5.5, 16 -6 Z"
              fill={INK}
            />

            {/* White circular cuff button */}
            <circle cx="29" cy="28" r="3.4" fill="#fffdf9" />
          </g>
        </g>
      </svg>
    </div>
  );
}
