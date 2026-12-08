// Run against a local server: SKILLSWAP_URL=http://127.0.0.1:3000 node tests/homepage.cjs
const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const path = require('node:path')
const base = process.env.SKILLSWAP_URL || 'http://127.0.0.1:3000'
const artifacts = process.env.SKILLSWAP_SCREENSHOTS

async function run() {
  const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || 'msedge', headless: true })
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'no-preference' })
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  const route = async (hash, selector) => {
    await page.evaluate(hash => { location.hash = hash }, hash)
    await page.locator(selector).waitFor({ state: 'visible' })
  }
  const home = () => route('home', '.exchange-board')
  const state = () => page.locator('.offers-track').evaluate(track => {
    const style = getComputedStyle(track)
    return { animation: style.animationName, paused: style.animationPlayState, x: new DOMMatrixReadOnly(style.transform).m41 }
  })
  const setPhase = async (phase, freeze = false) => page.locator('.offers-track').evaluate(async (track, { phase, freeze }) => {
    const animation = track.getAnimations()[0]
    if (freeze) animation.playbackRate = 0
    animation.currentTime = animation.effect.getTiming().duration * phase
    await new Promise(requestAnimationFrame)
  }, { phase, freeze })
  try {
    await page.goto(base)
    await page.locator('.exchange-board').waitFor({ state: 'visible' })
    assert.equal(await page.locator('.hero .overline, .hero .demo-caption, .hero .person-tile, .hero .visual-caption, .homepage-featured .overline').count(), 0)
    assert.match((await page.locator('.hero h1').innerText()).replace(/\s+/g, ' '), /^Oferă ce știi\. Primește ce ai nevoie\.$/)
    assert.equal(await page.locator('.exchange-identity img').count(), 2)

    for (const [width, height] of [[1440, 900], [1536, 864], [1920, 1080], [1440, 600], [1024, 768], [768, 1024], [390, 844], [360, 640]]) {
      await page.setViewportSize({ width, height })
      await page.evaluate(() => scrollTo(0, 0))
      const metrics = await page.evaluate(() => {
        const hero = document.querySelector('.hero').getBoundingClientRect()
        const title = document.querySelector('.hero h1')
        const featured = document.querySelector('.homepage-featured').getBoundingClientRect()
        const board = document.querySelector('.exchange-board').getBoundingClientRect()
        return { heroBottom: hero.bottom, featuredTop: featured.top, font: parseFloat(getComputedStyle(title).fontSize), overflow: document.documentElement.scrollWidth > innerWidth + 1, boardRight: board.right }
      })
      assert.equal(metrics.overflow, false, `Overflow at ${width}×${height}`)
      assert.ok(metrics.boardRight <= width, `Board clipped at ${width}px`)
      if (width >= 1024) assert.ok(metrics.featuredTop >= height - 1, `Next section visible at ${width}×${height}`)
      if (width >= 1440) assert.ok(metrics.font >= 80)
      if (artifacts) await page.screenshot({ path: path.join(artifacts, `homepage-${width}x${height}.png`), fullPage: true })
    }

    await page.setViewportSize({ width: 1440, height: 900 })
    const connect = page.getByRole('button', { name: 'Vezi schimbul', exact: true })
    await connect.focus()
    await page.keyboard.press('Enter')
    await page.getByText('Jules poate propune lecții de chitară în schimbul reparării bicicletei.').waitFor({ state: 'visible' })
    await page.waitForFunction(() => getComputedStyle(document.querySelector('.exchange-explanation p')).opacity === '1')
    assert.equal(await page.getByRole('button', { name: 'Resetează exemplul' }).getAttribute('aria-pressed'), 'true')
    if (artifacts) await page.screenshot({ path: path.join(artifacts, 'exchange-connected.png'), fullPage: true })
    await page.getByRole('button', { name: 'Resetează exemplul' }).click()
    await page.locator('.exchange-explanation p').waitFor({ state: 'detached' })
    await page.locator('.exchange-service-lime h2 a').click()
    await page.locator('.listing-detail').waitFor({ state: 'visible' })
    assert.match(page.url(), /#detail\/bike-repair$/)
    await home()
    await page.locator('.hero-actions').getByRole('button', { name: 'Explorează ofertele' }).click()
    await page.locator('.explore-page').waitFor({ state: 'visible' })
    await home()
    await page.locator('.hero-actions').getByRole('button', { name: 'Publică o ofertă' }).click()
    await page.locator('.demo-profile-panel').waitFor({ state: 'visible' })
    assert.match(page.url(), /#login\?next=offer$/)
    await page.getByRole('button', { name: 'Continuă ca Jules Marín' }).click()
    await page.locator('.offer-page').waitFor({ state: 'visible' })
    await home()

    await page.locator('.homepage-featured').scrollIntoViewIfNeeded()
    await page.mouse.move(10, 10)
    assert.equal((await state()).animation, 'offers-loop')
    assert.equal((await state()).paused, 'running')
    const startX = (await state()).x
    await page.waitForFunction(start => new DOMMatrixReadOnly(getComputedStyle(document.querySelector('.offers-track')).transform).m41 < start - 1, startX)
    const uniqueTitles = await page.locator('.offers-group[data-clone="false"] h3').allTextContents()
    assert.equal(new Set(uniqueTitles).size, 6)
    assert.equal(await page.locator('[data-clone="true"] button:not([tabindex="-1"])').count(), 0)
    const geometry = await page.locator('.offers-track').evaluate(track => {
      const groups = [...track.children]
      const first = groups[0].getBoundingClientRect()
      const second = groups[1].getBoundingClientRect()
      const viewport = track.parentElement.getBoundingClientRect()
      return { group: first.width, track: track.getBoundingClientRect().width, distance: second.left - first.left, left: viewport.left, right: viewport.right }
    })
    assert.ok(Math.abs(geometry.group * 2 - geometry.track) < 0.1)
    assert.ok(Math.abs(geometry.group - geometry.distance) < 0.1)
    assert.ok(geometry.left >= 24 && geometry.right <= 1440 - 24)
    // Sample either side of the loop boundary: the repeated frame must match.
    await setPhase(0.99999, true)
    const nearEnd = (await state()).x
    assert.ok(Math.abs(nearEnd + geometry.group) < 3)
    await setPhase(1.00001, true)
    assert.ok(Math.abs((await state()).x) < 3)
    await page.locator('.offers-track').evaluate(track => { track.getAnimations()[0].playbackRate = 1 })

    await page.locator('.offers-window').hover()
    assert.equal((await state()).paused, 'paused')
    await page.mouse.move(10, 10)
    await page.getByRole('button', { name: 'Oprește derularea ofertelor' }).click()
    assert.equal((await state()).paused, 'paused')
    await page.getByRole('button', { name: 'Pornește derularea ofertelor' }).click()
    await page.mouse.move(10, 10)
    assert.equal((await state()).paused, 'running')

    // Test a pointer click well into the cycle. Focus must not reset the track.
    await setPhase(0.18)
    await page.locator('.offers-window').hover()
    const visibleSave = page.locator('[data-clone="false"] .listing-card').nth(1).locator('.icon-button')
    await visibleSave.hover()
    await visibleSave.click()
    assert.equal(await visibleSave.getAttribute('aria-pressed'), 'true')
    assert.match(page.url(), /#home$/)
    assert.equal(await page.locator('.offers-carousel').getAttribute('data-manual'), 'false')
    await visibleSave.press('Tab')
    assert.equal(await page.locator('.offers-carousel').getAttribute('data-manual'), 'true')
    assert.equal((await state()).animation, 'none')
    // Every logical card remains reachable, including the last one outside view.
    const lastAction = page.locator('[data-clone="false"] .listing-card').last().getByRole('button', { name: 'Vezi oferta' })
    await lastAction.focus()
    await page.waitForFunction(() => {
      const viewport = document.querySelector('.offers-window').getBoundingClientRect()
      const active = document.activeElement.getBoundingClientRect()
      return active.left >= viewport.left && active.right <= viewport.right + 1
    })
    await lastAction.press('Enter')
    await page.locator('.listing-detail').waitFor({ state: 'visible' })
    assert.match(page.url(), /#detail\/balcony-garden$/)
    await home()

    // The visually repeated group still opens the same real listing with a pointer.
    await page.locator('.homepage-featured').scrollIntoViewIfNeeded()
    await page.mouse.move(10, 10)
    await setPhase(0.85)
    await page.locator('.offers-window').hover()
    const cloneCard = page.locator('[data-clone="true"] .listing-card').first()
    await cloneCard.hover()
    const cloneBox = await cloneCard.boundingBox()
    await page.mouse.click(cloneBox.x + 40, cloneBox.y + 110)
    await page.locator('.listing-detail').waitFor({ state: 'visible' })
    assert.match(page.url(), /#detail\/bike-repair$/)
    await home()

    await page.setViewportSize({ width: 390, height: 844 })
    assert.equal((await state()).animation, 'none')
    assert.equal(await page.locator('.carousel-play').isVisible(), false)
    await page.locator('.offers-window').evaluate(element => { element.scrollLeft = 320 })
    await page.waitForFunction(() => document.querySelector('.offers-window').scrollLeft > 100)
    assert.equal(await page.locator('[data-clone="true"]').isVisible(), false)
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.setViewportSize({ width: 1440, height: 900 })
    assert.equal((await state()).animation, 'none')
    assert.equal(await page.locator('[data-clone="true"]').isVisible(), false)
    assert.equal(await page.locator('.carousel-play').isVisible(), false)
    assert.deepEqual(errors, [])
    console.log('PASS: viewport hero at 3 desktop sizes plus short desktop/tablet/mobile; exact copy and removed portraits; reversible exchange and listing links; both CTA flows; 6 real offers; exact loop geometry and wrap; hover/pause/play; bookmarks mid-cycle; keyboard access to off-screen cards; cloned card click; mobile scrolling; reduced motion; no browser exceptions.')
  } catch (error) {
    console.error('Browser diagnostics:', { url: page.url(), errors })
    throw error
  } finally { await browser.close() }
}
run().catch(error => { console.error(error); process.exitCode = 1 })
