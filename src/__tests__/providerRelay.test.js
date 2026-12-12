import { relayEndpoint, generationPayload, importGeneration, relayRequest } from '../utils/providerRelay';
import { prepareHandoff } from '../utils/aiHandoff';
import { createEmptyCareerProfile } from '../utils/careerProfile';
const { TextDecoder, TextEncoder } = require('util');
beforeAll(() => { global.TextDecoder = TextDecoder; });
afterEach(() => { jest.restoreAllMocks(); delete global.fetch; });
test('destination is pinned by configuration; remote pages cannot use insecure local endpoints', () => {
  const remote = { hostname: 'example.com', protocol: 'https:' };
  expect(relayEndpoint('', remote)).toBe('');
  expect(relayEndpoint('http://127.0.0.1:8787', remote)).toBe('');
  for (const url of ['https://key@example.com', 'https://example.com/?key=x', 'https://example.com/#secret', 'http://example.com', 'https://example.com/api']) expect(relayEndpoint(url, remote)).toBe('');
  expect(relayEndpoint('https://relay.example.com', remote)).toBe('https://relay.example.com');
  expect(relayEndpoint('', { hostname: 'localhost', protocol: 'http:' })).toBe('http://127.0.0.1:8787');
});
test('payload omits contacts, binds to current review and enforces relay limits', () => {
  const source = createEmptyCareerProfile(); source.profile.summary = 'Built services.'; source.profile.email = 'secret@example.com';
  const review = { source, version: source, job: { description: 'Build services' } };
  const request = prepareHandoff(review, ['profile.summary'], 'id');
  expect(JSON.stringify(generationPayload(request, review, 'model'))).not.toContain('secret');
  expect(() => generationPayload(request, { ...review, revision: 2 }, 'model')).toThrow('changed');
  const long = { ...review, job: { description: 'x'.repeat(20001) } };
  expect(() => generationPayload(prepareHandoff(long, ['profile.summary'], 'id'), long, 'model')).toThrow('20,000');
});

function combinedDraft() {
  const source = createEmptyCareerProfile();
  source.profile.summary = 'Built reliable services.';
  source.profile.email = 'private@example.com';
  source.experiences = [
    { company: 'Private company', description: '- Built tools for 20 users.\n- Private unselected work.' },
    { description: '- Maintained identity APIs.' }
  ];
  const review = { source, version: source, job: { description: 'Build services and maintain APIs' } };
  const request = prepareHandoff(review, ['profile.summary'], 'request');
  const selected = ['experience:0:line:0', 'experience:1:line:0'];
  const payload = generationPayload(request, review, 'model', selected, 5);
  const result = { requestId: request.requestId, proposed: 'Builds reliable services.', reason: 'Matches the role.', evidence: request.evidence[0],
    suggestions: payload.bullets.map(({ targetId, evidence }, index) => ({ targetId, evidence, reason: 'Relevant work.',
      proposed: ['- Developed tools for 20 users.', '- Supported identity APIs.'][index] })) };
  return { review, request, selected, payload, result };
}

test('combined payload includes only explicitly selected bullet lines and summary evidence', () => {
  const { request, review, payload, selected } = combinedDraft();
  expect(payload.bullets.map(item => item.targetId)).toEqual(selected);
  expect(payload.bullets[0]).toEqual({ targetId: selected[0], before: '- Built tools for 20 users.', evidence: { quote: '- Built tools for 20 users.' } });
  expect(JSON.stringify(payload)).not.toMatch(/Private|private@example/);
  expect(() => generationPayload(request, review, 'model', selected, 1)).toThrow('fewer experience bullets');
  expect(() => generationPayload(request, review, 'model', [selected[0], selected[0]], 5)).toThrow('valid experience bullets');
  const pending = { ...review, experienceProposals: [{ decision: 'pending' }] };
  expect(() => generationPayload(prepareHandoff(pending, ['profile.summary'], 'next'), pending, 'model', selected, 5)).toThrow('pending experience');
});

test('combined import is atomic, revision bound and validates each suggestion against its own evidence', () => {
  const { request, review, payload, result } = combinedDraft();
  const updated = importGeneration(result, request, review, payload);
  expect(updated.version).toBe(review.version);
  expect(updated.proposal.decision).toBe('pending');
  expect(updated.experienceProposals.map(item => item.decision)).toEqual(['pending', 'pending']);
  expect(() => importGeneration(result, request, { ...review, revision: 1 }, payload)).toThrow('changed');
  expect(() => importGeneration({ ...result, requestId: 'previous' }, request, review, payload)).toThrow('different');
  const [first, second] = result.suggestions;
  for (const bad of [
    [], [first, first], [{ ...first, targetId: 'experience:0:line:1' }],
    [{ ...first, evidence: second.evidence }], [{ ...first, proposed: '- Developed tools for 20 years.' }]
  ]) expect(() => importGeneration({ ...result, suggestions: bad }, request, review, payload)).toThrow();
  expect(review.proposal).toBeUndefined();
  expect(review.experienceProposals).toBeUndefined();
});
function response(body, ok = true) {
  let read = false; const cancel = jest.fn();
  return { ok, body: { getReader: () => ({ cancel, read: async () => read ? { done: true } : (read = true, { value: new TextEncoder().encode(body), done: false }) }) } };
}
test('transport prevents redirects, omits cookies, sends key only for generation and sanitizes errors', async () => {
  global.fetch = jest.fn().mockResolvedValue(response('{"models":["test"]}'));
  const options = { token: 'relay-token', signal: new AbortController().signal };
  await relayRequest('https://relay.example', '/api/capabilities', options);
  expect(fetch.mock.calls[0][1]).toMatchObject({ method: 'GET', redirect: 'error', credentials: 'omit', cache: 'no-store', headers: { Authorization: 'Bearer relay-token' } });
  expect(fetch.mock.calls[0][1].headers['X-Provider-Key']).toBeUndefined();
  fetch.mockResolvedValue(response('{"error":"secret provider details"}', false));
  await expect(relayRequest('https://relay.example', '/api/tailor', { ...options, key: 'api-key', payload: { test: true } })).rejects.toThrow('No automatic retry');
  expect(fetch).toHaveBeenCalledTimes(2);
  expect(fetch.mock.calls[1][1].headers['X-Provider-Key']).toBe('api-key');
});
test('oversized and malformed relay output is rejected', async () => {
  global.fetch = jest.fn().mockResolvedValue(response('x'.repeat(128001)));
  const options = { token: 'token', signal: new AbortController().signal };
  await expect(relayRequest('https://relay.example', '/api/capabilities', options)).rejects.toThrow('size limit');
  fetch.mockResolvedValue(response('broken'));
  await expect(relayRequest('https://relay.example', '/api/capabilities', options)).rejects.toThrow('invalid response');
});
