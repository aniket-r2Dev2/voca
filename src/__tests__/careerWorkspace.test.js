import { createEmptyCareerProfile } from '../utils/careerProfile';
import { emptyApplication, emptyStory, saveWorkspaceEntry, validWorkspace, safeJobUrl } from '../utils/careerWorkspace';
import { createCareerBackup, parseCareerBackup } from '../utils/careerBackup';
import { sourceSnapshot } from '../utils/tailorDrafts';
const stamp = '2026-12-04T10:00:00.000Z';
const application = { ...emptyApplication(), id:'app-1', company:'Example', role:'Engineer', updatedAt:stamp };
const story = { ...emptyStory(), id:'story-1', title:'A challenging launch', action:'Reviewed the rollout', applicationId:'app-1', updatedAt:stamp };

test('saves and updates workspace records without changing the profile, and backs them up', () => {
  const original = createEmptyCareerProfile(stamp);
  let career = saveWorkspaceEntry(original, 'applications', application);
  career = saveWorkspaceEntry(career, 'interviewStories', story);
  career = saveWorkspaceEntry(career, 'applications', { ...application, status: 'Interview' });
  expect(career.applications).toHaveLength(1);
  expect(career.profile).toEqual(original.profile);
  expect(original.applications).toBeUndefined();
  expect(parseCareerBackup(createCareerBackup(career))).toEqual(career);
  expect(sourceSnapshot(career).applications).toBeUndefined();
  expect(sourceSnapshot(career).interviewStories).toBeUndefined();
  expect(validWorkspace(parseCareerBackup(createCareerBackup(original)))).toBe(true);
});

test.each([
  { url: 'javascript:alert(1)' }, { status: 'Unknown' }, { appliedOn:'2026-02-31' },
  { role:' ' }, { company:'x'.repeat(201) }, { notes:'x'.repeat(10001) },
])('rejects invalid application fields %o without changing existing records', patch => {
  const original = createEmptyCareerProfile(stamp);
  expect(() => saveWorkspaceEntry(original, 'applications', {...application,...patch})).toThrow();
  expect(original.applications).toBeUndefined();
});

test('validates workspace data on backup restore, rejects duplicate IDs and oversized collections', () => {
  const base = createEmptyCareerProfile(stamp);
  const content = JSON.parse(createCareerBackup(base));
  content.careerProfile.applications = [application, application];
  expect(() => parseCareerBackup(JSON.stringify(content))).toThrow('invalid applications');
  expect(validWorkspace({...base, interviewStories:[{...story, result:3}]})).toBe(false);
  expect(validWorkspace({...base, applications:Array.from({length:501},(_,i)=>({...application,id:String(i)}))})).toBe(false);
  expect(safeJobUrl('https://example.com/jobs')).toBe('https://example.com/jobs');
  expect(safeJobUrl('data:text/html,hello')).toBe('');
});
