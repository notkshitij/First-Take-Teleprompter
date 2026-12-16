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

const razorpayUrl = 'https://razorpay.me/@fuudr';

for (const [phone, dismiss] of [[false, false], [true, false], [false, true], [true, true]]) {
  test(`saves clean video and the test microphone tone at ${phone ? 'phone' : 'desktop'} width after ${dismiss ? 'closing' : 'using'} the download prompt`, async ({ playwright, baseURL, channel, headless, viewport }, testInfo) => {
    const cameraPath = testInfo.outputPath('test-camera.y4m');
    const height = phone ? 240 : 180;
    const pixels = 320 * height;
    await writeFile(cameraPath, Buffer.concat([
      Buffer.from(`YUV4MPEG2 W320 H${height} F30:1 Ip A1:1 C420\nFRAME\n`),
      Buffer.alloc(pixels, 126),
      Buffer.alloc(pixels / 2, 128),
    ]));
    const wavPath = testInfo.outputPath('test-microphone.wav');
    await writeFile(wavPath, microphoneFixture());

    const browser = await playwright.chromium.launch({
      channel,
      headless,
      args: [
        '--use-fake-device-for-media-stream',
        '--use-fake-ui-for-media-stream',
        '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1', '--disable-background-networking',
        `--use-file-for-fake-video-capture=${cameraPath}`,
        `--use-file-for-fake-audio-capture=${wavPath}`,
      ],
    });

    try {
      const context = await browser.newContext({
        baseURL,
        viewport: phone ? { width: 320, height: 640 } : viewport,
        hasTouch: phone,
        reducedMotion: 'reduce',
        permissions: ['camera', 'microphone'],
        acceptDownloads: true,
        serviceWorkers: 'block',
      });
      const canary = `FIRST_TAKE_SYNTHETIC_${randomUUID()}`;
      const violations = [];
      let recordingFlow = false;
      let expectRazorpay = false;
      let faviconReads = 0;
      await context.route('**/*', async (route) => {
        const request = route.request();
        const url = new URL(request.url());
        if (url.protocol === 'blob:' || url.protocol === 'data:') return route.continue();
        const body = request.postDataBuffer();
        const carriesCanary = request.url().includes(canary)
          || JSON.stringify(request.headers()).includes(canary)
          || body?.includes(canary);
        if (expectRazorpay && url.href === razorpayUrl && request.isNavigationRequest()
            && request.method() === 'GET' && !carriesCanary && !body) {
          return route.fulfill({ contentType: 'text/html', body: '<title>Razorpay test stub</title>' });
        }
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
        const click = (control) => phone ? control.tap() : control.click();
        const shortCues = page.getByRole('button', { name: 'Short cues' });
        const nextCue = page.getByRole('button', { name: 'Next cue' });
        const tryExample = page.getByRole('button', { name: 'Try an example' });
        const script = `This is a synthetic recording test. ${canary}\n${'A few lines make the script long enough to scroll.\n'.repeat(12)}The final line is fully readable.`;

        await test.step('Try three example cues without turning on the camera', async () => {
          await page.goto('/studio', { waitUntil: 'networkidle' });
          recordingFlow = true;
          await expect(shortCues).toHaveAttribute('aria-pressed', 'false');
          await expect(page.getByRole('heading', { name: 'Sample script' })).toBeVisible();
          await click(shortCues);
          await expect(shortCues).toHaveAttribute('aria-pressed', 'true');
          await expect(page.getByText('See one talking point at a time.', { exact: false })).toBeVisible();
          await expect(page.getByText('Cues won’t appear in your saved video.')).toBeVisible();
          await expect(tryExample).toBeVisible();
          await click(tryExample);
          await expect(page.getByText('The problem we noticed', { exact: true })).toBeVisible();
          await expect(page.getByText('1 of 3', { exact: true })).toBeVisible();
          await click(nextCue);
          await expect(page.getByText('2 of 3', { exact: true })).toBeVisible();
          await page.keyboard.press('ArrowRight');
          await expect(page.getByText('3 of 3', { exact: true })).toBeVisible();
          await expect(nextCue).toBeDisabled();
          expect(await page.locator('#camera').evaluate((video) => video.srcObject)).toBeNull();
          await click(shortCues);
          await expect(shortCues).toHaveAttribute('aria-pressed', 'false');
          await expect(page.getByRole('region', { name: 'Example cues' })).toBeHidden();
          await expect(page.getByRole('heading', { name: 'Sample script' })).toBeVisible();
        });

        await test.step('Add a script after trying the example', async () => {
          await click(page.getByRole('button', { name: 'Paste your script', exact: true }));
          const editor = page.getByRole('textbox', { name: 'Script text' });
          await expect(editor).toHaveValue('');
          await editor.fill(script);
          await click(page.getByRole('button', { name: 'Save script' }));
        });

        const reader = page.locator('#reader');
        const start = page.getByRole('button', { name: 'Start scroll' });
        const pause = page.getByRole('button', { name: 'Pause', exact: true });
        const reset = page.getByRole('button', { name: 'Back to start' });
        const assertLastLine = async () => {
          const result = await reader.evaluate((element) => {
            element.scrollTop = element.scrollHeight;
            const text = element.querySelector('#script p:last-child').firstChild;
            const range = document.createRange();
            range.setStart(text, text.textContent.lastIndexOf('The final line'));
            range.setEnd(text, text.textContent.length);
            const lastLine = range.getBoundingClientRect();
            const panel = element.getBoundingClientRect();
            const top = panel.top;
            const bottom = Math.min(panel.bottom, innerHeight);
            return {
              complete: lastLine.top >= top && lastLine.bottom <= bottom,
              bounds: { top, bottom, lineTop: lastLine.top, lineBottom: lastLine.bottom },
              overflow: Math.max(element.scrollWidth - element.clientWidth,
                document.documentElement.scrollWidth - innerWidth),
            };
          });
          expect(result.complete, JSON.stringify(result.bounds)).toBe(true);
          expect(result.overflow).toBeLessThanOrEqual(0);
        };

        await test.step('Read the whole 42 px script and control reader scrolling with the camera off', async () => {
          if (phone) await click(page.getByRole('button', { name: 'Settings' }));
          await page.getByRole('slider', { name: /Text size/ }).fill('42');
          if (phone) await click(page.getByRole('button', { name: 'Settings' }));
          await expect(page.locator('#script')).toHaveCSS('font-size', '42px');
          await expect(page.locator('#camera')).toBeHidden();
          await assertLastLine();
          await click(reset);
          const scrollTop = () => reader.evaluate((element) => element.scrollTop);
          expect(await scrollTop()).toBe(0);
          await click(start);
          await expect.poll(scrollTop).toBeGreaterThan(5);
          await click(pause);
          const pausedAt = await scrollTop();
          await page.evaluate(() => new Promise((resolve) => {
            requestAnimationFrame(() => requestAnimationFrame(resolve));
          }));
          expect(await scrollTop()).toBe(pausedAt);
          await click(reset);
          expect(await scrollTop()).toBe(0);
        });

        await test.step('Enable test camera and microphone and record for three seconds', async () => {
          await page.getByRole('button', { name: 'Turn on camera' }).click();
          await expect(page.getByRole('button', { name: 'Record video' })).toBeEnabled();
          const preview = page.locator('#camera');
          await expect(preview).toBeVisible();
          const frame = await preview.boundingBox();
          const prompt = await page.locator('#reader').boundingBox();
          expect(prompt.y).toBeGreaterThanOrEqual(frame.y - 1);
          expect(prompt.y + prompt.height).toBeLessThanOrEqual(frame.y + frame.height + 1);
          await expect(page.locator('#script')).toHaveCSS('font-size', '42px');
          await click(reset);
          const scrollTop = () => reader.evaluate((element) => element.scrollTop);
          expect(await scrollTop()).toBe(0);
          await click(start);
          await expect.poll(scrollTop).toBeGreaterThan(5);
          await click(pause);
          expect(await scrollTop()).toBeGreaterThan(5);
          await assertLastLine();
          await click(reset);
          expect(await scrollTop()).toBe(0);
          const record = page.getByRole('button', { name: 'Record video' });
          await expect(record).toBeInViewport({ ratio: 1 });
          await (phone ? record.tap() : record.click());
          const stop = page.getByRole('button', { name: 'Stop recording' });
          await expect(stop).toBeInViewport({ ratio: 1 });
          await expect(page.getByRole('button', { name: '☕ Buy us a coffee' })).toBeHidden();
          await new Promise((resolve) => setTimeout(resolve, 3000));
          await (phone ? stop.tap() : stop.click());
        });

        const filePath = await test.step('Save the actual browser download', async () => {
          const review = page.getByRole('dialog', { name: 'Your take is ready' });
          await expect(review).toBeVisible();
          const save = review.getByRole('link', { name: 'Save video' });
          const originalUrl = await save.getAttribute('href');
          const originalFilename = await save.getAttribute('download');
          const prompt = page.getByRole('dialog', { name: 'Your video is ready' });
          await expect(prompt).toBeHidden();
          const downloads = [];
          const trackDownload = (download) => downloads.push(download);
          page.on('download', trackDownload);
          await click(save);
          await expect(prompt).toBeVisible();
          await expect(prompt.getByText('If First Take helped, you can buy us a coffee. Your download is free either way.')).toBeVisible();
          const free = prompt.getByRole('link', { name: 'Download video' });
          await expect(free).toHaveAttribute('href', originalUrl);
          await expect(free).toHaveAttribute('download', originalFilename);

          if (dismiss) {
            await click(prompt.getByRole('button', { name: 'Close download dialog' }));
            await expect(prompt).toBeHidden();
            await expect(review).toBeVisible();
            await expect(save).toHaveAttribute('href', originalUrl);
          } else {
            const support = prompt.getByRole('link', { name: '☕ Buy us a coffee ↗' });
            await expect(support).toHaveAttribute('href', razorpayUrl);
            await expect(support).toHaveAttribute('target', '_blank');
            await expect(support).toHaveAttribute('rel', 'noopener noreferrer');
            expectRazorpay = true;
            const [popup] = await Promise.all([page.waitForEvent('popup'), click(support)]);
            expect(popup.url()).toBe(razorpayUrl);
            expect(await popup.evaluate(() => window.opener)).toBeNull();
            await popup.close();
            expectRazorpay = false;
            await expect(prompt).toBeVisible();
            await expect(free).toHaveAttribute('href', originalUrl);
          }

          expect(downloads).toHaveLength(0);
          page.off('download', trackDownload);
          const [download] = await Promise.all([
            page.waitForEvent('download'),
            click(dismiss ? save : free),
          ]);
          await expect(prompt).toBeHidden();
          expect(download.url()).toBe(originalUrl);
          expect(download.suggestedFilename()).toBe(originalFilename);
          const [repeat] = await Promise.all([page.waitForEvent('download'), click(save)]);
          expect(repeat.url()).toBe(originalUrl);
          await expect(prompt).toBeHidden();
          const path = join(testInfo.outputDir, download.suggestedFilename());
          await download.saveAs(path);
          expect(await download.failure()).toBeNull();
          expect(download.url()).toMatch(/^blob:/);
          expect((await readFile(path)).length).toBeGreaterThan(0);
          return path;
        });

        await test.step('Switch prompt styles without losing the saved script or take', async () => {
          const review = page.getByRole('dialog', { name: 'Your take is ready' });
          await click(review.getByRole('button', { name: 'Back to prompter' }));
          const latest = page.getByRole('link', { name: 'Save latest video' });
          const takeUrl = await latest.getAttribute('href');
          expect(takeUrl).toMatch(/^blob:/);
          await click(shortCues);
          await expect(page.getByRole('region', { name: 'Script cues' })).toContainText('This is a synthetic recording');
          await expect(tryExample).toBeHidden();
          await click(nextCue);
          await expect(page.getByRole('region', { name: 'Script cues' })).toContainText(canary);
          await click(shortCues);
          await expect(shortCues).toHaveAttribute('aria-pressed', 'false');
          await expect(page.locator('#script')).toBeVisible();
          await expect(latest).toHaveAttribute('href', takeUrl);
          const coffeeTrigger = page.getByRole('button', { name: '☕ Buy us a coffee' });
          await expect(coffeeTrigger).toBeVisible();
          await click(coffeeTrigger);
          const coffeeDialog = page.getByRole('dialog', { name: 'Buy us a coffee' });
          await expect(coffeeDialog).toBeVisible();
          const payLink = coffeeDialog.getByRole('link', { name: 'Pay on Razorpay ↗' });
          await expect(payLink).toHaveAttribute('href', 'https://razorpay.me/@fuudr');
          await expect(payLink).toHaveAttribute('target', '_blank');
          await expect(payLink).toHaveAttribute('rel', 'noopener noreferrer');
          await click(coffeeDialog.getByRole('button', { name: 'Not now' }));
          await expect(coffeeDialog).toBeHidden();
          await expect(latest).toHaveAttribute('href', takeUrl);
          await click(page.getByRole('button', { name: 'Edit script' }));
          await expect(page.getByRole('textbox', { name: 'Script text' })).toHaveValue(script);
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
              const canvas = document.createElement('canvas');
              canvas.width = video.videoWidth;
              canvas.height = video.videoHeight;
              const drawing = canvas.getContext('2d', { willReadFrequently: true });
              // The camera fixture is an entirely gray frame. Inspect each presented
              // frame for pixels that could only come from an added overlay.
              let coloredPixels = 0;
              let sampledFrames = 0;
              function inspectFrame() {
                drawing.drawImage(video, 0, 0);
                const { data } = drawing.getImageData(0, 0, canvas.width, canvas.height);
                for (let i = 0; i < data.length; i += 4) {
                  if (Math.abs(data[i] - 128) > 12 || Math.abs(data[i + 1] - 128) > 12
                    || Math.abs(data[i + 2] - 128) > 12) coloredPixels++;
                }
                sampledFrames++;
                if (!video.ended) video.requestVideoFrameCallback(inspectFrame);
              }
              video.requestVideoFrameCallback(inspectFrame);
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
                coloredPixels,
                sampledFrames,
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
          expect(media.sampledFrames).toBeGreaterThan(1);
          expect(media.coloredPixels, 'Recorded pixels must match the gray camera input').toBe(0);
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
}
