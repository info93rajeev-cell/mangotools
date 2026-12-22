import { expect, test } from '@playwright/test';

test('the backup dialog accepts Escape as soon as it enters the DOM', async ({ page }) => {
  await page.goto('/construction-project-planner', { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: 'English', exact: true }).click();
  const trigger = page.getByRole('button', { name: 'Open saved backup (.json)', exact: true });
  await trigger.focus();
  await trigger.evaluate(
    (button) =>
      new Promise<void>((done) => {
        if (!(button instanceof HTMLButtonElement)) throw new Error('Missing backup button');
        const observer = new MutationObserver(() => {
          if (!document.querySelector('[role="dialog"][aria-labelledby="share-modal-title"]')) {
            return;
          }
          observer.disconnect();
          document.activeElement?.dispatchEvent(
            new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }),
          );
          done();
        });
        observer.observe(document.body, { childList: true, subtree: true });
        button.click();
      }),
  );
  await expect(page.getByRole('dialog', { name: 'Backup / Restore', exact: true })).toBeHidden();
  await expect(trigger).toBeFocused();
});
