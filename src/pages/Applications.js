import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Search, BriefcaseBusiness } from 'lucide-react';
import useCareerStore from '../hooks/useCareerStore';
import PageHeading from '../components/layout/PageHeading';
import { validDrafts } from '../utils/tailorDrafts';
import { applicationStatuses, emptyApplication, safeJobUrl, saveWorkspaceEntry, validWorkspace } from '../utils/careerWorkspace';

export default function Applications() {
  const { careerProfile, write } = useCareerStore();
  const [editing, setEditing] = useState(null);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('All');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const valid = careerProfile && validWorkspace(careerProfile);
  const rows = valid ? careerProfile.applications || [] : [];
  const drafts = validDrafts(careerProfile?.tailorDrafts) ? careerProfile?.tailorDrafts || [] : [];
  const filtered = rows.filter(row => (status === 'All' || row.status === status) && `${row.role} ${row.company}`.toLowerCase().includes(search.toLowerCase())).sort((a,b) => b.updatedAt.localeCompare(a.updatedAt));
  const change = (key, value) => setEditing({ ...editing, [key]: value });
  const begin = entry => { setEditing(entry); setMessage(''); setError(''); };
  const save = e => {
    e.preventDefault(); setError('');
    const entry = { ...editing, company: editing.company.trim(), role: editing.role.trim(), url: editing.url.trim(), id: editing.id || crypto.randomUUID(), updatedAt: new Date().toISOString() };
    if (write(current => saveWorkspaceEntry(current, 'applications', entry), err => setError(err.message))) { setEditing(null); setMessage('Application saved on this device.'); }
  };
  const remove = entry => {
    if (!window.confirm(`Delete the application for ${entry.role} at ${entry.company}? Interview stories will be kept.`)) return;
    if (write(current => {
      if (!validWorkspace(current)) throw new Error('Saved data is invalid. Restore a valid backup.');
      return { ...current, applications: (current.applications || []).filter(r => r.id !== entry.id), interviewStories: (current.interviewStories || []).map(r => r.applicationId === entry.id ? { ...r, applicationId: '' } : r) };
    }, err => setError(err.message))) setMessage('Application deleted.');
  };
  return <div className="career-page"><PageHeading title="Keep your next move in sight." eyebrow="APPLICATIONS" action={<button className="primary-button" disabled={!valid} onClick={() => begin(emptyApplication())}><Plus size={18} aria-hidden="true" />Add application</button>}>Every opportunity, its status, and the next step. Saved privately on this device.</PageHeading>
    {(!valid || error) && <p role="alert" className="error-notice">{error || 'Saved workspace data could not be read. Restore a valid backup in Settings & data.'}</p>}
    {message && <p role="status" className="success-notice">{message}</p>}
    {editing && <section className="panel editor-panel" aria-label="Application editor"><h2>{editing.id ? 'Edit application' : 'New application'}</h2><form onSubmit={save} className="workspace-form"><div className="form-grid">
      <label>Company<input autoFocus required maxLength={200} value={editing.company} onChange={e => change('company', e.target.value)} /></label>
      <label>Role<input required maxLength={200} value={editing.role} onChange={e => change('role', e.target.value)} /></label>
      <label>Job link<input type="url" maxLength={2000} placeholder="https://" value={editing.url} onChange={e => change('url', e.target.value)} /></label>
      <label>Application status<select aria-label="Application status" value={editing.status} onChange={e => change('status', e.target.value)}>{applicationStatuses.map(s => <option key={s}>{s}</option>)}</select></label>
      <label>Applied on<input type="date" value={editing.appliedOn} onChange={e => change('appliedOn', e.target.value)} /></label>
      <label>Follow-up date<input type="date" value={editing.followUpOn} onChange={e => change('followUpOn', e.target.value)} /></label>
    </div><label>Next step<input maxLength={500} placeholder="For example, follow up with the recruiter" value={editing.nextStep} onChange={e => change('nextStep', e.target.value)} /></label>
    <label>Linked resume<select aria-label="Linked resume" value={editing.draftId} onChange={e => change('draftId', e.target.value)}><option value="">No linked resume</option>{editing.draftId && !drafts.some(d => d.id === editing.draftId) && <option value={editing.draftId}>Previously linked resume (unavailable)</option>}{drafts.map(d => <option key={d.id} value={d.id}>{d.job?.role || d.job?.description?.slice(0,80) || 'Saved resume'}</option>)}</select></label>
    <label>Application notes<textarea aria-label="Application notes" rows={4} maxLength={10000} value={editing.notes} onChange={e => change('notes', e.target.value)} /></label><p className="muted">Dates help you plan here. Voca does not send reminders or submit applications.</p><div className="button-row"><button className="primary-button" type="submit">Save application</button><button className="secondary-button" type="button" onClick={() => setEditing(null)}>Cancel</button></div></form></section>}
    <div className="panel"><div className="application-toolbar"><label className="search-field"><Search size={18} aria-hidden="true" /><input aria-label="Search applications" placeholder="Search roles or companies" value={search} onChange={e => setSearch(e.target.value)} /></label><label className="filter-field">Status<select aria-label="Filter application status" value={status} onChange={e => setStatus(e.target.value)}><option>All</option>{applicationStatuses.map(s => <option key={s}>{s}</option>)}</select></label></div>
    {filtered.length ? <ul className="application-list">{filtered.map(entry => <li key={entry.id}><article aria-label={`${entry.role} at ${entry.company}`}><div className="application-title"><div><h2>{entry.role}</h2><p>{entry.company}</p></div><span className={`status-pill status-${entry.status.toLowerCase()}`}>{entry.status}</span></div><div className="application-details">{entry.appliedOn && <span>Applied <time>{entry.appliedOn}</time></span>}{entry.followUpOn && <span>Follow up <time>{entry.followUpOn}</time></span>}</div>{entry.nextStep && <p className="next-action"><strong>Next step</strong> {entry.nextStep}</p>}{entry.notes && <details><summary>Notes</summary><p className="preserve-lines">{entry.notes}</p></details>}{entry.draftId && <p className="muted">Resume: {drafts.find(d => d.id === entry.draftId)?.job?.role || (drafts.some(d => d.id === entry.draftId) ? 'Saved resume' : 'Previously linked resume is unavailable')}</p>}<div className="button-row"><button className="text-button" onClick={() => begin({ ...entry })}>Edit application</button>{entry.url && <a href={safeJobUrl(entry.url)} target="_blank" rel="noopener noreferrer">View job</a>}<Link to="/interviews">Prepare for interview</Link>{entry.draftId && <Link to="/tailor">Open saved resumes</Link>}<button className="text-button danger-text" onClick={() => remove(entry)}>Delete application</button></div></article></li>)}</ul> : <div className="quiet-empty"><BriefcaseBusiness size={32} aria-hidden="true" /><h2>{rows.length ? 'No matching applications' : 'Your opportunities belong here.'}</h2><p>{rows.length ? 'Try another search or status filter.' : 'Start with a role you’re interested in. Add the details now and update its status as you go.'}</p>{!rows.length && <button className="secondary-button" disabled={!valid} onClick={() => begin(emptyApplication())}>Save your first opportunity</button>}</div>}</div>
  </div>;
}
