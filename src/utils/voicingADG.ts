/**
 * A·D·G voicing on standard tuning (linear offsets from open A): A=0, D=5, G=10.
 */

import { ADG_SEMITONE_OFFSET_FROM_OPEN_A as OPEN } from './standardGuitarTuning';

export type Tone = { semitones: number; label: string };

export function rootPositionTones(
  intervalsSorted: [number, number, number],
  labelsSorted: [string, string, string],
): [Tone, Tone, Tone] {
  const [i0, i1, i2] = intervalsSorted;
  const [l0, l1, l2] = labelsSorted;
  if (i0 !== 0) throw new Error('rootPositionTones: first interval must be 0 (root on A)');
  return [
    { semitones: i0, label: l0 },
    { semitones: i1, label: l1 },
    { semitones: i2, label: l2 },
  ];
}

export function rotateVoicingLeft(tones: [Tone, Tone, Tone]): [Tone, Tone, Tone] {
  const [a, b, c] = tones;
  return [
    { semitones: b.semitones, label: b.label },
    { semitones: c.semitones, label: c.label },
    { semitones: a.semitones + 12, label: a.label },
  ];
}

function mod12(n: number): number {
  return ((n % 12) + 12) % 12;
}

export type LayoutVoicingResult = {
  frets: (number | 'x')[];
  labels: (string | null)[];
  _debug: { span: number; oA: number; oD: number; oG: number };
};

export function layoutVoicingADG({
  tones,
  minFret = 1,
  maxFret = 18,
  octaveShift = [-12, 0, 12],
}: {
  tones: [Tone, Tone, Tone];
  minFret?: number;
  maxFret?: number;
  octaveShift?: number[];
}): LayoutVoicingResult {
  const [tA, tD, tG] = tones;
  const pcA = mod12(tA.semitones);
  const pcD = mod12(tD.semitones);
  const pcG = mod12(tG.semitones);

  const candidates: {
    fA: number;
    fD: number;
    fG: number;
    span: number;
    oA: number;
    oD: number;
    oG: number;
  }[] = [];

  for (const oA of octaveShift) {
    for (const oD of octaveShift) {
      for (const oG of octaveShift) {
        const nA = tA.semitones + oA;
        const nD = tD.semitones + oD;
        const nG = tG.semitones + oG;
        if (mod12(nA) !== pcA || mod12(nD) !== pcD || mod12(nG) !== pcG) continue;

        for (let fA = minFret; fA <= maxFret; fA++) {
          const fD = fA + (nD - nA) - (OPEN.D - OPEN.A);
          const fG = fA + (nG - nA) - (OPEN.G - OPEN.A);
          if (fA < minFret || fD < minFret || fG < minFret) continue;

          const fretsTri = [fA, fD, fG];
          const span = Math.max(...fretsTri) - Math.min(...fretsTri);
          candidates.push({ fA, fD, fG, span, oA, oD, oG });
        }
      }
    }
  }

  if (candidates.length === 0) {
    throw new Error(`layoutVoicingADG: no valid voicing for tones ${JSON.stringify(tones)}`);
  }

  candidates.sort((x, y) => {
    if (x.span !== y.span) return x.span - y.span;
    if (x.fA !== y.fA) return x.fA - y.fA;
    if (x.oA !== y.oA) return x.oA - y.oA;
    if (x.oD !== y.oD) return x.oD - y.oD;
    return x.oG - y.oG;
  });

  const best = candidates[0]!;
  const frets: (number | 'x')[] = ['x', best.fA, best.fD, best.fG, 'x', 'x'];
  const labels: (string | null)[] = [null, tA.label, tD.label, tG.label, null, null];

  return {
    frets,
    labels,
    _debug: { span: best.span, oA: best.oA, oD: best.oD, oG: best.oG },
  };
}

export function layoutRootPositionADG({
  tones,
  minFret = 1,
  maxFret = 18,
  octaveShiftD = [0, 12],
  octaveShiftG = [0, 12],
}: {
  tones: [Tone, Tone, Tone];
  minFret?: number;
  maxFret?: number;
  octaveShiftD?: number[];
  octaveShiftG?: number[];
}): LayoutVoicingResult {
  const [tA, tD, tG] = tones;
  if (tA.semitones !== 0) {
    throw new Error('layoutRootPositionADG: root position expects semitones 0 on A');
  }

  const candidates: {
    layout: LayoutVoicingResult;
    span: number;
    fA: number | 'x' | undefined;
    oD: number;
    oG: number;
  }[] = [];

  for (const oD of octaveShiftD) {
    for (const oG of octaveShiftG) {
      const tTry: [Tone, Tone, Tone] = [
        tA,
        { semitones: tD.semitones + oD, label: tD.label },
        { semitones: tG.semitones + oG, label: tG.label },
      ];
      try {
        const lay = layoutVoicingADG({
          tones: tTry,
          minFret,
          maxFret,
          octaveShift: [0],
        });
        const dbg = lay._debug;
        candidates.push({
          layout: lay,
          span: dbg.span,
          fA: lay.frets[1],
          oD,
          oG,
        });
      } catch {
        /* combination invalid for this grid */
      }
    }
  }

  if (candidates.length === 0) {
    throw new Error(`layoutRootPositionADG: no valid voicing for tones ${JSON.stringify(tones)}`);
  }

  candidates.sort((x, y) => {
    if (x.span !== y.span) return x.span - y.span;
    const xf = typeof x.fA === 'number' ? x.fA : 0;
    const yf = typeof y.fA === 'number' ? y.fA : 0;
    if (xf !== yf) return xf - yf;
    if (x.oD !== y.oD) return x.oD - y.oD;
    return x.oG - y.oG;
  });

  const { layout } = candidates[0]!;
  return { frets: layout.frets, labels: layout.labels, _debug: layout._debug };
}
