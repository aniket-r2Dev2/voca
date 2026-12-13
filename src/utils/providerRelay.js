import { importSummarySuggestion } from './aiHandoff';
import { experienceTargets, importExperienceSuggestions } from './experienceHandoff';
import limits from './freeTailoringLimits.json';

export function relayEndpoint(configured = process.env.REACT_APP_VOCA_RELAY_URL, location = window.location) {
  const value = configured || (['localhost', '127.0.0.1'].includes(location.hostname) ? 'http://127.0.0.1:8787' : '');
  if (!value) return '';
  try {
    const url = new URL(value);
    if (url.username || url.password || url.search || url.hash || url.pathname !== '/') return '';
    const local = url.hostname === '127.0.0.1' && ['localhost', '127.0.0.1'].includes(location.hostname) && location.protocol === 'http:';
    if (url.protocol !== 'https:' && !(url.protocol === 'http:' && local)) return '';
    return url.origin;
  } catch { return ''; }
}
const messages = {
  unauthorized: 'Check your relay access token.', invalid_provider_key: 'The provider rejected your API key.',
  provider_access_denied: 'This API account does not have access.', model_unavailable: 'This model is unavailable to your API account.',
  provider_rate_or_quota_limit: 'The provider rate or quota limit was reached. Check your API account.',
  relay_busy_or_rate_limited: 'The relay is busy or rate limited. Try again later.',
  request_timeout: 'The request timed out. It may still incur provider charges.',
  provider_refusal: 'The provider declined this request.', invalid_provider_output: 'The response could not be validated.',
  incomplete_provider_output: 'The response was incomplete. Try fewer source passages.',
  provider_rejected_request: 'The provider rejected the request or model settings.',
  request_too_large: 'Select fewer passages or shorten the job description.',
  free_unavailable: 'Free tailoring is temporarily unavailable. You can still tailor manually.',
  free_daily_limit: 'Voca’s free generations are used up for today. Try again after midnight UTC or tailor manually.',
  free_rate_limit: 'Too many free requests. Wait a minute or tailor manually.'
};
export async function relayRequest(endpoint, route, { token, key, payload, signal }) {
  let response;
  try {
    response = await fetch(endpoint + route, {
      method: payload ? 'POST' : 'GET', signal, redirect: 'error', credentials: 'omit', cache: 'no-store',
      headers: { ...(token && { Authorization: `Bearer ${token}` }),
        ...(payload && { 'Content-Type': 'application/json' }), ...(payload && token && key && { 'X-Provider-Key': key }) },
      ...(payload ? { body: JSON.stringify(payload) } : {})
    });
  } catch (error) {
    if (signal.aborted) throw error;
    throw new Error('Could not reach the relay. Check its address, access settings and network connection.');
  }
  const reader = response.body.getReader(); const chunks = []; let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read(); if (done) break;
      size += value.byteLength;
      if (size > 128000) throw new Error('The relay response exceeded the size limit.');
      chunks.push(value);
    }
  } finally { await reader.cancel(); }
  const bytes = new Uint8Array(size); let offset = 0;
  chunks.forEach(chunk => { bytes.set(chunk, offset); offset += chunk.byteLength; });
  let result;
  try { result = JSON.parse(new TextDecoder().decode(bytes)); } catch { throw new Error('The relay returned an invalid response.'); }
  if (!response.ok) throw new Error(messages[result?.error] || 'The request failed. No automatic retry was made.');
  return result;
}
function tailoringPayload(request, review, selected, maxBullets) {
  if (!request || request.binding !== JSON.stringify(review)) throw new Error('This draft changed. Prepare a new prompt.');
  if (review.proposal?.decision === 'pending') throw new Error('Review or reject the pending summary suggestion first.');
  if (review.job.description.length > 20000 || request.evidence.length > 20) throw new Error('Use a job description under 20,000 characters and at most 20 passages.');
  const payload = { requestId: request.requestId, jobDescription: review.job.description, evidence: request.evidence };
  if (selected.length) {
    if (selected.length > maxBullets) throw new Error('Select fewer experience bullets for this relay.');
    if (review.experienceProposals?.some(item => item.decision === 'pending')) throw new Error('Review or reject the pending experience suggestions first.');
    const targets = experienceTargets(review).filter(item => selected.includes(item.id));
    if (targets.length !== selected.length) throw new Error('Choose valid experience bullets from this draft.');
    payload.bullets = targets.map(({ id, before, quote }) => ({ targetId: id, before, evidence: { quote } }));
  }
  return payload;
}

export function generationPayload(request, review, model, selected = [], maxBullets = 0) {
  if (!model) throw new Error('Check the relay and select a model first.');
  const payload = { ...tailoringPayload(request, review, selected, maxBullets), model };
  if (new Blob([JSON.stringify(payload)]).size > 50000) throw new Error('Select fewer passages; the API request exceeds 50,000 bytes.');
  return payload;
}

export function freeGenerationPayload(request, review, selected) {
  const payload = tailoringPayload(request, review, selected, limits.FREE_MAX_BULLETS);
  if (new Blob([JSON.stringify(payload)]).size > limits.FREE_INPUT_BYTES) {
    throw new Error('The free request exceeds 6,000 bytes. Select fewer passages or shorten the job description.');
  }
  return payload;
}

export function importGeneration(result, request, review, payload) {
  const withSummary = importSummarySuggestion(result, request, review);
  if (!payload.bullets) return withSummary;
  if (!Array.isArray(result.suggestions) || result.suggestions.length > payload.bullets.length) {
    throw new Error('The response must contain suggestions only for the selected bullets.');
  }
  const selected = new Set(payload.bullets.map(item => item.targetId));
  const targets = experienceTargets(review).filter(item => selected.has(item.id));
  const withBullets = importExperienceSuggestions(result, { ...request, targets }, review);
  return { ...withSummary, experienceProposals: withBullets.experienceProposals };
}
