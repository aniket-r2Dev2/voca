const { test, expect } = require('@playwright/test');
const { execFileSync } = require('node:child_process');
const baseResume = 'Name: Alex\nEmail: private@example.com\nSummary\nBuilt identity services.';
const originalBullets = '- Built tools for 20 users.\n- Maintained identity APIs.\n- Wrote unit tests.\n- Private unselected work.';
const combinedResume = baseResume + '\nExperience\nEngineer | Original Co\n' + originalBullets;
async function prepare(page, resume = baseResume) {
  await page.goto('./#/tailor');
  await page.getByLabel('Paste text or open a TXT, DOCX or PDF file').check();
  await page.getByLabel('Resume text').fill(resume);
  await page.getByLabel('Job description').fill('Build identity services');
  await page.getByRole('button', { name: 'Review draft' }).click();
  await page.getByRole('button', { name: 'Confirm source and continue' }).click();
  await page.getByRole('checkbox', { name: /Original summary/ }).check();
  await page.getByRole('button', { name: 'Prepare AI prompt' }).click();
  await page.getByLabel('Relay access token').fill('test-relay-secret');
  await page.getByRole('button', { name: 'Check relay connection' }).click();
  await expect(page.getByLabel('OpenAI model')).toHaveValue('test-model');
  await page.getByLabel('OpenAI API key', { exact: true }).fill('test-api-secret');
}
async function mock(page, generate, maxExperienceBullets) {
  await page.route('**/api/{capabilities,tailor}', async route => {
    const req = route.request();
    const headers = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': 'GET, POST, OPTIONS' };
    if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers });
    if (req.url().endsWith('/capabilities')) {
      expect(req.headers()['x-provider-key']).toBeUndefined();
      return route.fulfill({ json: { provider: 'openai', models: ['test-model'], maxExperienceBullets }, headers });
    }
    return generate(route, headers);
  });
}
const api = page => page.getByRole('region', { name: 'Generate with an API key' });
const consent = page => api(page).getByRole('checkbox', { name: /authorize one potentially billable/ });
const generateCombined = page => api(page).getByRole('button', { name: 'Generate summary and bullet suggestions' });
const bullets = page => api(page).getByRole('group', { name: 'Select experience bullets for OpenAI (optional)' }).getByRole('checkbox');

function combinedResult(payload) {
  const wording = ['- Developed tools for 20 users.', '- Supported identity APIs.', '- Authored unit tests.'];
  return { requestId: payload.requestId, proposed: 'Builds reliable identity services.', reason: 'Matches the role.', evidence: payload.evidence[0],
    suggestions: payload.bullets.map(({ targetId, evidence }, index) => ({ targetId, evidence, reason: 'Relevant experience.', proposed: wording[index] })) };
}
test('API consent, pending review and credential clearing preserve the source', async ({ page }) => {
  let calls = 0;
  await mock(page, async (route, headers) => {
    calls++;
    const payload = route.request().postDataJSON();
    expect(JSON.stringify(payload)).not.toContain('private@example.com');
    expect(route.request().headers()['x-provider-key']).toBe('test-api-secret');
    return route.fulfill({ headers, json: { requestId: payload.requestId, proposed: 'Builds reliable identity services.', reason: 'Matches the role.', evidence: payload.evidence[0] } });
  });
  await prepare(page);
  await expect(page.getByRole('button', { name: 'Generate summary suggestion' })).toBeDisabled();
  expect(calls).toBe(0);
  await page.getByRole('checkbox', { name: /authorize one potentially billable/ }).check();
  await page.getByRole('button', { name: 'Generate summary suggestion' }).click();
  await expect(page.getByRole('button', { name: 'Accept suggestion' })).toBeVisible();
  await expect(page.getByLabel('Edit draft summary')).toHaveValue('Built identity services.');
  await expect(page.getByLabel('Relay access token')).toHaveValue('');
  await page.getByRole('button', { name: 'Accept suggestion' }).click();
  await expect(page.getByLabel('Edit draft summary')).toHaveValue('Builds reliable identity services.');
  await page.getByRole('button', { name: 'Save draft' }).click();
  const storage = await page.evaluate(() => JSON.stringify({ ...localStorage, ...sessionStorage }));
  expect(storage).not.toContain('test-api-secret'); expect(storage).not.toContain('test-relay-secret');
  expect(calls).toBe(1);
});
test('OpenAI generates one reviewed batch, saves decisions and exports only approved wording', async ({ page }) => {
  const payloads = [];
  await mock(page, async (route, headers) => {
    const payload = route.request().postDataJSON();
    payloads.push(payload);
    expect(route.request().headers()['x-provider-key']).toBe('test-api-secret');
    return route.fulfill({ headers, json: combinedResult(payload) });
  }, 3);
  await prepare(page, combinedResume);
  await consent(page).check();
  for (const index of [0, 1, 2]) await bullets(page).nth(index).check();
  await expect(bullets(page).nth(3)).toBeDisabled();
  await expect(consent(page)).not.toBeChecked();
  await expect(generateCombined(page)).toBeDisabled();
  const approved = JSON.parse(await api(page).getByLabel('API payload to share').inputValue());
  expect(approved.evidence).toEqual([{ path: 'profile.summary', quote: 'Built identity services.' }]);
  expect(approved.bullets.map(item => item.targetId)).toEqual(['experience:0:line:0', 'experience:0:line:1', 'experience:0:line:2']);
  expect(JSON.stringify(approved)).not.toMatch(/private@example.com|Private unselected|Original Co|test-api-secret/);
  await consent(page).check();
  await generateCombined(page).click();

  const review = page.getByRole('region', { name: 'Experience bullet tailoring' });
  const cards = review.getByRole('article');
  await expect(cards).toHaveCount(3);
  await expect(cards.nth(0)).toContainText('experience:0:line:0 · “- Built tools for 20 users.”');
  await expect(page.getByLabel('Edit draft summary')).toHaveValue('Built identity services.');
  await expect(page.getByLabel('Relay access token')).toHaveValue('');
  const preview = page.locator('details').filter({ has: page.getByText('Resume preview', { exact: true }) });
  await expect(preview).toContainText('Built tools for 20 users.');
  await expect(preview).not.toContainText('Developed tools');
  expect(payloads).toEqual([approved]);

  await page.getByRole('button', { name: 'Save draft', exact: true }).click();
  await page.reload();
  await page.getByRole('button', { name: 'Build identity services', exact: true }).click();
  await page.getByRole('button', { name: 'Accept suggestion', exact: true }).click();
  await expect(page.getByLabel('Edit draft summary')).toHaveValue('Builds reliable identity services.');
  await expect(cards).toHaveCount(3);
  await cards.nth(0).getByRole('button', { name: 'Accept bullet' }).click();
  await cards.nth(1).getByRole('button', { name: 'Edit bullet', exact: true }).click();
  await cards.nth(1).getByLabel('Your bullet wording').fill('- Maintained secure identity APIs.');
  await cards.nth(1).getByRole('button', { name: 'Apply bullet wording' }).click();
  await cards.nth(2).getByRole('button', { name: 'Reject bullet' }).click();
  await page.getByRole('button', { name: 'Save draft', exact: true }).click();
  await page.reload();
  await page.getByRole('button', { name: 'Build identity services', exact: true }).click();
  await expect(page.getByLabel('Edit draft summary')).toHaveValue('Builds reliable identity services.');
  await expect(cards.nth(2)).toContainText('Decision: rejected');
  const storage = await page.evaluate(() => ({ profile: JSON.parse(localStorage.getItem('voca_career_profile_v1')), contents: JSON.stringify({ ...localStorage, ...sessionStorage }) }));
  expect(storage.profile.experiences).toEqual([]);
  expect(storage.profile.tailorDrafts[0].source.experiences[0]).toMatchObject({ company: 'Original Co', description: originalBullets });
  expect(storage.contents).not.toMatch(/test-api-secret|test-relay-secret/);
  for (const format of ['PDF', 'DOCX']) {
    const download = page.waitForEvent('download');
    await page.getByRole('button', { name: `Download draft ${format}`, exact: true }).click();
    const path = await (await download).path();
    const text = format === 'PDF' ? execFileSync('pdftotext', [path, '-'], { encoding: 'utf8' }) :
      execFileSync('python3', ['-c', 'import sys,zipfile; print(zipfile.ZipFile(sys.argv[1]).read("word/document.xml").decode())', path], { encoding: 'utf8' });
    for (const line of ['Builds reliable identity services.', 'Developed tools for 20 users.', 'Maintained secure identity APIs.', 'Wrote unit tests.', 'Private unselected work.']) expect(text).toContain(line);
    expect(text).not.toMatch(/Authored unit tests|Supported identity APIs/);
  }
});

test('invalid combined output does not stage its summary and a retry requires new consent', async ({ page }) => {
  let calls = 0;
  await mock(page, (route, headers) => {
    calls++;
    const result = combinedResult(route.request().postDataJSON());
    if (calls === 1) result.suggestions[0].proposed = '- Developed tools for 20 years.';
    return route.fulfill({ headers, json: result });
  }, 5);
  await prepare(page, combinedResume);
  await bullets(page).first().check();
  await consent(page).check();
  await generateCombined(page).click();
  await expect(api(page).getByRole('status')).toContainText('including units');
  await expect(page.getByRole('button', { name: 'Accept suggestion' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Accept bullet' })).toHaveCount(0);
  await expect(page.getByLabel('Edit draft summary')).toHaveValue('Built identity services.');
  await expect(generateCombined(page)).toBeDisabled();
  expect(calls).toBe(1);
  await consent(page).check();
  await generateCombined(page).click();
  await expect(page.getByRole('button', { name: 'Accept suggestion' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Accept bullet' })).toHaveCount(1);
  expect(calls).toBe(2);
});

for (const cancel of [true, false]) test(`${cancel ? 'Cancellation' : 'Draft edits'} discard late responses without retrying`, async ({ page }) => {
  let calls = 0;
  let release; const gate = new Promise(resolve => { release = resolve; });
  await mock(page, async (route, headers) => {
    calls++; const payload = route.request().postDataJSON(); await gate;
    await route.fulfill({ headers, json: combinedResult(payload) }).catch(() => {});
  }, 5);
  await prepare(page, combinedResume);
  await bullets(page).first().check();
  await consent(page).check();
  await generateCombined(page).click();
  await expect.poll(() => calls).toBe(1);
  if (cancel) {
    await page.getByRole('button', { name: 'Cancel API request' }).click();
    await expect(page.getByText('Cancelled. Provider charges may still apply.')).toBeVisible();
  }
  await page.getByLabel('Edit draft summary').fill('My own edited summary.');
  release();
  await expect(page.getByLabel('Relay access token')).toHaveValue('');
  await expect(page.getByLabel('Edit draft summary')).toHaveValue('My own edited summary.');
  await expect(page.getByRole('button', { name: 'Accept suggestion' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Accept bullet' })).toHaveCount(0);
  expect(calls).toBe(1);
});
