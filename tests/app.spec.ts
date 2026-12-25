import { expect, test } from '@playwright/test'

test.describe('Long-Term Care Subsidy Calculator PWA', () => {
  test('onboarding, zero weekly chips, exact LTC calculation rules, and responsive layout', async ({ page }, testInfo) => {
    await page.addInitScript(() => {
      if (!sessionStorage.getItem('pw_initialized')) {
        localStorage.clear()
        sessionStorage.setItem('pw_initialized', '1')
      }
    })

    await page.goto('/')

    // 1. Onboarding appears on first visit
    await expect(page.getByRole('heading', { name: '快速上手' })).toBeVisible()
    await page.screenshot({ path: testInfo.outputPath('onboarding.png'), fullPage: false })
    await page.getByRole('button', { name: '開始使用' }).click()
    await expect(page.getByRole('heading', { name: '快速上手' })).toBeHidden()
    expect(await page.evaluate(() => localStorage.getItem('ltc3_has_seen_interactive_tour'))).toBe('true')
    await expect(page.getByText('長照 3.0 額度試算')).toBeVisible()
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'sand')
    await expect(page.locator('html')).toHaveAttribute('data-font-size', 'large')
    await page.screenshot({ path: testInfo.outputPath('calc-top.png'), fullPage: false })

    // 2. Ensure old weekly chips are completely removed
    await expect(page.getByText('1次/週')).toHaveCount(0)
    await expect(page.getByText('3次/週')).toHaveCount(0)
    await expect(page.getByText('5次/週')).toHaveCount(0)
    await expect(page.getByText('7次/週')).toHaveCount(0)

    // 3. Initial quota for CMS 2 Normal & verify first + last items visible in viewport on desktop
    await expect(page.getByTestId('quota-amount')).toHaveText('$10,020')
    await expect(page.getByTestId('remain-amount')).toHaveText('$10,020')
    await expect(page.getByTestId('copay-amount')).toHaveText('$0')

    const vw = page.viewportSize()?.width || 1440
    if (vw >= 1280) {
      const firstBox = await page.locator('[data-item-id="BA01"]').boundingBox()
      const lastBox = await page.locator('[data-item-id="CC02"]').boundingBox()
      const vh = page.viewportSize()?.height || 900
      expect(firstBox && firstBox.y >= 0).toBeTruthy()
      expect(lastBox && lastBox.y + lastBox.height <= vh + 2).toBeTruthy()
    }

    // 4. Click BA01 ($260) -> opens custom keypad modal (no +1/+5/+10 clutter) -> tap '1', '0' -> confirm = $2,600
    await page.locator('[data-item-id="BA01"]').click()
    const keypadDialog = page.getByTestId('quantity-keypad-dialog')
    await expect(keypadDialog).toBeVisible()
    await expect(keypadDialog.getByRole('button', { name: '+10' })).toHaveCount(0)
    await expect(keypadDialog.getByRole('button', { name: '+1', exact: true })).toHaveCount(0)
    await keypadDialog.locator('button[data-key="1"]').click()
    await keypadDialog.locator('button[data-key="0"]').click()
    await expect(keypadDialog.getByTestId('keypad-value')).toHaveText('10')
    await expect(keypadDialog.getByTestId('keypad-subtotal')).toContainText('$2,600')
    await page.screenshot({ path: testInfo.outputPath('keypad-modal.png'), fullPage: false })
    await keypadDialog.getByRole('button', { name: '確認' }).click()
    await expect(keypadDialog).toBeHidden()

    await expect(page.locator('[data-item-id="BA01"]')).toContainText('×10')
    await expect(page.locator('[data-item-id="BA01"]')).toContainText('$2,600')
    await expect(page.getByTestId('used-amount')).toHaveText('$2,600')
    await expect(page.getByTestId('remain-amount')).toHaveText('$7,420')
    await expect(page.getByTestId('copay-amount')).toHaveText('$416')

    // 5. Click BA15_2 ($195, standard 100% quota without 50/50 split) -> tap '1', '0' -> confirm = $1,950
    await page.locator('[data-item-id="BA15_2"]').click()
    await expect(keypadDialog).toBeVisible()
    await keypadDialog.locator('button[data-key="1"]').click()
    await keypadDialog.locator('button[data-key="0"]').click()
    await keypadDialog.getByRole('button', { name: '確認' }).click()

    // totalBilled = 2600 + 1950 = 4550
    // remain = 10020 - 4550 = 5470
    // copay = Math.round(4550 * 0.16) = 728
    await expect(page.getByTestId('used-amount')).toHaveText('$4,550')
    await expect(page.getByTestId('remain-amount')).toHaveText('$5,470')
    await expect(page.getByTestId('copay-amount')).toHaveText('$728')

    // Capture main calculator screenshot after selections
    await page.screenshot({ path: testInfo.outputPath('calc-selected.png'), fullPage: false })

    // 6. Toggle Foreign Worker (30% quota -> 3006)
    await page.getByRole('switch', { name: '聘僱外籍看護' }).click()
    // exceeded = 4550 - 3006 = 1544
    // copay = Math.round(3006 * 0.16) + 1544 = 481 + 1544 = 2025
    await expect(page.getByTestId('quota-amount')).toHaveText('$3,006')
    await expect(page.getByTestId('remain-amount')).toHaveText('-$1,544')
    await expect(page.getByTestId('copay-amount')).toHaveText('$2,025')
    await expect(page.getByText('超額 100% 自費')).toBeVisible()

    // 7. Save case and verify persistence across reload
    const isTabletDrawer = vw < 1280
    if (isTabletDrawer) {
      await page.getByRole('button', { name: '明細' }).click()
      await expect(page.getByRole('dialog').getByRole('button', { name: '儲存個案' })).toBeVisible()
      await page.getByRole('dialog').getByRole('button', { name: '儲存個案' }).click()
    } else {
      await page.getByRole('button', { name: '儲存個案' }).first().click()
    }
    await page.locator('#saveCaseName').fill('林測試')
    await page.locator('#saveCaseNote').fill('測試備註')
    await page.getByRole('button', { name: '確認儲存' }).click()
    await expect(page.getByTestId('used-amount')).toHaveText('$0')

    await page.reload()
    const isTabletPortrait = vw < 1024
    const casesBtn = isTabletPortrait
      ? page.locator('nav[aria-label="行動導覽"] button[data-view="mobile-cases"]')
      : page.locator('nav[aria-label="主導覽"] button[data-view="cases"]')
    await casesBtn.click()
    await expect(page.getByText('林測試')).toBeVisible()
    await page.screenshot({ path: testInfo.outputPath('cases-view.png'), fullPage: false })

    // Check zero horizontal overflow across all 4 views
    const viewButtons = ['額度試算', '個案紀錄', '費率管理', '設定與教學']
    for (const label of viewButtons) {
      const targetNav = page.locator('nav[aria-label="主導覽"]:visible').getByRole('button', { name: new RegExp(label) })
      if ((await targetNav.count()) > 0) {
        await targetNav.click()
      } else {
        await page.locator('nav[aria-label="行動導覽"]:visible').getByRole('button', { name: new RegExp(label) }).click()
      }
      await page.waitForTimeout(150)
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1)
      expect(overflow, `Horizontal overflow detected on view "${label}"`).toBe(false)
      if (label === '設定與教學') {
        await page.screenshot({ path: testInfo.outputPath('info-view.png'), fullPage: false })
      }
      if (label === '費率管理') {
        await page.screenshot({ path: testInfo.outputPath('settings-view.png'), fullPage: false })
      }
    }
  })

  test('github sync dialog 3-step guide and mocked cloud sync round-trip', async ({ page }, testInfo) => {
    await page.addInitScript(() => {
      localStorage.setItem('ltc3_has_seen_interactive_tour', 'true')
    })

    const mockRemotePayload = {
      version: 1,
      updatedAt: '2026-12-25T02:00:00.000Z',
      appState: {
        cmsLevel: '5',
        identityType: 'MID_LOW',
        foreignWorker: false,
        cCodeMode: 'SPLIT',
        quantities: {},
        activeCategory: 'ALL',
        onlyChecked: false,
        collapsedGroups: {},
        theme: 'teal',
        fontSize: 'normal',
      },
      itemLibrary: [],
      customCategories: [],
      savedCases: [
        {
          id: 'case_remote_1',
          clientName: '雲端陳爺爺',
          note: '從平板同步',
          savedAt: '2026/12/25 10:00',
          updatedAt: '2026-12-25T02:00:00.000Z',
          cmsLevel: '5',
          identityType: 'MID_LOW',
          foreignWorker: false,
          cCodeMode: 'SPLIT',
          quantities: { BA07: 8 },
          selectedSnapshot: [{ itemId: 'BA07', code: 'BA07', name: '協助沐浴及洗頭', qty: 8, price: 325 }],
          totalBilled: 2600,
          totalUserPay: 130,
          itemCount: 1,
        },
      ],
      deletedCaseIds: {},
    }

    await page.route('https://api.github.com/**', async (route) => {
      const req = route.request()
      const url = req.url()
      if (url.endsWith('/user')) {
        await route.fulfill({
          status: 200,
          headers: { 'content-type': 'application/json', 'x-oauth-scopes': 'gist' },
          body: JSON.stringify({ login: 'demo-care-manager' }),
        })
        return
      }
      if (url.includes('/gists?per_page=100')) {
        await route.fulfill({
          status: 200,
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify([
            {
              id: 'gist_demo_123',
              updated_at: '2026-12-25T02:00:00.000Z',
              files: { 'ltc-subsidy-sync.json': { filename: 'ltc-subsidy-sync.json' } },
            },
          ]),
        })
        return
      }
      if (url.includes('/gists/gist_demo_123') && req.method() === 'GET') {
        await route.fulfill({
          status: 200,
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            id: 'gist_demo_123',
            updated_at: '2026-12-25T02:00:00.000Z',
            files: {
              'ltc-subsidy-sync.json': {
                filename: 'ltc-subsidy-sync.json',
                content: JSON.stringify(mockRemotePayload),
              },
            },
          }),
        })
        return
      }
      if (url.includes('/gists/gist_demo_123') && req.method() === 'PATCH') {
        await route.fulfill({
          status: 200,
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            id: 'gist_demo_123',
            updated_at: new Date().toISOString(),
            files: { 'ltc-subsidy-sync.json': { filename: 'ltc-subsidy-sync.json' } },
          }),
        })
        return
      }
      await route.abort()
    })

    await page.goto('/')
    await page.getByRole('button', { name: 'GitHub 雲端同步' }).click()
    await expect(page.getByText('第一次設定只要 3 個步驟')).toBeVisible()
    await page.screenshot({ path: testInfo.outputPath('sync-guide.png'), fullPage: false })

    // Connect with mock token
    await page.getByLabel('GitHub 通行碼').fill('ghp_mock_token_123')
    await page.getByRole('button', { name: '連線並立即同步' }).click()

    await expect(page.getByRole('dialog').getByText('demo-care-manager', { exact: true })).toBeVisible()
    await expect(page.getByText('已連線並同步')).toBeVisible()
    await page.screenshot({ path: testInfo.outputPath('sync-connected.png'), fullPage: false })
    await page.getByRole('button', { name: '關閉' }).click()

    // Verify synced case appears
    await page.getByRole('button', { name: /個案紀錄/ }).first().click()
    await expect(page.getByText('雲端陳爺爺')).toBeVisible()
  })

  test('pwa manifest and icons are accessible', async ({ request }) => {
    const manifestRes = await request.get('/manifest.webmanifest')
    expect(manifestRes.ok()).toBe(true)
    const manifest = await manifestRes.json()
    expect(manifest.display).toBe('standalone')
    expect(manifest.short_name).toBe('長照試算')
    expect(manifest.icons.length).toBeGreaterThanOrEqual(2)

    const icon192 = await request.get('/pwa-192x192.png')
    expect(icon192.ok()).toBe(true)
    const icon512 = await request.get('/pwa-512x512.png')
    expect(icon512.ok()).toBe(true)
    const swRes = await request.get('/sw.js')
    expect(swRes.ok()).toBe(true)
  })

  test('mobile viewport keeps top KPI amounts pinned while scrolling down', async ({ page }, testInfo) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.addInitScript(() => {
      localStorage.setItem('ltc3_has_seen_interactive_tour', 'true')
    })

    await page.goto('/')
    // Select BA01 x 10 so amounts are non-zero
    await page.locator('[data-item-id="BA01"]').click()
    const keypadDialog = page.getByTestId('quantity-keypad-dialog')
    await keypadDialog.locator('button[data-key="1"]').click()
    await keypadDialog.locator('button[data-key="0"]').click()
    await keypadDialog.getByRole('button', { name: '確認' }).click()

    // Scroll far down toward bottom of item list
    await page.evaluate(() => window.scrollTo(0, 900))
    await page.waitForTimeout(150)

    const scrollY = await page.evaluate(() => window.scrollY)
    expect(scrollY).toBeGreaterThan(300)

    const headerBox = await page.locator('header').boundingBox()
    const kpiBox = await page.getByTestId('kpi-strip').boundingBox()
    expect(headerBox).not.toBeNull()
    expect(kpiBox).not.toBeNull()
    if (headerBox && kpiBox) {
      // KPI strip should stay pinned immediately beneath header (within 3px tolerance)
      expect(Math.abs(kpiBox.y - (headerBox.y + headerBox.height))).toBeLessThanOrEqual(3)
      expect(kpiBox.y + kpiBox.height).toBeLessThan(200)
    }

    await expect(page.getByTestId('remain-amount')).toBeVisible()
    await expect(page.getByTestId('used-amount')).toBeVisible()
    await expect(page.getByTestId('copay-amount')).toBeVisible()
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1)
    expect(overflow).toBe(false)

    await page.screenshot({ path: testInfo.outputPath('mobile-scrolled.png'), fullPage: false })
  })
})
