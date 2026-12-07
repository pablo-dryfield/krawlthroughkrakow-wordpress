<?php
if ( ! defined( 'ABSPATH' ) ) {
	exit;
}
?><!doctype html>
<html <?php language_attributes(); ?>>
<head>
	<meta charset="<?php bloginfo( 'charset' ); ?>">
	<meta name="viewport" content="width=device-width, initial-scale=1">
	<?php ob_start(); wp_head(); $ktk_storefront_head = ob_get_clean(); echo method_exists( 'KTK_Storefront', 'performance_head_html' ) ? KTK_Storefront::performance_head_html( $ktk_storefront_head ) : $ktk_storefront_head; ?>
</head>
<body <?php body_class(); ?>>
	<?php wp_body_open(); ?>
	<div id="main-content" class="ktk-storefront-main">
		<?php $public_content = KTK_Storefront::public_html_data(); ?>
		<?php $catalog_hydration = method_exists( 'KTK_Storefront', 'catalog_hydration_html' ) ? KTK_Storefront::catalog_hydration_html( $public_content ) : null;  $product_hydration = method_exists( 'KTK_Storefront', 'product_hydration_html' ) ? KTK_Storefront::product_hydration_html( $public_content ) : null; ?>
		<?php if ( is_string( $catalog_hydration ) ) { ?>
		<?php echo '<div id="ktk-storefront-root" data-ktk-catalog-hydration="1">' . $catalog_hydration . '</div>'; ?>
		<noscript><style>#ktk-storefront-root[data-ktk-catalog-hydration] .ktk-cart-link{display:none!important}</style></noscript>
		<?php } elseif ( is_array( $product_hydration ) && is_string( $product_hydration['html'] ?? null ) && is_string( $product_hydration['bootstrap'] ?? null ) ) { ?>
		<?php echo '<div id="ktk-storefront-root" data-ktk-product-hydration="1">' . $product_hydration['html'] . '</div>' . $product_hydration['bootstrap']; ?>
		<noscript><style>#ktk-storefront-root[data-ktk-product-hydration] .ktk-cart-link,#ktk-storefront-root[data-ktk-product-hydration] .ktk-gallery__thumbs,#ktk-storefront-root[data-ktk-product-hydration] .ktk-gallery__stage>span{display:none!important}</style></noscript>
		<?php } else { ?>
		<?php if ( $public_content ) { echo KTK_Storefront_Public_Content::render( $public_content ); } ?>
		<div id="ktk-storefront-root"<?php if ( $public_content ) { echo ' hidden'; } ?>>
			<noscript>
				<div class="ktk-storefront-noscript">
					JavaScript is required to browse these Krakow experiences.
				</div>
			</noscript>
		</div>
		<?php } ?>
		<?php if ( method_exists( 'KTK_Storefront', 'catalog_bootstrap_html' ) ) { echo KTK_Storefront::catalog_bootstrap_html( $public_content ); } ?>
	</div>
	<?php wp_footer(); ?>
</body>
</html>
