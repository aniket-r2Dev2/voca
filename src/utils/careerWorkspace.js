export const applicationStatuses = ['Saved', 'Applied', 'Interview', 'Offer', 'Rejected', 'Withdrawn'];
export const emptyApplication = () => ({ company: '', role: '', url: '', status: 'Saved', appliedOn: '', nextStep: '', followUpOn: '', notes: '', draftId: '' });
export const emptyStory = () => ({ title: '', situation: '', task: '', action: '', result: '', applicationId: '' });
const bounded = (value, max = 10000) => typeof value === 'string' && value.length <= max;
const date = value => value === '' || (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value)) && new Date(value).toISOString().slice(0,10) === value);
const collection = (rows, validator) => rows === undefined || (Array.isArray(rows) && rows.length <= 500 && new Set(rows.map(r => r?.id)).size === rows.length && rows.every(row => row && bounded(row.id,100) && row.id && bounded(row.updatedAt,40) && !Number.isNaN(Date.parse(row.updatedAt)) && validator(row)));
export const safeJobUrl = value => { try { const url = new URL(value); return ['https:', 'http:'].includes(url.protocol) ? url.href : ''; } catch { return ''; } };
export const validApplications = rows => collection(rows, r => bounded(r.company,200) && r.company.trim() && bounded(r.role,200) && r.role.trim() && bounded(r.url,2000) && (!r.url || safeJobUrl(r.url)) && applicationStatuses.includes(r.status) && date(r.appliedOn) && date(r.followUpOn) && bounded(r.nextStep,500) && bounded(r.notes) && bounded(r.draftId,100));
export const validStories = rows => collection(rows, r => bounded(r.title,200) && r.title.trim() && ['situation','task','action','result'].every(key => bounded(r[key])) && bounded(r.applicationId,100));
export const validWorkspace = career => validApplications(career.applications) && validStories(career.interviewStories);
export function saveWorkspaceEntry(career, collectionName, entry) {
  if (!['applications','interviewStories'].includes(collectionName) || !validWorkspace(career)) throw new Error('Saved career workspace data is invalid. Restore a valid backup before editing.');
  const current = career[collectionName] || [];
  const rows = current.some(r => r.id === entry.id) ? current.map(r => r.id === entry.id ? entry : r) : [...current, entry];
  const updated = { ...career, [collectionName]: rows };
  if (!validWorkspace(updated)) throw new Error('Check the required fields, dates and website URL. Each collection can hold up to 500 entries.');
  return updated;
}
