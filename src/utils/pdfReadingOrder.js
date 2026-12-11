import { getImportSectionHeading } from './importSections';

const baselineTolerance = 2;
const columnGap = 24;
const headingOffset = 72;

function textRows(items) {
  const positioned = [];
  for (const { str, dir, transform, width } of items) {
    if (!str.trim()) continue;
    const [scaleX, skewY, skewX, scaleY, x, y] = transform;
    // PDF.js coordinates are in PDF points. Leave rotated, vertical and RTL text in extraction order.
    if (dir !== 'ltr' || !transform.every(Number.isFinite) || !Number.isFinite(width) ||
        width <= 0 || scaleX <= 0 || scaleY <= 0 || skewX !== 0 || skewY !== 0) return [];
    positioned.push({ str, x, y, end: x + width });
  }
  positioned.sort((a, b) => b.y - a.y);
  const rows = [];
  for (const item of positioned) {
    if (!rows.length || rows[rows.length - 1].y - item.y > baselineTolerance) {
      rows.push({ y: item.y, items: [] });
    }
    rows[rows.length - 1].items.push(item);
  }
  return rows;
}

function rowRuns({ items }) {
  const runs = [];
  items.sort((a, b) => a.x - b.x);
  for (const item of items) {
    const previous = runs[runs.length - 1];
    const gap = previous ? item.x - previous.end : Infinity;
    if (gap >= columnGap) {
      runs.push({ x: item.x, end: item.end, text: item.str });
    } else {
      if (gap < -baselineTolerance) return [];
      const space = gap >= 1 && !/\s$/.test(previous.text) && !/^\s/.test(item.str) ? ' ' : '';
      previous.text += space + item.str;
      previous.end = Math.max(previous.end, item.end);
    }
  }
  return runs;
}

export function columnReadingOrder(items) {
  const rows = textRows(items).map(rowRuns);
  if (rows.some(row => !row.length)) return null;
  const headingsByRow = rows.map(row => row.filter(run => getImportSectionHeading(run.text)));
  const firstSection = headingsByRow.findIndex(headings => headings.length);
  if (firstSection < 0) return null;
  const headings = headingsByRow.flat();
  const leftStart = Math.min(...headings.map(heading => heading.x));
  const rightHeadings = headings.filter(heading => heading.x - leftStart >= headingOffset);
  if (!rightHeadings.length) return null;
  const rightStart = Math.min(...rightHeadings.map(heading => heading.x));
  if (rightHeadings.some(heading => heading.x - rightStart >= columnGap)) return null;

  const left = [];
  const right = [];
  for (let index = firstSection; index < rows.length; index++) {
    const leftRuns = [];
    const rightRuns = [];
    for (const run of rows[index]) {
      if (run.end <= rightStart - columnGap) leftRuns.push(run.text);
      else if (run.x >= rightStart - baselineTolerance) rightRuns.push(run.text);
      else return null; // A line in the body crosses the proposed gutter.
    }
    if (leftRuns.length > 1 || rightRuns.length > 1) return null;
    if (leftRuns.length) left.push({ index, text: leftRuns[0].trim() });
    if (rightRuns.length) right.push({ index, text: rightRuns[0].trim() });
  }
  // Both columns must start at recognizable sections and run alongside each other.
  if (left.length < 2 || right.length < 2 ||
      !getImportSectionHeading(left[0].text) || !getImportSectionHeading(right[0].text) ||
      left[0].index >= right[right.length - 1].index ||
      right[0].index >= left[left.length - 1].index) return null;

  const header = rows.slice(0, firstSection).map(row => row.map(run => run.text).join(' ').trim());
  return [...header, ...left.map(line => line.text), ...right.map(line => line.text)].join('\n');
}
