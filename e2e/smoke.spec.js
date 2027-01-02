import { test, expect } from '@playwright/test';

test.describe('Magnolija – javne stranice', () => {
  test('početna stranica se otvara bez JavaScript izuzetaka', async ({ page }) => {
    const pageErrors = [];
    page.on('pageerror', error => pageErrors.push(error.message));

    await page.goto('/', { waitUntil: 'domcontentloaded' });

    await expect(page).toHaveTitle(/Magnolija|Cvjećara/i);
    await expect(page.locator('body')).toBeVisible();
    expect(pageErrors, 'Neočekivane JavaScript greške na početnoj stranici').toEqual([]);
  });

  test('administracija prikazuje prijavu bez pokušaja autentifikacije', async ({ page }) => {
    const pageErrors = [];
    page.on('pageerror', error => pageErrors.push(error.message));

    await page.goto('/admin.html', { waitUntil: 'domcontentloaded' });

    await expect(page).toHaveTitle(/Administracija|Magnolija/i);
    await expect(page.locator('#loginForm')).toBeVisible();
    await expect(page.locator('#email')).toBeVisible();
    await expect(page.locator('#password')).toBeVisible();
    expect(pageErrors, 'Neočekivane JavaScript greške na stranici prijave').toEqual([]);
  });
});
