const { test, expect } = require('@playwright/test');
const fs = require('node:fs');
const navigate = async (page, name) => {
  const menu = page.getByRole('button', { name: /^(Open|Close) navigation$/ });
  if (await menu.isVisible()) {
    await expect(menu).toHaveAttribute('aria-expanded', 'false');
    await menu.click();
  }
  await page.getByRole('link', { name, exact: true }).click();
};

test('career workspace navigation, theme, keyboard access and layouts', async ({ page }, testInfo) => {
  await page.emulateMedia({ colorScheme:'dark', reducedMotion:'reduce' });
  await page.goto('./');
  await expect(page.getByRole('heading', { level:1 })).toHaveText('Your next chapter starts here.');
  await expect(page.locator('html')).toHaveClass('dark');
  await page.screenshot({path:testInfo.outputPath('overview-dark.png'),fullPage:true});
  await page.emulateMedia({ colorScheme:'light' });
  await expect(page.locator('html')).not.toHaveClass('dark');
  await page.screenshot({path:testInfo.outputPath('overview-light.png'),fullPage:true});
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name:'Skip to content' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('main')).toBeFocused();
  await expect(page.getByRole('heading', { level:1 })).toHaveText('Your next chapter starts here.');
  for (const [name,title] of [['Career profile','The foundation of your next chapter.'],['Resumes','A resume that feels like you.'],['Job analysis','Understand the opportunity.'],['Applications','Keep your next move in sight.'],['Interview prep','Tell your story with confidence.'],['Settings & data','Your workspace. Your control.']]) {
    await navigate(page,name);
    await expect(page.getByRole('main')).toBeFocused();
    await expect(page.getByRole('heading', { level:1, name:title, exact:true })).toBeVisible();
    await page.reload();
    await expect(page.getByRole('heading', { level:1, name:title, exact:true })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  }
  await navigate(page, 'Job analysis');
  await page.getByLabel('Job description', {exact:true}).fill('Build reliable services with Java and SQL.');
  await page.getByRole('link', {name:'Tailor for this role'}).click();
  await expect(page.getByLabel('Job description',{exact:true})).toHaveValue('Build reliable services with Java and SQL.');
});

test('application and interview journey survives reload, backup, restore and deletion', async ({ page }) => {
  await page.goto('./#/applications');
  await page.getByRole('button', {name:'Add application',exact:true}).click();
  await page.getByLabel('Company',{exact:true}).fill('Example Studio');
  await page.getByLabel('Role',{exact:true}).fill('Senior Engineer');
  await page.getByLabel('Job link',{exact:true}).fill('https://example.com/job');
  await page.getByLabel('Application status',{exact:true}).selectOption('Interview');
  await page.getByLabel('Follow-up date',{exact:true}).fill('2026-12-10');
  await page.getByLabel('Next step',{exact:true}).fill('Prepare project examples');
  await page.getByRole('button',{name:'Save application',exact:true}).click();
  await expect(page.getByRole('status')).toHaveText('Application saved on this device.');
  await page.reload();
  await expect(page.getByRole('article',{name:'Senior Engineer at Example Studio'})).toContainText('Prepare project examples');
  await page.getByLabel('Filter application status').selectOption('Applied');
  await expect(page.getByRole('heading',{name:'No matching applications'})).toBeVisible();
  await page.getByLabel('Filter application status').selectOption('All');
  await page.getByRole('button',{name:'Edit application',exact:true}).click();
  await page.getByLabel('Application notes',{exact:true}).fill('Discuss platform reliability');
  await page.getByRole('button',{name:'Save application',exact:true}).click();
  await navigate(page, 'Interview prep');
  await page.getByRole('button',{name:'Add a story'}).click();
  await page.getByLabel('Story title',{exact:true}).fill('A reliable launch');
  await page.getByLabel('Related application',{exact:true}).selectOption({label:'Senior Engineer at Example Studio'});
  await page.getByLabel('Situation',{exact:true}).fill('A risky rollout');
  await page.getByLabel('Action',{exact:true}).fill('Designed a staged rollout');
  await page.getByRole('button',{name:'Save story',exact:true}).click();
  await expect(page.getByRole('status')).toHaveText('Interview story saved on this device.');
  await page.reload();
  await page.getByText('Review your answer',{exact:true}).click();
  await expect(page.getByText('Designed a staged rollout',{exact:true})).toBeVisible();
  await navigate(page,'Overview');
  await expect(page.getByRole('link',{name:'Active applications 1 View workspace'})).toBeVisible();
  await expect(page.getByRole('link',{name:'Prepared stories 1 View workspace'})).toBeVisible();
  await navigate(page,'Settings & data');
  const download = page.waitForEvent('download');
  await page.getByRole('button',{name:'Download Full Backup'}).click();
  const backup = JSON.parse(fs.readFileSync(await (await download).path(),'utf8'));
  expect(backup.careerProfile.applications[0].notes).toBe('Discuss platform reliability');
  expect(backup.careerProfile.interviewStories[0].action).toBe('Designed a staged rollout');
  page.once('dialog', dialog => dialog.accept());
  await page.getByRole('button',{name:'Clear All Voca Data'}).click();
  await expect(page.getByRole('heading',{level:1})).toHaveText('Your workspace. Your control.');
  await expect.poll(() => page.evaluate(() => localStorage.getItem('voca_career_profile_v1'))).toBeNull();
  await page.getByLabel('Choose Voca backup file').setInputFiles({name:'career.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(backup))});
  page.once('dialog', dialog => dialog.accept());
  await page.getByRole('button',{name:'Confirm Restore'}).click();
  await navigate(page,'Applications');
  await expect(page.getByRole('article',{name:'Senior Engineer at Example Studio'})).toBeVisible();
  page.once('dialog', dialog => dialog.accept());
  await page.getByRole('button',{name:'Delete application'}).click();
  await expect(page.getByRole('heading',{name:'Your opportunities belong here.'})).toBeVisible();
  await navigate(page,'Interview prep');
  await expect(page.getByRole('article',{name:'A reliable launch'})).toBeVisible();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('voca_career_profile_v1')).interviewStories[0].applicationId)).toBe('');
});

test('tablet workspace stays within the viewport', async ({ page }) => {
  await page.setViewportSize({width:820,height:1180});
  await page.goto('./');
  await expect(page.getByRole('heading',{level:1})).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});
