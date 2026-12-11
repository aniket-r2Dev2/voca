const { test, expect } = require('@playwright/test');
const { ZipWriter, Uint8ArrayWriter, TextReader } = require('@zip.js/zip.js');

const mimeType = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
const paragraph = text => '<w:p><w:r><w:t>' + text + '</w:t></w:r></w:p>';
async function documentFile(content = paragraph('Name: Alex') + paragraph('Built developer tools.')) {
  const zip = new ZipWriter(new Uint8ArrayWriter(), { useWebWorkers: false });
  await zip.add('[Content_Types].xml', new TextReader('<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>'));
  await zip.add('_rels/.rels', new TextReader('<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>'));
  await zip.add('word/document.xml', new TextReader('<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>' + content + '</w:body></w:document>'));
  return Buffer.from(await zip.close());
}

test('open a compressed Word resume, correct it, and recover from a failed replacement', async ({ page }) => {
  await page.goto('./#/tailor');
  await page.getByLabel('Paste text or open a TXT, DOCX or PDF file').check();
  const file = page.getByLabel('Open TXT (1 MiB), DOCX or PDF (5 MiB)');
  await file.setInputFiles({ name: 'resume.docx', mimeType, buffer: await documentFile() });
  const editor = page.getByLabel('Resume text');
  await expect(editor).toHaveValue('Name: Alex\nBuilt developer tools.');
  await editor.fill('Name: Alex\nBuilt identity services.');
  await file.setInputFiles({ name: 'broken.docx', mimeType, buffer: Buffer.from('broken') });
  await expect(page.getByRole('alert')).toContainText('DOCX');
  await expect(editor).toHaveValue('Name: Alex\nBuilt identity services.');
  expect(await page.evaluate(() => localStorage.getItem('voca_career_profile_v1'))).toBeNull();
  await page.getByLabel('Job description').fill('Develop identity services');
  await page.getByRole('button', { name: 'Review draft' }).click();
  await page.getByRole('button', { name: 'Confirm source and continue' }).click();
  await expect(page.getByLabel('Edit draft summary')).toHaveValue('');
  await expect(page.getByText('Built identity services.', { exact: true }).last()).toBeVisible();
});

test('review a merged Word table in document order and correct the section assignment', async ({ page }) => {
  const cell = content => '<w:tc>' + paragraph(content) + '</w:tc>';
  const table = '<w:tbl><w:tblGrid><w:gridCol w:w="5400"/><w:gridCol w:w="3600"/></w:tblGrid>' +
    '<w:tr>' + cell('Experience') + cell('Skills') + '</w:tr>' +
    '<w:tr><w:tc><w:tcPr><w:gridSpan w:val="2"/></w:tcPr>' + paragraph('Unassigned note') + '</w:tc></w:tr>' +
    '<w:tr>' + cell('Engineer | Example') + cell('SQL') + '</w:tr></w:tbl>';
  await page.goto('./#/tailor');
  await page.getByLabel('Paste text or open a TXT, DOCX or PDF file').check();
  const file = page.getByLabel('Open TXT (1 MiB), DOCX or PDF (5 MiB)');
  await file.setInputFiles({ name: 'merged.docx', mimeType, buffer: await documentFile(paragraph('Name: Alex') + table) });
  const editor = page.getByLabel('Resume text');
  await expect(editor).toHaveValue('Name: Alex\n\nExperience\n\nSkills\n\nUnassigned note\n\nEngineer | Example\n\nSQL');
  await editor.fill('Name: Alex\nUnassigned note\nExperience\nEngineer | Example\nSkills\nSQL');
  await page.getByLabel('Job description').fill('Build SQL tools');
  await page.getByRole('button', { name: 'Review draft' }).click();
  await expect(page.getByLabel('Company', { exact: true })).toHaveValue('Example');
  await expect(page.getByLabel('Unassigned content')).toHaveValue('Unassigned note');
  await page.getByRole('button', { name: 'Confirm source and continue' }).click();
  await expect(page.getByRole('button', { name: 'Save draft', exact: true })).toBeVisible();
});

test('cancel a pending DOCX import, retain edits and import a fresh copy', async ({ page }) => {
  await page.addInitScript(() => {
    const postMessage = Worker.prototype.postMessage;
    Worker.prototype.postMessage = function (payload, ...options) {
      if (payload instanceof File && payload.name === 'pending.docx') {
        window.pendingResumeImport = true;
        return;
      }
      return postMessage.call(this, payload, ...options);
    };
  });
  await page.goto('./#/tailor');
  await page.getByLabel('Paste text or open a TXT, DOCX or PDF file').check();
  const editor = page.getByLabel('Resume text');
  await editor.fill('Existing text and review edits');
  const file = page.getByLabel('Open TXT (1 MiB), DOCX or PDF (5 MiB)');
  const buffer = await documentFile();
  await file.setInputFiles({ name: 'pending.docx', mimeType, buffer });
  await page.waitForFunction(() => window.pendingResumeImport);
  await page.getByRole('button', { name: 'Cancel import' }).click();
  await expect(editor).toHaveValue('Existing text and review edits');
  await file.setInputFiles({ name: 'fresh.docx', mimeType, buffer });
  await expect(editor).toHaveValue('Name: Alex\nBuilt developer tools.');
  await expect(page.getByRole('alert')).toHaveCount(0);
});
