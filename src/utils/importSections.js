import { createEmptyCareerProfile } from './careerProfile';
import { parseResumeText, RESUME_IMPORT_MAX_BYTES } from './resumeImport';

export const importCollections = {
  experiences: { label: 'Experience', fields: { position: 'Role', company: 'Company', startDate: 'Start date', endDate: 'End date', location: 'Location', description: 'Description' } },
  education: { label: 'Education', fields: { degree: 'Degree', institution: 'Institution', startYear: 'Start year', endYear: 'End year', description: 'Description' } },
  projects: { label: 'Projects', fields: { name: 'Project name', technologies: 'Technologies', url: 'Project URL', description: 'Description' } },
  certifications: { label: 'Certifications', fields: { name: 'Certification name', issuer: 'Issuer', issueDate: 'Issue date', description: 'Description' } },
};
const headings = {
  summary: 'summary', 'professional summary': 'summary', profile: 'summary',
  experience: 'experiences', 'work experience': 'experiences', 'professional experience': 'experiences', 'employment history': 'experiences',
  education: 'education', projects: 'projects', 'personal projects': 'projects',
  certifications: 'certifications', certificates: 'certifications',
  skills: 'skills', 'technical skills': 'skills', 'skills and technologies': 'skills',
};
const labels = { name: 'fullName', 'full name': 'fullName', email: 'email', phone: 'phone', headline: 'headline', location: 'location', linkedin: 'linkedin', website: 'website' };

export function importEntry(section, text = '', id = crypto.randomUUID()) {
  const entry = { id, ...Object.fromEntries(Object.keys(importCollections[section].fields).map(key => [key, ''])), description: text };
  if (section === 'experiences') Object.assign(entry, { current: false, skills: [], achievements: [] });
  const [header, ...body] = text.split('\n');
  const parts = header.split('|').map(value => value.trim());
  if (parts.length === 2 && parts.every(Boolean)) {
    const keys = { experiences: ['position', 'company'], education: ['degree', 'institution'], certifications: ['name', 'issuer'] }[section];
    if (keys) { entry[keys[0]] = parts[0]; entry[keys[1]] = parts[1]; entry.description = body.join('\n'); }
  }
  // Ambiguous role/company lines and dates stay as text for explicit correction.
  return entry;
}

export function parseImportSections(text) {
  if (new Blob([text]).size > RESUME_IMPORT_MAX_BYTES) throw new Error('Use up to 1 MiB of resume text.');
  const { source } = parseResumeText(text); // Shared empty/binary validation.
  const draft = createEmptyCareerProfile();
  const unassigned = [];
  let section = 'unassigned';
  let lines = [];
  const flush = () => {
    const value = lines.join('\n').trim(); lines = [];
    if (!value) return;
    if (section === 'summary') draft.profile.summary = [draft.profile.summary, value].filter(Boolean).join('\n\n');
    else if (section === 'skills') draft.skills.push(...value.split(/\n|,|;/).map(v => v.trim()).filter(Boolean));
    else if (importCollections[section]) {
      value.split(/\n\s*\n/).filter(Boolean).forEach(block => draft[section].push(importEntry(section, block)));
    } else unassigned.push(value);
  };
  source.split('\n').forEach(line => {
    const heading = line.trim().replace(/:$/, '').toLowerCase();
    if (Object.hasOwn(headings, heading)) { flush(); section = headings[heading]; return; }
    if (section === 'unassigned') {
      const match = line.match(/^\s*([^:]+):\s*(.+)$/);
      const label = match?.[1].trim().toLowerCase();
      const key = Object.hasOwn(labels, label) ? labels[label] : null;
      if (key && !draft.profile[key]) { draft.profile[key] = match[2].trim(); return; }
    }
    lines.push(line);
  });
  flush();
  const count = Object.keys(importCollections).reduce((n, key) => n + draft[key].length, 0);
  if (count > 200 || draft.skills.length > 500) throw new Error('This import has too many entries. Split the resume into a smaller document and try again.');
  return { draft, originalText: source, unassigned: unassigned.join('\n\n') };
}

export function confirmImportSections(review) {
  const text = JSON.stringify(review);
  if (new Blob([text]).size > 3 * RESUME_IMPORT_MAX_BYTES) throw new Error('The edited resume is too large. Shorten it before continuing.');
  return { ...review.draft, importReview: { originalText: review.originalText, unassigned: review.unassigned } };
}
