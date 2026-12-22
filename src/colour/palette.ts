// ABOUTME: Every colour that carries meaning, with one job each, as set out in docs/design-direction.md.
// ABOUTME: tests/unit/colour.test.ts checks that they stay apart for colour-blind readers.

/** Door counts at which the green gets darker: round numbers a reader can repeat. */
export const doorBands = [50, 75, 100, 125, 150];

export const palette = {
  /** Few open doors to many. */
  open: ['#cfe6cd', '#a5d0a6', '#74b27e', '#38834e', '#1c6338', '#06381f'],
  selected: '#ff8412',
  /** The passport the reader compares theirs with, in the picture of that comparison. */
  compared: '#ffd9b0',
  access: {
    F: '#1c6338',
    A: '#38834e',
    T: '#83bd8a',
    E: '#dfeedd',
    /** Between the two answers that it may stand for. */
    V: '#a5e1a0',
    R: '#bdb3a8',
    N: '#2b2723',
    C: '#988e84',
  },
  /** Green while the door is open to the passport; darker while it is open to the other side. */
  relation: {
    both: '#1c6338',
    out: '#83bd8a',
    in: '#7a6e64',
    neither: '#d3cbc2',
    unknown: '#fbfcfa',
  },
  unknown: '#fbfcfa',
  /** Has no mutual visa-free tie, so it belongs to no community. */
  ungrouped: '#bdb3a8',
  /** Marks whose colour means nothing. */
  plain: '#8b958c',
  paper: '#fbfcfa',
  /** Land without a passport in the data. */
  land: '#e9ebe6',
  /** Keyed by the stable group ids in communities.json. */
  communities: {
    west: '#2f62ad',
    commonwealth: '#c4447f',
    eurasia: '#5b2a6e',
    'west-africa': '#e8dc6a',
    gulf: '#7cc4e8',
    'south-asia': '#8a4b38',
    'sudan-syria': '#a99ad6',
  },
} as const;

/** The groups go by their colours: a region or a member in the name would be wrong for many of the others. */
export const communityNames: Record<keyof typeof palette.communities, string> = {
  west: 'blue',
  commonwealth: 'pink',
  eurasia: 'purple',
  'west-africa': 'yellow',
  gulf: 'light blue',
  'south-asia': 'brown',
  'sudan-syria': 'lilac',
};

const DARK_INK = '#12241a';
const LIGHT_INK = '#ffffff';

/** The ink that reads best on a fill. */
export function inkOn(fill: string): string {
  const [red, green, blue] = [1, 3, 5].map((start) => (parseInt(fill.slice(start, start + 2), 16) / 255) ** 2.2);
  const luminance = 0.2126 * red + 0.7152 * green + 0.0722 * blue;
  return luminance > 0.21 ? DARK_INK : LIGHT_INK;
}
