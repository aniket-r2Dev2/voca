import React, { useEffect, useRef, useState } from 'react';
import { importCollections, importEntry } from '../../utils/importSections';

const field = 'mt-1 block w-full rounded border border-gray-400 bg-white p-2 dark:bg-slate-800';
const labels = { fullName: 'Full name', headline: 'Headline', email: 'Email', phone: 'Phone', location: 'Location', linkedin: 'LinkedIn', website: 'Website', summary: 'Summary' };
export default function ImportSectionReview({ review, onChange, onConfirm, onCancel }) {
  const heading = useRef(null);
  const [target, setTarget] = useState('summary');
  useEffect(() => { heading.current?.focus(); }, []);
  const update = draft => onChange({ ...review, draft });
  const changeEntry = (key, index, fieldName, value) => update({ ...review.draft, [key]: review.draft[key].map((entry, i) => i === index ? { ...entry, [fieldName]: value } : entry) });
  const move = (key, index, offset) => {
    const entries = [...review.draft[key]];
    [entries[index], entries[index + offset]] = [entries[index + offset], entries[index]];
    update({ ...review.draft, [key]: entries });
  };
  const assign = () => {
    const text = review.unassigned;
    if (!text.trim()) return;
    let draft = review.draft;
    if (target === 'summary') draft = { ...draft, profile: { ...draft.profile, summary: [draft.profile.summary, text].filter(Boolean).join('\n\n') } };
    else if (target === 'skills') draft = { ...draft, skills: [...draft.skills, ...text.split(/\n|,|;/).map(v => v.trim()).filter(Boolean)] };
    else draft = { ...draft, [target]: [...draft[target], importEntry(target, text)] };
    onChange({ ...review, draft, unassigned: '' });
  };
  return <section aria-label="Review imported sections" className="space-y-5">
    <h2 ref={heading} tabIndex={-1} className="text-xl font-semibold">Review your imported resume by section</h2>
    <p>Check section assignments, role/company boundaries, dates and reading order, especially for columns and tables. Blank fields are not inferred. Changes here affect only this source copy.</p>
    <details><summary>Original extracted text</summary><pre className="whitespace-pre-wrap break-words text-sm">{review.originalText}</pre></details>
    <fieldset className="space-y-3"><legend className="font-semibold">Profile</legend>
      {Object.entries(labels).map(([key, label]) => <label key={key} className="block">{label}<textarea aria-label={label} className={field} rows={key === 'summary' ? 4 : 1} value={review.draft.profile[key]} onChange={e => update({ ...review.draft, profile: { ...review.draft.profile, [key]: e.target.value } })} /></label>)}
    </fieldset>
    {Object.entries(importCollections).map(([key, config]) => <section key={key} aria-label={config.label} className="space-y-3 border-t pt-3">
      <h3 className="font-semibold">{config.label}</h3>
      {review.draft[key].map((entry, index) => <fieldset key={entry.id} className="space-y-2 rounded border p-3">
        <legend>{config.label} {index + 1}</legend>
        {Object.entries(config.fields).map(([name, label]) => <label className="block" key={name}>{label}<textarea aria-label={label} className={field} rows={name === 'description' ? 4 : 1} value={entry[name] || ''} onChange={e => changeEntry(key, index, name, e.target.value)} /></label>)}
        <div className="flex flex-wrap gap-3">
          <button type="button" disabled={index === 0} onClick={() => move(key, index, -1)}>Move up</button>
          <button type="button" disabled={index === review.draft[key].length - 1} onClick={() => move(key, index, 1)}>Move down</button>
          <button type="button" onClick={() => {
            const content = Object.keys(config.fields).map(name => entry[name]).filter(Boolean).join('\n');
            onChange({ ...review, unassigned: [review.unassigned, content].filter(Boolean).join('\n\n'), draft: { ...review.draft, [key]: review.draft[key].filter((_, i) => i !== index) } });
          }}>Move to unassigned</button>
        </div>
      </fieldset>)}
      <button type="button" onClick={() => update({ ...review.draft, [key]: [...review.draft[key], importEntry(key)] })}>Add {config.label.toLowerCase()} entry</button>
    </section>)}
    <label className="block">Skills (one per line)<textarea className={field} rows={4} value={review.draft.skills.join('\n')} onChange={e => update({ ...review.draft, skills: e.target.value.split('\n') })} /></label>
    <section className="space-y-3 border-t pt-3">
      <h3 className="font-semibold">Unassigned text</h3>
      <p>Move this text to a section or leave it here. Remaining text is saved and exported under Additional information, never silently added to your summary. The original extracted text is retained in saved drafts and backups, but not exported.</p>
      <label className="block">Unassigned content<textarea className={field} rows={5} value={review.unassigned} onChange={e => onChange({ ...review, unassigned: e.target.value })} /></label>
      <label className="block">Move unassigned text to<select className={field} value={target} onChange={e => setTarget(e.target.value)}><option value="summary">Summary</option>{Object.entries(importCollections).map(([key, config]) => <option key={key} value={key}>{config.label}</option>)}<option value="skills">Skills</option></select></label>
      <button type="button" disabled={!review.unassigned.trim()} onClick={assign}>Assign unassigned text</button>
    </section>
    <div className="flex flex-wrap gap-4">
      <button type="button" className="rounded bg-linkedin-700 px-4 py-2 text-white" onClick={onConfirm}>Confirm source and continue</button>
      <button type="button" className="underline" onClick={onCancel}>Back to resume inputs</button>
    </div>
  </section>;
}
