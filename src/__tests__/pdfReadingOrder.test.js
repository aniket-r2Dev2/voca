import { columnReadingOrder } from '../utils/pdfReadingOrder';

function item(str, x, y, width = str.length * 5) {
  return { str, dir: 'ltr', transform: [10, 0, 0, 10, x, y], width };
}

const columns = [
  item('Name: Alex Example', 30, 800),
  item('Skills', 350, 740),
  item('SQL', 350, 690),
  item('Education', 350, 670),
  item('BSc | College', 350, 650),
  item('Work', 30, 720, 22),
  item('Experience:', 55, 720),
  item('Engineer | Example', 30, 700),
  item('Built services.', 32, 680),
];

test('reads independent columns in visual order with a shared header and staggered baselines', () => {
  expect(columnReadingOrder(columns)).toBe([
    'Name: Alex Example',
    'Work Experience:',
    'Engineer | Example',
    'Built services.',
    'Skills',
    'SQL',
    'Education',
    'BSc | College',
  ].join('\n'));
});

test.each([
  ['a line spanning the body gutter', [...columns, item('A full-width line', 30, 660, 450)]],
  ['an additional cell on the same row', [...columns, item('2024', 450, 650)]],
  ['text with an unsupported direction', [...columns, { ...item('Text', 30, 660), dir: 'rtl' }]],
  ['overlapping text', [...columns, item('Repeated text', 35, 700)]],
  ['a table without section headings', [item('Role', 30, 720), item('Company', 350, 720), item('Engineer', 30, 700), item('Example', 350, 700)]],
  ['two sequential sections with different indents', [item('Experience', 30, 720), item('Engineer', 30, 700), item('Education', 350, 680), item('BSc', 350, 660)]],
  ['a right column without body text', [item('Experience', 30, 720), item('Education', 350, 720), item('Engineer', 30, 700)]],
])('keeps extraction order for %s', (_reason, items) => {
  expect(columnReadingOrder(items)).toBeNull();
});
