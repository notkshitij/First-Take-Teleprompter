import { randomUUID } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { expect, test } from '@playwright/test';

const toneHz = 1000;

function microphoneFixture() {
  const rate = 48000;
  const dataBytes = rate * 2 * 10;
  const wav = Buffer.alloc(44 + dataBytes);
  wav.write('RIFF', 0);
  wav.writeUInt32LE(wav.length - 8, 4);
  wav.write('WAVEfmt ', 8);
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20); // PCM
  wav.writeUInt16LE(1, 22); // Mono
  wav.writeUInt32LE(rate, 24);
  wav.writeUInt32LE(rate * 2, 28);
  wav.writeUInt16LE(2, 32);
  wav.writeUInt16LE(16, 34);
  wav.write('data', 36);
  wav.writeUInt32LE(dataBytes, 40);
  for (let sample = 0; sample < dataBytes / 2; sample++) {
    wav.writeInt16LE(Math.round(12000 * Math.sin(2 * Math.PI * toneHz * sample / rate)), 44 + sample * 2);
  }
  return wav;
}

test('saves a playable recording with video and the test microphone tone', async ({ playwright, baseURL, channel, headless, viewport }, testInfo) => {
  const wavPath = testInfo.outputPath('test-microphone.wav');
  await writeFile(wavPath, microphoneFixture());

  const browser = await playwright.chromium.launch({
    channel,
    headless,
    args: [
      '--use-fake-device-for-media-stream',
      '--use-fake-ui-for-media-stream',
      '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1', '--disable-background-networking',
      `--use-file-for-fake-audio-capture=${wavPath}`,
    ],
  });

  try {
    const context = await browser.newContext({
      baseURL,
      viewport,
      reducedMotion: 'reduce',
      permissions: ['camera', 'microphone'],
      acceptDownloads: true,
      serviceWorkers: 'block',
    });
    const canary = `FIRST_TAKE_SYNTHETIC_${randomUUID()}`;
    const violations = [];
    let recordingFlow = false;
    let faviconReads = 0;
    await context.route('**/*', async (route) => {
      const request = route.request();
      const url = new URL(request.url());
      if (url.protocol === 'blob:' || url.protocol === 'data:') return route.continue();
      const body = request.postDataBuffer();
      const carriesCanary = request.url().includes(canary)
        || JSON.stringify(request.headers()).includes(canary)
        || body?.includes(canary);
      // Only the exact font stylesheet is expected off-origin. Fulfil locally so
      // this suite makes no requests outside the local build.
      if (!recordingFlow && !carriesCanary && !body && request.method() === 'GET'
          && url.href === 'https://fonts.googleapis.com/css2?family=Inter:wght@100..900&display=swap') {
        return route.fulfill({ contentType: 'text/css', body: '' });
      }
      if (!carriesCanary && !body && request.method() === 'GET' && url.origin === baseURL && !url.search) {
        if (!recordingFlow) return route.continue();
        // Chrome can fetch the tab icon after the landing page is already interactive.
        if (url.pathname === '/fuudr-favicon.svg' && request.resourceType() === 'other') {
          faviconReads++;
          return route.continue();
        }
      }

      violations.push({ destination: url.origin, path: url.origin === baseURL ? url.pathname : undefined, method: request.method(), resource: request.resourceType(), carriesCanary });
      return route.abort();
    });
    await context.routeWebSocket(/.*/, (socket) => {
      violations.push({ destination: new URL(socket.url()).origin, resource: 'websocket' });
      return socket.close();
    });
    const page = await context.newPage();
    try {

      await test.step('Open First Take and save a short script', async () => {
        await page.goto('/', { waitUntil: 'networkidle' });
        recordingFlow = true;
        await page.getByRole('button', { name: 'Paste your script' }).click();
        await page.getByRole('textbox', { name: 'Script text' }).fill(`This is a synthetic recording test. ${canary}`);
        await page.getByRole('button', { name: 'Save script' }).click();
      });

      await test.step('Enable test camera and microphone and record for three seconds', async () => {
        await page.getByRole('button', { name: 'Turn on camera' }).click();
        await expect(page.getByText('Camera ready', { exact: true })).toBeVisible();
        await page.getByRole('button', { name: 'Record video' }).click();
        const stop = page.getByRole('button', { name: 'Stop recording' });
        await expect(stop).toBeVisible();
        await new Promise((resolve) => setTimeout(resolve, 3000));
        await stop.click();
      });

      const filePath = await test.step('Save the actual browser download', async () => {
        const review = page.getByRole('dialog', { name: 'Your take is ready' });
        await expect(review).toBeVisible();
        const [download] = await Promise.all([
          page.waitForEvent('download'),
          review.getByRole('link', { name: 'Save video' }).click(),
        ]);
        const path = join(testInfo.outputDir, download.suggestedFilename());
        await download.saveAs(path);
        expect(await download.failure()).toBeNull();
        expect(download.url()).toMatch(/^blob:/);
        expect((await readFile(path)).length).toBeGreaterThan(0);
        return path;
      });

      await test.step('Decode downloaded video and confirm the audible microphone tone', async () => {
        // Read the saved artifact in a separate page. Nothing is read from the app preview.
        const inspector = await context.newPage();
        await inspector.setContent('<input type="file">');
        await inspector.locator('input').setInputFiles(filePath);
        const media = await inspector.evaluate(async (expectedHz) => {
          const file = document.querySelector('input').files[0];
          const video = document.createElement('video');
          video.muted = true;
          const url = URL.createObjectURL(file);
          const audioContext = new OfflineAudioContext(1, 48000, 48000);

          function waitForVideoEvent(event) {
            return new Promise((resolve, reject) => {
              const timer = setTimeout(() => reject(new Error(`Downloaded video timed out waiting for ${event}`)), 8000);
              video.addEventListener(event, () => { clearTimeout(timer); resolve(); }, { once: true });
              video.addEventListener('error', () => {
                clearTimeout(timer);
                reject(new Error(video.error?.message || 'Downloaded video could not be decoded'));
              }, { once: true });
            });
          }

          try {
            const loaded = waitForVideoEvent('loadeddata');
            video.src = url;
            await loaded;
            const ended = waitForVideoEvent('ended');
            await video.play();
            await ended;
            const quality = video.getVideoPlaybackQuality();
            const audio = await audioContext.decodeAudioData(await file.arrayBuffer());

            // Measure both signal level and the expected frequency in a window away from the edges.
            const samples = audio.getChannelData(0).subarray(audio.sampleRate, audio.sampleRate * 1.2);
            let sumSquares = 0;
            let sin = 0;
            let cos = 0;
            for (const [index, sample] of samples.entries()) {
              const phase = 2 * Math.PI * expectedHz * index / audio.sampleRate;
              sumSquares += sample * sample;
              sin += sample * Math.sin(phase);
              cos += sample * Math.cos(phase);
            }
            return {
              duration: video.duration,
              width: video.videoWidth,
              height: video.videoHeight,
              decodedFrames: quality.totalVideoFrames - quality.droppedVideoFrames,
              audioDuration: audio.duration,
              channels: audio.numberOfChannels,
              rms: Math.sqrt(sumSquares / samples.length),
              toneAmplitude: 2 * Math.hypot(sin, cos) / samples.length,
            };
          } finally {
            URL.revokeObjectURL(url);
          }
        }, toneHz);
        console.log('Downloaded recording:', JSON.stringify(media));
        expect(Number.isFinite(media.duration)).toBe(true);
        expect(media.duration).toBeGreaterThan(2);
        expect(media.width).toBeGreaterThan(0);
        expect(media.height).toBeGreaterThan(0);
        expect(media.decodedFrames).toBeGreaterThan(1);
        expect(media.audioDuration).toBeGreaterThan(2);
        expect(media.channels).toBeGreaterThan(0);
        expect(media.rms).toBeGreaterThan(0.01);
        expect(media.toneAmplitude).toBeGreaterThan(0.01);
        expect(media.toneAmplitude / media.rms).toBeGreaterThan(0.8);
      });
    } finally {
      console.log(`Recording network check: ${violations.length} unexpected requests, ${faviconReads} local tab-icon reads`);
      expect.soft(violations, 'Unexpected network requests during recording and export').toEqual([]);
    }
  } finally {
    await browser.close();
  }
});
