<?php
if ( ! defined( 'ABSPATH' ) ) { exit; }

/** Reuse only the exact existing first-party Ads installation on this homepage. */
function ktk_homepage_effective_head_html( $head ) {
    $head = ktk_homepage_single_google_head( $head );
    $original = '<script id="ktk-google-ads-loader" class="_iub_cs_skip" async src="https://www.googletagmanager.com/gtag/js?id=AW-956184209"></script>';
    // Unknown/captured third-party snippets are outside this narrow replacement.
    if ( substr_count( $head, $original ) !== 1 ) { return $head; }
    return str_replace( $original, ktk_homepage_google_ads_loader_html(), $head );
}

/** The existing gateway-aware loader, shared without changing its queue or fallback. */
function ktk_homepage_google_ads_loader_html() {
    return <<<'HTML'
<script id="ktk-google-ads-loader" class="_iub_cs_skip">
(function (w, d) {
    var id = 'AW-956184209', loaded = false, gateway = null;
    function direct() {
        if (loaded || w.google_tag_manager && w.google_tag_manager[id]) return;
        // A failed gateway must not make Google's direct library suppress itself.
        // Clear only this page's failed first-party marker; retain other tag IDs.
        if (Array.isArray(w.google_tags_first_party)) w.google_tags_first_party = w.google_tags_first_party.filter(function (value) { return value !== id; });
        loaded = true;
        var script = d.createElement('script');
        script.id = 'ktk-google-ads-direct';
        script.className = '_iub_cs_skip';
        script.async = true;
        script.src = 'https://www.googletagmanager.com/gtag/js?id=' + id;
        d.head.appendChild(script);
    }
    if (Array.isArray(w.google_tags_first_party) && w.google_tags_first_party.indexOf(id) !== -1) {
        for (var i = 0; i < d.scripts.length; i++) {
            if (d.scripts[i].src === w.location.origin + '/9z78/') { gateway = d.scripts[i]; break; }
        }
    }
    if (!gateway) { direct(); return; }
    // Keep an independent fallback for an unavailable/failed gateway. Commands
    // stay in the same dataLayer queue; consent/configuration are not changed.
    gateway.addEventListener('error', direct, {once: true});
    // Same-origin timing can reveal an error that happened before this listener.
    // Older browsers without responseStatus retain the bounded timer below.
    try { var timings = w.performance && w.performance.getEntriesByName(gateway.src, 'resource'); if (timings && timings.some(function (entry) { return entry.initiatorType === 'script' && entry.responseEnd > 0 && typeof entry.responseStatus === 'number' && (entry.responseStatus === 0 || entry.responseStatus >= 400); })) { direct(); return; } } catch (error) { /* The bounded timer also covers unavailable timing details. */ }
    gateway.addEventListener('load', function () { if (!w.google_tag_manager || !w.google_tag_manager[id]) direct(); }, {once: true});
    // Give a slow mobile download time to finish before adding a second library.
    w.setTimeout(function () {
        if (!w.google_tag_manager || !w.google_tag_manager[id]) direct();
    }, 5000);
})(window, document);
</script>
HTML;
}

/** Owned public storefront only; all other pages retain their original producer. */
function ktk_homepage_storefront_google_head_html() {
    if ( ! class_exists( 'KTK_Storefront' ) || ! method_exists( 'KTK_Storefront', 'performance_assets_enabled' )
        || ! KTK_Storefront::performance_assets_enabled()
        || ! defined( 'KTK_SITE_GTM_ID' ) || KTK_SITE_GTM_ID !== 'GTM-PHXGRZ'
        || ! defined( 'KTK_HOMEPAGE_GOOGLE_ADS_ID' ) || KTK_HOMEPAGE_GOOGLE_ADS_ID !== 'AW-956184209' ) { return null; }
    $bridge = __DIR__ . '/google-direct.js';
    if ( ! is_file( $bridge ) || hash_file( 'sha256', $bridge ) !== '00d08d1ab91db406493eca06e8faed3f7bca249fbf8a2a0ca225f9db12c6b271' ) { return null; }
    $loader = str_replace( '<script id="ktk-google-ads-loader" class="_iub_cs_skip">', '<script id="ktk-google-ads-loader" class="_iub_cs_skip" nowprocket data-cfasync="false">', ktk_homepage_google_ads_loader_html() );
    return $loader
        . '<script id="ktk-google-ads-config" class="_iub_cs_skip" nowprocket data-cfasync="false">window.dataLayer=window.dataLayer||[];window.gtag=window.gtag||function(){window.dataLayer.push(arguments);};window.gtag(\'js\',new Date());window.gtag(\'config\',\'AW-956184209\');</script>'
        . '<script id="ktk-google-bridge" class="_iub_cs_skip" nowprocket data-cfasync="false">' . file_get_contents( $bridge ) . '</script>';
}

/** Staging pilot: the existing Google tag owns Ads/linking; retain the exact event mapping. */
function ktk_homepage_single_google_head( $head ) {
    if ( ! function_exists( 'home_url' ) || home_url( '/' ) !== 'https://krawlthroughkrakow.com/staging/' ) { return $head; }
    $original = <<<'HTML'
<script id="ktk-gtm-loader" class="_iub_cs_skip">(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!=='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','GTM-PHXGRZ');</script>
HTML;
    if ( substr_count( $head, $original ) !== 1 || substr_count( $head, 'id="ktk-gtm-loader"' ) !== 1 ) { return $head; }
    $bridge = file_get_contents( __DIR__ . '/google-direct.js' );
    if ( ! is_string( $bridge ) || $bridge === '' || stripos( $bridge, '</script' ) !== false ) { return $head; }
    return str_replace( $original, '<script id="ktk-google-bridge" class="_iub_cs_skip">' . $bridge . '</script>', $head );
}

// BEGIN early essential navigation
function ktk_homepage_early_menu_body( $body ) {
    // Match the existing WP Rocket cache buckets: tablets use desktop files.
    // Unknown/disabled cache integration keeps the original deferred path.
    if ( ! function_exists( 'get_option' ) ) { return $body; }
    $settings = get_option( 'wp_rocket_settings', array() );
    $detector_class = 'WP_Rocket\\Dependencies\\Detection\\MobileDetect';
    if ( ! is_array( $settings ) || empty( $settings['cache_mobile'] ) || empty( $settings['do_caching_mobile_files'] ) || ! class_exists( $detector_class ) ) { return $body; }
    try {
        $detector = new $detector_class();
        $tablets_mobile = function_exists( 'apply_filters' ) && (bool) apply_filters( 'rocket_cache_mobile_files_tablet', false );
        if ( $detector->isMobile() && ( $tablets_mobile || ! $detector->isTablet() ) ) { return $body; }
    } catch ( Throwable $error ) { return $body; }
    if ( substr_count( $body, '</header>' ) !== 1 || strpos( $body, 'id="ktk-early-menu"' ) !== false ) { return $body; }
    $script = <<<'KTK_EARLY_NAVIGATION'
<script id="ktk-early-menu" class="_iub_cs_skip">
(function () {
const closest = (target, selector) => target instanceof Element ? target.closest(selector) : null;
const compactMenu = matchMedia('(max-width: 1599px)');
const mobileNav = document.querySelector('#et_mobile_nav_menu .mobile_nav');
    const toggle = mobileNav?.querySelector('.mobile_menu_bar');
    const menu = mobileNav?.querySelector('#mobile_menu');
    if (toggle && menu && !window.__ktkHomepageMenuReady) {
      window.__ktkHomepageMenuReady = true;
      toggle.setAttribute('role', 'button');
      toggle.tabIndex = 0;
      toggle.setAttribute('aria-controls', menu.id);
      function setMobileOpen(open, restoreFocus = false) {
        mobileNav.classList.toggle('opened', open);
        mobileNav.classList.toggle('closed', !open);
        toggle.setAttribute('aria-expanded', String(open));
        toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
        menu.style.display = open ? 'block' : 'none';
        if (restoreFocus) toggle.focus({ preventScroll: true });
      }
      setMobileOpen(false);
      document.documentElement.classList.add('ktk-parity-menu-ready');
      toggle.addEventListener('click', () => setMobileOpen(toggle.getAttribute('aria-expanded') !== 'true'));
      toggle.addEventListener('keydown', event => {
        if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); toggle.click(); }
        if (event.key === 'ArrowDown') {
          event.preventDefault(); setMobileOpen(true); menu.querySelector('a[href]')?.focus();
        }
      });
      menu.addEventListener('click', event => { if (closest(event.target, 'a[href]')) setMobileOpen(false); });
      document.addEventListener('click', event => { if (!mobileNav.contains(event.target)) setMobileOpen(false); });
      document.addEventListener('keydown', event => {
        if (event.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
          event.preventDefault(); setMobileOpen(false, true);
        }
      });
      mobileNav.addEventListener('focusout', () => requestAnimationFrame(() => {
        if (!mobileNav.contains(document.activeElement)) setMobileOpen(false);
      }));
      compactMenu.addEventListener('change', () => setMobileOpen(false));
    }
})();
(function initializeOwnerNavigation(){
 function initialize(){
  if(window.__KTK_OWNER_NAVIGATION__)return;
  const header=document.querySelector('#main-header'),container=header?.querySelector(':scope > .container'),logo=header?.querySelector('#logo'),nav=header?.querySelector('#et-top-navigation'),top=nav?.querySelector('#top-menu'),menu=nav?.querySelector('#mobile_menu'),toggle=nav?.querySelector('.mobile_menu_bar');
  if(!header||!container||!logo||!nav||!top||!menu||!toggle)return;
  const items=[...top.children],overflow=[...menu.children];
  if(!items.length||items.length!==overflow.length||items.some((n,i)=>n.querySelector(':scope > a')?.textContent.trim()!==overflow[i].querySelector(':scope > a')?.textContent.trim()))return;
  window.__KTK_OWNER_NAVIGATION__=true;
  const mobile=matchMedia('(max-width: 980px)');let scheduled=false,previous=-1;
  const close=()=>{if(toggle.getAttribute('aria-expanded')==='true')toggle.click();};
  function update(){
   scheduled=false;
   // Phones always expose the complete overflow list. Repeated font/resize
   // notifications cannot change that partition and need no layout probe.
   if(mobile.matches&&previous===0)return;
   const active=document.activeElement,topIndex=items.findIndex(n=>n.contains(active)),menuIndex=overflow.findIndex(n=>n.contains(active));
   let count=0;
   if(!mobile.matches){
    for(const n of [...items,...overflow])n.hidden=false;
    // Only desktop fitting uses the original namespace/breakpoint height.
    delete nav.dataset.ktkProgressiveNav;
    nav.style.setProperty('--ktk-owner-header-height',container.getBoundingClientRect().height+'px');
    const rect=container.getBoundingClientRect(),logoRight=logo.getBoundingClientRect().right;
    nav.style.setProperty('--ktk-owner-logo-space',Math.ceil(logoRight-rect.left+24)+'px');
    nav.dataset.ktkProgressiveNav='true';nav.dataset.ktkNavOverflow='true';
    const style=getComputedStyle(nav),space=nav.clientWidth-parseFloat(style.paddingLeft)-parseFloat(style.paddingRight),gap=parseFloat(getComputedStyle(top).columnGap)||0,widths=items.map(n=>n.getBoundingClientRect().width);
    const full=widths.reduce((a,b)=>a+b,0)+gap*(items.length-1);
    if(full<=space)count=items.length;
    else{const allowance=space-44-16;let used=0;for(const width of widths){const next=used+(count?gap:0)+width;if(next>allowance)break;used=next;count++;}}
   }else nav.dataset.ktkProgressiveNav='true';
   items.forEach((n,i)=>n.hidden=i>=count);overflow.forEach((n,i)=>n.hidden=i<count);
   nav.dataset.ktkNavOverflow=String(count<items.length);nav.dataset.ktkVisibleLinks=String(count);
   toggle.setAttribute('aria-label',toggle.getAttribute('aria-expanded')==='true'?'Close menu':count?'More navigation options':'Open menu');
   if(previous!==count){
    close();
    if(topIndex>=count&&topIndex!==-1)toggle.focus({preventScroll:true});
    else if(menuIndex!==-1&&menuIndex<count)(items[menuIndex].querySelector('a[href]')||toggle).focus({preventScroll:true});
    else if(active===toggle&&count===items.length)items.at(-1).querySelector('a[href]')?.focus({preventScroll:true});
   }
   previous=count;
  }
  const schedule=()=>{if(!scheduled){scheduled=true;requestAnimationFrame(update);}};
  // The old ArrowDown handler selected the first item even when it was hidden.
  toggle.addEventListener('keydown',event=>{if(event.key!=='ArrowDown')return;event.preventDefault();event.stopImmediatePropagation();if(toggle.getAttribute('aria-expanded')!=='true')toggle.click();menu.querySelector(':scope > li:not([hidden]) a[href]')?.focus();},true);
  toggle.addEventListener('click',()=>{if(toggle.getAttribute('aria-expanded')!=='true')toggle.setAttribute('aria-label',Number(nav.dataset.ktkVisibleLinks)?'More navigation options':'Open menu');});
  addEventListener('resize',schedule);mobile.addEventListener('change',schedule);
  if(typeof ResizeObserver==='function'){const observer=new ResizeObserver(schedule);observer.observe(container);observer.observe(logo);}
  document.fonts?.ready.then(schedule);document.fonts?.addEventListener('loadingdone',schedule);
  update();
 }
 initialize();
})();
</script>
KTK_EARLY_NAVIGATION;
    return str_replace( '</header>', '</header>' . $script, $body );
}
// END early essential navigation
