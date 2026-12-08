// Uses an isolated browser profile. Run with a local server, like tests/demo.cjs.
const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const base = process.env.SKILLSWAP_URL || 'http://127.0.0.1:3000'

async function run() {
  const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || 'msedge', headless: true })
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, reducedMotion: 'no-preference' })
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  const route = async (hash, selector) => {
    await page.evaluate(value => { location.hash = value }, hash)
    await page.locator(selector).waitFor({ state: 'visible' })
  }
  const settled = selector => page.waitForFunction(selector => {
    const element = document.querySelector(selector)
    if (!element) return false
    const style = getComputedStyle(element)
    const matrix = new DOMMatrixReadOnly(style.transform)
    return Number(style.opacity) === 1 && Math.abs(matrix.m42) < 0.01 && Math.abs(matrix.m11 - 1) < 0.01
  }, selector)
  try {
    await page.goto(base)
    await page.locator('.hero').waitFor({ state: 'visible' })
    await settled('.hero-actions')
    const primary = page.getByRole('button', { name: 'Explorează ofertele', exact: true }).first()
    await primary.hover()
    await page.waitForFunction(() => new DOMMatrixReadOnly(getComputedStyle(document.querySelector('.hero-actions .button')).transform).m42 <= -1.99)
    await page.mouse.down()
    await page.waitForFunction(() => new DOMMatrixReadOnly(getComputedStyle(document.querySelector('.hero-actions .button')).transform).m11 < 0.99)
    await page.mouse.up()
    await page.locator('.explore-page').waitFor({ state: 'visible' })
    await page.goBack()
    await page.locator('.hero').waitFor({ state: 'visible' })
    await page.goForward()
    await page.locator('.explore-page').waitFor({ state: 'visible' })

    await route('login/switch?next=explore', '.demo-profile-panel')
    await page.getByRole('button', { name: 'Continuă ca Jules Marín' }).click()
    await page.locator('.explore-page').waitFor({ state: 'visible' })
    const card = page.locator('.listing-card').first()
    const title = await card.locator('h3').innerText()
    const originalHash = await page.evaluate(() => location.hash)
    await card.getByRole('button', { name: /Salvează oferta/ }).click()
    assert.equal(await page.evaluate(() => location.hash), originalHash)
    assert.equal(await card.locator('.icon-button').getAttribute('aria-pressed'), 'true')
    // Click the visible heading's coordinates: the card's button covers this area.
    const heading = await card.locator('h3').boundingBox()
    await page.mouse.click(heading.x + 20, heading.y + 10)
    await page.locator('.listing-detail').waitFor({ state: 'visible' })
    assert.equal(await page.locator('h1').innerText(), title)

    const trigger = page.locator('.account-control > button')
    await trigger.focus()
    await trigger.press('ArrowDown')
    await page.waitForFunction(() => document.activeElement === document.querySelector('#account-menu a'))
    await page.keyboard.press('End')
    assert.equal(await page.evaluate(() => document.activeElement.textContent), 'Deconectare')
    await page.keyboard.press('Escape')
    await page.locator('#account-menu').waitFor({ state: 'detached' })
    assert.equal(await trigger.evaluate(element => element === document.activeElement), true)
    await trigger.click()
    await page.locator('h1').click()
    await page.locator('#account-menu').waitFor({ state: 'detached' })

    const propose = page.getByRole('button', { name: 'Propune un schimb', exact: true })
    await propose.click()
    await settled('.proposal-dialog')
    assert.equal(await page.locator('.proposal-dialog textarea').first().evaluate(element => element === document.activeElement), true)
    await page.keyboard.press('Shift+Tab')
    assert.equal(await page.getByRole('button', { name: 'Închide', exact: true }).evaluate(element => element === document.activeElement), true)
    await page.keyboard.press('Shift+Tab')
    assert.equal(await page.getByRole('button', { name: 'Trimite propunerea' }).evaluate(element => element === document.activeElement), true)
    await page.keyboard.press('Escape')
    await page.locator('dialog').waitFor({ state: 'detached' })
    assert.equal(await propose.evaluate(element => element === document.activeElement), true)
    await propose.click()
    await page.getByRole('textbox', { name: 'Ce poți oferi în schimb?', exact: true }).fill('Lecții de chitară')
    await page.getByRole('button', { name: 'Trimite propunerea' }).click()
    await page.locator('.dashboard').waitFor({ state: 'visible' })
    const toastBox = await page.locator('.toast').filter({ hasText: 'Propunerea a fost trimisă' }).boundingBox()
    assert.ok(Math.abs(toastBox.x + toastBox.width / 2 - 720) < 1)
    await page.locator('#sent').getByRole('button', { name: 'Vezi conversația' }).click()
    await page.locator('.conversation-head').waitFor({ state: 'visible' })
    const disabled = page.getByRole('button', { name: 'Trimite mesajul' })
    await disabled.hover()
    assert.equal(await disabled.isDisabled(), true)
    assert.equal(await disabled.evaluate(element => getComputedStyle(element).transform), 'none')
    await page.getByLabel('Mesajul tău').fill('Mesaj nou pentru verificarea animației')
    await disabled.click()
    await page.getByText('Mesaj nou pentru verificarea animației', { exact: true }).waitFor({ state: 'visible' })
    assert.equal(await page.locator('.chat-message').count(), 2)
    assert.equal(await page.locator('.conversation-body').evaluate(element => element.scrollHeight - element.scrollTop <= element.clientHeight + 1), true)

    await route('offer', '.offer-page')
    await page.getByLabel('Titlul ofertei', { exact: true }).fill('Ofertă păstrată între pași')
    await page.getByLabel('Descriere', { exact: true }).fill('Descrierea ofertei pentru verificare.')
    await page.getByRole('button', { name: 'Continuă', exact: true }).click()
    await page.getByRole('button', { name: 'Înapoi', exact: true }).click()
    assert.equal(await page.getByLabel('Titlul ofertei', { exact: true }).inputValue(), 'Ofertă păstrată între pași')

    const artifacts = process.env.SKILLSWAP_SCREENSHOTS
    if (artifacts) fs.mkdirSync(artifacts, { recursive: true })
    await page.locator('.toast').waitFor({ state: 'detached' })
    for (const width of [360, 390, 768, 1440]) {
      await page.setViewportSize({ width, height: 1000 })
      await route('community', '.members-page')
      await settled('#main-content')
      await settled('.members-page .portrait-3 > div')
      const portraits = await page.locator('.portrait-frame img').evaluateAll(elements => elements.map(element => ({
        src: element.getAttribute('src'), loaded: element.complete && element.naturalWidth > 0,
      })))
      assert.deepEqual(portraits.map(image => image.src), ['/profiles/milo.jpg', '/profiles/jules.jpg', '/profiles/nadia.jpg'])
      assert.ok(portraits.every(image => image.loaded))
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false)
      if (artifacts) await page.screenshot({ path: path.join(artifacts, `community-${width}.png`), fullPage: true })
      if (width < 901) {
        await page.getByRole('button', { name: 'Deschide meniul' }).click()
        await page.locator('#mobile-navigation').waitFor({ state: 'visible' })
        await page.keyboard.press('Escape')
        await page.locator('#mobile-navigation').waitFor({ state: 'detached' })
        assert.equal(await page.getByRole('button', { name: 'Deschide meniul' }).evaluate(element => element === document.activeElement), true)
      }
    }

    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.setViewportSize({ width: 1440, height: 1000 })
    await route('home', '.hero')
    await primary.hover()
    assert.equal(await primary.evaluate(element => getComputedStyle(element).transform), 'none')
    await page.locator('.members-home').scrollIntoViewIfNeeded()
    assert.equal(await page.locator('.members-home').evaluate(element => getComputedStyle(element).opacity), '1')
    assert.equal(await page.locator('.members-home').evaluate(element => getComputedStyle(element).transform), 'none')
    assert.equal(await page.locator('.spotlight-frame').evaluate(element => getComputedStyle(element).transform !== 'none'), true)
    assert.deepEqual(errors, [])
    console.log('PASS: hover/press and disabled feedback; full-card navigation/bookmark isolation; back/forward; menu keyboard/outside dismissal; native dialog focus trap/return; messages and draft continuity; original local portraits at four widths; reduced motion; no browser exceptions.')
  } catch (error) {
    console.error('Browser diagnostics:', { url: page.url(), errors, content: (await page.locator('body').innerText()).slice(0, 800) })
    throw error
  } finally { await browser.close() }
}
run().catch(error => { console.error(error); process.exitCode = 1 })
