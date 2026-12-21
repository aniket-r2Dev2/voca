import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { test } from 'node:test';
import { createWorker, FreeTailoringBudget } from './index.mjs';
import limits from '../src/utils/freeTailoringLimits.json' with { type: 'json' };

const origin = 'https://voca.heyaniket.com';
const input = {
  requestId: 'free-test',
  jobDescription: 'Build internal tools.',
  evidence: [{ path: 'profile.summary', quote: 'Built internal tools.' }],
  bullets: [{ targetId: 'experience:0:line:0', before: '- Tested 12 dashboards.', evidence: { quote: '- Tested 12 dashboards.' } }]
};
const output = {
  requestId: 'free-test',
  proposed: 'Builds internal tools.',
  reason: 'Relevant to the role.',
  evidence: input.evidence[0],
  suggestions: [{ targetId: input.bullets[0].targetId, proposed: '- Verified 12 dashboards.', reason: 'Shows testing experience.', evidence: input.bullets[0].evidence }]
};
const proposal = {
  summary: output.proposed, reason: output.reason, source: 1,
  bullets: [{ target: 1, proposed: output.suggestions[0].proposed, reason: output.suggestions[0].reason }]
};
const chatCompletion = (content, finish_reason = 'stop') => ({
  choices: [{ message: { role: 'assistant', content, reasoning_content: 'ignored' }, finish_reason }]
});

const request = (route, body, headers = {}, originHeader = origin) => new Request('https://voca.example/api/' + route, {
  method: body === undefined ? 'GET' : 'POST',
  headers: { ...(originHeader && { Origin: originHeader }), 'CF-Connecting-IP': '203.0.113.42', 'Content-Type': 'application/json', ...headers },
  body: body === undefined ? undefined : JSON.stringify(body)
});

function fixture() {
  const calls = [], reservations = [], visitors = [];
  const env = {
    VOCA_ORIGIN: origin, VOCA_FREE_TAILORING: 'on',
    AI: { run: async (...args) => { calls.push(args); return chatCompletion(JSON.stringify(proposal)); } },
    VOCA_FREE_RATE_LIMIT: { limit: async ({ key }) => { visitors.push(key); return { success: true }; } },
    VOCA_FREE_BUDGET: { getByName: name => ({ fetch: async (_url, options) => {
      reservations.push({ name, options });
      return new Response(null, { status: 204 });
    } }) }
  };
  const worker = createWorker(() => { throw new Error('unexpected external fetch'); });
  return { dispatch: req => worker.fetch(req, env), env, calls, reservations, visitors };
}

test('public capability and one bounded Granite generation require no secrets', async () => {
  const { dispatch, calls, reservations, visitors } = fixture();
  const capability = await dispatch(request('free-capabilities'));
  assert.deepEqual(await capability.json(), { provider: 'cloudflare', model: limits.FREE_MODEL, maxExperienceBullets: 3, maxInputBytes: 6000 });
  assert.equal(capability.headers.get('access-control-allow-origin'), origin);
  assert.equal(calls.length, 0);
  const reply = await dispatch(request('free-tailor', input));
  assert.equal(reply.status, 200);
  assert.deepEqual(await reply.json(), output);
  assert.equal(calls.length, 1);
  assert.equal(calls[0][0], limits.FREE_MODEL);
  assert.equal(calls[0][1].max_tokens, limits.FREE_MAX_OUTPUT_TOKENS);
  assert.deepEqual(calls[0][1].response_format.json_schema.required, ['source', 'summary', 'reason', 'bullets']);
  const prompt = calls[0][1].messages[1].content;
  assert.match(prompt, /Include a "bullets" array with one object per target/);
  assert.deepEqual(JSON.parse(prompt.split('\nINPUT:\n')[1].split('\nEND INPUT.')[0]), {
    jobDescription: input.jobDescription,
    sources: [{ source: 1, text: input.evidence[0].quote }],
    targets: [{ target: 1, currentText: input.bullets[0].before, sourceText: input.bullets[0].evidence.quote }]
  });
  assert.deepEqual(visitors, ['203.0.113.42']);
  assert.deepEqual(reservations, [{ name: 'global', options: { method: 'POST' } }]);
});

test('native and fenced outputs map numbered sources and out-of-order targets to original evidence', async () => {
  const { dispatch, env } = fixture();
  const source = { path: 'experiences[1].description', quote: 'Maintained a CI pipeline.\nDocumented releases.' };
  const bullet = { targetId: 'experience:1:line:3', before: '• Tested 18 releases.', evidence: { quote: '• Tested 18 releases.' } };
  const combined = { ...input, evidence: [...input.evidence, source], bullets: [...input.bullets, bullet] };
  const rewrite = { target: 2, proposed: '• Validated 18 releases.', reason: 'Shows release testing.' };
  const reply = { ...proposal, source: 2, bullets: [rewrite, proposal.bullets[0]] };
  const fence = '```';
  for (const completion of [
    { response: reply },
    { response: JSON.stringify(reply) },
    chatCompletion(fence + 'json\n' + JSON.stringify(reply) + '\n' + fence)
  ]) {
    env.AI.run = async () => completion;
    const result = await dispatch(request('free-tailor', combined));
    assert.equal(result.status, 200);
    assert.deepEqual(await result.json(), {
      ...output, evidence: source,
      suggestions: [{ targetId: bullet.targetId, proposed: rewrite.proposed, reason: rewrite.reason, evidence: bullet.evidence },
        output.suggestions[0]]
    });
  }
});

test('summary-only generation needs no bullet suggestion', async () => {
  const { dispatch, env } = fixture();
  const { bullets, ...summaryInput } = input;
  const { bullets: _bullets, ...summaryProposal } = proposal;
  const { suggestions: _suggestions, ...summaryOutput } = output;
  env.AI.run = async () => chatCompletion(JSON.stringify(summaryProposal));
  const result = await dispatch(request('free-tailor', summaryInput));
  assert.equal(result.status, 200);
  assert.deepEqual(await result.json(), summaryOutput);
});

test('origin, credentials, body bounds and target validation stop calls before quota is reserved', async () => {
  const { dispatch, calls, reservations, env } = fixture();
  const oversized = { ...input, jobDescription: 'x'.repeat(6000) };
  const tooMany = { ...input, bullets: [0, 1, 2, 3].map(line => ({ ...input.bullets[0], targetId: 'experience:0:line:' + line })) };
  for (const [req, status] of [
    [request('free-tailor', input, {}, 'https://other.example'), 403],
    [request('free-tailor', input, {}, ''), 403],
    [request('free-tailor', input, { Authorization: 'Bearer synthetic' }), 400],
    [request('free-tailor', input, { 'X-Provider-Key': 'synthetic' }), 400],
    [request('free-tailor', { ...input, model: limits.FREE_MODEL }), 400],
    [request('free-tailor', tooMany), 400],
    [request('free-tailor', oversized), 413],
    [request('free-tailor', input, { 'Content-Length': '6001' }), 413],
    [request('free-tailor'), 405]
  ]) assert.equal((await dispatch(req)).status, status);
  env.VOCA_FREE_TAILORING = 'off';
  assert.equal((await dispatch(request('free-capabilities'))).status, 503);
  assert.deepEqual(reservations, []);
  assert.deepEqual(calls, []);
});

test('rate limits, unavailable quota and provider errors fail closed', async () => {
  const { dispatch, env, calls, reservations } = fixture();
  env.VOCA_FREE_RATE_LIMIT.limit = async () => ({ success: false });
  assert.deepEqual(await (await dispatch(request('free-tailor', input))).json(), { error: 'free_rate_limit' });
  assert.deepEqual(reservations, []);
  env.VOCA_FREE_RATE_LIMIT.limit = async () => ({ success: true });
  const get = env.VOCA_FREE_BUDGET.getByName;
  env.VOCA_FREE_BUDGET.getByName = () => ({ fetch: async () => new Response(null, { status: 429 }) });
  assert.deepEqual(await (await dispatch(request('free-tailor', input))).json(), { error: 'free_daily_limit' });
  env.VOCA_FREE_BUDGET.getByName = () => ({ fetch: async () => { throw new Error('private detail'); } });
  assert.deepEqual(await (await dispatch(request('free-tailor', input))).json(), { error: 'free_unavailable' });
  assert.deepEqual(calls, []);
  env.VOCA_FREE_BUDGET.getByName = get;
  env.AI.run = async () => { throw new Error('private data'); };
  assert.deepEqual(await (await dispatch(request('free-tailor', input))).json(), { error: 'free_unavailable' });
  assert.equal(reservations.length, 1);
});

test('malformed output, incomplete responses and invalid evidence selections are rejected', async () => {
  const { dispatch, env, reservations } = fixture();
  const selected = proposal.bullets[0];
  const second = { ...input.bullets[0], targetId: 'experience:2:line:0' };
  const combined = { ...input, bullets: [...input.bullets, second] };
  const invalid = [
    { response: 'not JSON' },
    { response: 'prefix ' + JSON.stringify(proposal) },
    { response: ' '.repeat(12001) + JSON.stringify(proposal) },
    chatCompletion(JSON.stringify(proposal), 'length'),
    { response: { ...proposal, source: '1' } },
    { response: { ...proposal, source: 0 } },
    { response: { ...proposal, source: 2 } },
    { response: { summary: proposal.summary, reason: proposal.reason, source: 1 } },
    { response: { ...proposal, bullets: [] } },
    { response: { ...proposal, bullets: [selected, selected] } },
    { response: { ...proposal, bullets: [{ ...selected, target: 3 }] } },
    { response: { ...proposal, bullets: [{ ...selected, evidence: { quote: 'Invented proof' } }] } },
    { response: { ...proposal, bullets: [{ ...selected, proposed: 'Not\none line.' }] } },
    { response: { ...proposal, reason: '' } }
  ];
  for (const completion of invalid) {
    env.AI.run = async () => completion;
    const reply = await dispatch(request('free-tailor', combined));
    assert.equal(reply.status, 502);
    assert.deepEqual(await reply.json(), { error: 'invalid_provider_output' });
  }
  assert.equal(reservations.length, invalid.length);
});

test('SQLite budget grants at most 100 concurrent reservations and rolls over on the UTC day', async () => {
  const db = new DatabaseSync(':memory:');
  try {
    const sql = { exec(query, ...params) {
      if (!params.length) return db.exec(query);
      return { toArray: () => db.prepare(query).all(...params) };
    } };
    const budget = new FreeTailoringBudget({ storage: { sql } });
    const reserve = () => budget.fetch(new Request('https://budget.internal/reserve', { method: 'POST' }));
    const replies = await Promise.all(Array.from({ length: 105 }, async () => reserve()));
    assert.equal(replies.filter(item => item.status === 204).length, 100);
    assert.equal(replies.filter(item => item.status === 429).length, 5);
    db.exec("UPDATE daily_usage SET day = '2000-01-01'");
    assert.equal(reserve().status, 204);
    const state = db.prepare('SELECT day, requests FROM daily_usage').get();
    assert.equal(state.requests, 1);
    assert.equal(state.day, new Date().toISOString().slice(0, 10));
  } finally {
    db.close();
  }
});
