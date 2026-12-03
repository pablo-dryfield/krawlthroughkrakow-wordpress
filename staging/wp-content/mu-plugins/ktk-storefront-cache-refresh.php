<?php
/**
 * Plugin Name: KTK signed product cache refresh
 * Description: Background-only, authenticated catalogue/product cache invalidation.
 * Version: 2026.12.03.1
 */
if ( ! defined( 'ABSPATH' ) ) { exit; }

final class KTK_Storefront_Cache_Refresh {
    const KEY_OPTION = 'ktk_storefront_cache_refresh_key_v1';
    const STATE_OPTION = 'ktk_storefront_cache_refresh_state_v1';
    const LOCK_OPTION = 'ktk_storefront_cache_refresh_lock_v1';
    const NATIVE_SHA256 = 'b54b11bff96756fc4e3bef0c61867c612ed00f5b26d17f42adf9a7652df78692';

    public static function environment() {
        $home = home_url( '/' );
        if ( site_url( '/' ) !== $home ) { return false; }
        if ( $home === 'https://krawlthroughkrakow.com/' ) { return 'production'; }
        if ( $home === 'https://krawlthroughkrakow.com/staging/' ) { return 'staging'; }
        return false;
    }

    public static function seal_key( $key ) {
        $environment = self::environment();
        if ( ! $environment || ! is_string( $key ) || strlen( $key ) < 32 || strlen( $key ) > 256 ) { throw new RuntimeException( 'Invalid cache key or site' ); }
        $iv = random_bytes( 12 );
        $value = openssl_encrypt( $key, 'aes-256-gcm', hash( 'sha256', wp_salt( 'auth' ) . '|ktk-cache-refresh|' . $environment, true ), OPENSSL_RAW_DATA, $iv, $tag, 'ktk-cache-refresh-v1:' . $environment );
        if ( $value === false ) { throw new RuntimeException( 'Unable to seal cache key' ); }
        return array( 'version' => 1, 'iv' => base64_encode( $iv ), 'tag' => base64_encode( $tag ), 'value' => base64_encode( $value ) );
    }

    private static function key() {
        $sealed = get_option( self::KEY_OPTION );
        $environment = self::environment();
        if ( ! $environment || ! is_array( $sealed ) || ( $sealed['version'] ?? null ) !== 1 ) { return false; }
        foreach ( array( 'iv', 'tag', 'value' ) as $field ) { if ( ! isset( $sealed[$field] ) || ! is_string( $sealed[$field] ) ) { return false; } }
        $iv = base64_decode( $sealed['iv'], true ); $tag = base64_decode( $sealed['tag'], true ); $value = base64_decode( $sealed['value'], true );
        if ( $iv === false || strlen( $iv ) !== 12 || $tag === false || strlen( $tag ) !== 16 || $value === false ) { return false; }
        $key = openssl_decrypt( $value, 'aes-256-gcm', hash( 'sha256', wp_salt( 'auth' ) . '|ktk-cache-refresh|' . $environment, true ), OPENSSL_RAW_DATA, $iv, $tag, 'ktk-cache-refresh-v1:' . $environment );
        return is_string( $key ) && strlen( $key ) >= 32 && strlen( $key ) <= 256 ? $key : false;
    }

    public static function authenticate( $request ) {
        if ( $request->get_method() !== 'POST' ) { return new WP_Error( 'ktk_cache_method', 'POST required.', array( 'status' => 405 ) ); }
        $body = $request->get_body();
        if ( ! is_string( $body ) || strlen( $body ) > 1048576 ) { return new WP_Error( 'ktk_cache_size', 'Bounded request required.', array( 'status' => 413 ) ); }
        $key = self::key();
        if ( $key === false ) { return new WP_Error( 'ktk_cache_unconfigured', 'Cache refresh is not configured.', array( 'status' => 503 ) ); }
        $timestamp = $request->get_header( 'x-ktk-cache-timestamp' ); $signature = $request->get_header( 'x-ktk-cache-signature' );
        if ( ! is_string( $timestamp ) || ! preg_match( '/^[0-9]{10}$/D', $timestamp ) || abs( time() - (int) $timestamp ) > 300 || ! is_string( $signature ) || ! preg_match( '/^[a-f0-9]{64}$/D', $signature ) || ! hash_equals( hash_hmac( 'sha256', $timestamp . '.' . $body, $key ), $signature ) ) {
            return new WP_Error( 'ktk_cache_auth', 'Invalid cache notification.', array( 'status' => 403 ) );
        }
        return true;
    }

    public static function canonical_json( $value ) {
        if ( is_array( $value ) ) {
            if ( array_is_list( $value ) ) { return '[' . implode( ',', array_map( array( __CLASS__, 'canonical_json' ), $value ) ) . ']'; }
            ksort( $value, SORT_STRING ); $parts = array();
            foreach ( $value as $key => $item ) { $parts[] = json_encode( (string) $key, JSON_THROW_ON_ERROR ) . ':' . self::canonical_json( $item ); }
            return '{' . implode( ',', $parts ) . '}';
        }
        return json_encode( $value, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR );
    }

    public static function validate( $data ) {
        if ( ! is_array( $data ) || ( $data['version'] ?? null ) !== 1 || ( $data['environment'] ?? null ) !== self::environment() || ! in_array( $data['action'] ?? null, array( 'refresh', 'ack', 'preview' ), true ) || ! is_string( $data['generation'] ?? null ) || ! preg_match( '/^[1-9][0-9]{0,15}$/D', $data['generation'] ) || ! is_string( $data['revision'] ?? null ) || ! preg_match( '/^[a-f0-9]{64}$/D', $data['revision'] ) ) { throw new RuntimeException( 'Invalid cache notification' ); }
        $fields = array( 'version', 'environment', 'action', 'generation', 'revision' );
        if ( $data['action'] !== 'ack' ) { $fields[] = 'products'; }
        $actual = array_keys( $data ); sort( $actual ); sort( $fields );
        if ( $actual !== $fields ) { throw new RuntimeException( 'Unexpected cache fields' ); }
        if ( $data['action'] === 'ack' ) { return $data; }
        if ( ! is_array( $data['products'] ) || ! array_is_list( $data['products'] ) || count( $data['products'] ) > 500 ) { throw new RuntimeException( 'Bounded products required' ); }
        $last_id = 0;
        foreach ( $data['products'] as $product ) {
            if ( ! is_array( $product ) || count( $product ) !== 3 || ! is_int( $product['id'] ?? null ) || $product['id'] <= $last_id || $product['id'] > 2147483647 || ! is_string( $product['slug'] ?? null ) || ! preg_match( '/^[a-z0-9][a-z0-9-]{0,180}-' . $product['id'] . '$/D', $product['slug'] ) || ! is_string( $product['digest'] ?? null ) || ! preg_match( '/^[a-f0-9]{64}$/D', $product['digest'] ) ) { throw new RuntimeException( 'Invalid product identity' ); }
            $last_id = $product['id'];
        }
        if ( ! hash_equals( hash( 'sha256', self::canonical_json( $data['products'] ) ), $data['revision'] ) ) { throw new RuntimeException( 'Snapshot digest differs' ); }
        return $data;
    }

    private static function generation_compare( $left, $right ) {
        return strlen( $left ) <=> strlen( $right ) ?: strcmp( $left, $right );
    }

    public static function paths( $old, $next, $pending = array() ) {
        $before = array(); $after = array();
        foreach ( $old as $product ) { $before[$product['id']] = $product; }
        foreach ( $next as $product ) { $after[$product['id']] = $product; }
        $prefix = self::environment() === 'staging' ? '/staging/store2/' : '/store2/';
        $paths = $pending;
        foreach ( array_unique( array_merge( array_keys( $before ), array_keys( $after ) ) ) as $id ) {
            if ( isset( $before[$id], $after[$id] ) && $before[$id]['slug'] === $after[$id]['slug'] && $before[$id]['digest'] === $after[$id]['digest'] ) { continue; }
            if ( isset( $before[$id] ) ) { $paths[] = $prefix . $before[$id]['slug'] . '/'; }
            if ( isset( $after[$id] ) ) { $paths[] = $prefix . $after[$id]['slug'] . '/'; }
        }
        $paths = array_values( array_unique( $paths ) ); sort( $paths );
        if ( count( $paths ) > 1000 ) { throw new RuntimeException( 'Cache plan too large' ); }
        foreach ( $paths as $path ) {
            if ( ! is_string( $path ) || ! str_starts_with( $path, $prefix ) || ! preg_match( '/^[a-z0-9][a-z0-9-]{0,180}-[1-9][0-9]*$/D', substr( $path, strlen( $prefix ), -1 ) ) || ! str_ends_with( $path, '/' ) ) { throw new RuntimeException( 'Unowned cache path' ); }
        }
        return $paths;
    }

    private static function acquire_lock() {
        $value = json_encode( array( 'token' => bin2hex( random_bytes( 16 ) ), 'expires' => time() + 90 ), JSON_THROW_ON_ERROR );
        if ( add_option( self::LOCK_OPTION, $value, '', false ) ) { return $value; }
        $old = get_option( self::LOCK_OPTION ); $decoded = is_string( $old ) ? json_decode( $old, true ) : null;
        if ( is_array( $decoded ) && ( $decoded['expires'] ?? PHP_INT_MAX ) < time() ) {
            self::release_lock( $old );
            if ( add_option( self::LOCK_OPTION, $value, '', false ) ) { return $value; }
        }
        return false;
    }

    private static function release_lock( $value ) {
        global $wpdb;
        $wpdb->query( $wpdb->prepare( "DELETE FROM {$wpdb->options} WHERE option_name=%s AND option_value=%s", self::LOCK_OPTION, $value ) );
        wp_cache_delete( self::LOCK_OPTION, 'options' );
    }

    private static function save_state( $state ) {
        update_option( self::STATE_OPTION, $state, false );
        wp_cache_delete( self::STATE_OPTION, 'options' );
        if ( get_option( self::STATE_OPTION ) !== $state ) { throw new RuntimeException( 'Cache state readback failed' ); }
    }

    /** Internal dependency seam for isolated tests; REST always uses native_refresh. */
    public static function process( $data, callable $native ) {
        $data = self::validate( $data );
        $lock = false;
        if ( $data['action'] !== 'preview' ) {
            $lock = self::acquire_lock();
            if ( $lock === false ) { return new WP_Error( 'ktk_cache_busy', 'A cache refresh is running.', array( 'status' => 429 ) ); }
        }
        try {
            wp_cache_delete( self::STATE_OPTION, 'options' );
            $state = get_option( self::STATE_OPTION, array() );
            if ( ! is_array( $state ) ) { throw new RuntimeException( 'Cache state is invalid' ); }
            $generation = (string) ( $state['generation'] ?? '0' );
            $compare = self::generation_compare( $data['generation'], $generation );
            if ( $compare < 0 || ( $compare === 0 && ( $state['revision'] ?? '' ) !== $data['revision'] ) ) { return new WP_Error( 'ktk_cache_stale', 'Cache generation is stale.', array( 'status' => 409 ) ); }
            if ( $data['action'] === 'ack' ) {
                if ( $compare !== 0 ) { return new WP_Error( 'ktk_cache_ack', 'Native refresh must complete first.', array( 'status' => 409 ) ); }
                $state['pending_paths'] = array(); $state['acknowledged'] = true;
                self::save_state( $state );
                return array( 'ok' => true, 'generation' => $data['generation'], 'revision' => $data['revision'], 'paths' => array() );
            }
            if ( $compare === 0 && $data['action'] !== 'preview' ) {
                return array( 'ok' => true, 'generation' => $generation, 'revision' => $state['revision'], 'paths' => $state['pending_paths'] ?? array(), 'duplicate' => true );
            }
            $paths = self::paths( $state['products'] ?? array(), $data['products'], $state['pending_paths'] ?? array() );
            $native( $paths, $data['action'] === 'preview' );
            if ( $data['action'] === 'preview' ) { return array( 'ok' => true, 'generation' => $data['generation'], 'revision' => $data['revision'], 'paths' => $paths, 'preview' => true ); }
            self::save_state( array( 'version' => 1, 'generation' => $data['generation'], 'revision' => $data['revision'], 'products' => $data['products'], 'pending_paths' => $paths, 'acknowledged' => false, 'updated_at' => gmdate( 'c' ) ) );
            return array( 'ok' => true, 'generation' => $data['generation'], 'revision' => $data['revision'], 'paths' => $paths );
        } finally { if ( $lock !== false ) { self::release_lock( $lock ); } }
    }

    private static function real_path( $path ) {
        $value = realpath( $path );
        return $value === false ? false : str_replace( '\\', '/', $value );
    }

    /** Internal, read-only filesystem planner; callers never supply roots over REST. */
    public static function cache_file_plan( $paths, $root, $directories ) {
        $environment = self::environment();
        if ( ! $environment || self::real_path( $root ) !== $root || is_link( $root ) ) { throw new RuntimeException( 'Native planner root boundary' ); }
        if ( ! is_array( $directories ) || count( $directories ) > 8 ) { throw new RuntimeException( 'Bounded native host directories required' ); }
        $paths = self::paths( array(), array(), $paths );
        $prefix = $environment === 'staging' ? '/staging/store2/' : '/store2/';
        $urls = array_map( static fn( $path ) => 'https://krawlthroughkrakow.com' . $path, $paths ); $entries = 0;
        foreach ( $directories as $directory ) {
            $real = self::real_path( $directory );
            if ( ! $real || ! str_starts_with( $real, $root . '/' ) || is_link( $directory ) ) { throw new RuntimeException( 'Native host boundary' ); }
            foreach ( $paths as $path ) {
                $target = rtrim( $real, '/' ) . $path;
                $parent = $real;
                foreach ( explode( '/', trim( $path, '/' ) ) as $segment ) {
                    $parent .= '/' . $segment;
                    if ( is_link( $parent ) ) { throw new RuntimeException( 'Native cache path symlink' ); }
                }
                if ( ! is_dir( $target ) ) { continue; }
                $actual = self::real_path( $target );
                if ( $actual !== rtrim( $target, '/' ) || ! str_starts_with( $actual, $real . '/' ) || is_link( $target ) ) { throw new RuntimeException( 'Native product boundary' ); }
                foreach ( new RecursiveIteratorIterator( new RecursiveDirectoryIterator( $actual, FilesystemIterator::SKIP_DOTS ), RecursiveIteratorIterator::SELF_FIRST ) as $entry ) {
                    if ( ++$entries > 50000 || $entry->isLink() || ! str_starts_with( self::real_path( $entry->getPathname() ), $actual . '/' ) ) { throw new RuntimeException( 'Bounded cache tree required' ); }
                }
            }
            $catalogue = rtrim( $real, '/' ) . rtrim( $prefix, '/' );
            $parent = $real;
            foreach ( explode( '/', trim( $prefix, '/' ) ) as $segment ) {
                $parent .= '/' . $segment;
                if ( is_link( $parent ) ) { throw new RuntimeException( 'Native catalogue parent symlink' ); }
            }
            if ( ! is_dir( $catalogue ) ) { continue; }
            if ( self::real_path( $catalogue ) !== $catalogue || is_link( $catalogue ) ) { throw new RuntimeException( 'Native catalogue boundary' ); }
            // Passing the catalogue directory would also delete every product.
            // Only its existing, precisely named index files are handed to Rocket.
            $count = 0;
            foreach ( new DirectoryIterator( $catalogue ) as $entry ) {
                if ( $entry->isDot() ) { continue; }
                if ( $entry->isLink() ) { throw new RuntimeException( 'Catalogue cache symlink' ); }
                if ( $entry->isFile() && preg_match( '/^index(?:-[a-zA-Z0-9_]+)*\.html(?:_gzip|\.gz|_br)?$/D', $entry->getFilename() ) ) {
                    if ( ++$count > 32 ) { throw new RuntimeException( 'Too many catalogue variants' ); }
                    $urls[] = 'https://krawlthroughkrakow.com' . $prefix . $entry->getFilename();
                }
            }
        }
        $urls = array_values( array_unique( $urls ) );
        return $urls;
    }

    public static function native_refresh( $paths, $preview = false ) {
        if ( function_exists( 'set_time_limit' ) ) { @set_time_limit( 25 ); }
        $environment = self::environment();
        if ( ! $environment || ! function_exists( 'rocket_clean_files' ) || ! function_exists( '_rocket_get_wp_rocket_cache_path' ) || ! function_exists( '_rocket_get_cache_dirs' ) ) { throw new RuntimeException( 'Native cache API unavailable' ); }
        // Validate every path before inspecting or mutating any cache entry.
        $paths = self::paths( array(), array(), $paths );
        $function = new ReflectionFunction( 'rocket_clean_files' ); $file = self::real_path( $function->getFileName() ); $plugin = self::real_path( WP_PLUGIN_DIR . '/wp-rocket' );
        if ( ! $file || ! $plugin || ! str_starts_with( $file, $plugin . '/' ) || $function->getNumberOfParameters() !== 3 ) { throw new RuntimeException( 'Unexpected native cache API' ); }
        $lines = file( $file ); $source = implode( '', array_slice( $lines, $function->getStartLine() - 1, $function->getEndLine() - $function->getStartLine() + 1 ) );
        if ( hash( 'sha256', $source ) !== self::NATIVE_SHA256 ) { throw new RuntimeException( 'Native cache API source changed; review its upgrade' ); }
        $root = self::real_path( _rocket_get_wp_rocket_cache_path() ); $site = self::real_path( ABSPATH );
        if ( ! $root || ! $site || $root !== self::real_path( ABSPATH . 'wp-content/cache/wp-rocket' ) || ! str_starts_with( $root, $site . '/' ) || is_link( $root ) ) { throw new RuntimeException( 'Native cache root boundary' ); }
        $host = apply_filters( 'rocket_url_no_dots', false ) ? 'krawlthroughkrakow_com' : 'krawlthroughkrakow.com';
        $urls = self::cache_file_plan( $paths, $root, _rocket_get_cache_dirs( $host, $root . '/' ) );
        if ( $preview ) { return $urls; }
        delete_transient( 'ktk_sf_' . md5( 'catalog' ) );
        foreach ( $paths as $path ) { delete_transient( 'ktk_sf_' . md5( 'product_' . basename( rtrim( $path, '/' ) ) ) ); }
        $level = ob_get_level(); ob_start();
        try { if ( $urls ) { rocket_clean_files( $urls, null, false ); } }
        finally { while ( ob_get_level() > $level ) { ob_end_clean(); } }
        return $urls;
    }

    public static function handle( $request ) {
        $auth = self::authenticate( $request );
        if ( is_wp_error( $auth ) ) { return $auth; }
        try {
            $data = json_decode( $request->get_body(), true, 32, JSON_THROW_ON_ERROR );
            $result = self::process( $data, array( __CLASS__, 'native_refresh' ) );
            if ( is_wp_error( $result ) ) { return $result; }
            $response = rest_ensure_response( $result );
            $response->header( 'Cache-Control', 'private, no-store' );
            $response->header( 'X-Robots-Tag', 'noindex, nofollow' );
            return $response;
        } catch ( Throwable $error ) {
            return new WP_Error( 'ktk_cache_refresh_failed', 'Cache refresh could not complete; no generation was acknowledged.', array( 'status' => 503 ) );
        }
    }
}

add_action( 'rest_api_init', static function () {
    register_rest_route( 'ktk-storefront-cache/v1', '/refresh', array( 'methods' => 'POST', 'permission_callback' => array( 'KTK_Storefront_Cache_Refresh', 'authenticate' ), 'callback' => array( 'KTK_Storefront_Cache_Refresh', 'handle' ) ) );
} );
