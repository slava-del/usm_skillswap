// Run against a local dev server or a served production export: SKILLSWAP_URL=http://127.0.0.1:3000 npm run test:e2e
const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const base = process.env.SKILLSWAP_URL || 'http://127.0.0.1:3000'
const artifacts = process.env.SKILLSWAP_SCREENSHOTS

async function run() {
  const browser = await chromium.launch({
    channel: process.env.PLAYWRIGHT_CHANNEL || 'msedge',
    headless: true,
  })
  const page = await browser.newPage({
    viewport: { width: 1440, height: 1000 },
    reducedMotion: 'reduce',
  })
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  const visible = async (locator) => {
    await locator.waitFor({ state: 'visible' })
    return locator
  }
  const route = async (hash, selector = 'main') => {
    await page.evaluate((value) => {
      location.hash = value
    }, hash)
    await page.waitForFunction((value) => location.hash === '#' + value, hash)
    await visible(page.locator(selector).first())
  }
  const storage = (key) =>
    page.evaluate(
      (name) => JSON.parse(localStorage.getItem('skillswap-' + name)),
      key,
    )
  const selectUser = async (id) => {
    await route('dashboard', '.dashboard')
    await page.getByLabel('Profil demo', { exact: true }).selectOption(id)
    await page.waitForFunction(
      (user) =>
        JSON.parse(localStorage.getItem('skillswap-current-user')) === user,
      id,
    )
  }
  const propose = async (service) => {
    await route('detail/bike-repair', '.listing-detail')
    await page
      .getByRole('button', { name: 'Propune un schimb', exact: true })
      .click()
    await page
      .getByRole('textbox', { name: 'Ce poți oferi în schimb?', exact: true })
      .fill(service)
    await page.getByRole('button', { name: 'Trimite propunerea' }).click()
    await visible(
      page.locator('#sent .proposal-row').filter({ hasText: service }),
    )
  }
  try {
    await page.goto(base)
    await visible(page.locator('.hero'))
    await page.evaluate(() => localStorage.clear())
    await page.reload()
    await visible(page.locator('.hero'))
    await page
      .locator('.desktop-nav')
      .getByRole('link', { name: 'Explorează', exact: true })
      .click()
    await page
      .getByRole('searchbox', { name: 'Caută oferte' })
      .fill('reparații de biciclete')
    await page.waitForFunction(
      () =>
        document.querySelectorAll('.explore-grid .listing-card').length === 2,
    )
    await page.getByRole('button', { name: /Casă și reparații/ }).click()
    await page.waitForFunction(
      () =>
        document.querySelectorAll('.explore-grid .listing-card').length === 1,
    )
    assert.match(
      await page.locator('.results-count').innerText(),
      /1 ofertă disponibilă/,
    )
    await page.getByRole('button', { name: 'Vezi oferta', exact: true }).click()
    await page
      .getByRole('button', { name: 'Propune un schimb', exact: true })
      .click()
    await visible(page.locator('.demo-profile-panel'))
    await page.getByRole('button', { name: 'Continuă ca Jules Marín' }).click()
    await visible(page.locator('.listing-detail'))
    assert.match(page.url(), /#detail\/bike-repair$/)
    await page
      .getByRole('button', { name: 'Propune un schimb', exact: true })
      .click()
    await page.getByRole('button', { name: 'Trimite propunerea' }).click()
    await visible(
      page.getByText('Scrie ce poți oferi în schimb.', { exact: true }),
    )
    await page
      .getByRole('textbox', { name: 'Ce poți oferi în schimb?', exact: true })
      .fill('Două lecții de chitară pentru începători')
    await page
      .getByLabel('Mesaj personal (opțional)')
      .fill('Bună, Milo! Putem stabili o zi pentru schimb?')
    await page.getByRole('button', { name: 'Trimite propunerea' }).click()
    await visible(page.locator('#sent .proposal-row'))
    assert.equal((await storage('proposals')).length, 1)
    assert.equal((await storage('messages')).length, 1)
    assert.equal(
      await page
        .locator('#sent')
        .getByRole('button', { name: 'Acceptă', exact: true })
        .count(),
      0,
    )
    await selectUser('nadia')
    assert.equal(await page.locator('.proposal-row').count(), 0)
    await selectUser('milo')
    await page
      .locator('#received')
      .getByRole('button', { name: 'Acceptă', exact: true })
      .click()
    await visible(page.locator('#active .status-accepted'))
    assert.equal(
      await page
        .locator('#active')
        .getByRole('button', { name: 'Acceptă', exact: true })
        .count(),
      0,
    )
    await page
      .locator('#active')
      .getByRole('button', { name: 'Vezi conversația' })
      .click()
    await visible(page.locator('.conversation-head'))
    await page
      .getByLabel('Mesajul tău')
      .fill('Salut, Jules! Sâmbătă la ora 10 este bine?')
    await page.getByRole('button', { name: 'Trimite mesajul' }).click()
    await visible(
      page.getByText('Salut, Jules! Sâmbătă la ora 10 este bine?', {
        exact: true,
      }),
    )
    await route('detail/bike-repair', '.listing-detail')
    assert.equal(
      await page
        .getByRole('button', { name: 'Propune un schimb', exact: true })
        .count(),
      0,
    )
    assert.equal(
      await page
        .getByRole('button', { name: 'Salvează oferta', exact: true })
        .count(),
      0,
    )
    await visible(
      page.getByRole('button', { name: 'Vezi propunerile', exact: true }),
    )
    await selectUser('jules')
    await visible(page.locator('#active .status-accepted'))
    await page
      .locator('#active')
      .getByRole('button', { name: 'Vezi conversația' })
      .click()
    await visible(
      page.locator('.chat-message').filter({ hasText: 'Sâmbătă la ora 10' }),
    )
    await page.getByLabel('Mesajul tău').fill('Da, ne vedem sâmbătă!')
    await page.getByLabel('Mesajul tău').press('Enter')
    await route('detail/bike-repair', '.listing-detail')
    await page
      .getByRole('button', { name: 'Salvează oferta', exact: true })
      .click()
    await route('dashboard/saved-listings', '.dashboard')
    assert.match(
      await page.locator('#saved-listings').innerText(),
      /Reparații de biciclete/,
    )
    await selectUser('milo')
    assert.equal(
      await page.locator('#saved-listings').getByRole('button').count(),
      0,
    )
    await selectUser('jules')
    await route('offer', '.offer-page')
    await page.getByRole('button', { name: 'Continuă', exact: true }).click()
    await visible(
      page.getByText('Completează titlul și descrierea ofertei.', {
        exact: true,
      }),
    )
    await page
      .getByLabel('Titlul ofertei', { exact: true })
      .fill('Lecții de ritm și acorduri')
    await page
      .getByLabel('Descriere', { exact: true })
      .fill('Exersăm acorduri și ritmuri simple, în ritmul tău.')
    await page.reload()
    await visible(page.locator('.offer-page'))
    assert.equal(
      await page.getByLabel('Titlul ofertei', { exact: true }).inputValue(),
      'Lecții de ritm și acorduri',
    )
    await page.getByRole('button', { name: 'Continuă', exact: true }).click()
    await page.getByRole('checkbox').uncheck()
    await page.getByRole('button', { name: 'Continuă', exact: true }).click()
    await visible(
      page.getByText('Spune ce ai vrea să primești în schimb.', {
        exact: true,
      }),
    )
    await page.getByRole('checkbox').check()
    await page.getByRole('button', { name: 'Continuă', exact: true }).click()
    await page.getByRole('button', { name: 'Continuă', exact: true }).click()
    await visible(
      page.getByText('Completează orașul sau zona în care ești disponibil.', {
        exact: true,
      }),
    )
    await page.getByLabel('Locație', { exact: true }).fill('Austin, TX')
    await page.getByRole('button', { name: 'Înapoi', exact: true }).click()
    await page.getByRole('button', { name: 'Continuă', exact: true }).click()
    assert.equal(
      await page.getByLabel('Locație', { exact: true }).inputValue(),
      'Austin, TX',
    )
    await page.getByRole('button', { name: 'Continuă', exact: true }).click()
    await visible(page.locator('.preview-card'))
    await page
      .getByRole('button', { name: 'Publică oferta', exact: true })
      .click()
    await visible(
      page
        .locator('.listing-detail h1')
        .filter({ hasText: 'Lecții de ritm și acorduri' }),
    )
    const publishedUrl = page.url()
    assert.equal((await storage('listings'))[0].userId, 'jules')
    await page.reload()
    await visible(page.locator('.listing-detail'))
    assert.equal(page.url(), publishedUrl)
    assert.equal(await storage('current-user'), 'jules')
    assert.equal((await storage('proposals'))[0].status, 'accepted')
    assert.equal((await storage('messages')).length, 3)
    await route('explore', '.explore-page')
    await page
      .getByRole('searchbox', { name: 'Caută oferte' })
      .fill('ritm si acorduri')
    await page.getByRole('button', { name: /Toate abilitățile/ }).click()
    await visible(
      page
        .locator('.explore-grid h3')
        .filter({ hasText: 'Lecții de ritm și acorduri' }),
    )
    await page
      .getByRole('searchbox', { name: 'Caută oferte' })
      .fill('niciunrezultatxyz')
    await visible(page.getByRole('heading', { name: 'Nu am găsit oferte.' }))
    await page.getByRole('button', { name: 'Resetează filtrele' }).click()
    await page.getByLabel('Sortează ofertele').selectOption('oldest')
    await page.waitForFunction(
      () =>
        document.querySelector('.explore-grid h3')?.textContent ===
        'O grădină mică, oriunde',
    )
    await page.getByLabel('Sortează ofertele').selectOption('newest')
    await page.waitForFunction(
      () =>
        document.querySelector('.explore-grid h3')?.textContent ===
        'Lecții de ritm și acorduri',
    )
    await page.getByLabel('Sortează ofertele').selectOption('title')
    const titles = await page.locator('.explore-grid h3').allTextContents()
    assert.deepEqual(
      titles,
      [...titles].sort((a, b) => a.localeCompare(b, 'ro')),
    )
    await route('detail/does-not-exist', 'main.empty-state')
    await visible(
      page.getByRole('heading', { name: 'Oferta nu mai este disponibilă.' }),
    )
    await propose('Propunere de anulat')
    await page
      .locator('#sent .proposal-row')
      .filter({ hasText: 'Propunere de anulat' })
      .getByRole('button', { name: 'Anulează propunerea' })
      .click()
    assert.equal((await storage('proposals'))[0].status, 'cancelled')
    await propose('Propunere de refuzat')
    await selectUser('milo')
    await page
      .locator('#received .proposal-row')
      .filter({ hasText: 'Propunere de refuzat' })
      .getByRole('button', { name: 'Refuză', exact: true })
      .click()
    await selectUser('jules')
    await visible(page.locator('#sent .status-declined'))
    await page
      .locator('#active')
      .getByRole('button', { name: 'Marchează ca finalizat' })
      .click()
    await visible(page.locator('#sent .status-completed'))
    await selectUser('milo')
    await visible(page.locator('#received .status-completed'))
    console.log(
      'PASS: complete guest → Jules → Milo → messages → create → persistence journey; role/status guards; cancel, decline, complete; saves, validation, search and sorting.',
    )

    if (artifacts) fs.mkdirSync(artifacts, { recursive: true })
    for (const width of [360, 390, 768, 1024, 1440, 1600]) {
      await page.setViewportSize({ width, height: 1000 })
      for (const [hash, selector] of [
        ['home', '.hero'],
        ['explore', '.explore-page'],
        ['detail/bike-repair', '.listing-detail'],
        ['offer', '.offer-page'],
        ['dashboard', '.dashboard'],
        ['messages', '.messages-page'],
        ['community', '.members-page'],
        ['how', '.how-section'],
        ['login/switch?next=dashboard', '.demo-profile-panel'],
      ]) {
        await route(hash, selector)
        await page.evaluate(() => document.fonts.ready)
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth > innerWidth + 1,
        )
        assert.equal(
          overflow,
          false,
          `Horizontal overflow: ${width}px #${hash}`,
        )
        assert.equal(
          await page.locator('h1').count(),
          1,
          `Heading count #${hash}`,
        )
        if (
          artifacts &&
          ['home', 'explore', 'dashboard'].includes(hash) &&
          [390, 1440].includes(width)
        )
          await page.screenshot({
            path: path.join(artifacts, `${hash}-${width}.png`),
            fullPage: true,
          })
      }
      if (width < 901) {
        await page.getByRole('button', { name: 'Deschide meniul' }).click()
        await visible(page.locator('#mobile-navigation'))
        await page.keyboard.press('Escape')
        assert.equal(await page.locator('#mobile-navigation').count(), 0)
      }
    }
    await page.setViewportSize({ width: 360, height: 640 })
    await route('login/switch?next=detail%2Fbike-repair', '.demo-profile-panel')
    await page.getByRole('button', { name: 'Continuă ca Jules Marín' }).click()
    await visible(page.locator('.listing-detail'))
    await page
      .getByRole('button', { name: 'Propune un schimb', exact: true })
      .click()
    await visible(page.getByRole('dialog'))
    assert.equal(
      await page
        .getByRole('textbox', { name: 'Ce poți oferi în schimb?', exact: true })
        .evaluate((el) => el === document.activeElement),
      true,
    )
    const box = await page.getByRole('dialog').boundingBox()
    assert.ok(
      box.x >= 0 &&
        box.y >= 0 &&
        box.x + box.width <= 360 &&
        box.y + box.height <= 641,
    )
    await page.keyboard.press('Escape')
    await page.getByRole('dialog').waitFor({ state: 'detached' })
    await page.setViewportSize({ width: 1440, height: 1000 })
    await selectUser('milo')
    await route('dashboard/my-listings', '.dashboard')
    const bikeCard = page.locator('#my-listings .listing-grid>div').filter({hasText:'Reparații de biciclete pentru începători'})
    page.once('dialog', dialog => dialog.accept())
    await bikeCard.getByRole('button', {name:'Șterge oferta', exact:true}).click()
    await page.waitForFunction(() => !JSON.parse(localStorage.getItem('skillswap-listings')).some(listing => listing.id === 'bike-repair'))
    assert.equal((await storage('proposals')).length, 3)
    assert.ok((await storage('messages')).length >= 3)
    await route('detail/bike-repair', 'main.empty-state')
    await selectUser('jules')
    assert.equal(await page.locator('#saved-listings').getByRole('button').count(), 0)
    await route('messages', '.messages-page')
    await visible(page.getByText('Pentru: Ofertă ștearsă', {exact:true}))
    await route('dashboard', '.dashboard')
    page.once('dialog', (dialog) => dialog.accept())
    await page.getByRole('button', { name: 'Resetează datele demo' }).click()
    await page.waitForFunction(
      () =>
        JSON.parse(localStorage.getItem('skillswap-proposals')).length === 0,
    )
    assert.equal((await storage('listings')).length, 6)
    assert.equal((await storage('messages')).length, 0)
    await page.setViewportSize({ width: 1440, height: 1000 })
    await page.locator('.account-control>button').click()
    await page.getByRole('button', { name: 'Deconectare', exact: true }).click()
    await visible(page.locator('.hero'))
    for (const hash of ['offer', 'dashboard', 'messages']) {
      await page.evaluate((hash) => {
        location.hash = hash
      }, hash)
      await visible(page.locator('.demo-profile-panel'))
      assert.match(page.url(), /#login/)
    }
    await page.evaluate(() => {
      localStorage.setItem('skillswap-listings', '{bad json')
      localStorage.setItem('skillswap-proposals', '{}')
      localStorage.setItem('skillswap-messages', '[null]')
      localStorage.setItem('skillswap-saved-by-user', 'null')
    })
    await page.goto(base + '/#explore')
    await visible(page.locator('.explore-grid'))
    assert.equal(await page.locator('.listing-card').count(), 6)
    assert.deepEqual(errors, [])
    console.log(
      'PASS: deletion preserves conversations and clears saves; 54 layouts across 360/390/768/1024/1440/1600px; mobile menu, dialog focus and viewport; reset, guest guards, corrupted storage; no browser exceptions.',
    )
  } finally {
    await browser.close()
  }
}
run().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
