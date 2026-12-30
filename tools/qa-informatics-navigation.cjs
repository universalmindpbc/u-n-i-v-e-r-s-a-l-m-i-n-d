// Run from a QA directory with Playwright available. No media, foreground UI or native fullscreen.
const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const site = 'https://staging.universalmind.tv'
const learning = '/informatics/research/learning/'
const sizes = [[1440,790], [1470,956], [390,844]]

async function checkArrival(page, label) {
  const brand = page.locator('#atlas-toggle')
  await brand.waitFor()
  await page.evaluate(() => document.fonts.ready)
  const issue = await brand.evaluate(el => {
    const css = getComputedStyle(el)
    return el.matches(':focus') || css.outlineStyle !== 'none' || css.boxShadow !== 'none'
  })
  assert(!issue, label + ' has an unexpected brand highlight')
  for (const frame of page.frames()) {
    if (!frame.url().startsWith(site)) continue
    assert.equal(await frame.locator('a:focus-visible,.inf-menu-trigger:focus-visible').count(), 0, label)
  }
  await page.screenshot({path:label + '.png',clip:{x:0,y:0,width:page.viewportSize().width,height:120}})
}

async function test(browser, width, height) {
  const page = await browser.newPage({viewport:{width,height},hasTouch:width<600})
  try {
    await page.route('**/*', route => {
      const request = route.request()
      if (request.resourceType() === 'media' || new URL(request.url()).origin !== site) return route.abort()
      return route.continue()
    })
    const frame = page.frameLocator('#connect-frame')
    const home = () => frame.locator('.module-card').first().waitFor()
    await page.goto(site + '/informatics/',{waitUntil:'domcontentloaded'})
    const results = '/informatics/read/experiments/index.html'
    const shortcut = page.locator('.experiment-link')
    assert.equal(await page.locator('.research-paths a').count(),4)
    assert.equal(await shortcut.getAttribute('href'),results)
    await page.locator('#launch:enabled').waitFor()
    await shortcut.click()
    await frame.locator('.experiment-index').waitFor()
    await checkArrival(page, 'results-' + width)
    await page.goBack()
    await shortcut.waitFor()
    await page.goForward()
    await frame.locator('.experiment-index').waitFor()
    const menu = page.locator('#atlas-menu')
    await page.locator('#atlas-toggle').click()
    assert.deepEqual(await menu.locator(':scope > a, :scope > .atlas-group > button').allTextContents(),
      ['About','Atlas','Universal Research','Learning Centre','Lab','Experiments and Results','Connect your AI','Partners'])
    const toggle = menu.locator('.atlas-disclosure')
    if (width < 600) await toggle.tap()
    else await toggle.hover()
    const topics = menu.locator('.atlas-group a')
    await topics.first().waitFor()
    assert.deepEqual(await topics.allTextContents(),['Geometry','Transcription','Molecular','Quantum','Sound','Vision','Language'])
    await topics.last().click()
    await page.waitForURL(url => url.pathname === '/informatics/language/')
    await checkArrival(page, 'language-' + width)
    await page.locator('#atlas-toggle').click()
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('ArrowRight')
    assert(await topics.first().evaluate(el => el === document.activeElement))
    await page.keyboard.press('Escape')
    assert(await topics.first().isHidden() && await menu.isVisible())
    await menu.getByText('Experiments and Results',{exact:true}).click()
    await frame.locator('.experiment-index').waitFor()
    await checkArrival(page, 'menu-results-' + width)
    await page.locator('#atlas-toggle').click()
    await menu.getByText('Learning Centre',{exact:true}).click()
    await page.waitForURL(url => url.pathname === learning)
    await home()
    await checkArrival(page, 'learning-' + width)
    const modules = await frame.locator('.module-card').evaluateAll(links=>links.map(link=>link.pathname))
    assert(modules.includes(learning + 'frisson/'))
    for (const path of modules) {
      const slug = path.split('/').filter(Boolean).at(-1)
      await frame.locator('.module-card[href="' + path + '"]').click()
      await page.waitForURL(url => url.pathname === path)
      await frame.locator('main h1').first().waitFor()
      await checkArrival(page, slug + '-' + width)
      await page.goBack()
      await home()
      await checkArrival(page, slug + '-back-' + width)
    }
    await page.goForward()
    await frame.locator('main h1').first().waitFor()
    await checkArrival(page, 'forward-' + width)
    await page.goto(site + learning + 'frisson/',{waitUntil:'domcontentloaded'})
    await frame.locator('.fr h1').waitFor()
    await checkArrival(page, 'direct-' + width)
    const focused = page.locator('#atlas-toggle:focus-visible')
    for (let i=0; i<12 && !await focused.count(); i++) await page.keyboard.press('Tab')
    assert.equal(await focused.count(),1)
    assert.notEqual(await focused.evaluate(el=>getComputedStyle(el).boxShadow),'none')
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('Escape')
    assert.equal(await focused.count(),1)
    console.log('PASS',width,height,modules)
  } finally {
    await page.close()
  }
}

;(async()=>{
  const browser = await chromium.launch({headless:true,args:['--mute-audio','--disable-background-networking']})
  try {
    for (const [width,height] of sizes) await test(browser,width,height)
  } finally {
    await browser.close()
  }
})().catch(error=>{console.error(error);process.exitCode=1})
