<?php
/** Staging-only activation. Load this file last during the bounded release. */
if (!defined('ABSPATH')) { exit; }
if (!defined('KTK_FIRST_PARTY_CONSENT') && function_exists('home_url') && function_exists('site_url')
    && home_url('/') === 'https://krawlthroughkrakow.com/staging/'
    && site_url('/') === 'https://krawlthroughkrakow.com/staging/'
    && ($_SERVER['HTTP_HOST'] ?? '') === 'krawlthroughkrakow.com') {
    define('KTK_FIRST_PARTY_CONSENT', true);
}
