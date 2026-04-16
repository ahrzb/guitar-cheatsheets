const H = 6;    // half-height in px — arctan(6/10) ≈ 31°
const W = 10;   // width per repeat
const OVL = 4;  // overlap between repeats in px

type HalfDir = 'right' | 'left';
type Half = 'top' | 'bottom';

/**
 * Solid filled triangle — one arm of a chevron.
 *
 * 'top'    = upper arm: diagonal from top-left down to tip at bottom-right
 *            → fills the lower-left triangle of the bounding box
 * 'bottom' = lower arm: diagonal from top-right (tip) down to bottom-left
 *            → fills the upper-left triangle of the bounding box
 *
 * 'right'  = tip points right  (arms of >)
 * 'left'   = mirrored, tip points left (arms of <)
 *
 * Positioning rule: 'top' → bottom:0 (extends above line); 'bottom' → top:0 (below line)
 */
function HalfArrow({ half, dir, n }: { half: Half; dir: HalfDir; n: number }) {
  const step = W - OVL;           // advance per repeat (with overlap)
  const totalW = W + step * (n - 1);

  const polys = Array.from({ length: n }, (_, i) => {
    // Build for dir=right, then mirror if left
    let pts: string;
    if (half === 'top') {
      // Upper arm of >: TL, BR (tip), BL
      pts = `0,0 ${W},${H} 0,${H}`;
    } else {
      // Lower arm of >: TR (tip), TL, BL
      pts = `${W},0 0,0 0,${H}`;
    }

    // Offset for repeat index (with overlap)
    const offsetX = i * step;
    const shiftedPts = pts
      .split(' ')
      .map(p => {
        const [x, y] = p.split(',').map(Number);
        return `${(x ?? 0) + offsetX},${y}`;
      })
      .join(' ');

    // Mirror horizontally if dir=left
    if (dir === 'left') {
      return shiftedPts
        .split(' ')
        .map(p => {
          const [x, y] = p.split(',').map(Number);
          return `${totalW - (x ?? 0)},${y}`;
        })
        .join(' ');
    }
    return shiftedPts;
  });

  return (
    <svg width={totalW} height={H} viewBox={`0 0 ${totalW} ${H}`} fill="none"
      className="text-red-500 dark:text-red-400 block" aria-hidden>
      {polys.map((pts, i) => (
        <polygon key={i} points={pts} fill="currentColor" opacity={0.8} />
      ))}
    </svg>
  );
}

type WarpLineProps = { warp: number; label?: string };

function WarpLine({ warp, label }: WarpLineProps) {
  const n = Math.abs(warp);
  // warp < 0 (G-B, going B→G shifts RIGHT):
  //   LEFT  side: top half of <  — upper arm, sits ABOVE line
  //   RIGHT side: bottom half of > — lower arm, sits BELOW line
  // warp > 0 (drop-D, going A→D shifts LEFT):
  //   LEFT  side: bottom half of < — lower arm, sits BELOW line
  //   RIGHT side: top half of >  — upper arm, sits ABOVE line
  const leftHalf:  Half = warp < 0 ? 'top'    : 'bottom';
  const rightHalf: Half = warp < 0 ? 'bottom' : 'top';

  return (
    <div className="relative h-[2px] bg-red-500/40 dark:bg-red-400/35 w-full">
      {/* LEFT side — bottom-aligned (top half) or top-aligned (bottom half) */}
      <div className="pointer-events-none absolute z-10 select-none"
        style={{
          left: 0,
          [leftHalf === 'top' ? 'bottom' : 'top']: 0,
        }}>
        <HalfArrow half={leftHalf} dir="left" n={n} />
      </div>

      {/* RIGHT side */}
      <div className="pointer-events-none absolute z-10 select-none"
        style={{
          right: 0,
          [rightHalf === 'top' ? 'bottom' : 'top']: 0,
        }}>
        <HalfArrow half={rightHalf} dir="right" n={n} />
      </div>

      {label && (
        <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2
                        text-[9px] font-mono text-red-400/50 dark:text-red-400/40
                        bg-amber-50 dark:bg-gray-950 px-1 select-none pointer-events-none">
          {label}
        </div>
      )}
    </div>
  );
}

function StringRow({ name, color }: { name: string; color: string }) {
  return (
    <div className="relative flex h-16 items-center bg-amber-50 dark:bg-gray-900">
      <div className="w-10 shrink-0 flex items-center justify-center text-xs font-mono font-bold text-white mx-1 rounded-sm"
        style={{ backgroundColor: color, height: 28 }}>
        {name}
      </div>
      <div className="flex-1 relative mx-1">
        <div className="absolute inset-x-0 top-1/2 h-px bg-gray-400 dark:bg-gray-600" />
      </div>
    </div>
  );
}

export default function WarpTest() {
  return (
    <div className="p-8 space-y-10 max-w-sm bg-amber-50 dark:bg-gray-950 min-h-screen">
      <h1 className="text-xs font-mono font-bold uppercase tracking-widest text-gray-400">
        Warp border — visual test
      </h1>

      <section className="border border-gray-300 dark:border-gray-700 rounded overflow-hidden">
        <div className="px-2 py-1 text-[10px] font-mono text-gray-400 bg-gray-100 dark:bg-gray-800">
          G–B (−1) · going up (B→G) shifts right
        </div>
        <StringRow name="B" color="#3b82f6" />
        <WarpLine warp={-1} label="M3" />
        <StringRow name="G" color="#22c55e" />
      </section>

      <section className="border border-gray-300 dark:border-gray-700 rounded overflow-hidden">
        <div className="px-2 py-1 text-[10px] font-mono text-gray-400 bg-gray-100 dark:bg-gray-800">
          Drop-D (+2) · going up (A→D) shifts left
        </div>
        <StringRow name="A" color="#f59e0b" />
        <WarpLine warp={+2} label="P5" />
        <StringRow name="D" color="#f97316" />
      </section>
    </div>
  );
}
