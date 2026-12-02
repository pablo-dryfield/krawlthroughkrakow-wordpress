<?php
require __DIR__ . '/storefront-public-stubs.php';
$checks = 0;
function verify_retirement( $test, $message ) { if ( ! $test ) { throw new RuntimeException( $message ); } ++$GLOBALS['checks']; }
$_SERVER['HTTP_HOST'] = 'krawlthroughkrakow.com';
$base = 'https://krawlthroughkrakow.com/staging/store2/';
$map = json_decode( file_get_contents( dirname(__DIR__,2) . '/staging/wp-content/plugins/ktk-storefront/includes/legacy-product-map.json' ), true );
foreach ( $map as $id => $slug ) {
    foreach ( array( '/Product-p' . $id, '/Product/p/' . $id . '/' ) as $path ) {
        foreach ( array( 'GET', 'HEAD' ) as $method ) {
            verify_retirement( KTK_Storefront::retired_staging_store_destination( '/staging/store' . $path . '?utm_source=old&gclid=a%2Bb', $method ) === $base . $slug . '/?utm_source=old&gclid=a%2Bb#book', 'Legacy ID and attribution: ' . $id );
        }
    }
}
verify_retirement( KTK_Storefront::retired_staging_store_destination( '/staging/store/' ) === $base, 'Catalog handoff leaves browser fragment inheritance possible' );
verify_retirement( KTK_Storefront::retired_staging_store_destination( '/staging/store/Unknown-p999999999' ) === $base, 'Unknown ID has safe catalog fallback' );
foreach ( array( '/store/', '/staging/store2/', '/staging/storehouse/', '//evil.example/staging/store/', '/staging/store/\evil', "/staging/store/?x=\r\nLocation:evil", 'https://evil.example/staging/store/' ) as $uri ) {
    verify_retirement( KTK_Storefront::retired_staging_store_destination( $uri ) === null, 'Unowned/unsafe URI rejected' );
}
foreach ( array( 'POST', 'PUT', 'DELETE' ) as $method ) verify_retirement( KTK_Storefront::retired_staging_store_destination( '/staging/store/', $method ) === null, 'Never forwards an old submission' );
foreach ( array( 'home', 'site' ) as $key ) { $old=$GLOBALS[$key]; $GLOBALS[$key]='https://krawlthroughkrakow.com/'; verify_retirement( KTK_Storefront::retired_staging_store_destination('/staging/store/')===null,'Production identity fails closed'); $GLOBALS[$key]=$old; }
$_SERVER['HTTP_HOST']='www.krawlthroughkrakow.com'; verify_retirement(KTK_Storefront::retired_staging_store_destination('/staging/store/')===null,'Exact staging host required');
echo json_encode( array( 'passed'=>$checks, 'checks'=>$checks, 'realOrders'=>0, 'networkRequests'=>0 ) ) . PHP_EOL;
