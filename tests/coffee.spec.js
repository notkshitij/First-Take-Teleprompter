import { expect, test } from '@playwright/test';

const EXPECTED_RAZORPAY_URL = 'https://razorpay.me/@fuudr';

for (const phone of [false, true]) {
  test(`Buy us a coffee link and dialog work on landing and studio at ${phone ? 'phone' : 'desktop'} width`, async ({
    browser,
    baseURL,
    viewport,
  }) => {
    const context = await browser.newContext({
      baseURL,
      viewport: phone ? { width: 320, height: 640 } : viewport,
      hasTouch: phone,
      reducedMotion: 'reduce',
    });

    await context.route('**/*', (route) => {
      const url = route.request().url();
      if (url.startsWith(baseURL)) return route.continue();
      if (url === EXPECTED_RAZORPAY_URL) {
        return route.fulfill({
          status: 200,
          contentType: 'text/html',
          body: '<!doctype html><title>Razorpay Stub</title>',
        });
      }
      return route.abort();
    });

    const page = await context.newPage();
    const tapOrClick = (locator) => (phone ? locator.tap() : locator.click());

    try {
      await test.step('Verify landing page footer link, dialog copy, and Razorpay target URL', async () => {
        await page.goto('/', { waitUntil: 'networkidle' });
        await expect(page.getByRole('dialog', { name: 'Buy us a coffee' })).toBeHidden();

        const trigger = page.getByRole('button', { name: '☕ Buy us a coffee' });
        await expect(trigger).toBeVisible();
        await tapOrClick(trigger);

        const dialog = page.getByRole('dialog', { name: 'Buy us a coffee' });
        await expect(dialog).toBeVisible();
        await expect(
          dialog.getByText(
            'If First Take helped you record a better take, you can support the project. It’s completely optional.'
          )
        ).toBeVisible();

        const payButton = dialog.getByRole('link', { name: 'Pay on Razorpay ↗' });
        await expect(payButton).toHaveAttribute('href', EXPECTED_RAZORPAY_URL);
        await expect(payButton).toHaveAttribute('target', '_blank');
        await expect(payButton).toHaveAttribute('rel', 'noopener noreferrer');

        const [popup] = await Promise.all([
          page.waitForEvent('popup'),
          tapOrClick(payButton),
        ]);
        expect(popup.url()).toBe(EXPECTED_RAZORPAY_URL);
        expect(await popup.evaluate(() => window.opener)).toBeNull();
        await popup.close();

        await tapOrClick(dialog.getByRole('button', { name: 'Not now' }));
        await expect(dialog).toBeHidden();
      });

      await test.step('Verify studio footer link keeps script intact on open/close', async () => {
        await page.goto('/studio', { waitUntil: 'networkidle' });
        await expect(page.getByRole('dialog', { name: 'Buy us a coffee' })).toBeHidden();

        await tapOrClick(page.getByRole('button', { name: 'Paste your script' }));
        const script = 'Coffee test script line.';
        await page.getByRole('textbox', { name: 'Script text' }).fill(script);
        await tapOrClick(page.getByRole('button', { name: 'Save script' }));
        await expect(page.locator('#script')).toContainText(script);

        const trigger = page.getByRole('button', { name: '☕ Buy us a coffee' });
        await expect(trigger).toBeVisible();
        await tapOrClick(trigger);

        const dialog = page.getByRole('dialog', { name: 'Buy us a coffee' });
        await expect(dialog).toBeVisible();
        await tapOrClick(dialog.getByRole('button', { name: 'Not now' }));
        await expect(dialog).toBeHidden();
        await expect(page.locator('#script')).toContainText(script);
      });
    } finally {
      await context.close();
    }
  });
}
