// ABOUTME: Tests that names find free space next to their marks and never cover data or each other.
// ABOUTME: Also tests the estimate of how wide a text will be.
import { describe, expect, it } from 'vitest';
import { crosses, overlap, placeLabels, textWidth, wrapText, type Rect } from '../../src/layout/labels.ts';

const box = { width: 400, height: 300 };
const mark = (x: number, y: number, size = 10): Rect => ({ left: x, top: y, right: x + size, bottom: y + size });

describe('placeLabels', () => {
  it('writes a name right beside its mark when there is room', () => {
    const [label] = placeLabels([{ text: 'Kenya', mark: mark(100, 100) }], { marks: [mark(100, 100)] }, box, 16);
    expect(label.leader).toBeUndefined();
    expect(Math.min(Math.abs(label.rect.left - 110), Math.abs(label.rect.right - 100))).toBeLessThan(10);
  });

  it('keeps clear of every mark, of other labels and of the edge', () => {
    const marks = Array.from({ length: 60 }, (_, i) => mark(100 + (i % 10) * 12, 100 + Math.floor(i / 10) * 12));
    const names = [0, 25, 34, 59].map((i) => ({ text: `Country ${i}`, mark: marks[i] }));
    const labels = placeLabels(names, { marks }, box, 16);
    expect(labels).toHaveLength(names.length);
    labels.forEach((label, i) => {
      for (const obstacle of marks) expect(overlap(label.rect, obstacle)).toBe(false);
      for (const other of labels.slice(i + 1)) expect(overlap(label.rect, other.rect)).toBe(false);
      expect(label.rect.left).toBeGreaterThanOrEqual(0);
      expect(label.rect.right).toBeLessThanOrEqual(box.width);
    });
  });

  it('draws a line to a mark it could not stand beside', () => {
    const marks = Array.from({ length: 81 }, (_, i) => mark(100 + (i % 9) * 11, 100 + Math.floor(i / 9) * 11));
    const [label] = placeLabels([{ text: 'Nauru', mark: marks[40] }], { marks }, box, 16);
    expect(label.leader).toBeDefined();
  });

  it('never draws that line through words, and never writes across a line', () => {
    const marks = Array.from({ length: 81 }, (_, i) => mark(100 + (i % 9) * 11, 100 + Math.floor(i / 9) * 11));
    const words = [{ left: 60, top: 60, right: 340, bottom: 90 }];
    const names = [40, 41, 49, 31].map((i) => ({ text: `Country ${i}`, mark: marks[i] }));
    const labels = placeLabels(names, { marks, words }, box, 16);
    expect(labels.length).toBeGreaterThan(1);
    for (const { leader } of labels) {
      expect(crosses(leader!, words[0])).toBe(false);
      for (const { rect, leader: own } of labels) if (own !== leader) expect(crosses(leader!, rect)).toBe(false);
    }
  });

  it('looks no further than it may reach', () => {
    const marks = Array.from({ length: 81 }, (_, i) => mark(100 + (i % 9) * 11, 100 + Math.floor(i / 9) * 11));
    expect(placeLabels([{ text: 'Nauru', mark: marks[40] }], { marks }, box, 16, { reach: 20 })).toEqual([]);
  });

  it('leaves a name out rather than cover data', () => {
    const wall = { left: 0, top: 0, right: 400, bottom: 300 };
    expect(placeLabels([{ text: 'Nauru', mark: mark(200, 150) }], { marks: [wall] }, box, 16)).toEqual([]);
  });
});

describe('names of marks in a column', () => {
  it('get a line as soon as they do not stand beside their own mark', () => {
    const mark = (top: number) => ({ left: 0, right: 10, top, bottom: top + 3 });
    const names = [{ text: 'Second', mark: mark(103) }, { text: 'First', mark: mark(100) }];
    const placed = placeLabels(names, { marks: names.map((name) => name.mark) }, { width: 200, height: 200 }, 16, { isColumn: true });
    expect(placed).toHaveLength(2);
    for (const { mark: own, rect, leader } of placed) {
      const isBeside = rect.top <= own.bottom && own.top <= rect.bottom;
      expect(leader !== undefined).toBe(!isBeside);
    }
    expect(placed.some(({ leader }) => leader)).toBe(true);
  });
});

describe('crosses', () => {
  const rect = { left: 10, top: 10, right: 20, bottom: 20 };

  it('knows whether a line touches a rectangle', () => {
    expect(crosses({ x1: 0, y1: 0, x2: 30, y2: 30 }, rect)).toBe(true);
    expect(crosses({ x1: 15, y1: 12, x2: 15, y2: 13 }, rect)).toBe(true);
    expect(crosses({ x1: 0, y1: 15, x2: 9, y2: 15 }, rect)).toBe(false);
    expect(crosses({ x1: 0, y1: 12, x2: 12, y2: 0 }, rect)).toBe(false);
  });
});

describe('textWidth', () => {
  it('grows with the text and its size', () => {
    expect(textWidth('Mali', 16)).toBeLessThan(textWidth('Malaysia', 16));
    expect(textWidth('Mali', 32)).toBeCloseTo(2 * textWidth('Mali', 16));
    expect(textWidth('Illi', 16)).toBeLessThan(textWidth('MWMW', 16));
  });
});

describe('wrapText', () => {
  it('breaks lines between words and keeps every word', () => {
    const lines = wrapText('Albania, Bosnia and Herzegovina, Chile, Israel', 120, 14);
    expect(lines.length).toBeGreaterThan(1);
    expect(lines.join(' ')).toBe('Albania, Bosnia and Herzegovina, Chile, Israel');
    for (const line of lines) expect(textWidth(line, 14)).toBeLessThanOrEqual(120);
  });
});
