const { test, expect } = require('@playwright/test');
const { execFileSync } = require('node:child_process');
const limits = require('../src/utils/freeTailoringLimits.json');

const original = '- Built dashboards for 12 teams.\n- Maintained identity APIs.\n- Wrote integration tests.\n- Unselected private project.';
const source = 'Name: Casey Example\nEmail: casey@example.com\nSummary\nBuilt dashboard tools.\nExperience\nEngineer | Example Studio\n' + original;
const job = 'Synthetic Granite smoke test';
const free = page => page.getByRole('region', { name: 'Free AI tailoring' });
const consent = page => free(page).getByRole('checkbox', { name: /agree to share it/ });
const generate = page => free(page).getByRole('button', { name: 'Generate free suggestions' });
const picker = page => free(page).getByRole('group', { name: /Select experience bullets for Granite/ }).getByRole('checkbox');

async function prepare(page, mocked) {
  await page.route('**/api/free-*', async route => {
    const headers = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'Content-Type', 'access-control-allow-methods': 'GET, POST, OPTIONS' };
    const req = route.request();
    expect(req.headers().authorization).toBeUndefined();
    expect(req.headers()['x-provider-key']).toBeUndefined();
    if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers });
    if (req.url().endsWith('/free-capabilities')) return route.fulfill({ headers, json: {
      provider: 'cloudflare', model: limits.FREE_MODEL, maxExperienceBullets: 3, maxInputBytes: 6000
    } });
    return mocked(route, headers, req.postDataJSON());
  });
  await page.goto('./#/tailor');
  await page.getByLabel('Paste text or open a TXT, DOCX or PDF file').check();
  await page.getByLabel('Resume text').fill(source);
  await page.getByLabel('Job description').fill(job);
  await page.getByRole('button', { name: 'Review draft', exact: true }).click();
  await page.getByRole('button', { name: 'Confirm source and continue' }).click();
  await page.getByRole('checkbox', { name: /Original summary/ }).check();
  await page.getByRole('button', { name: 'Prepare AI prompt' }).click();
  await free(page).getByRole('button', { name: 'Use free AI' }).click();
  await expect(picker(page)).toHaveCount(4);
}

function result(payload) {
  const wording = ['- Developed dashboards for 12 teams.', '- Supported identity APIs.', '- Authored integration tests.'];
  return { requestId: payload.requestId, proposed: 'Builds dashboard tools.', reason: 'Matches the role.', evidence: payload.evidence[0],
    suggestions: payload.bullets.map(({ targetId, evidence }, index) => ({ targetId, evidence, proposed: wording[index], reason: 'Relevant experience.' })) };
}

test('Granite proposals are keyless, individually reviewed and saved for export', async ({ page }) => {
  const sent = [];
  await prepare(page, (route, headers, payload) => {
    sent.push(payload);
    return route.fulfill({ headers, json: result(payload) });
  });
  await consent(page).check();
  for (const index of [0, 1, 2]) await picker(page).nth(index).check();
  await expect(picker(page).nth(3)).toBeDisabled();
  await expect(generate(page)).toBeDisabled();
  const approved = JSON.parse(await free(page).getByLabel('Free AI payload to share').inputValue());
  expect(approved).not.toHaveProperty('model');
  expect(JSON.stringify(approved)).not.toMatch(/casey@example.com|Example Studio|Unselected private project/);
  await consent(page).check();
  await generate(page).click();
  const cards = page.getByRole('article', { name: /Experience suggestion/ });
  await expect(cards).toHaveCount(3);
  await expect(cards.nth(0)).toContainText('“- Built dashboards for 12 teams.”');
  await expect(page.getByLabel('Edit draft summary')).toHaveValue('Built dashboard tools.');
  expect(sent).toEqual([approved]);
  await page.getByRole('button', { name: 'Accept suggestion', exact: true }).click();
  await cards.nth(0).getByRole('button', { name: 'Accept bullet', exact: true }).click();
  await cards.nth(1).getByRole('button', { name: 'Edit bullet', exact: true }).click();
  await cards.nth(1).getByLabel('Your bullet wording').fill('- Maintained and supported identity APIs.');
  await cards.nth(1).getByRole('button', { name: 'Apply bullet wording' }).click();
  await cards.nth(2).getByRole('button', { name: 'Reject bullet', exact: true }).click();
  await page.getByRole('button', { name: 'Save draft', exact: true }).click();
  await page.reload();
  await page.getByRole('button', { name: job, exact: true }).click();
  await expect(page.getByLabel('Edit draft summary')).toHaveValue('Builds dashboard tools.');
  await expect(cards.nth(2)).toContainText('Decision: rejected');
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('voca_career_profile_v1')).tailorDrafts[0]);
  expect(saved.source.experiences[0]).toMatchObject({ company: 'Example Studio', description: original });
  for (const format of ['PDF', 'DOCX']) {
    const waiting = page.waitForEvent('download');
    await page.getByRole('button', { name: `Download draft ${format}`, exact: true }).click();
    const file = await (await waiting).path();
    const exported = format === 'PDF' ? execFileSync('pdftotext', [file, '-'], { encoding: 'utf8' }) :
      execFileSync('python3', ['-c', 'import zipfile,sys; print(zipfile.ZipFile(sys.argv[1]).read("word/document.xml").decode())', file], { encoding: 'utf8' });
    for (const text of ['Builds dashboard tools.', 'Developed dashboards for 12 teams.', 'Maintained and supported identity APIs.', 'Wrote integration tests.', 'Unselected private project.']) expect(exported).toContain(text);
    expect(exported).not.toContain('Authored integration tests.');
  }
});

test('bad Granite evidence and exhausted free quota preserve the draft and manual fallback', async ({ page }) => {
  let calls = 0;
  await prepare(page, (route, headers, payload) => {
    calls++;
    if (calls > 1) return route.fulfill({ headers, status: 429, json: { error: 'free_daily_limit' } });
    const invalid = result(payload);
    invalid.suggestions[0].evidence.quote = 'Made-up evidence.';
    return route.fulfill({ headers, json: invalid });
  });
  await picker(page).first().check();
  await consent(page).check();
  await generate(page).click();
  await expect(free(page).getByRole('status')).toContainText('selected source bullet');
  await expect(page.getByRole('button', { name: /Accept suggestion|Accept bullet/ })).toHaveCount(0);
  await expect(generate(page)).toBeDisabled();
  await consent(page).check();
  await generate(page).click();
  await expect(free(page).getByRole('status')).toContainText('used up for today');
  await expect(page.getByLabel('Edit draft summary')).toHaveValue('Built dashboard tools.');
  await expect(page.getByRole('button', { name: 'Copy reviewed prompt' })).toBeEnabled();
  await expect(generate(page)).toBeDisabled();
  expect(calls).toBe(2);
});
