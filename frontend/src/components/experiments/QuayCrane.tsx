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
   ===================================================================== */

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

const LANE_SEE_THROUGH = '#8a8a8a';   // mask grey: the structure keeps about 54% opacity over the lanes

const LEG_X = 9;          // half the leg spacing along the quay (m)
const GIRDER_GAP = 3.6;   // half the distance between the two girder centre lines (m)
const GIRDER_W = 1.8;     // width of one girder (m)

export function QuayCrane({
  uid, x, railSea, railLand, yTip, yBack, laneY0, laneY1, trolleyY, carrying, state, fine = true,
}: {
  uid: string;              // unique per crane and per map (used for the mask id)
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
  const legs: [number, number][] = [[-LEG_X, rs], [LEG_X, rs], [-LEG_X, rl], [LEG_X, rl]];
  const hinge = rs - 7.5;                       // boom hinge, just seaside of the seaside rail
  const apexY = rs + 10;                        // trapezoidal frame, above the portal
  const houseY = yBack - 9.5;                   // machinery house at the very end of the backreach, beyond the trolley's travel
  const maskId = `${uid}-lanes`;
  const blurId = `${uid}-blur`;
  const finished = state === 'finished';

  const ties: number[] = [];
  for (let y = yTip + 6; y < yBack - 2; y += 7) ties.push(y);

  return (
    <g transform={`translate(${x} 0)`} pointerEvents="none" opacity={finished ? 0.7 : 1}>
      <defs>
        <mask id={maskId} maskUnits="userSpaceOnUse" x={-60} y={yTip - 10} width={120} height={yBack - yTip + 20}>
          <rect x={-60} y={yTip - 10} width={120} height={yBack - yTip + 20} fill="#fff" />
          <rect x={-60} y={laneY0} width={120} height={laneY1 - laneY0} fill={LANE_SEE_THROUGH} />
        </mask>
        <filter id={blurId} x="-20%" y="-10%" width="140%" height="120%">
          <feGaussianBlur stdDeviation={1.1} />
        </filter>
      </defs>

      <g mask={`url(#${maskId})`}>
        {/* shadow: sun from the upper left, so it falls down and to the right */}
        <g opacity={0.2} transform="translate(2.2 2.6)" filter={`url(#${blurId})`}>
          <rect x={-LEG_X - 1.5} y={rs - 1.5} width={2 * LEG_X + 3} height={rl - rs + 3} fill="#000" />
          <rect x={-GIRDER_GAP - GIRDER_W / 2} y={yTip} width={GIRDER_W} height={yBack - yTip} fill="#000" />
          <rect x={GIRDER_GAP - GIRDER_W / 2} y={yTip} width={GIRDER_W} height={yBack - yTip} fill="#000" />
          <rect x={-6.5} y={houseY} width={13} height={9} fill="#000" />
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
              <rect x={gx} y={hinge + 0.4} width={GIRDER_W} height={yBack - hinge - 0.4} fill={P.main} />
              <rect x={gx + (sd > 0 ? 0 : GIRDER_W * 0.55)} y={yTip} width={GIRDER_W * 0.45} height={yBack - yTip} fill={P.light} opacity={0.45} />
              {fine && <line x1={wx} y1={yTip + 1} x2={wx} y2={yBack - 1} stroke={P.dark} strokeWidth={0.18} strokeDasharray="0.8 0.6" />}
            </g>
          );
        })}
        <rect x={-GIRDER_GAP - GIRDER_W / 2} y={yTip} width={2 * GIRDER_GAP + GIRDER_W} height={1.4} fill={P.dark} />
        <rect x={-GIRDER_GAP - GIRDER_W / 2} y={yBack - 1.4} width={2 * GIRDER_GAP + GIRDER_W} height={1.4} fill={P.dark} />
        {fine && ties.map((y) => (
          <line key={`t${y}`} x1={-GIRDER_GAP + GIRDER_W / 2} y1={y} x2={GIRDER_GAP - GIRDER_W / 2} y2={y} stroke={P.dark} strokeWidth={0.35} opacity={0.6} />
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
            <g key={`st${sd}`} stroke={P.stay} strokeWidth={0.3}>
              <line x1={sd * 4.2} y1={apexY} x2={sx} y2={yTip + 10} />
              <line x1={sd * 4.2} y1={apexY} x2={sx * 0.85} y2={(yTip + hinge) / 2} />
              <line x1={sd * 4.2} y1={apexY} x2={sx * 0.9} y2={yBack - 6} />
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

        {/* machinery house on the backreach */}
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

      {/* status: red halo on the portal while waiting, light on the machinery house */}
      {state === 'waiting' && (
        <rect x={-LEG_X - 3} y={rs - 3} width={2 * LEG_X + 6} height={rl - rs + 6} rx={2.5}
          fill="#e53935" fillOpacity={0.08} stroke="#e53935" strokeWidth={fine ? 0.6 : 1.0} strokeDasharray={fine ? '1.6 1' : '2.4 1.4'} />
      )}
      <circle cx={0} cy={houseY + 1.6} r={fine ? 1.1 : 1.8} stroke="#fff" strokeWidth={fine ? 0.3 : 0.5}
        fill={finished ? '#a1a1aa' : state === 'waiting' ? '#e53935' : '#2ea043'} />

      {/* trolley, spreader, container and operator cab: never faded */}
      {carrying && (
        <g>
          <rect x={-6.1} y={trolleyY - 1.22} width={12.2} height={2.44} fill="#d35400" stroke="#8e3a00" strokeWidth={0.25} />
          {fine && [-5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5].map((k) => (
            <line key={`cr${k}`} x1={k * 1.05} y1={trolleyY - 1.1} x2={k * 1.05} y2={trolleyY + 1.1} stroke="#8e3a00" strokeWidth={0.1} opacity={0.6} />
          ))}
        </g>
      )}
      {fine && <rect x={-6.3} y={trolleyY - 1.45} width={12.6} height={2.9} fill="none" stroke="#f2b705" strokeWidth={0.25} />}
      <rect x={-GIRDER_GAP - GIRDER_W / 2 - 0.3} y={trolleyY - 2.6} width={2 * GIRDER_GAP + GIRDER_W + 0.6} height={5.2} rx={0.4}
        fill={P.trolley} stroke="#2b3138" strokeWidth={0.4} />
      <rect x={-GIRDER_GAP - GIRDER_W / 2 - 0.3} y={trolleyY - 2.6} width={2 * GIRDER_GAP + GIRDER_W + 0.6} height={1.3} rx={0.4} fill={P.trolleyTop} />
      {fine && [-1, 1].flatMap((sd) => [-1.8, 1.8].map((dy) => (
        <rect key={`tw${sd}${dy}`} x={sd * GIRDER_GAP - 0.5} y={trolleyY + dy - 0.35} width={1} height={0.7} fill="#2b2f33" />
      )))}
      <rect x={-GIRDER_GAP - GIRDER_W / 2 - 2.9} y={trolleyY - 3.4} width={2.6} height={2.8} rx={0.3} fill={P.house} stroke={P.dark} strokeWidth={0.3} />
      {fine && <rect x={-GIRDER_GAP - GIRDER_W / 2 - 2.7} y={trolleyY - 3.4} width={2.2} height={0.8} fill="#7fb3d5" />}
    </g>
  );
}
