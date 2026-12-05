import React, { useState } from 'react';
import { Plus, MessagesSquare } from 'lucide-react';
import useCareerStore from '../hooks/useCareerStore';
import PageHeading from '../components/layout/PageHeading';
import { emptyStory, saveWorkspaceEntry, validWorkspace } from '../utils/careerWorkspace';
const prompts = [
  ['Introduce yourself', 'Give a short overview of your recent work, the strengths you bring, and why this role interests you.'],
  ['Talk about a difficult problem', 'What was the situation? What did you personally do? Explain the trade-offs and the result, using only details you can support.'],
  ['Explain a disagreement', 'How did you understand the other perspective, work toward a decision, and reflect on the outcome?'],
  ['Discuss a setback', 'Describe what went wrong, what you learned, and how you changed your approach.'],
  ['Ask thoughtful questions', 'What would success look like in the first six months? What is the team’s biggest challenge right now?'],
];
export default function Interviews() {
  const { careerProfile, write } = useCareerStore();
  const [editing, setEditing] = useState(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const valid = careerProfile && validWorkspace(careerProfile);
  const stories = valid ? careerProfile.interviewStories || [] : [];
  const applications = valid ? careerProfile.applications || [] : [];
  const begin = entry => { setEditing(entry); setError(''); setMessage(''); };
  const save = e => {
    e.preventDefault(); setError('');
    const entry = { ...editing, title: editing.title.trim(), id: editing.id || crypto.randomUUID(), updatedAt: new Date().toISOString() };
    if (write(current => saveWorkspaceEntry(current, 'interviewStories', entry), err => setError(err.message))) { setEditing(null); setMessage('Interview story saved on this device.'); }
  };
  return <div className="career-page"><PageHeading title="Tell your story with confidence." eyebrow="INTERVIEW PREP" action={<button className="primary-button" disabled={!valid} onClick={() => begin(emptyStory())}><Plus size={18} aria-hidden="true" />Add a story</button>}>Turn real experience into clear answers. Prepare, reflect, and practice at your own pace.</PageHeading>
    {(!valid || error) && <p role="alert" className="error-notice">{error || 'Saved workspace data could not be read. Restore a valid backup in Settings & data.'}</p>}{message && <p role="status" className="success-notice">{message}</p>}
    {editing && <section className="panel editor-panel" aria-label="Interview story editor"><h2>{editing.id ? 'Edit story' : 'New STAR story'}</h2><p className="muted">Situation, task, action, result. Be specific about your contribution; leave unknown details blank.</p><form className="workspace-form" onSubmit={save}><label>Story title<input autoFocus required maxLength={200} value={editing.title} onChange={e => setEditing({ ...editing, title: e.target.value })} /></label><label>Related application<select aria-label="Related application" value={editing.applicationId} onChange={e => setEditing({ ...editing, applicationId: e.target.value })}><option value="">General preparation</option>{editing.applicationId && !applications.some(a => a.id === editing.applicationId) && <option value={editing.applicationId}>Previous application (unavailable)</option>}{applications.map(a => <option key={a.id} value={a.id}>{a.role} at {a.company}</option>)}</select></label><div className="form-grid">{[['situation','Situation','Set the scene.'],['task','Task','What were you responsible for?'],['action','Action','What did you personally do?'],['result','Result','What changed, and what did you learn?']].map(([key,label,hint]) => <label key={key}>{label}<textarea aria-label={label} rows={5} maxLength={10000} placeholder={hint} value={editing[key]} onChange={e => setEditing({ ...editing, [key]: e.target.value })} /></label>)}</div><div className="button-row"><button type="submit" className="primary-button">Save story</button><button type="button" className="secondary-button" onClick={() => setEditing(null)}>Cancel</button></div></form></section>}
    <div className="overview-columns"><section className="panel"><div className="section-title"><h2>Your story bank</h2><span className="muted">{stories.length} saved</span></div>{stories.length ? <div className="story-list">{stories.map(story => <article key={story.id} aria-label={story.title}><h3>{story.title}</h3>{story.applicationId && <p className="muted">{applications.find(a => a.id === story.applicationId)?.company || 'Previous application'}</p>}<details><summary>Review your answer</summary>{['situation','task','action','result'].map(key => <div key={key} className="story-part"><h4>{key}</h4><p className="preserve-lines">{story[key] || 'Not filled in yet.'}</p></div>)}</details><div className="button-row"><button className="text-button" onClick={() => begin({ ...story })}>Edit story</button><button className="text-button danger-text" onClick={() => { if (window.confirm(`Delete the story “${story.title}”?`) && write(current => { if (!validWorkspace(current)) throw new Error('Saved data is invalid.'); return { ...current, interviewStories: (current.interviewStories || []).filter(r => r.id !== story.id) }; }, err => setError(err.message))) setMessage('Story deleted.'); }}>Delete story</button></div></article>)}</div> : <div className="quiet-empty"><MessagesSquare size={30} aria-hidden="true" /><h3>Start with one real example.</h3><p>A challenging project, a lesson learned, or a moment you helped your team. Save it here for your next conversation.</p></div>}</section>
    <section className="panel"><div className="section-title"><h2>Practice prompts</h2></div><p className="muted">Use these general prompts to rehearse aloud. Answers are not recorded or scored.</p><div className="practice-prompts">{prompts.map(([title,detail]) => <details key={title}><summary>{title}</summary><p>{detail}</p></details>)}</div></section></div>
  </div>;
}
