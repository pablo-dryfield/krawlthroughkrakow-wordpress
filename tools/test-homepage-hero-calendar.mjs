// Isolated browser smoke test for genuine server markup, including stale pages.
// All HTTP requests are served from this checkout or rejected before the network.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';

const require = createRequire(import.meta.url);
const {chromium} = process.env.KTK_PLAYWRIGHT_PATH
    ? require(process.env.KTK_PLAYWRIGHT_PATH) : require('playwright');
const assets = fileURLToPath(new URL('../staging/wp-content/mu-plugins/ktk-homepage-assets/', import.meta.url));
const render = String.raw`
define('ABSPATH', __DIR__);
function esc_attr($value) { return htmlspecialchars((string)$value, ENT_QUOTES); }
function esc_html($value) { return esc_attr($value); }
function esc_url($value) { return esc_attr($value); }
function ktk_homepage_is_staging() { return false; }
function home_url($path) { return $path; }
function ktk_homepage_product_url($slug) { return '/store2/' . $slug . '/#book'; }
function ktk_homepage_icon($name, $class) { return ''; }
function ktk_homepage_asset($file) { return '/assets/' . $file; }
function ktk_homepage_review_sources() { return []; }
require $argv[1];
$t = (int)$argv[2];
echo '<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="/assets/hero.css">',
     '<link rel="stylesheet" href="/assets/hero-motion.css">',
     ktk_homepage_seasonal_hero($t), '<a id="ktk-cta"></a>', ktk_homepage_hero_runtime($t);
`;
const browser = await chromium.launch(process.env.KTK_CHROME_CHANNEL ? {channel:process.env.KTK_CHROME_CHANNEL} : {});
const origin = 'http://ktk.invalid';
const errors = [];
async function fixture(rendered, viewed, reduced = true, decoder = null) {
    const html = execFileSync('php', ['-r', render, join(assets, 'hero.php'), String(Date.parse(rendered)/1000)]);
    const page = await browser.newPage({viewport:{width:390,height:844},timezoneId:'America/New_York',
        reducedMotion:reduced?'reduce':'no-preference'});
    if (decoder) await page.addInitScript(mode => {
        Object.defineProperty(navigator, 'mediaCapabilities', {value:{
            decodingInfo: async () => ({supported:true, smooth:true, powerEfficient: mode !== 'standard'})
        }});
    }, decoder);
    const requested = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.route('**/*', route => {
        const u = new URL(route.request().url());
        if (u.origin === origin && route.request().method() === 'GET') {
            if (u.pathname === '/') return route.fulfill({contentType:'text/html',body:html});
            if (/^\/assets\/[a-z0-9-]+\.(?:js|css|mp4|svg|webp|avif)$/.test(u.pathname)) {
                requested.push(u.pathname);
                if (decoder === 'broken' && u.pathname.includes('crawl-av1-')) {
                    return route.fulfill({status:404, body:''});
                }
                return route.fulfill({path:join(assets,u.pathname.slice(8))});
            }
        }
        errors.push(u.href);
        return route.abort();
    });
    await page.clock.install({time:new Date(viewed)});
    await page.goto(origin);
    return {page,requested};
}
async function checkSeason(page, name, year, sale) {
    const hero = page.locator('#ktk-seasonal-hero');
    assert.equal(await hero.getAttribute('data-ktk-season'), name);
    assert.equal(await hero.getAttribute('data-ktk-season-year'), String(year));
    assert.equal(await page.locator('h1').count(),1);
    assert.equal(await page.locator('h1').textContent(),'Krakow Pub Crawl');
    assert.equal(await hero.locator('[data-book="hero-regular"]').getAttribute('href'),'/store2/pub-crawl-28/#book');
    assert.equal(await hero.locator('video').count(),Number(name==='regular'));
    assert.equal(await hero.locator('.ktk-hero-banner--first').textContent(),'The original & best');
    assert.equal(await hero.locator('.ktk-poster-stack .ktk-hero-banner--first').count(),Number(name==='regular'));
    assert.ok(await hero.locator('.ktk-poster-umbrella').isVisible());
    assert.equal(await hero.locator('.ktk-poster-stack .ktk-hero-brand').textContent(),'Krawl Through');
    assert.equal(await hero.locator('.ktk-poster-stack a[href="https://maps.app.goo.gl/XYznqevfYK7WULX36"]').count(),2);
    assert.equal(await hero.locator('.ktk-hero-art--regular[inert]').count(),Number(name!=='regular'));
    assert.equal(await hero.locator('article[data-campaign] a[href*="maps.app.goo.gl"]').count(),0);
    assert.equal(await hero.locator('[data-product-id="32"]').count(),Number(sale));
    assert.equal(await hero.locator('.ktk-hero-times').count(),Number(sale));
    if (name==='nye') {
        assert.equal(await hero.locator('.ktk-hero-flag text').textContent(), String(year+1));
        assert.equal(await hero.locator('.ktk-hero-date strong').textContent(),'31 December '+year);
    }
    if (name==='halloween') {
        assert.equal(await hero.locator('.ktk-hero-halloween-detail strong').textContent(),String(year));
        assert.equal(await hero.locator('[data-product-id="51"]').getAttribute('href'),'/store2/halloween-pub-crawl-51/#book');
    }
}
try {
    for (const [server,day,before,after,year] of [
        ['2026-09-10','2026-10-31T22:59:55Z','halloween','nye',2026],
        ['2026-12-20','2026-12-31T22:59:55Z','nye','regular',2026],
        ['2027-01-02','2027-09-30T21:59:55Z','regular','halloween',2027],
        ['2027-10-22','2027-10-31T22:59:55Z','halloween','nye',2027],
        ['2026-12-20','2029-12-31T22:59:55Z','nye','regular',2029]
    ]) {
        const {page,requested} = await fixture(server,day);
        await checkSeason(page,before,year,before==='nye'&&year===2026);
        if (server==='2026-12-20') assert.equal(requested.some(s=>s.includes('crawl-')),false);
        await page.clock.fastForward(6000);
        await checkSeason(page,after,after==='regular'?year+1:year,after==='nye'&&year===2026);
        assert.equal(requested.some(s=>s.endsWith('.mp4')),false);
        await page.close();
    }
    // With normal motion enabled, seasonal templates must stay inert until
    // Warsaw midnight. Test the switch in the same open tab on both layouts.
    for (const width of [390,1440]) {
        const run = await fixture('2026-10-10','2026-10-10T18:00:00Z',false,'standard');
        await run.page.setViewportSize({width,height:844});
        await checkSeason(run.page,'halloween',2026,false);
        await run.page.clock.fastForward(6000);
        assert.ok(!run.requested.some(s=>s.includes('crawl-')));
        await run.page.close();
        const eve = await fixture('2026-12-30','2026-12-31T22:59:50Z',false,'standard');
        await eve.page.setViewportSize({width,height:844});
        await checkSeason(eve.page,'nye',2026,true);
        await eve.page.clock.fastForward(3000);
        assert.ok(!eve.requested.some(s=>s.includes('crawl-')));
        await eve.page.clock.fastForward(8000);
        await checkSeason(eve.page,'regular',2027,false);
        await eve.page.waitForFunction(()=>document.querySelector('video')?.currentTime>0,null,{timeout:10000});
        assert.deepEqual([...new Set(eve.requested.filter(s=>s.endsWith('.mp4')))],
            [width<1100?'/assets/crawl-432.mp4':'/assets/crawl-1024.mp4']);
        await eve.page.close();
    }
    const {page,requested} = await fixture('2027-01-03','2027-01-04',false,'standard');
    await page.waitForFunction(()=>document.querySelector('video').currentTime>0,null,{timeout:10000});
    assert.ok(requested.includes('/assets/crawl-432.mp4'));
    assert.ok(!requested.some(s=>s.includes('statue-')||s.includes('1024.mp4')));
    const toggle=page.getByRole('button',{name:'Pause background video'});
    const button = page.locator('.ktk-hero-motion-toggle');
    await button.hover();
    const appearance = await button.evaluate(el => {
        const css = getComputedStyle(el);
        const box = el.getBoundingClientRect();
        const panel = el.parentElement.getBoundingClientRect();
        return [css.backgroundColor, css.borderTopWidth, css.borderRadius, css.color,
            box.width >= 44 && box.height >= 44, panel.right - box.right, panel.bottom - box.bottom];
    });
    assert.deepEqual(appearance, ['rgba(0, 0, 0, 0)', '0px', '0px', 'rgb(255, 255, 255)', true, 6, 6]);
    assert.ok(await button.locator('.ktk-motion-pause').isVisible());
    await page.evaluate(() => {
        const tab = document.getElementById('ktk-cta');
        tab.style.cssText = 'position:fixed;right:0;top:130px;width:44px;height:210px;background:black';
        document.body.style.minHeight = '1500px';
        scrollTo(0, 120);
    });
    await page.waitForFunction(() => document.querySelector('.ktk-hero-motion-toggle').getBoundingClientRect().right <=
        document.getElementById('ktk-cta').getBoundingClientRect().left);
    await page.evaluate(() => scrollTo(0, 0));
    await page.waitForFunction(() => {
        const el = document.querySelector('.ktk-hero-motion-toggle');
        return el.parentElement.getBoundingClientRect().right - el.getBoundingClientRect().right === 6;
    });
    await toggle.press('Space');
    assert.ok(await button.locator('.ktk-motion-play').isVisible());
    assert.ok(await page.locator('video').evaluate(v=>v.paused));
    assert.ok(!requested.some(s=>s.includes('av1-')));
    assert.ok(requested.includes('/assets/crawl-first.webp'));
    assert.ok(!requested.includes('/assets/crawl-wide-first.webp'));
    await page.setViewportSize({width:1440,height:900});
    await page.waitForFunction(()=>document.querySelector('.ktk-hero-motion img')
        .currentSrc.endsWith('/crawl-wide-first.webp'));
    assert.ok(!requested.includes('/assets/crawl-1024.mp4'), 'Keep the manual pause while resizing.');
    await page.getByRole('button',{name:'Play background video'}).press('Space');
    await page.waitForFunction(()=>document.querySelector('video').videoWidth===1024 &&
        document.querySelector('video').currentTime>0, null, {timeout:10000});
    assert.ok(requested.includes('/assets/crawl-1024.mp4'));
    // The balanced poster can be taller than a 16:9 box. Keep the original
    // landscape stream at its native aspect and let cover crop the sides.
    assert.deepEqual(await page.locator('video').evaluate(v=>[v.videoWidth,v.videoHeight]),[1024,576]);
    assert.ok(await page.locator('video').evaluate(v=>Math.abs(v.clientWidth -
        v.closest('.ktk-hero-panels').clientWidth*.6)<1 && v.clientWidth/v.clientHeight>1.45));
    for (const [width,height] of [[1100,960],[1366,768],[1440,900],[1831,824],[1920,1080],[2560,1440]]) {
        await page.setViewportSize({width,height});
        const data = await page.locator('video').evaluate(v => {
            const panel = v.closest('.ktk-hero-panels').getBoundingClientRect();
            const frame = v.getBoundingClientRect();
            const first = v.parentElement.querySelector('picture img').getBoundingClientRect();
            const gap = r => Math.max(...['top','bottom','right'].map(k => Math.abs(panel[k]-r[k])));
            return {gap:Math.max(gap(frame),gap(first)), fit:getComputedStyle(v).objectFit};
        });
        assert.ok(data.gap < 1, 'Desktop video or first frame leaves a gap at '+width);
        assert.equal(data.fit,'cover');
    }
    await page.setViewportSize({width:390,height:844});
    await page.waitForFunction(()=>document.querySelector('video').videoWidth===432 &&
        document.querySelector('video').currentTime>0, null, {timeout:10000});
    await page.close();
    for (const mode of ['efficient','broken']) {
        const run = await fixture('2027-01-03','2027-01-04',false,mode);
        const supported = await run.page.evaluate(() => !!document.createElement('video')
            .canPlayType('video/mp4; codecs="av01.0.04M.08"'));
        await run.page.waitForFunction(()=>document.querySelector('video').currentTime>0,null,{timeout:10000});
        const fetched = new Set(run.requested.filter(s=>s.endsWith('.mp4')));
        const expected = new Set();
        if (supported) expected.add('/assets/crawl-av1-432.mp4');
        if (!supported || mode==='broken') expected.add('/assets/crawl-432.mp4');
        assert.deepEqual(fetched,expected);
        await run.page.close();
    }
    assert.deepEqual(errors,[]);
    console.log('Passed five Warsaw transitions, cached years, markup, motion and keyboard controls.');
} finally {
    await browser.close();
}
