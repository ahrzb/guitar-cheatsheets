/**
 * Scale catalog: families → branches → scales (pitch classes from tonic).
 * Optional `aliases` improve search (major → Ionian, etc.).
 */

/** @typedef {{ id: string, label: string, steps: number[], aliases?: string[], defaultContext?: number[] }} HierarchyScale */
/** @typedef {{ id: string, label: string, scales: HierarchyScale[] }} HierarchyBranch */
/** @typedef {{ id: string, label: string, branches: HierarchyBranch[] }} HierarchyFamily */

/** @type {HierarchyFamily[]} */
export const SCALE_HIERARCHY = [
  {
    id: 'pentatonic',
    label: 'Pentatonic',
    branches: [
      {
        id: 'minor',
        label: 'Minor',
        scales: [
          {
            id: 'minor_pent',
            label: 'Minor pentatonic',
            steps: [0, 3, 5, 7, 10],
            /** Blue note (♭5) — shown as context, not in the pentatonic set. */
            defaultContext: [6],
            aliases: ['minor pent', 'pent minor'],
          },
        ],
      },
      {
        id: 'major',
        label: 'Major',
        scales: [
          {
            id: 'major_pent',
            label: 'Major pentatonic',
            steps: [0, 2, 4, 7, 9],
            /** Blue note (♭5) — context tone between 4 and 5. */
            defaultContext: [6],
            aliases: ['major pent', 'pent major'],
          },
        ],
      },
    ],
  },
  {
    id: 'diatonic',
    label: 'Diatonic (7-note)',
    branches: [
      {
        id: 'church_modes',
        label: 'Church modes',
        scales: [
          {
            id: 'ionian',
            label: 'Ionian (major)',
            steps: [0, 2, 4, 5, 7, 9, 11],
            aliases: ['major', 'mode i', 'mode 1'],
          },
          {
            id: 'dorian',
            label: 'Dorian',
            steps: [0, 2, 3, 5, 7, 9, 10],
            aliases: ['mode ii', 'mode 2'],
          },
          {
            id: 'phrygian',
            label: 'Phrygian',
            steps: [0, 1, 3, 5, 7, 8, 10],
            aliases: ['mode iii', 'mode 3'],
          },
          {
            id: 'lydian',
            label: 'Lydian',
            steps: [0, 2, 4, 6, 7, 9, 11],
            aliases: ['mode iv', 'mode 4'],
          },
          {
            id: 'mixolydian',
            label: 'Mixolydian',
            steps: [0, 2, 4, 5, 7, 9, 10],
            aliases: ['mode v', 'mode 5', 'dominant'],
          },
          {
            id: 'aeolian',
            label: 'Aeolian (natural minor)',
            steps: [0, 2, 3, 5, 7, 8, 10],
            aliases: [
              'natural minor',
              'minor',
              'mode vi',
              'mode 6',
            ],
          },
          {
            id: 'locrian',
            label: 'Locrian',
            steps: [0, 1, 3, 5, 6, 8, 10],
            aliases: ['mode vii', 'mode 7'],
          },
        ],
      },
      {
        id: 'minor_variants',
        label: 'Minor variants',
        scales: [
          {
            id: 'harmonic_minor',
            label: 'Harmonic minor',
            steps: [0, 2, 3, 5, 7, 8, 11],
            aliases: ['harmonic'],
          },
          {
            id: 'melodic_minor',
            label: 'Melodic minor',
            steps: [0, 2, 3, 5, 7, 9, 11],
            aliases: ['jazz minor', 'melodic'],
          },
        ],
      },
      {
        id: 'harmonic_minor_modes',
        label: 'Modes of harmonic minor',
        scales: [
          {
            id: 'hm_2_locrian_nat6',
            label: 'Locrian ♮6 (2nd mode harm.)',
            steps: [0, 1, 3, 5, 6, 9, 10],
            aliases: ['locrian 6', 'harmonic minor 2'],
          },
          {
            id: 'hm_3_ionian_augmented',
            label: 'Ionian ♯5 (3rd mode harm.)',
            steps: [0, 2, 4, 5, 8, 9, 11],
            aliases: ['ionian sharp 5', 'major sharp 5'],
          },
          {
            id: 'hm_4_dorian_sharp11',
            label: 'Dorian ♯11 (4th mode harm.)',
            steps: [0, 2, 3, 6, 7, 9, 10],
            aliases: ['dorian sharp 4', 'romanian'],
          },
          {
            id: 'hm_5_phrygian_dominant',
            label: 'Phrygian dominant (5th mode harm.)',
            steps: [0, 1, 4, 5, 7, 8, 10],
            aliases: ['spanish phrygian', 'spanish', 'hijaz', 'freygish'],
          },
          {
            id: 'hm_6_lydian_sharp9',
            label: 'Lydian ♯2 (6th mode harm.)',
            steps: [0, 3, 4, 6, 7, 9, 11],
            aliases: ['lydian sharp 2'],
          },
          {
            id: 'hm_7_altered',
            label: 'Altered (7th mode harm.)',
            steps: [0, 1, 3, 4, 6, 8, 10],
            aliases: ['super locrian', 'diminished whole tone', 'altered scale'],
          },
        ],
      },
      {
        id: 'melodic_minor_modes',
        label: 'Modes of melodic minor',
        scales: [
          {
            id: 'mm_2_dorian_b2',
            label: 'Dorian ♭2 (2nd mode mel.)',
            steps: [0, 1, 3, 5, 7, 9, 10],
            aliases: ['dorian flat 2', 'phrygian natural 6'],
          },
          {
            id: 'mm_3_lydian_augmented',
            label: 'Lydian augmented (3rd mode mel.)',
            steps: [0, 2, 4, 6, 8, 9, 11],
            aliases: ['lydian sharp 5'],
          },
          {
            id: 'mm_4_lydian_dominant',
            label: 'Lydian dominant (4th mode mel.)',
            steps: [0, 2, 4, 6, 7, 9, 10],
            aliases: ['acoustic', 'overtone'],
          },
          {
            id: 'mm_5_mixolydian_b6',
            label: 'Mixolydian ♭6 (5th mode mel.)',
            steps: [0, 2, 4, 5, 7, 8, 10],
            aliases: ['hindu', 'aeolian dominant'],
          },
          {
            id: 'mm_6_half_dim',
            label: 'Half-diminished (6th mode mel.)',
            steps: [0, 2, 3, 5, 6, 8, 10],
            aliases: ['locrian natural 2', 'minor 7 flat 5'],
          },
          {
            id: 'mm_7_altered',
            label: 'Altered / super Locrian (7th mode mel.)',
            steps: [0, 1, 3, 4, 6, 8, 10],
            aliases: ['melodic minor 7', 'diminished whole'],
          },
        ],
      },
    ],
  },
  {
    id: 'symmetric_exotic',
    label: 'Symmetric & other',
    branches: [
      {
        id: 'octatonic',
        label: 'Octatonic',
        scales: [
          {
            id: 'dim_half_whole',
            label: 'Diminished (half–whole)',
            steps: [0, 1, 3, 4, 6, 7, 9, 10],
            aliases: ['octatonic', 'h w', 'hw'],
          },
          {
            id: 'dim_whole_half',
            label: 'Diminished (whole–half)',
            steps: [0, 2, 3, 5, 6, 8, 9, 11],
            aliases: ['w h', 'wh'],
          },
        ],
      },
      {
        id: 'other_heptatonic',
        label: 'Other 7-note',
        scales: [
          {
            id: 'double_harmonic',
            label: 'Double harmonic major',
            steps: [0, 1, 4, 5, 7, 8, 11],
            aliases: ['byzantine', 'arabic major', 'major hijazkar'],
          },
          {
            id: 'hungarian_minor',
            label: 'Hungarian minor',
            steps: [0, 2, 3, 6, 7, 8, 11],
            aliases: ['hungarian gypsy'],
          },
        ],
      },
    ],
  },
  {
    id: 'blues_symmetric',
    label: 'Blues',
    branches: [
      {
        id: 'blues',
        label: 'Blues',
        scales: [
          {
            id: 'hex',
            label: 'Hexatonic blues',
            steps: [0, 3, 5, 6, 7, 10],
            aliases: ['blues scale'],
          },
        ],
      },
      {
        id: 'whole_tone',
        label: 'Whole tone',
        scales: [
          {
            id: 'wt',
            label: 'Whole tone (6-note)',
            steps: [0, 2, 4, 6, 8, 10],
            aliases: ['whole tone scale'],
          },
        ],
      },
    ],
  },
  {
    id: 'chromatic',
    label: 'Chromatic',
    branches: [
      {
        id: 'twelve',
        label: 'Twelve-tone',
        scales: [
          {
            id: 'all',
            label: 'Chromatic (all 12)',
            steps: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
            aliases: ['12 tone', 'all notes'],
          },
        ],
      },
    ],
  },
];

export const DEFAULT_PICKER = {
  familyId: 'diatonic',
  branchId: 'church_modes',
  scaleId: 'aeolian',
};

export function findFamily(familyId) {
  return SCALE_HIERARCHY.find((f) => f.id === familyId) ?? SCALE_HIERARCHY[0];
}

export function findBranch(familyId, branchId) {
  const fam = findFamily(familyId);
  return fam.branches.find((b) => b.id === branchId) ?? fam.branches[0];
}

export function findScale(familyId, branchId, scaleId) {
  const br = findBranch(familyId, branchId);
  return br.scales.find((s) => s.id === scaleId) ?? br.scales[0];
}

/** Active/context degree sets when applying a catalog scale (optional default context tones). */
export function degreeSetsFromCatalogScale(sc) {
  const active = new Set(sc.steps);
  const context = new Set();
  for (const st of sc.defaultContext ?? []) {
    if (st !== 0 && !active.has(st)) context.add(st);
  }
  return { active, context };
}

export function encodePickerKey(familyId, branchId, scaleId) {
  return `${familyId}|${branchId}|${scaleId}`;
}

export function parsePickerKey(key) {
  const [familyId, branchId, scaleId] = key.split('|');
  return { familyId, branchId, scaleId };
}

export function stepsMatchSet(steps, activeSet) {
  if (steps.length !== activeSet.size) return false;
  for (const s of steps) {
    if (!activeSet.has(s)) return false;
  }
  return true;
}

/** First catalog option whose `steps` equal `activeSet`, or `null` (e.g. custom / modal spelling). */
export function catalogKeyForActiveSteps(flatOptions, activeSet) {
  const hit = flatOptions.find((o) => stepsMatchSet(o.steps, activeSet));
  return hit?.value ?? null;
}

/**
 * @typedef {{ value: string, groupLabel: string, label: string, searchText: string, steps: number[] }} FlatScaleOption
 * @returns {FlatScaleOption[]}
 */
export function getFlatScaleOptions() {
  /** @type {Map<string, FlatScaleOption>} */
  const byValue = new Map();

  for (const fam of SCALE_HIERARCHY) {
    for (const br of fam.branches) {
      const defaultGroup = `${fam.label} — ${br.label}`;
      for (const sc of br.scales) {
        const aliases = sc.aliases ?? [];
        const value = encodePickerKey(fam.id, br.id, sc.id);
        const searchText = [fam.label, br.label, sc.label, sc.id, ...aliases]
          .join(' ')
          .toLowerCase()
          .normalize('NFD')
          .replace(/\p{M}/gu, '');
        byValue.set(value, {
          value,
          groupLabel: defaultGroup,
          label: sc.label,
          searchText,
          steps: sc.steps,
        });
      }
    }
  }

  /** @type {FlatScaleOption[]} */
  const ordered = [];
  const used = new Set();

  /** @param {string} value @param {string} groupLabel */
  function take(value, groupLabel) {
    const row = byValue.get(value);
    if (!row) return;
    const extra = groupLabel.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');
    ordered.push({
      ...row,
      groupLabel,
      searchText: row.searchText.includes(extra) ? row.searchText : `${row.searchText} ${extra}`,
    });
    used.add(value);
  }

  take(encodePickerKey('pentatonic', 'minor', 'minor_pent'), 'Common scales');
  take(encodePickerKey('diatonic', 'church_modes', 'aeolian'), 'Common scales');

  const naturalMinorModeIds = ['ionian', 'dorian', 'phrygian', 'lydian', 'mixolydian', 'locrian'];
  for (const scaleId of naturalMinorModeIds) {
    take(encodePickerKey('diatonic', 'church_modes', scaleId), 'Modes of natural minor');
  }

  take(encodePickerKey('diatonic', 'minor_variants', 'harmonic_minor'), 'Modes of harmonic minor');
  const hmBranch = findBranch('diatonic', 'harmonic_minor_modes');
  for (const sc of hmBranch.scales) {
    take(encodePickerKey('diatonic', 'harmonic_minor_modes', sc.id), 'Modes of harmonic minor');
  }

  take(encodePickerKey('pentatonic', 'major', 'major_pent'), 'Modes of pentatonic minor');

  for (const row of byValue.values()) {
    if (used.has(row.value)) continue;
    ordered.push(row);
  }

  return ordered;
}
