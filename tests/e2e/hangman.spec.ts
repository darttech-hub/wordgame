import { test, expect } from '@playwright/test';

test.describe('Hangman', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/hangman');
  });

  test('게임 시작 화면에 카테고리 선택 버튼이 보인다', async ({ page }) => {
    await expect(page.getByRole('heading', { name: /Hangman/ })).toBeVisible();
    await expect(page.getByRole('button', { name: /과일/ })).toBeVisible();
    await expect(page.getByRole('button', { name: /동물/ })).toBeVisible();
    await expect(page.getByRole('button', { name: /나라/ })).toBeVisible();
    await expect(page.getByRole('button', { name: '게임 시작' })).toBeVisible();
  });

  test('카테고리 선택 후 게임 시작', async ({ page }) => {
    await page.getByRole('button', { name: /과일/ }).click();
    await page.getByRole('button', { name: '게임 시작' }).click();

    // 단어 표시 슬롯과 글자 버튼이 나타남
    await expect(page.locator('text=/과일/')).toBeVisible({ timeout: 5000 });
    await expect(page.getByRole('button', { name: 'A' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Z' })).toBeVisible();
  });

  test('카테고리 없이 게임 시작 (랜덤)', async ({ page }) => {
    await page.getByRole('button', { name: '게임 시작' }).click();

    // 어떤 카테고리든 게임이 시작되어야 함
    await expect(page.getByRole('button', { name: 'A' })).toBeVisible({ timeout: 5000 });
  });

  test('글자 추측 시 버튼이 비활성화된다', async ({ page }) => {
    await page.getByRole('button', { name: '게임 시작' }).click();

    const btnZ = page.getByRole('button', { name: 'Z' });
    await btnZ.waitFor({ state: 'visible' });
    await btnZ.click();

    // 클릭 후 Z 버튼이 비활성화됨
    await expect(btnZ).toBeDisabled({ timeout: 3000 });
  });

  test('SVG 행맨 그림이 화면에 있다', async ({ page }) => {
    await page.getByRole('button', { name: '게임 시작' }).click();
    await page.waitForTimeout(500);

    // SVG 요소가 존재함
    await expect(page.locator('svg')).toBeVisible();
  });

  test('홈 페이지에서 게임 카드가 3개 보인다', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('text=숫자야구')).toBeVisible();
    await expect(page.locator('text=Wordle')).toBeVisible();
    await expect(page.locator('text=Hangman')).toBeVisible();
  });
});
