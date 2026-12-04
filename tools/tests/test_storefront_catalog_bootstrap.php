<?php
/** The initial seed is public display data; no HTTP, database or booking writes. */
require __DIR__ . '/storefront-public-stubs.php';
$checks = 0;
function seed_check($condition, $message) { $GLOBALS['checks']++; if (!$condition) throw new RuntimeException($message); }
$_SERVER['REQUEST_METHOD'] = 'GET'; $_SERVER['QUERY_STRING'] = '';
$data = array('kind' => 'catalog', 'products' => array(array('id' => 28, 'slug' => 'pub-crawl-28', 'name' => '</script><img src=x onerror=alert(1)>', 'price' => array('amount' => 120, 'currency' => 'PLN'))));
$before = array($GLOBALS['requests'], $GLOBALS['transients']);
$html = KTK_Storefront::catalog_bootstrap_html($data);
seed_check(substr_count($html, '<script') === 1 && substr_count($html, '</script>') === 1 && !str_contains($html, '<img'), 'Public strings cannot escape non-executable JSON');
seed_check(preg_match('~^<script id="ktk-storefront-catalog-bootstrap" type="application/json">(.*)</script>$~sD', $html, $match) === 1, 'One exact JSON element');
$decoded = json_decode($match[1], true, 512, JSON_THROW_ON_ERROR);
seed_check($decoded === array('version' => 1, 'baseUrl' => 'https://krawlthroughkrakow.com/staging/store2/', 'products' => $data['products']), 'Public identities, names and prices remain exact');
foreach (array('HEAD', 'POST', 'PUT', 'DELETE') as $method) { $_SERVER['REQUEST_METHOD'] = $method; seed_check(('HEAD' === $method) === ('' !== KTK_Storefront::catalog_bootstrap_html($data)), 'Only GET/HEAD'); }
$_SERVER['REQUEST_METHOD'] = 'GET';
foreach (array('cart', 'checkout', 'orders', 'pub-crawl-28', 'saved-carts') as $path) { $GLOBALS['query']['ktk_storefront_path'] = $path; seed_check('' === KTK_Storefront::catalog_bootstrap_html($data), 'No product or transactional seed'); }
$GLOBALS['query']['ktk_storefront_path'] = '';
foreach (array('https://krawlthroughkrakow.com/', 'https://other.test/staging/') as $home) { $GLOBALS['home'] = $GLOBALS['site'] = $home; seed_check('' === KTK_Storefront::catalog_bootstrap_html($data), 'No production or foreign seed'); }
$GLOBALS['home'] = $GLOBALS['site'] = 'https://krawlthroughkrakow.com/staging/';
$_SERVER['QUERY_STRING'] = 'shared=test'; seed_check('' === KTK_Storefront::catalog_bootstrap_html($data), 'Query behavior remains native'); $_SERVER['QUERY_STRING'] = '';
foreach (array(null, array('kind' => 'product', 'products' => $data['products']), array('kind' => 'catalog', 'products' => array()), array('kind' => 'catalog', 'products' => array_fill(0, 201, $data['products'][0]))) as $invalid) seed_check('' === KTK_Storefront::catalog_bootstrap_html($invalid), 'Unknown/oversized input excluded');
$invalid_utf8 = $data; $invalid_utf8['products'][0]['name'] = "\xC3\x28"; seed_check('' === KTK_Storefront::catalog_bootstrap_html($invalid_utf8), 'Encoding failure keeps native fetch');
seed_check($before === array($GLOBALS['requests'], $GLOBALS['transients']), 'No additional request, transient or state mutation');
echo "Catalogue bootstrap boundaries: $checks/$checks passed\n";
