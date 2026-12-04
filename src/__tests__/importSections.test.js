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
  expect(result.draft.experiences).toHaveLength(2);
  expect(result.draft.experiences[0]).toMatchObject({ position: 'Engineer', company: 'Example', startDate: '', description: 'Built services in 2020–2024.' });
  expect(result.draft.experiences[1]).toMatchObject({ position: '', company: '', description: 'Ambiguous company / role\nDates unknown' });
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
  ['Unknown opening text', 'Honours thesis', 'Verify renewal date', 'Dates unknown', 'Reviewed project', 'CLI tools', 'SQL'].forEach(value => expect(output).toContain(value));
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
