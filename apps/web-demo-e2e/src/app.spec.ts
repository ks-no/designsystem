import { expect, test } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  await page.goto('/')
  // Wait for fonts and web components to settle
  await page.waitForLoadState('load')
})

const sections = [
  'Copy Button',
  'Copy Button Icon Only',
  'Copy Button States',
  'Copy Button In Text',
  'Summary List',
  'Summary List Narrow',
  'Summary List With Actions',
  'Summary List With Actions Narrow',
  'Consent Banner',
  'Consent Banner Narrow',
  'System Banner Variants',
  'System Banner With Close',
  'System Banner Long Text',
  'System Banner Narrow',
  'Table Expandable',
  'Table Clickable Rows',
]

for (const title of sections) {
  test(`${title} — visual snapshot`, async ({ page }) => {
    const section = page
      .locator('section')
      .filter({ has: page.locator(`h2:text-is("${title}")`) })

    await expect(section).toHaveScreenshot(
      `${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.png`,
    )
  })
}

test('Table Clickable Rows Hover — visual snapshot', async ({ page }) => {
  const section = page
    .locator('section')
    .filter({ has: page.locator('h2:text-is("Table Clickable Rows")') })

  // The second row is highlighted; hovering the action cell would not highlight it
  await section.locator('tbody tr').nth(1).locator('td').nth(2).hover()

  await expect(section).toHaveScreenshot('table-clickable-rows-hover.png')
})
