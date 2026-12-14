import limits from '../src/utils/freeTailoringLimits.json' with { type: 'json' };
import provider from '../server/provider.cjs';

const { FREE_MODEL, FREE_INPUT_BYTES, FREE_MAX_BULLETS, FREE_MAX_OUTPUT_TOKENS, FREE_DAILY_REQUESTS } = limits;
const { RelayError, validateInput, validateOutput, schema, combinedSchema, proposalInstructions } = provider;

export function freeTailoringEnabled(env) {
  return env.VOCA_FREE_TAILORING === 'on' && Boolean(env.AI?.run && env.VOCA_FREE_RATE_LIMIT?.limit && env.VOCA_FREE_BUDGET?.getByName);
}

export function freeCapabilities() {
  return { provider: 'cloudflare', model: FREE_MODEL, maxExperienceBullets: FREE_MAX_BULLETS, maxInputBytes: FREE_INPUT_BYTES };
}

export async function generateFree(input, env, signal) {
  if (!input || typeof input !== 'object' || Array.isArray(input) || Object.hasOwn(input, 'model')) {
    throw new RelayError(400, 'invalid_request');
  }
  validateInput({ ...input, model: FREE_MODEL }, [FREE_MODEL]);
  if (input.bullets?.length > FREE_MAX_BULLETS) throw new RelayError(400, 'invalid_request');

  signal.throwIfAborted();
  const slot = await env.VOCA_FREE_BUDGET.getByName('global').fetch('https://budget.internal/reserve', { method: 'POST' });
  if (slot.status === 429) throw new RelayError(429, 'free_daily_limit');
  if (slot.status !== 204) throw new RelayError(503, 'free_unavailable');
  // Reserve before inference. A failed or cancelled generation still counts against the daily limit.
  signal.throwIfAborted();
  const combined = Boolean(input.bullets);
  const completion = await env.AI.run(FREE_MODEL, {
    messages: [
      { role: 'system', content: proposalInstructions(combined) + ' Return only the JSON object. Keep the summary to two sentences and each reason to one sentence.' },
      { role: 'user', content: JSON.stringify(input) }
    ],
    response_format: { type: 'json_schema', json_schema: combined ? combinedSchema : schema },
    max_tokens: FREE_MAX_OUTPUT_TOKENS,
    temperature: 0,
    stream: false
  });
  signal.throwIfAborted();
  let result = completion?.response;
  if (typeof result === 'string') {
    if (result.length > 12000) throw new RelayError(502, 'invalid_provider_output');
    try { result = JSON.parse(result); } catch { throw new RelayError(502, 'invalid_provider_output'); }
  }
  return validateOutput(result, input);
}

export class FreeTailoringBudget {
  constructor(state) {
    this.sql = state.storage.sql;
    this.sql.exec('CREATE TABLE IF NOT EXISTS daily_usage (id INTEGER PRIMARY KEY, day TEXT NOT NULL, requests INTEGER NOT NULL)');
  }

  fetch(request) {
    if (request.method !== 'POST') return new Response(null, { status: 405 });
    const today = new Date().toISOString().slice(0, 10);
    // One atomic write in one global SQLite object. The table stores only the day and count.
    const reserved = this.sql.exec(
      'INSERT INTO daily_usage VALUES (1, ?, 1) ON CONFLICT(id) DO UPDATE SET day = excluded.day, ' +
      'requests = CASE WHEN daily_usage.day < excluded.day THEN 1 ELSE daily_usage.requests + 1 END ' +
      'WHERE daily_usage.day < excluded.day OR (daily_usage.day = excluded.day AND daily_usage.requests < ?) RETURNING requests',
      today, FREE_DAILY_REQUESTS
    ).toArray();
    return new Response(null, { status: reserved.length ? 204 : 429 });
  }
}
