// Local browser verification; accepts the same server/browser variables as demo.cjs.
const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const path = require('node:path')
const base = process.env.SKILLSWAP_URL || 'http://127.0.0.1:3000'
const artifacts = process.env.SKILLSWAP_SCREENSHOTS

async function run() {
  const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || 'msedge', headless: true })
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, reducedMotion: 'no-preference' })
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  const route = async (hash, selector) => {
    await page.evaluate(value => { location.hash = value }, hash)
    await page.locator(selector).waitFor({ state: 'visible' })
  }
  const active = () => page.locator('.how-sequence button[aria-pressed="true"]').getAttribute('aria-label')
  const waitStep = index => page.waitForFunction(index => document.querySelectorAll('.how-sequence button')[index].getAttribute('aria-pressed') === 'true', index, { timeout: 5000 })
  const running = value => page.waitForFunction(value => document.querySelector('.how-flow')?.dataset.running === String(value), value)
  const anchor = id => page.waitForFunction(id => {
    const section = document.getElementById(id)
    const top = section?.getBoundingClientRect().top
    const heading = section?.querySelector('h2')?.getBoundingClientRect()
    // Verify the destination is visible, allowing normal browser scroll restoration rounding.
    return top !== undefined && top >= -24 && top <= 64 && heading && heading.top >= 0 && heading.bottom < innerHeight
  }, id)

  try {
    await page.goto(base + '/#home')
    await page.locator('.home-how').waitFor({ state: 'attached' })
    assert.equal(await page.locator('.home-how .overline, .community-spotlight .overline').count(), 0)
    const copy = await page.locator('main').innerText()
    assert.ok(!copy.includes('Voi decideți ce oferiți și când vă ajutați. Fără bani sau credite.'))
    assert.ok(!copy.includes('Acestea sunt profilurile demo.'))
    await running(false)
    const offscreenStep = await active()
    await page.waitForTimeout(3400)
    assert.equal(await active(), offscreenStep)

    await page.locator('.home-how').scrollIntoViewIfNeeded()
    await running(true)
    const started = Date.now()
    await waitStep(1)
    assert.ok(Date.now() - started >= 2800, 'Each step should remain readable for about 3.2s')
    await waitStep(2)
    await waitStep(0)
    await page.locator('.how-sequence button').nth(2).focus()
    await page.keyboard.press('Enter')
    await waitStep(2)
    await running(false)
    await page.waitForTimeout(3400)
    await waitStep(2)
    await page.getByRole('button', { name: 'Pornește prezentarea pașilor' }).click()
    await running(true)
    await waitStep(0)
    await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }))
    await running(false)
    const stopped = await active()
    await page.waitForTimeout(3400)
    assert.equal(await active(), stopped)

    await page.locator('.home-how').scrollIntoViewIfNeeded()
    await running(true)
    await page.evaluate(() => {
      Object.defineProperty(document, 'hidden', { configurable: true, value: true })
      document.dispatchEvent(new Event('visibilitychange'))
    })
    await running(false)
    const hiddenStep = await active()
    await page.waitForTimeout(3400)
    assert.equal(await active(), hiddenStep)
    await page.evaluate(() => {
      delete document.hidden
      document.dispatchEvent(new Event('visibilitychange'))
    })
    await running(true)
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await running(false)
    const reducedStep = await active()
    await page.waitForTimeout(3400)
    assert.equal(await active(), reducedStep)
    await page.locator('.how-sequence button').first().click()
    await waitStep(0)
    assert.equal(await page.locator('.how-play').isVisible(), false)
    assert.equal(await page.locator('.how-example a').getAttribute('href'), '#detail/bike-repair')
    await page.locator('.how-example a').click()
    await page.locator('.listing-detail').waitFor({ state: 'visible' })
    assert.match(page.url(), /#detail\/bike-repair$/)

    await page.locator('.desktop-nav').getByRole('link', { name: 'Cum funcționează', exact: true }).click()
    await page.locator('.how-page').waitFor({ state: 'visible' })
    assert.match(page.url(), /#how$/)
    assert.equal(await page.locator('.hero').count(), 0)
    assert.equal(await page.locator('.desktop-nav a[aria-current]').innerText(), 'Cum funcționează')
    await page.locator('.footer').getByRole('link', { name: 'Cum funcționează', exact: true }).click()
    assert.match(page.url(), /#how$/)
    await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }))
    await page.locator('.desktop-nav').getByRole('link', { name: 'Comunitate', exact: true }).click()
    await page.locator('.members-page').waitFor({ state: 'visible' })
    assert.match(page.url(), /#community$/)
    assert.equal(await page.locator('.hero').count(), 0)
    await route('home/community', '.community-spotlight')
    await anchor('community')

    const members = [
      { name: 'Milo Chen', id: 'milo', listing: 'bike-repair', offers: 'Reglaje și reparații de biciclete', wants: 'Lecții de chitară' },
      { name: 'Jules Marín', id: 'jules', listing: 'guitar-lessons', offers: 'Lecții de chitară pentru începători', wants: 'Reparații de biciclete' },
      { name: 'Nadia Okafor', id: 'nadia', listing: 'brand-identity', offers: 'Logo și direcție vizuală', wants: 'Fotografie de portret' },
    ]
    for (const member of members) {
      const button = page.getByRole('button', { name: `Afișează profilul ${member.name}` })
      await button.focus()
      await page.keyboard.press('Enter')
      assert.equal(await button.getAttribute('aria-pressed'), 'true')
      assert.equal(await page.locator('#spotlight-details h3').innerText(), member.name)
      assert.equal(await page.locator('.spotlight-services dd').first().innerText(), member.offers)
      assert.equal(await page.locator('.spotlight-services dd').last().innerText(), member.wants)
      assert.equal(await page.getByRole('img', { name: member.name, exact: true }).getAttribute('src'), `/profiles/${member.id}.jpg`)
      assert.equal(await page.locator('#spotlight-details a').getAttribute('href'), `#detail/${member.listing}`)
      await page.locator('#spotlight-details a').click()
      await page.locator('.listing-detail').waitFor({ state: 'visible' })
      assert.ok(page.url().endsWith(`#detail/${member.listing}`))
      await route('home/community', '.community-spotlight')
      await anchor('community')
    }

    await page.reload()
    await anchor('community')
    for (const width of [360, 390, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: 1000 })
      const heights = []
      for (const member of members) {
        await page.getByRole('button', { name: `Afișează profilul ${member.name}` }).click()
        heights.push((await page.locator('.community-spotlight').boundingBox()).height)
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1), false, `${width}px overflow`)
      }
      assert.ok(Math.max(...heights) - Math.min(...heights) <= 3, `Member switch layout shift at ${width}px: ${heights}`)
      if (artifacts) {
        await page.locator('.home-how').screenshot({ path: path.join(artifacts, `how-${width}.png`) })
        await page.locator('.community-spotlight').screenshot({ path: path.join(artifacts, `spotlight-${width}.png`) })
      }
    }

    await page.setViewportSize({ width: 390, height: 844 })
    await route('explore', '.explore-page')
    await page.getByRole('button', { name: 'Deschide meniul' }).click()
    await page.locator('#mobile-navigation').getByRole('link', { name: 'Comunitate', exact: true }).click()
    await page.locator('.members-page').waitFor({ state: 'visible' })
    assert.match(page.url(), /#community$/)
    assert.equal(await page.locator('.hero').count(), 0)
    await page.locator('#mobile-navigation').waitFor({ state: 'detached' })
    await page.locator('.site-header .logo-button').click()
    await page.waitForFunction(() => scrollY === 0 && location.hash === '#home')
    await page.locator('.hero').waitFor({ state: 'visible' })
    await page.locator('.footer .logo-button').click()
    await page.waitForFunction(() => scrollY === 0 && location.hash === '#home')

    // If a featured listing disappears, the CTA still belongs to the active member.
    await page.evaluate(() => {
      const listings = JSON.parse(localStorage.getItem('skillswap-listings'))
      localStorage.setItem('skillswap-listings', JSON.stringify(listings.filter(item => item.id !== 'bike-repair')))
    })
    await page.reload()
    await page.locator('#spotlight-details a').waitFor({ state: 'visible' })
    assert.equal(await page.locator('#spotlight-details a').getAttribute('href'), '#detail/webflow-site')
    assert.equal(await page.locator('.how-example a').count(), 0)
    await page.evaluate(() => {
      const listings = JSON.parse(localStorage.getItem('skillswap-listings'))
      localStorage.setItem('skillswap-listings', JSON.stringify(listings.filter(item => item.userId !== 'milo')))
    })
    await page.reload()
    await page.getByText('Nu are oferte publicate momentan.', { exact: true }).waitFor({ state: 'visible' })
    assert.equal(await page.locator('#spotlight-details a').count(), 0)
    assert.deepEqual(errors, [])
    console.log('PASS: 3.2s sequential cycle and wrap; manual selection and pause/play; offscreen, hidden-tab and live reduced-motion suspension; original member assets and correct services/listing CTAs; stable member switching at 5 widths; separate desktop/mobile pages, homepage deep links and logo; deleted-listing fallback; no browser exceptions.')
  } catch (error) {
    console.error('Browser diagnostics:', { url: page.url(), errors })
    throw error
  } finally { await browser.close() }
}
run().catch(error => { console.error(error); process.exitCode = 1 })
