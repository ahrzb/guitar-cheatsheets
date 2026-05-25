/**
 * Scale catalog: families → branches → scales (pitch classes from tonic).
 * Optional `aliases` improve search (major → Ionian, etc.).
 */

export type HierarchyScale = {
  id: string;
  label: string;
  steps: number[];
  aliases?: string[];
  defaultContext?: number[];
};

export type HierarchyBranch = {
  id: string;
  label: string;
  scales: HierarchyScale[];
};

export type HierarchyFamily = {
  id: string;
  label: string;
  branches: HierarchyBranch[];
};

export const SCALE_HIERARCHY: HierarchyFamily[] = [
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
            defaultContext: [6],
            aliases: ['major pent', 'pent major'],
          },
        ],
      },
      {
        id: 'pentatonic_modes',
        label: 'Pentatonic modes 3–5',
        scales: [
          {
            id: 'suspended_pent',
            label: 'Suspended pentatonic',
            steps: [0, 2, 5, 7, 10],
            defaultContext: [4],
            aliases: ['egyptian', 'egyptian pentatonic', 'suspended pent', 'mode 3 pentatonic'],
          },
          {
            id: 'blues_minor_pent',
            label: 'Blues minor pentatonic',
            steps: [0, 3, 5, 8, 10],
            defaultContext: [7],
            aliases: ['man gong', 'dominant pentatonic', 'mode 4 pentatonic'],
          },
          {
            id: 'ritusen_pent',
            label: 'Ritusen',
            steps: [0, 2, 5, 7, 9],
            defaultContext: [4],
            aliases: ['yo scale', 'mixolydian pentatonic', 'ritusen pentatonic', 'mode 5 pentatonic'],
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
            aliases: ['natural minor', 'minor', 'mode vi', 'mode 6'],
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
    id: 'bebop',
    label: 'Bebop',
    branches: [
      {
        id: 'bebop_scales',
        label: 'Bebop scales',
        scales: [
          {
            id: 'bebop_dominant',
            label: 'Bebop dominant',
            steps: [0, 2, 4, 5, 7, 9, 10, 11],
            aliases: ['bebop scale', 'bebop mixolydian', 'dominant bebop'],
          },
          {
            id: 'bebop_major',
            label: 'Bebop major',
            steps: [0, 2, 4, 5, 7, 8, 9, 11],
            aliases: ['bebop ionian', 'major bebop'],
          },
          {
            id: 'bebop_minor',
            label: 'Bebop minor',
            steps: [0, 2, 3, 4, 5, 7, 9, 10],
            aliases: ['bebop dorian', 'minor bebop'],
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
} as const;

export function findFamily(familyId: string): HierarchyFamily {
  return SCALE_HIERARCHY.find((f) => f.id === familyId) ?? SCALE_HIERARCHY[0]!;
}

export function findBranch(familyId: string, branchId: string): HierarchyBranch {
  const fam = findFamily(familyId);
  return fam.branches.find((b) => b.id === branchId) ?? fam.branches[0]!;
}

export function findScale(familyId: string, branchId: string, scaleId: string): HierarchyScale {
  const br = findBranch(familyId, branchId);
  return br.scales.find((s) => s.id === scaleId) ?? br.scales[0]!;
}

export function encodePickerKey(familyId: string, branchId: string, scaleId: string): string {
  return `${familyId}|${branchId}|${scaleId}`;
}

export function parsePickerKey(key: string): {
  familyId: string;
  branchId: string;
  scaleId: string;
} {
  const [familyId = '', branchId = '', scaleId = ''] = key.split('|');
  return { familyId, branchId, scaleId };
}

export function stepsMatchSet(steps: number[], activeSet: Set<number>): boolean {
  if (steps.length !== activeSet.size) return false;
  for (const s of steps) {
    if (!activeSet.has(s)) return false;
  }
  return true;
}

export type FlatScaleOption = {
  value: string;
  groupLabel: string;
  label: string;
  searchText: string;
  steps: number[];
};

export function catalogKeyForActiveSteps(
  flatOptions: FlatScaleOption[],
  activeSet: Set<number>,
): string | null {
  const hit = flatOptions.find((o) => stepsMatchSet(o.steps, activeSet));
  return hit?.value ?? null;
}

export function getFlatScaleOptions(): FlatScaleOption[] {
  const byValue = new Map<string, FlatScaleOption>();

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

  const ordered: FlatScaleOption[] = [];
  const used = new Set<string>();

  function take(value: string, groupLabel: string) {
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

  const naturalMinorModeIds = ['ionian', 'dorian', 'phrygian', 'lydian', 'mixolydian', 'locrian'] as const;
  for (const scaleId of naturalMinorModeIds) {
    take(encodePickerKey('diatonic', 'church_modes', scaleId), 'Modes of natural minor');
  }

  take(encodePickerKey('diatonic', 'minor_variants', 'harmonic_minor'), 'Modes of harmonic minor');
  const hmBranch = findBranch('diatonic', 'harmonic_minor_modes');
  for (const sc of hmBranch.scales) {
    take(encodePickerKey('diatonic', 'harmonic_minor_modes', sc.id), 'Modes of harmonic minor');
  }

  // All five modes together — minor_pent appears here even though it was
  // already placed in 'Common scales'; the combobox key uses index, not value,
  // so the duplicate entry is safe.
  take(encodePickerKey('pentatonic', 'minor', 'minor_pent'), 'Modes of pentatonic minor');
  take(encodePickerKey('pentatonic', 'major', 'major_pent'), 'Modes of pentatonic minor');
  for (const sc of findBranch('pentatonic', 'pentatonic_modes').scales) {
    take(encodePickerKey('pentatonic', 'pentatonic_modes', sc.id), 'Modes of pentatonic minor');
  }

  for (const sc of findBranch('bebop', 'bebop_scales').scales) {
    take(encodePickerKey('bebop', 'bebop_scales', sc.id), 'Bebop');
  }

  for (const row of byValue.values()) {
    if (used.has(row.value)) continue;
    ordered.push(row);
  }

  return ordered;
}

/** Single shared list for scale pickers (Scales page, tests). */
export const FLAT_SCALE_OPTIONS: FlatScaleOption[] = getFlatScaleOptions();
