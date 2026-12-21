<?php

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

// Cached HTML retains only a stable key. The current public group and product list are read in the browser.
function ktk_storefront_product_group( $key ) {
	$handle = 'ktk-product-group';
	$base   = KTK_STOREFRONT_URL . 'includes/';
	if ( ! wp_script_is( $handle, 'enqueued' ) ) {
		wp_enqueue_style( $handle, $base . 'product-group.css', array(), substr( hash_file( 'sha256', __DIR__ . '/product-group.css' ), 0, 12 ) );
		wp_enqueue_script( $handle, $base . 'product-group.js', array(), substr( hash_file( 'sha256', __DIR__ . '/product-group.js' ), 0, 12 ), array( 'strategy' => 'defer', 'in_footer' => true ) );
		add_filter( 'rocket_delay_js_exclusions', static function ( $excluded ) {
			$excluded[] = 'ktk-storefront/includes/product-group.js';
			return $excluded;
		} );
	}
	return sprintf(
		'<section hidden class="ktk-product-group" data-ktk-product-group="%s" data-groups-url="%s" data-products-url="%s" data-store-url="%s" data-images-url="%s"></section>',
		esc_attr( $key ),
		esc_url( rest_url( KTK_Storefront::REST_NAMESPACE . '/product-groups' ) ),
		esc_url( rest_url( KTK_Storefront::REST_NAMESPACE . '/products' ) ),
		esc_url( home_url( '/store2/' ) ),
		esc_url( $base . 'catalog-image-sizes.json?v=' . substr( hash_file( 'sha256', __DIR__ . '/catalog-image-sizes.json' ), 0, 12 ) )
	);
}
