import ScalePage from '../components/ScalePage';

// Minor pentatonic: 1, b3, 4, 5, b7
//
// Box 3 & 4 are staggered: the two strings don't share fret positions
// for all their notes because consecutive pentatonic intervals alternate
// between 2 and 3 semitones.

const patterns = [
  {
    name: 'Box 1',
    strings: [
      ['.',     '1',  '.',  '.',  'b3'],
      ['[b5]',  '5',  '.',  '.',  'b7'],
    ],
  },
  {
    name: 'Box 2',
    strings: [
      ['b3',  '.',  '4',  '[b5]'],
      ['b7',  '.',  '1',  '.'   ],
    ],
  },
  {
    name: 'Box 3',
    strings: [
      ['4',  '[b5]',  '5',  '.' ],
      ['1',  '.',     '.',  'b3'],
    ],
  },
  {
    name: 'Box 4',
    strings: [
      ['[b5]',  '5',  '.',  '.',  'b7'],
      ['.',     '.',  'b3', '.',  '4' ],
    ],
  },
  {
    name: 'Box 5',
    strings: [
      ['b7',  '.',     '1'],
      ['4',   '[b5]',  '5'],
    ],
  },
];

export default function MinorPentatonic() {
  return (
    <ScalePage
      title="Minor Pentatonic — 2-string patterns"
      patterns={patterns}
      stringInterval={5}
      minFret={-1}
      maxFret={3}
      warpMinFret={-1}
      warpMaxFret={4}
    />
  );
}
