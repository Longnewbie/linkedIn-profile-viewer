import { expect, test } from '@playwright/test';

test('shows validation error for an invalid URL', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('LinkedIn profile URL').fill('https://example.com/profile/alex');
  await page.getByRole('button', { name: 'View profile' }).click();

  await expect(page.getByRole('alert')).toContainText('Enter a valid LinkedIn profile URL');
  await expect(page.getByLabel('LinkedIn profile URL')).toHaveAttribute('aria-invalid', 'true');
});

test('shows a mock profile result', async ({ page }) => {
  await page.route('**/api/v1/profiles', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        success: true,
        data: {
          id: 'alex-morgan',
          linkedinUrl: 'https://www.linkedin.com/in/alex-morgan/',
          name: 'Alex Morgan',
          headline: 'Software Engineer',
          profileImage: null,
          location: 'Ho Chi Minh City',
          summary: 'Example profile summary',
          currentCompany: 'Example Company',
          companyLogo: null,
          experiences: [{
            title: 'Software Engineer',
            company: 'Example Company',
            location: 'Ho Chi Minh City',
            startDate: '2024',
            endDate: null,
            description: 'Developing web applications',
            current: true,
            companyLogo: null,
          }],
          educations: [{
            school: 'Example University',
            degree: 'Bachelor',
            fieldOfStudy: 'Computer Science',
            startDate: '2020',
            endDate: '2024',
            description: null,
          }],
          skills: ['TypeScript', 'React', 'Node.js'],
        },
        meta: {
          source: 'mock',
          cached: false,
          fetchedAt: '2026-12-22T15:00:00.000Z',
        },
      }),
    });
  });

  await page.goto('/');
  await page.getByLabel('LinkedIn profile URL').fill('https://www.linkedin.com/in/alex-morgan/');
  await page.getByRole('button', { name: 'View profile' }).click();

  await expect(page.getByRole('heading', { name: 'Alex Morgan' })).toBeVisible();
  await expect(page.getByText('Mock data')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Experience' })).toBeVisible();
  await expect(page.getByText('TypeScript')).toBeVisible();
});

test('refreshes stale data only after explicit user action', async ({ page }) => {
  await page.route('**/api/v1/profiles', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        success: true,
        data: {
          id: 'alex-morgan',
          linkedinUrl: 'https://www.linkedin.com/in/alex-morgan/',
          name: 'Alex Morgan',
          headline: null,
          profileImage: null,
          location: null,
          summary: null,
          currentCompany: null,
          companyLogo: null,
          experiences: [],
          educations: [],
          skills: [],
        },
        meta: {
          source: 'socialfetch',
          cached: true,
          stale: true,
          fetchedAt: '2026-12-22T15:00:00.000Z',
        },
      }),
    });
  });
  await page.route('**/api/v1/profiles/refresh', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        success: true,
        data: {
          id: 'alex-morgan',
          linkedinUrl: 'https://www.linkedin.com/in/alex-morgan/',
          name: 'Updated Alex Morgan',
          headline: null,
          profileImage: null,
          location: null,
          summary: null,
          currentCompany: null,
          companyLogo: null,
          experiences: [],
          educations: [],
          skills: [],
        },
        meta: {
          source: 'socialfetch',
          cached: false,
          stale: false,
          fetchedAt: '2026-12-24T00:00:00.000Z',
        },
      }),
    });
  });

  await page.goto('/');
  await page.getByLabel('LinkedIn profile URL').fill('https://www.linkedin.com/in/alex-morgan/');
  await page.getByRole('button', { name: 'View profile' }).click();

  await expect(page.getByText('Stale data')).toBeVisible();
  await expect(page.getByText('Refreshing calls SocialFetch and may use credits')).toBeVisible();
  await page.getByRole('button', { name: 'Refresh from SocialFetch' }).click();
  await expect(page.getByRole('heading', { name: 'Updated Alex Morgan' })).toBeVisible();
  await expect(page.getByText('Stale data')).toHaveCount(0);
});

test('shows a backend API error', async ({ page }) => {
  await page.route('**/api/v1/profiles', async (route) => {
    await route.fulfill({
      status: 404,
      contentType: 'application/json',
      body: JSON.stringify({
        success: false,
        error: {
          code: 'PROFILE_NOT_FOUND',
          message: 'LinkedIn profile was not found',
        },
      }),
    });
  });

  await page.goto('/');
  await page.getByLabel('LinkedIn profile URL').fill('https://www.linkedin.com/in/missing-profile/');
  await page.getByRole('button', { name: 'View profile' }).click();

  await expect(page.getByRole('alert')).toContainText('LinkedIn profile was not found');
});

test('does not overflow horizontally on mobile', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/');

  const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(scrollWidth).toBeLessThanOrEqual(375);
});
