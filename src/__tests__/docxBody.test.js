import { extractDocxBody } from '../utils/docxBody';

const types = '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>';
const body = inner => '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>' + inner + '</w:body></w:document>';
const paragraph = text => `<w:p><w:r><w:t>${text}</w:t></w:r></w:p>`;
const cell = (text, properties = '') => `<w:tc>${properties}${text.split('\n').map(paragraph).join('')}</w:tc>`;
const row = (...cells) => '<w:tr>' + cells.join('') + '</w:tr>';
const columnGrid = '<w:tblGrid><w:gridCol w:w="5400"/><w:gridCol w:w="3600"/></w:tblGrid>';
const table = (...rows) => '<w:tbl>' + columnGrid + rows.join('') + '</w:tbl>';

test('joins runs, preserves paragraph/table order, and excludes deleted text', () => {
  const xml = body('<w:p><w:r><w:t>Alex </w:t></w:r><w:r><w:t>Smith</w:t></w:r></w:p><w:tbl><w:tr><w:tc><w:p><w:r><w:t>IAM</w:t><w:tab/><w:t>Engineer</w:t></w:r></w:p></w:tc></w:tr></w:tbl><w:del><w:r><w:t>Old text</w:t></w:r></w:del>');
  expect(extractDocxBody(types, xml)).toBe('Alex Smith\n\nIAM\tEngineer');
});
test('rejects active DTDs, unsupported package types, corrupt XML and image-only bodies', () => {
  expect(() => extractDocxBody(types, '<!DOCTYPE w:document>' + body(''))).toThrow('complex');
  expect(() => extractDocxBody('<Types/>', body(''))).toThrow('standard');
  expect(() => extractDocxBody(types, '<invalid')).toThrow('Invalid Word XML');
  expect(() => extractDocxBody(types, body('<w:p><w:drawing/></w:p>'))).toThrow('No editable body text');
});

test('keeps adjacent table cells separate without inventing column relationships', () => {
  const xml = body(table(row(cell('Engineer at Example'), cell('BSc at College')), row(cell('2020–2024'), cell('Dates need review'))));
  expect(extractDocxBody(types, xml)).toBe('Engineer at Example\n\nBSc at College\n\n2020–2024\n\nDates need review');
});

test('reads labeled layout columns down before across and preserves the surrounding paragraphs', () => {
  const xml = body(paragraph('Name: Alex') + table(
    row(cell('Experience'), cell('Education')),
    row(cell('Engineer | Example\nBuilt tools.'), cell('BSc | College')),
    row(cell('Senior Engineer | Second Company\nLed delivery.'), cell('')),
    row(cell(''), cell('Skills\nSQL')),
  ) + paragraph('Projects') + paragraph('CLI project'));
  expect(extractDocxBody(types, xml)).toBe(
    'Name: Alex\nExperience\nEngineer | Example\nBuilt tools.\nSenior Engineer | Second Company\nLed delivery.' +
    '\nEducation\nBSc | College\nSkills\nSQL\nProjects\nCLI project',
  );
});

test.each([
  ['vertical merges', row(cell('Built tools.', '<w:tcPr><w:vMerge/></w:tcPr>'), cell('SQL'))],
  ['spanning cells', row(cell('Built tools.', '<w:tcPr><w:gridSpan w:val="2"/></w:tcPr>')) + row(cell('SQL'), cell(''))],
  ['nested tables', row(cell('Built tools.', '<w:tbl>' + row(cell('Nested note')) + '</w:tbl>'), cell('SQL'))],
])('preserves the complete document order with %s', (_layout, rows) => {
  const xml = body(table(row(cell('Experience'), cell('Skills')), rows));
  const orderedText = extractDocxBody(types, xml).split(/\n+/);
  const expected = ['Experience', 'Skills', 'Built tools.', 'SQL'];
  if (_layout === 'nested tables') expected.splice(2, 0, 'Nested note');
  expect(orderedText).toEqual(expected);
});
