/**
 * A·D·G voicing on standard tuning (linear offsets from open A): A=0, D=5, G=10.
 *
 * f_D = f_A + (n_D - n_A) - (OPEN_D - OPEN_A) = f_A + (n_D - n_A) - 5
 * f_G = f_A + (n_G - n_A) - 10
 *
 * n_* = chord-tone semitones above root (any octave, integers).
 *
 * Pick candidates with all frets ≥ minFret, minimize span, then lowest f_A,
 * then lexicographic smallest (oA,oD,oG) octave lifts.
 *
 * Default minFret is 1 (fully movable).
 */

const OPEN = Object.freeze({ A: 0, D: 5, G: 10 });

/** @typedef {{ semitones: number, label: string }} Tone */

/**
 * Build A→D→G tones for root position (root on A): [0, n2, n3] with labels.
 */
export function rootPositionTones(intervalsSorted, labelsSorted) {
  const [i0, i1, i2] = intervalsSorted;
  const [l0, l1, l2] = labelsSorted;
  if (i0 !== 0) throw new Error('rootPositionTones: first interval must be 0 (root on A)');
  return [
    { semitones: i0, label: l0 },
    { semitones: i1, label: l1 },
    { semitones: i2, label: l2 },
  ];
}

/** One step of string-wise rotation: bass ← old middle, middle ← old top, top ← old bass (+12). */
export function rotateVoicingLeft(tones) {
  const [a, b, c] = tones;
  return [
    { semitones: b.semitones, label: b.label },
    { semitones: c.semitones, label: c.label },
    { semitones: a.semitones + 12, label: a.label },
  ];
}

function mod12(n) {
  return ((n % 12) + 12) % 12;
}

/**
 * @param {object} opts
 * @param {[Tone, Tone, Tone]} opts.tones - A, D, G order; semitones = interval above chord root (any octave)
 * @param {number} [opts.minFret=1]
 * @param {number} [opts.maxFret=18]
 * @param {number[]} [opts.octaveShift] - try adding each to every voice (must preserve mod 12)
 */
export function layoutVoicingADG({
  tones,
  minFret = 1,
  maxFret = 18,
  octaveShift = [-12, 0, 12],
}) {
  const [tA, tD, tG] = tones;
  const pcA = mod12(tA.semitones);
  const pcD = mod12(tD.semitones);
  const pcG = mod12(tG.semitones);

  /** @type {{ fA: number, fD: number, fG: number, span: number, fA: number, oA: number, oD: number, oG: number }[]} */
  const candidates = [];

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
    throw new Error(
      `layoutVoicingADG: no valid voicing for tones ${JSON.stringify(tones)}`,
    );
  }

  candidates.sort((x, y) => {
    if (x.span !== y.span) return x.span - y.span;
    if (x.fA !== y.fA) return x.fA - y.fA;
    if (x.oA !== y.oA) return x.oA - y.oA;
    if (x.oD !== y.oD) return x.oD - y.oD;
    return x.oG - y.oG;
  });

  const best = candidates[0];
  const frets = ['x', best.fA, best.fD, best.fG, 'x', 'x'];
  const labels = [null, tA.label, tD.label, tG.label, null, null];

  return {
    frets,
    labels,
    _debug: { span: best.span, oA: best.oA, oD: best.oD, oG: best.oG },
  };
}

/**
 * Root on A (tone 0); same as before, implemented via {@link layoutVoicingADG}.
 * @param {object} opts
 * @param {[Tone, Tone, Tone]} opts.tones
 * @param {number[]} [opts.octaveShiftD] - only D/G shifts (A fixed)
 * @param {number[]} [opts.octaveShiftG]
 */
export function layoutRootPositionADG({
  tones,
  minFret = 1,
  maxFret = 18,
  octaveShiftD = [0, 12],
  octaveShiftG = [0, 12],
}) {
  const [tA, tD, tG] = tones;
  if (tA.semitones !== 0) {
    throw new Error('layoutRootPositionADG: root position expects semitones 0 on A');
  }

  const candidates = [];
  for (const oD of octaveShiftD) {
    for (const oG of octaveShiftG) {
      const tTry = [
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
    throw new Error(
      `layoutRootPositionADG: no valid voicing for tones ${JSON.stringify(tones)}`,
    );
  }

  candidates.sort((x, y) => {
    if (x.span !== y.span) return x.span - y.span;
    if (x.fA !== y.fA) return x.fA - y.fA;
    if (x.oD !== y.oD) return x.oD - y.oD;
    return x.oG - y.oG;
  });

  const { layout } = candidates[0];
  const out = { frets: layout.frets, labels: layout.labels, _debug: layout._debug };
  return out;
}
