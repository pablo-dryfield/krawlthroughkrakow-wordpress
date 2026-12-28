<?php
if ( ! defined( 'ABSPATH' ) ) { exit; }

// The two responsive background edits are independent of the full highlight player.
// Keep src absent until the page is ready and the visitor can see this panel.
function ktk_homepage_hero_motion() {
    ob_start(); ?>
    <div class="ktk-hero-motion">
        <picture aria-hidden="true">
            <source media="(min-width: 1100px)" srcset="<?php echo esc_url( ktk_homepage_asset( 'crawl-wide-first.webp' ) ); ?>" width="1024" height="576" />
            <img src="<?php echo esc_url( ktk_homepage_asset( 'crawl-first.webp' ) ); ?>" alt="" width="432" height="768" fetchpriority="high">
        </picture>
        <video muted playsinline loop preload="none" width="432" height="768" aria-hidden="true" tabindex="-1"
            data-av1-small="<?php echo esc_url( ktk_homepage_asset( 'crawl-av1-432.mp4' ) ); ?>"
            data-av1-large="<?php echo esc_url( ktk_homepage_asset( 'crawl-av1-1024.mp4' ) ); ?>"
            data-small="<?php echo esc_url( ktk_homepage_asset( 'crawl-432.mp4' ) ); ?>"
            data-large="<?php echo esc_url( ktk_homepage_asset( 'crawl-1024.mp4' ) ); ?>"></video>
        <button type="button" class="ktk-hero-motion-toggle" hidden aria-label="Play background video">
            <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                <path class="ktk-motion-play" d="M5 2.5 17 10 5 17.5Z"/>
                <path class="ktk-motion-pause" d="M4 3H8V17H4ZM12 3H16V17H12Z"/>
            </svg>
        </button>
    </div>
    <?php return ob_get_clean();
}

// Cached pages and open tabs can cross a season boundary without navigation.
// Inert templates never request posters, videos or event artwork. The year in
// the information-only NYE fallback must never unlock an unreviewed sale.
function ktk_homepage_hero_runtime( $timestamp = null ) {
    $timestamp = $timestamp ?? time();
    $calendar = ktk_homepage_hero_calendar( $timestamp );
    $year = $calendar['year'];
    $facts = ktk_homepage_hero_offer_facts();
    ob_start();
    // Keep comparisons local to this staging URL. No preference cookie or client script.
    if ( ktk_homepage_is_staging() && '/staging/' === parse_url( home_url( '/' ), PHP_URL_PATH ) ) {
        $selection = $calendar['preview'] ? $calendar['campaign'] : 'auto';
        ?>
        <nav aria-label="Staging homepage preview" style="background:#151315;color:white;padding:16px 12px 30px;text-align:center;font:700 14px/1.5 Montserrat,sans-serif">
            <div>Staging preview</div>
            <?php foreach ( array( 'auto' => 'Automatic', 'regular' => 'Regular', 'halloween' => 'Halloween', 'nye' => 'NYE' ) as $id => $label ) :
                $url = home_url( '/' ) . ( 'auto' === $id ? '' : '?ktk_hero=' . $id );
                ?>
                <a rel="nofollow" href="<?php echo esc_url( $url ); ?>"<?php if ( $selection === $id ) { echo ' aria-current="page"'; } ?>
                   style="display:inline-block;padding:12px 8px;color:<?php echo $selection === $id ? '#ff69ac' : '#fff'; ?>;text-decoration:underline"><?php echo esc_html( $label ); ?></a>
            <?php endforeach; ?>
        </nav>
        <?php
    }
    if ( ! $calendar['preview'] ) {
        if ( 'regular' !== $calendar['campaign'] ) {
            echo '<template id="ktk-season-regular">' . ktk_homepage_hero_motion() . '</template>';
        }
        echo '<template id="ktk-season-halloween">' . ktk_homepage_hero_event_panel( 'halloween', $year, $timestamp ) . '</template>';
        echo '<template id="ktk-season-nye">' . ktk_homepage_hero_event_panel( 'nye', $year, (int) $facts['midnightTimestamp'] ) . '</template>';
        if ( 'nye' !== $calendar['campaign'] && (string) $year === $facts['nyeYear'] && ! ktk_homepage_nye_promotion_expired( $timestamp ) ) {
            echo '<template id="ktk-season-nye-confirmed">' . ktk_homepage_hero_event_panel( 'nye', $year, $timestamp ) . '</template>';
        }
    }
    ?>
    <script defer src="<?php echo esc_url( ktk_homepage_asset( 'hero-motion.js' ) ); ?>"></script>
    <?php return ob_get_clean();
}
