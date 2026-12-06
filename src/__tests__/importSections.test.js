import { parseImportSections, confirmImportSections } from '../utils/importSections';
import { resumeTextBlocks } from '../utils/resumeTextBlocks';
import { createEmptyCareerProfile } from '../utils/careerProfile';
import { saveDraft, reopenDraft } from '../utils/tailorDrafts';
import { createCareerBackup, parseCareerBackup } from '../utils/careerBackup';
const { TextEncoder, TextDecoder } = require('util');
global.TextEncoder = TextEncoder; global.TextDecoder = TextDecoder;
const { resumeDocxParts } = require('../utils/resumeDocx');
let id = 0;
beforeAll(() => { global.crypto = { randomUUID: () => `import-${id++}` }; });

const fixture = `Name: Alex
Unknown opening text
SUMMARY
Builds tools.
EXPERIENCE
Engineer | Example
Built services in 2020–2024.
Senior Engineer | Second Company
Led delivery.

Ambiguous company / role
Dates unknown
EDUCATION
BSc | College
Honours thesis
PROJECTS
CLI tools
Designed local utilities
CERTIFICATIONS
Cloud Certificate | Example Institute
Verify renewal date
TECHNICAL SKILLS
JavaScript; React
SQL`;

test('maps explicit headings and boundaries without inventing dates or hiding unknown text', () => {
  const result = parseImportSections(fixture);
  expect(result.draft.profile.summary).toBe('Builds tools.');
  expect(result.unassigned).toBe('Unknown opening text');
  expect(result.draft.experiences).toHaveLength(3);
  expect(result.draft.experiences[0]).toMatchObject({ position: 'Engineer', company: 'Example', startDate: '', description: 'Built services in 2020–2024.' });
  expect(result.draft.experiences[2]).toMatchObject({ position: '', company: '', description: 'Ambiguous company / role\nDates unknown' });
  expect(result.draft.education[0].description).toBe('Honours thesis');
  expect(result.draft.skills).toEqual(['JavaScript', 'React', 'SQL']);
});

test('retains all content through source confirmation, save/reopen, backup and export', () => {
  const imported = parseImportSections(fixture);
  imported.draft.projects[0].name = 'Reviewed project';
  const source = confirmImportSections(imported);
  const master = createEmptyCareerProfile();
  const saved = saveDraft(master, { id: 'draft', revision: 0, source, version: source, job: { description: 'Build tools', role: '', company: '' } });
  const restored = parseCareerBackup(createCareerBackup(saved));
  const reopened = reopenDraft(restored.tailorDrafts[0]);
  expect(master.projects).toEqual([]);
  expect(reopened.source.importReview.originalText).toBe(fixture);
  const output = resumeTextBlocks(reopened.version).map(block => block.text).join('\n');
  ['Unknown opening text', 'Honours thesis', 'Verify renewal date', 'Dates unknown', 'Reviewed project', 'CLI tools', 'SQL', 'Second Company', 'Led delivery.'].forEach(value => expect(output).toContain(value));
  const xml = resumeDocxParts(reopened.version)['word/document.xml'];
  expect(xml).toContain('Additional information');
  expect(xml).toContain('Honours thesis');
  expect(xml).not.toContain('originalText');
});

test('keeps unheaded multi-column extraction unassigned for correction and rejects invalid inputs', () => {
  const result = parseImportSections('Alex    Education\nEngineer    College\n2020    2024');
  expect(result.unassigned).toContain('Engineer    College');
  expect(result.draft.profile.summary).toBe('');
  expect(result.draft.experiences).toEqual([]);
  expect(() => parseImportSections('')).toThrow('empty');
  expect(() => parseImportSections('\u0000resume')).toThrow('binary');
  expect(() => parseImportSections('x'.repeat(1024 * 1024 + 1))).toThrow('1 MiB');
});

test.each([
  ['Experience', 'experiences', 'position', 'company'],
  ['Education', 'education', 'degree', 'institution'],
  ['Certifications', 'certifications', 'name', 'issuer'],
])('separates consecutive explicit %s entries without blank paragraphs', (heading, section, first, second) => {
  const result = parseImportSections(`${heading}\nFirst | One\nFirst details\nSecond | Two\nSecond details`);
  expect(result.draft[section]).toHaveLength(2);
  expect(result.draft[section][0]).toMatchObject({ [first]: 'First', [second]: 'One', description: 'First details' });
  expect(result.draft[section][1]).toMatchObject({ [first]: 'Second', [second]: 'Two', description: 'Second details' });
});

test('preserves ambiguous text and pipe-containing bullets without treating them as new entries', () => {
  const body = '- Built API | UI\n• React | SQL\n1. Measured speed | cost\nEmpty |\nA | B | C\nAmbiguous company / role';
  const result = parseImportSections(`Experience\nUnknown opening\nEngineer | Example\n${body}\nProjects\nCLI | Web\nShared details`);
  expect(result.draft.experiences).toHaveLength(2);
  expect(result.draft.experiences[0].description).toBe('Unknown opening');
  expect(result.draft.experiences[1].description).toBe(body);
  expect(result.draft.projects).toHaveLength(1);
  expect(result.draft.projects[0].description).toBe('CLI | Web\nShared details');
});

test('bounds consecutive entries even without blank lines', () => {
  expect(() => parseImportSections('Experience\n' + Array.from({ length: 201 }, (_, i) => `Role ${i} | Company`).join('\n'))).toThrow('too many entries');
});
