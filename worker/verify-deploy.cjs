const { capabilities } = require('../server/provider.cjs');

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
      console.log('Verified authenticated combined tailoring capability, input rejection, CORS and unauthorized rejection. No provider request made.'); return;
    }
    await new Promise(resolve => setTimeout(resolve, 5000));
  }
  throw new Error('Relay did not become ready.');
})().catch(() => { console.error('Cloudflare relay verification failed; check deployment configuration.'); process.exitCode = 1; });
