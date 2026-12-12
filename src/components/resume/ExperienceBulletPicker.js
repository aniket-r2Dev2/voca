import React from 'react';

export default function ExperienceBulletPicker({ targets, selected, onChange, limit, disabled, legend }) {
  return <fieldset disabled={disabled} className="space-y-2">
    <legend className="font-medium">{legend}</legend>
    {targets.map(target => {
      const checked = selected.includes(target.id);
      return <label className="block break-words" key={target.id}>
        <input type="checkbox" checked={checked} disabled={!checked && selected.length >= limit} onChange={event => {
          onChange(event.target.checked ? [...selected, target.id] : selected.filter(id => id !== target.id));
        }} /> {target.label} · Bullet {target.lineIndex + 1}
        <span className="block whitespace-pre-wrap text-sm">{target.before}</span>
      </label>;
    })}
    <p>{selected.length} of {limit} selected.</p>
  </fieldset>;
}
