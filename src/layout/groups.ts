// ABOUTME: Packs groups of tiles into labelled blocks that fill a box, for communities and passport queues.
// ABOUTME: Finds the largest tile that still lets every block fit, reading down one column and then the next.
import { LINE_HEIGHT, textWidth, wrapText } from './labels.ts';
import { isNarrow, tileAt, type Box, type Placement } from './placement.ts';

export interface Group {
  /** Set for a group of countries that the data has a code for. */
  id?: string;
  text: string;
  /** The name for a picture without room for all of it. */
  shortText?: string;
  members: string[];
  /** A second, lighter text under the name. */
  detail?: string;
  /** The part of the detail that matters most, for a picture without room for all of it. */
  shortDetail?: string;
  /** Drawn before the name, when the tiles themselves have another colour. */
  colour?: string;
}

export interface GroupLabel {
  text: string;
  /** The name, broken where it is wider than its column. The number stands after the last line. */
  lines: string[];
  colour?: string;
  count: number;
  /** Start of the label's baseline. */
  x: number;
  y: number;
  /** The detail, broken into lines that fit the column. They follow under the name. */
  detail: string[];
}

export interface PackedGroups {
  places: Map<string, Placement>;
  /** In the order the groups were given. */
  labels: GroupLabel[];
  labelSize: number;
}

const LARGEST_CELL = 44;
const SMALLEST_CELL = 4.5;
/** Only where larger tiles would leave some countries out of the picture. */
const LAST_RESORT_CELL = 3;
/** Details may not make the tiles smaller than this. */
const SMALLEST_CELL_WITH_DETAILS = 12;
const SMALLEST_CELL_WITH_SHORT_DETAILS = 5.5;
/** Names of this size are the last resort, because they let more columns stand side by side. */
export const SMALLEST_LABEL = 11;
const CELL_STEP = 0.5;
/** Share of a cell that the tile covers; the rest is the gap between tiles. */
const TILE_SHARE = 0.9;
/** Size of the detail text and its line, compared to the name. */
export const DETAIL_SIZE = 0.85;
const DETAIL_LINE = 1.15;
/** The room for a colour before a name, compared to the size of the name. */
export const SWATCH_SHARE = 1.05;
/** Space between two columns, compared to the size of a name. */
const COLUMN_GAP = 1.5;

/** A name and its number, which stays on the line of the last word. */
const heading = ({ text, members }: Group) => `${text}\u00a0${members.length}`;

/** Width of the widest name with its colour, or of its widest word when names may break into lines. In sizes of a name. */
const widestLabel = (groups: Group[], canBreak = false) => Math.max(...groups.map((group) => (
  Math.max(...(canBreak ? heading(group).split(' ') : [heading(group)]).map((part) => textWidth(part, 1))) + (group.colour ? SWATCH_SHARE : 0)
)));

export function packGroups(groups: Group[], box: Box): PackedGroups {
  const withShortDetails = groups.map(({ shortDetail, ...group }) => ({ ...group, detail: shortDetail ?? group.detail }));
  const shortened = withShortDetails.map(({ shortText, ...group }) => ({ ...group, text: shortText ?? group.text }));
  const withoutDetails = shortened.map(({ detail, ...group }) => group);
  const labelSize = Math.min(isNarrow(box) ? 14 : 19, box.width / widestLabel(groups));
  const smallLabel = Math.min(labelSize, SMALLEST_LABEL);

  // The tiles come first: a small picture has short details or none.
  const attempts = [
    { content: groups, smallest: SMALLEST_CELL_WITH_DETAILS, size: labelSize },
    { content: withShortDetails, smallest: SMALLEST_CELL_WITH_SHORT_DETAILS, size: labelSize, canBreak: true },
    { content: shortened, smallest: SMALLEST_CELL_WITH_SHORT_DETAILS, size: labelSize, canBreak: true },
    { content: withoutDetails, smallest: SMALLEST_CELL, size: labelSize },
    { content: withoutDetails, smallest: SMALLEST_CELL, size: smallLabel },
    { content: withoutDetails, smallest: LAST_RESORT_CELL, size: smallLabel, canBreak: true },
  ];
  for (const { content, smallest, size, canBreak } of attempts) {
    const columnGap = size * COLUMN_GAP;
    const mostColumns = Math.max(1, Math.floor((box.width + columnGap) / (widestLabel(content, canBreak) * size + columnGap)));
    for (let cell = LARGEST_CELL; cell >= smallest; cell -= CELL_STEP) {
      for (let columns = 1; columns <= mostColumns; columns++) {
        const packed = pack(content, box, cell, columns, size);
        if (packed) return packed;
      }
    }
  }
  // Too little room for everyone: run over the bottom rather than draw tiles nobody can see.
  return pack(withoutDetails, { width: box.width, height: Infinity }, SMALLEST_CELL, 1, labelSize)!;
}

/** Returns undefined when the groups need more columns than there are. */
function pack(groups: Group[], box: Box, cell: number, columns: number, labelSize: number): PackedGroups | undefined {
  const nameHeight = labelSize * 1.35;
  const groupGap = labelSize * 0.45;
  const columnGap = labelSize * COLUMN_GAP;
  const columnWidth = (box.width - columnGap * (columns - 1)) / columns;
  const perRow = Math.floor(columnWidth / cell);
  const places = new Map<string, Placement>();
  const labels: GroupLabel[] = [];
  let column = 0;
  let bottom = 0;

  for (const group of groups) {
    const { text, members, colour, detail = '' } = group;
    const names = wrapText(heading(group), columnWidth - (colour ? labelSize * SWATCH_SHARE : 0), labelSize);
    const details = detail ? wrapText(detail, columnWidth, labelSize * DETAIL_SIZE) : [];
    const labelHeight = nameHeight + (names.length - 1) * labelSize * LINE_HEIGHT + details.length * labelSize * DETAIL_LINE;
    const height = labelHeight + Math.ceil(members.length / perRow) * cell;
    if (bottom > 0 && bottom + height > box.height) {
      column += 1;
      bottom = 0;
    }
    if (column === columns || height > box.height) return undefined;

    const left = column * (columnWidth + columnGap);
    const top = bottom + labelHeight;
    labels.push({
      text, colour, count: members.length, x: left, y: top - labelHeight + nameHeight * 0.7,
      lines: names.map((line) => line.split('\u00a0')[0]), detail: details,
    });
    members.forEach((code, i) => {
      const [x, y] = [left + ((i % perRow) + 0.5) * cell, top + (Math.floor(i / perRow) + 0.5) * cell];
      places.set(code, tileAt(x, y, cell * TILE_SHARE));
    });
    bottom += height + groupGap;
  }
  return { places, labels, labelSize };
}
