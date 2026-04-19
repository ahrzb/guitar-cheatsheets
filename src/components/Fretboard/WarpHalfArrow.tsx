// ─── Warp half-arrow SVG ──────────────────────────────────────────────────────

export const WARP_H   = 6;   // arrow height in px — arctan(6/10) ≈ 31°
export const WARP_W   = 10;  // width per repeat
export const WARP_OVL = 4;   // overlap between repeats in px

type WarpHalfDir = 'right' | 'left';
type WarpHalf    = 'top'   | 'bottom';

/**
 * Solid filled triangle — one arm of a chevron.
 * half='top'    → tip at bottom-right; position with bottom:0 (extends above the border)
 * half='bottom' → tip at top-right;   position with top:0    (extends below the border)
 * dir mirrors horizontally for left-pointing chevron arms.
 */
export function WarpHalfArrow({ half, dir, n }: { half: WarpHalf; dir: WarpHalfDir; n: number }) {
  const step   = WARP_W - WARP_OVL;
  const totalW = WARP_W + step * (n - 1);

  const polys = Array.from({ length: n }, (_, i) => {
    const pts = half === 'top'
      ? `0,0 ${WARP_W},${WARP_H} 0,${WARP_H}`          // upper arm of >
      : `${WARP_W},0 0,0 0,${WARP_H}`;                  // lower arm of >

    const offsetX = i * step;
    const shifted = pts.split(' ').map(p => {
      const [x, y] = p.split(',').map(Number);
      return `${(x ?? 0) + offsetX},${y}`;
    }).join(' ');

    if (dir === 'left') {
      return shifted.split(' ').map(p => {
        const [x, y] = p.split(',').map(Number);
        return `${totalW - (x ?? 0)},${y}`;
      }).join(' ');
    }
    return shifted;
  });

  return (
    <svg width={totalW} height={WARP_H} viewBox={`0 0 ${totalW} ${WARP_H}`} fill="none"
      className="block text-red-500 dark:text-red-400" aria-hidden>
      {polys.map((pts, i) => (
        <polygon key={i} points={pts} fill="currentColor" opacity={0.85} />
      ))}
    </svg>
  );
}
