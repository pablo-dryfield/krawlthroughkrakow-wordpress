import {readFile,writeFile} from 'node:fs/promises';
import {initializeOwnerNavigation} from './global-owner-review.mjs';

// Reuse the exact existing navigation controls before the hero can first paint.
// The deferred runtime remains the fallback if this early block is unavailable.
export async function buildHomepageEarlyMenu(assets){
 const js=await readFile(new URL('parity.js',assets),'utf8'),file=new URL('tag-loading.php',assets);
 const first="    const mobileNav = document.querySelector('#et_mobile_nav_menu .mobile_nav');",last="    document.querySelectorAll('#top-menu li').forEach(item => {";
 if(js.split(first).length!==2||js.split(last).length!==2||js.indexOf(last)<js.indexOf(first))throw Error('Exact mobile navigation boundaries required');
 const block=js.slice(js.indexOf(first),js.indexOf(last)).trim();
 if(!block.includes('!window.__ktkHomepageMenuReady')||!block.includes('window.__ktkHomepageMenuReady = true;')||!block.includes('compactMenu.addEventListener'))throw Error('Idempotent complete navigation controls required');
 const ready="if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',initialize,{once:true});else initialize();";
 const progressive=initializeOwnerNavigation.toString();
 if(progressive.split(ready).length!==2)throw Error('Exact progressive navigation startup required');
 const script="<script id=\"ktk-early-menu\" class=\"_iub_cs_skip\">\n(function () {\nconst closest = (target, selector) => target instanceof Element ? target.closest(selector) : null;\nconst compactMenu = matchMedia('(max-width: 1599px)');\n"+block+"\n})();\n("+progressive.replace(ready,'initialize();')+")();\n</script>";
 const start='// BEGIN early essential navigation',end='// END early essential navigation';
 let source=await readFile(file,'utf8');
 if(source.includes(start)||source.includes(end)){
  if(source.split(start).length!==2||source.split(end).length!==2||source.slice(source.indexOf(end)+end.length).trim())throw Error('Exact early menu generation boundary required');
  source=source.slice(0,source.indexOf(start)).trimEnd()+'\n';
 }
 const mobileGuard=String.raw`    // Match the existing WP Rocket cache buckets: tablets use desktop files.
    // Unknown/disabled cache integration keeps the original deferred path.
    if ( ! function_exists( 'get_option' ) ) { return $body; }
    $settings = get_option( 'wp_rocket_settings', array() );
    $detector_class = 'WP_Rocket\\Dependencies\\Detection\\MobileDetect';
    if ( ! is_array( $settings ) || empty( $settings['cache_mobile'] ) || empty( $settings['do_caching_mobile_files'] ) || ! class_exists( $detector_class ) ) { return $body; }
    try {
        $detector = new $detector_class();
        $tablets_mobile = function_exists( 'apply_filters' ) && (bool) apply_filters( 'rocket_cache_mobile_files_tablet', false );
        if ( $detector->isMobile() && ( $tablets_mobile || ! $detector->isTablet() ) ) { return $body; }
    } catch ( Throwable $error ) { return $body; }`;
 const helper=`${start}\nfunction ktk_homepage_early_menu_body( $body ) {\n${mobileGuard}\n    if ( substr_count( $body, '</header>' ) !== 1 || strpos( $body, 'id="ktk-early-menu"' ) !== false ) { return $body; }\n    $script = <<<'KTK_EARLY_NAVIGATION'\n${script}\nKTK_EARLY_NAVIGATION;\n    return str_replace( '</header>', '</header>' . $script, $body );\n}\n${end}\n`;
 await writeFile(file,source+'\n'+helper);
}
