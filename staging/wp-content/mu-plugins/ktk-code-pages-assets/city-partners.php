<?php
/** The Next Round. Share the standard destination page's shell and typography. */
if (!defined('ABSPATH')) { exit; }
$shell = require __DIR__ . '/pages/otherbarcrawls.php';
$url = 'https://krawlthroughkrakow.com/city-partners/';
$title = 'City Partners | The Next Round | Krawl Through Krakow';
$description = 'Find your next pub crawl with The Next Round. Explore partner cities, meet the local crews and get 10% off with NEXTROUND at participating operators.';
return array(
    'key' => 'city-partners', 'kind' => 'page', 'route' => '/city-partners/',
    'title' => $title, 'description' => $description,
    'body_class' => preg_replace('/\bpage-id-\d+\s*/', '', $shell['body_class']),
    'shell_file' => $shell['shell_file'], 'css' => $shell['css'],
    'main_file' => 'content/city-partners.html', 'forms' => array(), 'ecwid' => array(),
    'metadata' => '<meta property="og:type" content="website">'
        . '<meta property="og:site_name" content="Krawl Through Krakow">'
        . '<meta property="og:title" content="' . $title . '">'
        . '<meta property="og:url" content="' . $url . '">'
        . '<meta property="og:description" content="' . $description . '">'
        . '<meta property="og:image" content="https://krawlthroughkrakow.com/wp-content/mu-plugins/ktk-homepage-assets/hero-1600.webp">'
        . '<meta name="twitter:card" content="summary_large_image">',
    'schema' => array(array('@context' => 'https://schema.org', '@type' => 'CollectionPage',
        'url' => $url, 'name' => $title, 'description' => $description, 'inLanguage' => 'en')),
    'production_seo' => array('source_url' => $url, 'canonical' => array($url), 'x_robots_tag' => null,
        'robots' => array(array('name' => 'robots', 'content' => 'max-image-preview:large'))),
);
