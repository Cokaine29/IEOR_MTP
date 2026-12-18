/* =====================================================================
   Quay crane (ship-to-shore crane) drawn in plan view, in metres.
   Used by TerminalMap. Seaside is up (smaller y), land side is down.

   What is drawn, from the ground up:
     shadow, wheel bogies on the rails, lower sill beams, portal side frames,
     upper beams, legs, the twin girders (boom over the ship, girder and
     backreach over the land), the trapezoidal frame with fore- and backstays,
     the machinery house on the backreach, then the trolley, operator cab,
     spreader and container.

   Over the AGV handover lanes the structure is drawn see-through, so the
   AGVs underneath stay visible. The trolley, container and the red
   "waiting" halo are never faded.

   Performance: no SVG filters or masks. Both make the browser redraw the
   crane off-screen on every animation frame. The see-through band is done
   with per-element opacity instead, and the steel structure is a memoised
   component, so React does not rebuild it while the trolley moves.
   ===================================================================== */

import { memo } from 'react';

export type CraneState = 'working' | 'waiting' | 'finished';

const PAINT = {
  main: '#2f6db3',
  dark: '#1d4a80',
  light: '#5b93cf',
  house: '#dfe6ed',
  houseRoof: '#c9d3dc',
  trolley: '#4a535d',
  trolleyTop: '#6c7782',
  stay: '#3a4048',
};

const SEE = 0.54;         // opacity of the structure over the AGV handover lanes
const LEG_X = 9;          // half the leg spacing along the quay (m)
const GIRDER_GAP = 3.6;   // half the distance between the two girder centre lines (m)
const GIRDER_W = 1.8;     // width of one girder (m)

type Geo = {
  railSea: number; railLand: number; yTip: number; yBack: number;
  laneY0: number; laneY1: number; fine: boolean;
};

/* the steel structure: drawn once, re-rendered only if the geometry changes */
const CraneStructure = memo(function CraneStructure({ railSea, railLand, yTip, yBack, laneY0, laneY1, fine }: Geo) {
  const P = PAINT;
  const rs = railSea, rl = railLand;
  const legs: [number, number][] = [[-LEG_X, rs], [LEG_X, rs], [-LEG_X, rl], [LEG_X, rl]];
  const hinge = rs - 7.5;
  const apexY = rs + 10;
  const houseY = yBack - 9.5;
  const inLanes = (y: number) => y >= laneY0 && y <= laneY1;
  const op = (y: number) => (inLanes(y) ? SEE : 1);

  // a girder-long strip split at the lanes: full strength before, see-through over them
  const strip = (x: number, w: number, y0: number, y1: number, fill: string, k: string, base = 1) => {
    const cut = Math.max(y0, Math.min(y1, laneY0));
    return (
      <g key={k}>
        {cut > y0 && <rect x={x} y={y0} width={w} height={cut - y0} fill={fill} opacity={base} />}
        {y1 > cut && <rect x={x} y={cut} width={w} height={y1 - cut} fill={fill} opacity={base * SEE} />}
      </g>
    );
  };
  // a straight line split where it enters the lanes
  const seg = (x1: number, y1: number, x2: number, y2: number, stroke: string, w: number, k: string, base = 1, dash?: string) => {
    if ((y1 - laneY0) * (y2 - laneY0) >= 0) {
      return <line key={k} x1={x1} y1={y1} x2={x2} y2={y2} stroke={stroke} strokeWidth={w} opacity={base * op((y1 + y2) / 2)} strokeDasharray={dash} />;
    }
    const f = (laneY0 - y1) / (y2 - y1), xm = x1 + f * (x2 - x1);
    return (
      <g key={k} stroke={stroke} strokeWidth={w} strokeDasharray={dash}>
        <line x1={x1} y1={y1} x2={xm} y2={laneY0} opacity={base * op(y1)} />
        <line x1={xm} y1={laneY0} x2={x2} y2={y2} opacity={base * op(y2)} />
      </g>
    );
  };

  const ties: number[] = [];
  for (let y = yTip + 6; y < yBack - 2; y += 7) ties.push(y);

  return (
    <>
      {/* shadow: sun from the upper left, so it falls down and to the right (flat, no blur filter) */}
      <g transform="translate(2.2 2.6)">
        <rect x={-LEG_X - 1.5} y={rs - 1.5} width={2 * LEG_X + 3} height={rl - rs + 3} fill="#000" opacity={0.1} />
        {strip(-GIRDER_GAP - GIRDER_W / 2, GIRDER_W, yTip, yBack, '#000', 'sh1', 0.14)}
        {strip(GIRDER_GAP - GIRDER_W / 2, GIRDER_W, yTip, yBack, '#000', 'sh2', 0.14)}
      </g>

      {/* wheel bogies on the rails (travelling mechanism) */}
      {legs.map(([lx, ly], k) => (
        <g key={`bg${k}`}>
          <rect x={lx - 3.2} y={ly - 0.9} width={6.4} height={1.8} rx={0.4} fill={P.dark} />
          {fine && [-2, -1, 0, 1, 2].map((w) => <circle key={w} cx={lx + w * 1.3} cy={ly} r={0.42} fill="#2b2f33" />)}
        </g>
      ))}

      {/* lower sill beams along the quay */}
      <rect x={-LEG_X} y={rs - 0.7} width={2 * LEG_X} height={1.4} fill={P.dark} />
      <rect x={-LEG_X} y={rl - 0.7} width={2 * LEG_X} height={1.4} fill={P.dark} />

      {/* portal side frames across the quay */}
      {[-LEG_X, LEG_X].map((lx) => (
        <g key={`pf${lx}`}>
          <rect x={lx - 0.8} y={rs} width={1.6} height={rl - rs} fill={P.main} />
          <rect x={lx - 0.8} y={rs} width={0.45} height={rl - rs} fill={P.light} opacity={0.7} />
          {fine && <line x1={lx} y1={rs + 1.5} x2={lx} y2={rl - 1.5} stroke={P.dark} strokeWidth={0.25} strokeDasharray="2.5 1.2" />}
        </g>
      ))}

      {/* upper diagonal braces, seen as an X */}
      {fine && (
        <>
          <line x1={-LEG_X + 0.8} y1={rs + 2} x2={LEG_X - 0.8} y2={rl - 2} stroke={P.dark} strokeWidth={0.45} opacity={0.55} />
          <line x1={LEG_X - 0.8} y1={rs + 2} x2={-LEG_X + 0.8} y2={rl - 2} stroke={P.dark} strokeWidth={0.45} opacity={0.55} />
        </>
      )}

      {/* upper seaside and landside beams */}
      <rect x={-LEG_X - 0.8} y={rs + 0.8} width={2 * LEG_X + 1.6} height={1.6} fill={P.main} />
      <rect x={-LEG_X - 0.8} y={rl - 2.4} width={2 * LEG_X + 1.6} height={1.6} fill={P.main} />

      {/* legs */}
      {legs.map(([lx, ly], k) => (
        <g key={`lg${k}`}>
          <rect x={lx - 1.3} y={ly - 1.3} width={2.6} height={2.6} fill={P.dark} />
          <rect x={lx - 1.3} y={ly - 1.3} width={2.6} height={1.1} fill={P.light} opacity={0.6} />
        </g>
      ))}

      {/* twin girders: boom over the ship, girder and backreach over the land */}
      {[-1, 1].map((sd) => {
        const gx = sd * GIRDER_GAP - GIRDER_W / 2;
        const wx = sd * (GIRDER_GAP + GIRDER_W / 2 + 0.45);
        return (
          <g key={`gd${sd}`}>
            <rect x={gx} y={yTip} width={GIRDER_W} height={hinge - yTip} fill={P.main} />
            {strip(gx, GIRDER_W, hinge + 0.4, yBack, P.main, 'g')}
            {strip(gx + (sd > 0 ? 0 : GIRDER_W * 0.55), GIRDER_W * 0.45, yTip, yBack, P.light, 'hl', 0.45)}
            {fine && seg(wx, yTip + 1, wx, yBack - 1, P.dark, 0.18, 'wk', 1, '0.8 0.6')}
          </g>
        );
      })}
      <rect x={-GIRDER_GAP - GIRDER_W / 2} y={yTip} width={2 * GIRDER_GAP + GIRDER_W} height={1.4} fill={P.dark} />
      <rect x={-GIRDER_GAP - GIRDER_W / 2} y={yBack - 1.4} width={2 * GIRDER_GAP + GIRDER_W} height={1.4} fill={P.dark} opacity={op(yBack - 0.7)} />
      {fine && ties.map((y) => (
        <line key={`t${y}`} x1={-GIRDER_GAP + GIRDER_W / 2} y1={y} x2={GIRDER_GAP - GIRDER_W / 2} y2={y} stroke={P.dark} strokeWidth={0.35} opacity={0.6 * op(y)} />
      ))}
      {fine && (
        <>
          <circle cx={-GIRDER_GAP} cy={hinge + 0.2} r={0.55} fill={P.dark} />
          <circle cx={GIRDER_GAP} cy={hinge + 0.2} r={0.55} fill={P.dark} />
          <circle cx={-GIRDER_GAP} cy={yTip + 0.7} r={0.45} fill="#e53935" />
          <circle cx={GIRDER_GAP} cy={yTip + 0.7} r={0.45} fill="#e53935" />
        </>
      )}

      {/* forestays to the boom and backstays to the backreach */}
      {fine && [-1, 1].map((sd) => {
        const sx = sd * (GIRDER_GAP + GIRDER_W / 2 + 1.1);
        return (
          <g key={`st${sd}`}>
            {seg(sd * 4.2, apexY, sx, yTip + 10, P.stay, 0.3, 'f1')}
            {seg(sd * 4.2, apexY, sx * 0.85, (yTip + hinge) / 2, P.stay, 0.3, 'f2')}
            {seg(sd * 4.2, apexY, sx * 0.9, yBack - 6, P.stay, 0.3, 'b1')}
          </g>
        );
      })}

      {/* trapezoidal frame with its braces down to the portal */}
      {fine && (
        <g stroke={P.main} strokeWidth={0.9}>
          <line x1={-5} y1={apexY + 2.2} x2={-LEG_X + 0.8} y2={rl - 2.4} />
          <line x1={5} y1={apexY + 2.2} x2={LEG_X - 0.8} y2={rl - 2.4} />
          <line x1={-5} y1={apexY - 2.2} x2={-LEG_X + 0.8} y2={rs + 2.4} />
          <line x1={5} y1={apexY - 2.2} x2={LEG_X - 0.8} y2={rs + 2.4} />
        </g>
      )}
      <rect x={-5.4} y={apexY - 2.2} width={10.8} height={4.4} rx={0.5} fill={P.main} stroke={P.dark} strokeWidth={0.35} />
      <rect x={-5.4} y={apexY - 2.2} width={10.8} height={1.4} rx={0.5} fill={P.light} opacity={0.55} />

      {/* machinery house at the very end of the backreach, beyond the trolley's travel */}
      <g opacity={op(houseY + 4.5)}>
        <rect x={-6.5} y={houseY} width={13} height={9} rx={0.6} fill={P.house} stroke={P.dark} strokeWidth={0.4} />
        <rect x={-6.5} y={houseY} width={13} height={3} rx={0.6} fill={P.houseRoof} />
        {fine && (
          <>
            {[1, 2, 3].map((k) => (
              <line key={`hr${k}`} x1={-6.5} y1={houseY + k * 2.2} x2={6.5} y2={houseY + k * 2.2} stroke={P.dark} strokeWidth={0.12} opacity={0.5} />
            ))}
            {[-4, 4].map((cx) => (
              <g key={`fan${cx}`}>
                <rect x={cx - 1.2} y={houseY + 4.6} width={2.4} height={2.4} fill="#b8c2cc" stroke="#7d8893" strokeWidth={0.2} />
                <circle cx={cx} cy={houseY + 5.8} r={0.8} fill="none" stroke="#7d8893" strokeWidth={0.2} />
              </g>
            ))}
          </>
        )}
      </g>
    </>
  );
});

export function QuayCrane({
  x, railSea, railLand, yTip, yBack, laneY0, laneY1, trolleyY, carrying, state, fine = true,
}: {
  uid?: string;             // kept for callers; no longer needed (no masks or filters)
  x: number;                // crane centre along the quay (m)
  railSea: number;          // seaside rail (m)
  railLand: number;         // landside rail (m)
  yTip: number;             // boom tip over the ship (m)
  yBack: number;            // end of the backreach (m)
  laneY0: number;           // AGV handover lanes, seaside edge (m)
  laneY1: number;           // AGV handover lanes, land-side edge (m)
  trolleyY: number;         // trolley position (m)
  carrying: boolean;        // container under the spreader
  state: CraneState;
  fine?: boolean;           // draw the small details (stays, walkways, wheels)
}) {
  const P = PAINT;
  const rs = railSea, rl = railLand;
  const houseY = yBack - 9.5;
  const finished = state === 'finished';

  return (
    <g transform={`translate(${x} 0)`} pointerEvents="none" opacity={finished ? 0.7 : undefined}>
      <CraneStructure railSea={rs} railLand={rl} yTip={yTip} yBack={yBack} laneY0={laneY0} laneY1={laneY1} fine={fine} />

      {/* status: red halo on the portal while waiting, light on the machinery house */}
      {state === 'waiting' && (
        <rect x={-LEG_X - 3} y={rs - 3} width={2 * LEG_X + 6} height={rl - rs + 6} rx={2.5}
          fill="#e53935" fillOpacity={0.08} stroke="#e53935" strokeWidth={fine ? 0.6 : 1.0} strokeDasharray={fine ? '1.6 1' : '2.4 1.4'} />
      )}
      <circle cx={0} cy={houseY + 1.6} r={fine ? 1.1 : 1.8} stroke="#fff" strokeWidth={fine ? 0.3 : 0.5}
        fill={finished ? '#a1a1aa' : state === 'waiting' ? '#e53935' : '#2ea043'} />

      {/* trolley, spreader, container and operator cab: never faded */}
      <g transform={`translate(0 ${trolleyY})`}>
        {carrying && (
          <>
            <rect x={-6.1} y={-1.22} width={12.2} height={2.44} fill="#d35400" stroke="#8e3a00" strokeWidth={0.25} />
            {fine && <path d="M-5.25 -1.1V1.1M-4.2 -1.1V1.1M-3.15 -1.1V1.1M-2.1 -1.1V1.1M-1.05 -1.1V1.1M0 -1.1V1.1M1.05 -1.1V1.1M2.1 -1.1V1.1M3.15 -1.1V1.1M4.2 -1.1V1.1M5.25 -1.1V1.1"
              stroke="#8e3a00" strokeWidth={0.1} opacity={0.6} />}
          </>
        )}
        {fine && <rect x={-6.3} y={-1.45} width={12.6} height={2.9} fill="none" stroke="#f2b705" strokeWidth={0.25} />}
        <rect x={-GIRDER_GAP - GIRDER_W / 2 - 0.3} y={-2.6} width={2 * GIRDER_GAP + GIRDER_W + 0.6} height={5.2} rx={0.4}
          fill={P.trolley} stroke="#2b3138" strokeWidth={0.4} />
        <rect x={-GIRDER_GAP - GIRDER_W / 2 - 0.3} y={-2.6} width={2 * GIRDER_GAP + GIRDER_W + 0.6} height={1.3} rx={0.4} fill={P.trolleyTop} />
        {fine && <path d={`M${-GIRDER_GAP - 0.5} -2.15h1v0.7h-1zM${GIRDER_GAP - 0.5} -2.15h1v0.7h-1zM${-GIRDER_GAP - 0.5} 1.45h1v0.7h-1zM${GIRDER_GAP - 0.5} 1.45h1v0.7h-1z`} fill="#2b2f33" />}
        <rect x={-GIRDER_GAP - GIRDER_W / 2 - 2.9} y={-3.4} width={2.6} height={2.8} rx={0.3} fill={P.house} stroke={P.dark} strokeWidth={0.3} />
        {fine && <rect x={-GIRDER_GAP - GIRDER_W / 2 - 2.7} y={-3.4} width={2.2} height={0.8} fill="#7fb3d5" />}
      </g>
    </g>
  );
}
