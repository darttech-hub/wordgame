import { test, expect } from '@playwright/test';

test.describe('숫자야구', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/baseball');
  });

  test('게임 시작 버튼이 보인다', async ({ page }) => {
    await expect(page.getByRole('heading', { name: /숫자야구/ })).toBeVisible();
    await expect(page.getByRole('button', { name: '게임 시작' })).toBeVisible();
  });

  test('게임 시작 후 입력 필드가 나타난다', async ({ page }) => {
    await page.getByRole('button', { name: '게임 시작' }).click();
    await expect(page.locator('input')).toBeVisible();
    await expect(page.getByRole('button', { name: '추측' })).toBeVisible();
    await expect(page.getByRole('button', { name: '포기' })).toBeVisible();
  });

  test('잘못된 입력 시 에러 메시지가 표시된다', async ({ page }) => {
    await page.getByRole('button', { name: '게임 시작' }).click();

    const input = page.locator('input');
    await input.fill('12');
    await page.getByRole('button', { name: '추측' }).click();

    // 추측 버튼이 3자리 입력 전에는 비활성화됨을 확인
    await expect(page.getByRole('button', { name: '추측' })).toBeDisabled();
  });

  test('유효한 추측 제출 후 결과가 목록에 나타난다', async ({ page }) => {
    await page.getByRole('button', { name: '게임 시작' }).click();

    const input = page.locator('input');
    await input.fill('012');
    await page.getByRole('button', { name: '추측' }).click();

    // S와 B 레이블이 나타남
    await expect(page.locator('text=/[0-3]S/')).toBeVisible({ timeout: 5000 });
    await expect(page.locator('text=/[0-3]B/')).toBeVisible({ timeout: 5000 });
  });

  test('포기하면 정답이 공개된다', async ({ page }) => {
    await page.getByRole('button', { name: '게임 시작' }).click();
    await page.getByRole('button', { name: '포기' }).click();

    await expect(page.locator('text=/정답:/')).toBeVisible({ timeout: 5000 });
    await expect(page.getByRole('button', { name: '새 게임' })).toBeVisible();
  });

  test('홈 네비게이션이 동작한다', async ({ page }) => {
    await expect(page.locator('a[href="/"]')).toBeVisible();
    await page.locator('a[href="/"]').click();
    await expect(page).toHaveURL('/');
  });
});
