import { expect, test } from '@playwright/test';

test.beforeEach(async ({ context, baseURL }) => {
  // Keep these checks on the local build, including requests for hosted fonts.
  await context.route('**/*', (route) => new URL(route.request().url()).origin === baseURL
    ? route.continue()
    : route.abort());
});

test('pasted markup is displayed as literal text in the studio', async ({ page }) => {
  const input = '<strong data-test-marker="literal">Synthetic script</strong>';
  await page.goto('/');
  await page.getByRole('button', { name: 'Paste your script' }).click();
  await page.getByRole('textbox', { name: 'Script text' }).fill(input);
  await page.getByRole('button', { name: 'Save script' }).click();
  await expect(page.locator('#script')).toHaveText(input);
  await expect(page.locator('#script [data-test-marker]')).toHaveCount(0);
});

test('browser permission denial leaves recording disabled', async ({ page, context, baseURL }) => {
  const cdp = await context.newCDPSession(page);
  const { targetInfo } = await cdp.send('Target.getTargetInfo');
  for (const name of ['camera', 'microphone']) {
    await cdp.send('Browser.setPermission', {
      permission: { name }, setting: 'denied', origin: baseURL,
      browserContextId: targetInfo.browserContextId,
    });
  }
  await page.goto('/studio');
  await page.getByRole('button', { name: 'Turn on camera' }).click();
  await expect(page.getByText('Allow camera and microphone access in your browser and system settings.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Record video' })).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Turn on camera' })).toBeEnabled();
  expect(await page.locator('#camera').evaluate((video) => video.srcObject)).toBeNull();
});

test('camera and microphone tracks end when switched off and when leaving studio', async ({ page, context, baseURL }) => {
  await context.grantPermissions(['camera', 'microphone'], { origin: baseURL });
  await page.goto('/');
  // Keep references in the opener so navigation cannot discard the evidence.
  const [studio] = await Promise.all([
    page.waitForEvent('popup'),
    page.evaluate(() => { window.open('/studio'); }),
  ]);
  for (const action of ['off', 'leave']) {
    await studio.getByRole('button', { name: 'Turn on camera' }).click();
    await expect(studio.getByRole('button', { name: 'Record video' })).toBeEnabled();
    await studio.evaluate(() => { window.opener.testTracks = document.querySelector('#camera').srcObject.getTracks(); });
    const trackStates = () => page.evaluate(() => window.testTracks.map(({ kind, readyState }) => `${kind}:${readyState}`).sort());
    expect(await trackStates()).toEqual(['audio:live', 'video:live']);
    if (action === 'off') await studio.getByRole('button', { name: 'Turn off camera' }).click();
    else await studio.goto('/?page=privacy');
    await expect.poll(trackStates, { message: `Both tracks must end on ${action}` }).toEqual(['audio:ended', 'video:ended']);
  }
});

test('local build sends browser security headers and limits camera and microphone to self', async ({ page }) => {
  for (const path of ['/', '/studio']) {
    const response = await page.goto(path);
    const headers = response.headers();
    expect.soft(headers['content-security-policy'] ?? '', `${path} CSP`).toMatch(/(?:^|;)\s*frame-ancestors\s+'(?:none|self)'/);
    expect.soft(headers['x-content-type-options'], `${path} MIME sniffing`).toBe('nosniff');
    expect.soft(headers['referrer-policy'] ?? '', `${path} referrer policy`).toMatch(/^(no-referrer|same-origin|strict-origin|strict-origin-when-cross-origin)$/);
    for (const feature of ['camera', 'microphone']) {
      expect.soft(headers['permissions-policy'] ?? '', `${path} ${feature} policy`).toMatch(new RegExp(`(?:^|,)\\s*${feature}=\\(self\\)`));
      expect.soft(await page.evaluate((name) => document.featurePolicy.allowsFeature(name), feature)).toBe(true);
    }
  }
});
