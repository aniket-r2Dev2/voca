import React, { useEffect, useRef, useState } from 'react';
import { experienceTargets } from '../../utils/experienceHandoff';
import limits from '../../utils/freeTailoringLimits.json';
import { freeGenerationPayload, importGeneration, relayEndpoint, relayRequest } from '../../utils/providerRelay';
import ExperienceBulletPicker from './ExperienceBulletPicker';

const { FREE_MODEL, FREE_MAX_BULLETS, FREE_INPUT_BYTES } = limits;

export default function FreeGeneration({ request, review, onChange }) {
  const [available, setAvailable] = useState(false);
  const [selected, setSelected] = useState([]);
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const active = useRef(null);
  const latest = useRef(review);
  latest.current = review;
  const endpoint = relayEndpoint();
  const binding = JSON.stringify(review);
  const fresh = request.binding === binding;

  useEffect(() => {
    setConsent(false);
    setBusy(false);
    setMessage('');
    return () => { active.current?.abort(); active.current = null; };
  }, [binding]);

  let payload, payloadError;
  if (available && fresh) {
    try { payload = freeGenerationPayload(request, review, selected); }
    catch (error) { payloadError = error.message; }
  }

  async function run(generate) {
    if (active.current || !fresh || (generate && (!payload || !consent))) return;
    const controller = new AbortController();
    active.current = controller;
    setBusy(true);
    setMessage('');
    const timeout = setTimeout(() => controller.abort(), 65000);
    try {
      if (generate) {
        const approved = freeGenerationPayload(request, latest.current, selected);
        setConsent(false);
        const result = await relayRequest(endpoint, '/api/free-tailor', { payload: approved, signal: controller.signal });
        if (!controller.signal.aborted && active.current === controller) {
          onChange(importGeneration(result, request, latest.current, approved));
        }
      } else {
        const result = await relayRequest(endpoint, '/api/free-capabilities', { signal: controller.signal });
        if (controller.signal.aborted || active.current !== controller) return;
        if (result?.provider !== 'cloudflare' || result.model !== FREE_MODEL ||
            result.maxExperienceBullets !== FREE_MAX_BULLETS || result.maxInputBytes !== FREE_INPUT_BYTES) {
          throw new Error('Free tailoring is unavailable. You can still tailor manually.');
        }
        setAvailable(true);
      }
    } catch (error) {
      if (active.current === controller) setMessage(controller.signal.aborted ? 'Free request cancelled or timed out. Your draft is unchanged.' : error.message);
    } finally {
      clearTimeout(timeout);
      if (active.current === controller) { active.current = null; setBusy(false); }
    }
  }

  if (!endpoint) return null;
  const targets = available ? experienceTargets(review) : [];
  const pendingBullets = review.experienceProposals?.some(item => item.decision === 'pending');
  return <section aria-label="Free AI tailoring" className="space-y-3 border-t pt-3">
    <h4 className="font-semibold">Free AI tailoring</h4>
    <p>Generate a summary and up to three experience bullets with IBM Granite. No account or key is needed. Voca shares a daily limit across all visitors.</p>
    {!available && <button type="button" className="underline" disabled={busy || !fresh} onClick={() => run(false)}>Use free AI</button>}
    {available && <fieldset disabled={busy || !fresh} className="space-y-3">
      <legend className="sr-only">Free generation</legend>
      {targets.length > 0 && <ExperienceBulletPicker targets={targets} selected={selected} limit={FREE_MAX_BULLETS}
        disabled={pendingBullets} legend="Select experience bullets for Granite (optional)"
        onChange={ids => { setSelected(ids); setConsent(false); }} />}
      {pendingBullets && <p>Review or reject the pending experience suggestions before selecting another batch.</p>}
      {payloadError && <p role="status">{payloadError}</p>}
      {payload && <>
        <p>Check the selected text for personal details. Voca sends this payload to Cloudflare Workers AI for inference.</p>
        <label className="block">Free AI payload to share<textarea className="block w-full rounded border p-2 dark:bg-slate-800" rows={8} readOnly value={JSON.stringify(payload, null, 2)} /></label>
        <label className="block"><input type="checkbox" checked={consent} onChange={event => setConsent(event.target.checked)} /> I reviewed this payload and agree to share it with Cloudflare Workers AI.</label>
      </>}
      <button type="button" className="underline" disabled={!consent || !payload} onClick={() => run(true)}>Generate free suggestions</button>
    </fieldset>}
    {busy && <button type="button" className="underline" onClick={() => active.current?.abort()}>Cancel free request</button>}
    {message && <p role="status">{message}</p>}
  </section>;
}
