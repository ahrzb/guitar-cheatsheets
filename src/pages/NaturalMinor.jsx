import ScalePage from '../components/ScalePage';

// Natural Minor (Aeolian): 1, 2, b3, 4, 5, b6, b7
// Semitones: 0, 2, 3, 5, 7, 8, 10
//
// 7 boxes — one per scale degree as the anchor note on the lower string.
// Each box has 3 notes per string. Validation: string[0] is always 5st above string[1].
//
// Box 1  — anchor: 1    | Box 2  — anchor: 2
// Box 3  — anchor: b3   | Box 4  — anchor: 4
// Box 5  — anchor: 5    | Box 6  — anchor: b6
// Box 7  — anchor: b7

const patterns = [
  {
    name: 'Box 1',
    strings: [
      ['4',   '.', '5',   'b6'],
      ['1',   '.', '2',   'b3'],
    ],
  },
  {
    name: 'Box 2',
    strings: [
      ['5',   'b6', '.', 'b7'],
      ['2',   'b3', '.', '4' ],
    ],
  },
  {
    name: 'Box 3',
    strings: [
      ['b6', '.', 'b7', '.', '1'],
      ['b3', '.', '4',  '.', '5'],
    ],
  },
  {
    name: 'Box 4',
    strings: [
      ['b7', '.',  '1',  '.',  '2' ],
      ['4',  '.',  '5',  'b6', '.' ],
    ],
  },
  {
    name: 'Box 5',
    strings: [
      ['1',  '.',  '2',  'b3'],
      ['5',  'b6', '.',  'b7'],
    ],
  },
  {
    name: 'Box 6',
    strings: [
      ['.',   '2',  'b3', '.',  '4' ],
      ['b6',  '.',  'b7', '.',  '1' ],
    ],
  },
  {
    name: 'Box 7',
    strings: [
      ['b3', '.', '4',  '.', '5'],
      ['b7', '.', '1',  '.', '2'],
    ],
  },
];

export default function NaturalMinor() {
  return (
    <ScalePage
      title="Natural Minor (Aeolian) — 2-string patterns"
      patterns={patterns}
      stringInterval={5}
      minFret={-1}
      maxFret={4}
      warpMinFret={-1}
      warpMaxFret={5}
    />
  );
}
