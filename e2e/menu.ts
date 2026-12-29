import { expect, type Page } from '@playwright/test';

/** Opens the menu that covers the page on a phone. */
export async function openPhoneMenu(page: Page) {
  await page.getByRole('button', { name: 'Menu', exact: true }).click();
  return page.getByRole('dialog', { name: 'Menu' });
}

export async function goHome(page: Page) {
  const menu = await openPhoneMenu(page);
  await menu.getByRole('link', { name: 'Home' }).click();
  await expect(menu).toHaveCount(0);
}

export async function closeSettings(page: Page) {
  await page.getByRole('button', { name: 'Done' }).click();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog', { name: 'Menu' })).toHaveCount(0);
}

export async function openSettings(page: Page) {
  const menu = await openPhoneMenu(page);
  await menu.getByRole('button', { name: 'Settings' }).click();
}
