const { readFileSync } = require('node:fs');
const { capabilities, validateOutput } = require('../server/provider.cjs');
const limits = require('../src/utils/freeTailoringLimits.json');

async function verifyFreeTailoring(origin, base) {
  const headers = { Origin: origin };
  const options = { redirect: 'error', signal: AbortSignal.timeout(65000) };
  const cap = await fetch(base + '/api/free-capabilities', { headers, ...options });
  const enabled = JSON.parse(readFileSync('worker/deploy.json')).vars.VOCA_FREE_TAILORING === 'on';
  if (!enabled && cap.status === 503) return;
  if (!enabled || !cap.ok || cap.headers.get('access-control-allow-origin') !== origin) throw new Error('Unexpected free tailoring availability.');
  const body = await cap.json();
  if (body.model !== limits.FREE_MODEL || body.maxExperienceBullets !== limits.FREE_MAX_BULLETS ||
      body.maxInputBytes !== limits.FREE_INPUT_BYTES) throw new Error('Unexpected free tailoring limits.');
  const input = {
    requestId: 'free-deployment-smoke',
    jobDescription: 'Build internal dashboard tools and test dashboards.',
    evidence: [{ path: 'profile.summary', quote: 'Built and tested internal dashboards.' }],
    bullets: [{ targetId: 'experience:0:line:0', before: '- Tested internal dashboards.', evidence: { quote: '- Tested internal dashboards.' } }]
  };
  const response = await fetch(base + '/api/free-tailor', {
    method: 'POST', headers: { ...headers, 'Content-Type': 'application/json' },
    body: JSON.stringify(input), redirect: 'error', signal: AbortSignal.timeout(65000)
  });
  if (!response.ok) {
    const failure = await response.json();
    console.error('Granite smoke HTTP status:', response.status, 'error:', /^[a-z_]{1,60}$/.test(failure.error || '') ? failure.error : 'unknown');
    throw new Error('Granite smoke did not return a usable proposal.');
  }
  validateOutput(await response.json(), input);
  console.log('Verified keyless Granite generation with source evidence using one synthetic free request.');
}

(async () => {
  const url = new URL(process.env.RELAY_URL);
  if (url.protocol !== 'https:' || !url.hostname.endsWith('.workers.dev') || url.username || url.password || url.search || url.hash) throw new Error('Expected a Cloudflare workers.dev HTTPS deployment URL.');
  const endpoint = url.origin + '/api/capabilities';
  const token = process.env.VOCA_RELAY_TOKEN;
  const origin = 'https://voca.heyaniket.com';
  const auth = { Authorization: `Bearer ${token}`, Origin: origin };
  const expected = capabilities(process.env.VOCA_MODELS.split(','));
  for (let attempt = 0; attempt < 12; attempt++) {
    const response = await fetch(endpoint, { headers: auth, redirect: 'error', signal: AbortSignal.timeout(10000) });
    if (response.ok) {
      const body = await response.json();
      if (body.maxExperienceBullets !== expected.maxExperienceBullets) {
        await new Promise(resolve => setTimeout(resolve, 5000));
        continue;
      }
      if (body.provider !== expected.provider || JSON.stringify(body.models) !== JSON.stringify(expected.models) ||
          response.headers.get('access-control-allow-origin') !== origin) throw new Error('Unexpected capabilities or CORS configuration.');
      const unauthorized = await fetch(endpoint, { redirect: 'error', signal: AbortSignal.timeout(10000) });
      if (unauthorized.status !== 401) throw new Error('Unauthenticated access was not rejected.');
      const invalid = await fetch(url.origin + '/api/tailor', {
        method: 'POST', headers: { ...auth, 'Content-Type': 'application/json', 'X-Provider-Key': 'synthetic-invalid-key' },
        body: JSON.stringify({ requestId: 'deployment-check', model: expected.models[0], jobDescription: 'Synthetic job',
          evidence: [{ path: 'profile.summary', quote: 'Synthetic passage.' }], bullets: [] }),
        redirect: 'error', signal: AbortSignal.timeout(10000)
      });
      if (invalid.status !== 400 || (await invalid.json()).error !== 'invalid_request') throw new Error('Invalid combined input was not rejected.');
      console.log('Verified authenticated OpenAI relay capabilities, input rejection, CORS and unauthorized rejection. No OpenAI request made.');
      await verifyFreeTailoring(origin, url.origin);
      return;
    }
    await new Promise(resolve => setTimeout(resolve, 5000));
  }
  throw new Error('Relay did not become ready.');
})().catch(() => { console.error('Cloudflare relay verification failed; check deployment configuration.'); process.exitCode = 1; });
