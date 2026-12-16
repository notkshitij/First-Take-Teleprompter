import { expect, test } from '@playwright/test';

test('previews and saves a virtual background without adding a script', async ({ page, context, baseURL }, testInfo) => {
  await context.grantPermissions(['camera', 'microphone'], { origin: baseURL });
  await context.route('**/*', (route) => new URL(route.request().url()).origin === baseURL
    ? route.continue()
    : route.abort());
  await page.goto('/studio');
  await page.getByRole('button', { name: 'No script' }).click();
  await expect(page.locator('#reader')).toBeHidden();
  await page.getByRole('combobox', { name: 'Background' }).selectOption('cream');
  await page.getByRole('button', { name: 'Turn on camera' }).click();
  const preview = page.locator('.background-preview');
  await expect(preview).toBeVisible({ timeout: 15000 });
  const pixel = () => preview.evaluate((canvas) => [...canvas.getContext('2d').getImageData(8, 8, 1, 1).data]);
  const cream = await pixel();
  expect(cream[0]).toBeGreaterThan(210);
  await page.getByRole('combobox', { name: 'Background' }).selectOption('dusk');
  await expect.poll(async () => (await pixel())[0], { timeout: 15000 }).toBeLessThan(120);

  await page.getByRole('button', { name: 'Record video' }).click();
  await page.waitForTimeout(1600);
  await page.getByRole('button', { name: 'Stop recording' }).click();
  await page.getByRole('link', { name: 'Save video', exact: true }).click();
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('link', { name: 'Download video' }).click(),
  ]);
  const path = testInfo.outputPath(download.suggestedFilename());
  await download.saveAs(path);

  const inspector = await context.newPage();
  await inspector.setContent('<input type="file">');
  await inspector.locator('input').setInputFiles(path);
  const saved = await inspector.evaluate(async () => {
    const video = document.createElement('video');
    const file = document.querySelector('input').files[0];
    const url = URL.createObjectURL(file);
    try {
      await new Promise((resolve, reject) => {
        video.onloadeddata = resolve;
        video.onerror = reject;
        video.src = url;
      });
      await new Promise((resolve, reject) => {
        video.onseeked = resolve;
        video.onerror = reject;
        video.currentTime = 0.5;
      });
      const canvas = document.createElement('canvas');
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const frame = canvas.getContext('2d');
      frame.drawImage(video, 0, 0);
      const audio = await new OfflineAudioContext(1, 48000, 48000).decodeAudioData(await file.arrayBuffer());
      return { pixel: [...frame.getImageData(8, 8, 1, 1).data], duration: video.duration, audio: audio.duration };
    } finally {
      URL.revokeObjectURL(url);
    }
  });
  console.log("Downloaded background:", saved);
  expect(saved.pixel[0]).toBeLessThan(120);
  expect(saved.pixel[2]).toBeGreaterThan(saved.pixel[1]);
  expect(saved.duration).toBeGreaterThan(0);
  expect(saved.audio).toBeGreaterThan(0);
});
