const { test, expect } = require('@playwright/test');
const { jsPDF } = require('jspdf');
const { ZipWriter, Uint8ArrayWriter, TextReader } = require('@zip.js/zip.js');
const { execFileSync } = require('node:child_process');
const source = 'Name: Alex\nSummary\nBuilds tools.\nExperience\nEngineer | Example\nBuilt services.\nSenior Engineer | Second Company\nLed delivery.\nEducation\nBSc | College\nHonours thesis\nProjects\nCLI project\nCertifications\nCloud | Institute\nRenewal pending\nSkills\nReact; SQL';
const wideSummary = 'Builds developer tools for distributed teams and maintains shared systems across multiple departments.';
const textFor = kind => kind === 'pdf-wide-intro' ? source.replace('Builds tools.', wideSummary) : source;
const pdfColumns = kind => kind === 'pdf-columns' || kind === 'pdf-wide-intro';
async function file(kind) {
  if (kind === 'txt') return { name: 'resume.txt', mimeType: 'text/plain', buffer: Buffer.from(source) };
  if (kind === 'pdf') {
    const pdf = new jsPDF(); pdf.text(source.split('\n'), 15, 15);
    return { name: 'resume.pdf', mimeType: 'application/pdf', buffer: Buffer.from(pdf.output('arraybuffer')) };
  }
  if (pdfColumns(kind)) {
    const pdf = new jsPDF({ unit: 'pt' });
    pdf.setFontSize(11);
    const [header, left, right] = textFor(kind).split(/(?=^Experience$|^Education$)/m)
      .map(text => text.trim().split('\n'));
    header.forEach((line, row) => pdf.text(line, 30, 32 + row * 16));
    // Write alternating columns so stream order interleaves independent sections.
    for (let row = 0; row < right.length; row++) {
      if (left[row]) pdf.text(left[row], 30, 95 + row * 18);
      pdf.text(right[row], 340, 95 + row * 18);
    }
    return { name: 'resume.pdf', mimeType: 'application/pdf', buffer: Buffer.from(pdf.output('arraybuffer')) };
  }
  const paragraphs = text => text.split('\n').map(line => '<w:p><w:r><w:t>' + line + '</w:t></w:r></w:p>').join('');
  let content = kind === 'docx-table'
    ? '<w:tbl><w:tr><w:tc>' + paragraphs(source.split('Education')[0]) + '</w:tc><w:tc>' + paragraphs('Education' + source.split('Education')[1]) + '</w:tc></w:tr></w:tbl>'
    : paragraphs(source);
  if (kind === 'docx-layout') {
    const [intro, left, right] = source.split(/(?=^Experience$|^Education$)/m).map(text => text.trim());
    const [experienceHeading, firstRole, secondRole] = left.split(/(?=^(?:Senior )?Engineer \|)/m).map(text => text.trim());
    const [educationHeading, ...educationContent] = right.split('\n');
    const rows = [
      [experienceHeading, educationHeading],
      [firstRole, educationContent.slice(0, 2).join('\n')],
      [secondRole, educationContent.slice(2).join('\n')],
    ];
    const cells = rows.map(row => '<w:tr>' + row.map(text => '<w:tc>' + paragraphs(text) + '</w:tc>').join('') + '</w:tr>');
    content = paragraphs(intro) + '<w:tbl><w:tblGrid><w:gridCol w:w="5400"/><w:gridCol w:w="3600"/></w:tblGrid>' + cells.join('') + '</w:tbl>';
  }
  const zip = new ZipWriter(new Uint8ArrayWriter(), { useWebWorkers: false });
  await zip.add('[Content_Types].xml', new TextReader('<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>'));
  await zip.add('word/document.xml', new TextReader('<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>' + content + '</w:body></w:document>'));
  return { name: 'resume.docx', mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', buffer: Buffer.from(await zip.close()) };
}
for (const kind of ['txt', 'pdf', 'pdf-columns', 'pdf-wide-intro', 'docx', 'docx-table', 'docx-layout']) test(`review ${kind} sections, correct source and preserve exported content`, async ({ page }) => {
  await page.goto('./#/tailor');
  await expect(page.getByRole('heading', { name: 'Tailor my resume' })).toBeVisible();
  await page.getByLabel('Paste text or open a TXT, DOCX or PDF file').check();
  await page.getByLabel('Open TXT (1 MiB), DOCX or PDF (5 MiB)').setInputFiles(await file(kind));
  await expect(page.getByLabel('Resume text')).toHaveValue(/Honours thesis/);
  if (pdfColumns(kind) || kind === 'docx-layout') await expect(page.getByLabel('Resume text')).toHaveValue(textFor(kind));
  if (pdfColumns(kind)) {
    await expect(page.getByRole('status')).toContainText('Voca read side-by-side sections left to right on page 1.');
  }
  await page.getByLabel('Job description', { exact: true }).fill('Build reliable services');
  await page.getByRole('button', { name: 'Review draft' }).click();
  const section = page.getByRole('region', { name: 'Review imported sections' });
  await expect(section.getByLabel('Summary', { exact: true })).toHaveValue(kind === 'pdf-wide-intro' ? wideSummary : 'Builds tools.');
  const experience = section.getByRole('region', { name: 'Experience', exact: true });
  await expect(experience.getByRole('group')).toHaveCount(2);
  await experience.getByRole('group', { name: 'Experience 1', exact: true }).getByLabel('Company', { exact: true }).fill('Reviewed Example');
  await expect(experience.getByRole('group', { name: 'Experience 2', exact: true }).getByLabel('Company', { exact: true })).toHaveValue('Second Company');
  await section.getByRole('region', { name: 'Projects', exact: true }).getByRole('button', { name: 'Move to unassigned' }).click();
  await expect(section.getByLabel('Unassigned content')).toHaveValue('CLI project');
  expect(await page.evaluate(() => localStorage.getItem('voca_career_profile_v1'))).toBeNull();
  await page.getByRole('button', { name: 'Confirm source and continue' }).click();
  await page.getByRole('button', { name: 'Save draft', exact: true }).click();
  await page.reload();
  await page.getByRole('button', { name: 'Build reliable services', exact: true }).click();
  const career = await page.evaluate(() => JSON.parse(localStorage.getItem('voca_career_profile_v1')));
  expect(career.experiences).toEqual([]);
  expect(career.tailorDrafts[0].source.experiences).toHaveLength(2);
  expect(career.tailorDrafts[0].source.experiences[1]).toMatchObject({ company: 'Second Company', description: 'Led delivery.' });
  expect(career.tailorDrafts[0].source.experiences[0].company).toBe('Reviewed Example');
  expect(career.tailorDrafts[0].source.importReview.originalText).toContain('Honours thesis');
  if (pdfColumns(kind) || kind === 'docx-layout') expect(career.tailorDrafts[0].source.importReview.originalText).toBe(textFor(kind));
  const pdfDownload = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download draft PDF' }).click();
  const pdfText = execFileSync('pdftotext', [await (await pdfDownload).path(), '-'], { encoding: 'utf8' });
  for (const text of ['Reviewed Example', 'Honours thesis', 'Renewal pending', 'Additional information', 'CLI project', 'Second Company', 'Led delivery.']) expect(pdfText).toContain(text);
  const docxDownload = page.waitForEvent('download');
  await page.getByRole('button', { name: /Download draft DOCX/ }).click();
  const xml = execFileSync('python3', ['-c', 'import zipfile,sys;print(zipfile.ZipFile(sys.argv[1]).read("word/document.xml").decode())', await (await docxDownload).path()], { encoding: 'utf8' });
  expect(xml).toContain('Honours thesis'); expect(xml).toContain('CLI project');
  expect(xml).toContain('Second Company'); expect(xml).toContain('Led delivery.');
  if (kind === 'pdf-wide-intro') {
    expect(pdfText).toContain('Builds developer tools for distributed teams');
    expect(xml).toContain(wideSummary);
  }
});

test('unassigned text can be corrected, reassigned, and cancelled without saving', async ({ page }) => {
  await page.goto('./#/tailor');
  await page.getByLabel('Paste text or open a TXT, DOCX or PDF file').check();
  await page.getByLabel('Resume text').fill('Unlabelled experience\nCompany and role need review');
  await page.getByLabel('Job description', { exact: true }).fill('Build tools');
  await page.getByRole('button', { name: 'Review draft' }).click();
  await expect(page.getByLabel('Summary', { exact: true })).toHaveValue('');
  await page.getByLabel('Move unassigned text to').selectOption('experiences');
  await page.getByRole('button', { name: 'Assign unassigned text' }).click();
  await expect(page.getByLabel('Unassigned content')).toHaveValue('');
  await expect(page.getByLabel('Description', { exact: true })).toHaveValue(/Unlabelled experience/);
  await page.getByRole('button', { name: 'Back to resume inputs' }).click();
  await expect(page.getByLabel('Resume text')).toHaveValue(/Company and role need review/);
  expect(await page.evaluate(() => localStorage.getItem('voca_career_profile_v1'))).toBeNull();
  await page.goto('./#/experiences');
  await expect(page.getByRole('heading', { name: 'Experience worth building on.' })).toBeVisible();
});
