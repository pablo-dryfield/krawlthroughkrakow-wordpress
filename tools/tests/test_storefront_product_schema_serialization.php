<?php
/** Actual HTML/JSON round-trip regression; no network, server or storage. */
require __DIR__ . '/storefront-public-stubs.php';
function wp_json_encode( $value, $flags = 0 ) { return json_encode( $value, $flags ); }
$method = new ReflectionMethod( 'KTK_Storefront', 'product_schema_json' );
$checks = 0;
function schema_check( $value, $label ) { $GLOBALS['checks']++; if ( ! $value ) { throw new RuntimeException( $label ); } }
$schema = array( '@context' => 'https://schema.org', '@type' => 'Product', 'name' => "Krak\u{00f3}w \u{1f389}", 'description' => "Krak\u{00f3}w & <party> </script> \u{65e5}\u{672c}", 'offers' => array( 'price' => '120.00', 'priceCurrency' => 'PLN' ) );
$metadata = array( 'canonical' => 'https://krawlthroughkrakow.com/staging/store2/pub-crawl-28/', 'product' => array( 'id' => 28 ) );
$flags = JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_HEX_TAG | JSON_HEX_AMP;
$_SERVER['REQUEST_METHOD'] = 'GET';
$before = array( $GLOBALS['requests'], $GLOBALS['transients'] );
$json = $method->invoke( null, $schema, $metadata );
schema_check( json_decode( $json, true, 512, JSON_THROW_ON_ERROR ) === $schema, 'JSON preserves every value and type' );
schema_check( ! preg_match( '/[^\x00-\x7f]/', $json ), 'Unicode uses ASCII escapes on the exact staging product' );
schema_check( ! str_contains( $json, '</script' ) && ! str_contains( $json, '<party>' ), 'Script terminators and HTML remain escaped' );
function html_round_trip( $json ) {
    $doc = new DOMDocument();
    @$doc->loadHTML( '<!doctype html><html><head><meta charset="utf-8"><script type="application/ld+json">' . $json . '</script></head><body></body></html>' );
    $wire = $doc->saveHTML();
    preg_match( '~<script[^>]*>(.*?)</script>~s', $wire, $match );
    return json_decode( $match[1], true, 512, JSON_THROW_ON_ERROR );
}
schema_check( html_round_trip( $json ) === $schema, 'Actual DOM serialization preserves JSON accents, emoji, HTML safety and offers' );
schema_check( html_round_trip( wp_json_encode( $schema, $flags ) ) !== $schema, 'The same HTML serialization reproduces the original Unicode corruption' );
$_SERVER['REQUEST_METHOD'] = 'HEAD';
schema_check( $method->invoke( null, $schema, $metadata ) === $json, 'HEAD uses the same public serialization' );
$_SERVER['REQUEST_METHOD'] = 'POST';
schema_check( $method->invoke( null, $schema, $metadata ) === wp_json_encode( $schema, $flags ), 'Write contexts retain existing output' );
$_SERVER['REQUEST_METHOD'] = 'GET';
foreach ( array( 'https://krawlthroughkrakow.com/', 'https://other.example/staging/' ) as $url ) {
    $GLOBALS['home'] = $GLOBALS['site'] = $url;
    schema_check( $method->invoke( null, $schema, $metadata ) === wp_json_encode( $schema, $flags ), 'Production and foreign identities retain exact existing JSON bytes' );
}
$GLOBALS['home'] = $GLOBALS['site'] = 'https://krawlthroughkrakow.com/staging/';
foreach ( array( array( 'canonical' => 'https://krawlthroughkrakow.com/staging/store2/nye-pub-crawl-32/', 'product' => array( 'id' => 32 ) ), array( 'canonical' => $metadata['canonical'], 'product' => array( 'id' => '28' ) ), array( 'canonical' => $metadata['canonical'] . '?book=1', 'product' => array( 'id' => 28 ) ), array() ) as $other ) {
    schema_check( $method->invoke( null, $schema, $other ) === wp_json_encode( $schema, $flags ), 'Other or unknown metadata retains exact existing output' );
}
schema_check( $before === array( $GLOBALS['requests'], $GLOBALS['transients'] ), 'Serialization never requests or stores data' );
echo 'Product schema serialization: ' . $checks . '/' . $checks . " passed\n";
