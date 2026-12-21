<?php
// php tools/tests/test_storefront_proxy.php — no WordPress/network/payment operations.
define( 'ABSPATH', __DIR__ );
class WP_Error {
    public function __construct( public $code, public $message, public $data ) {}
}
class WP_REST_Request {
    public function __construct( private array $body ) {}
    public function get_json_params() { return $this->body; }
    public function get_query_params() { return $this->body; }
    public function get_param( $key ) { return $this->get_url_params()[ $key ] ?? $this->body[ $key ] ?? null; }
    public function get_url_params() { return array( 'public_id' => '22222222-4444-4444-8444-222222222222' ); }
}
function apply_filters( $name, $value ) { return $value; }
function untrailingslashit( $value ) { return rtrim( $value, '/' ); }
function wp_json_encode( $value ) { return json_encode( $value ); }
function wp_remote_request( $url, $args ) { $GLOBALS['sentUrl'] = $url; $GLOBALS['sent'] = $args; return $GLOBALS['response']; }
function is_wp_error( $value ) { return $value instanceof WP_Error; }
function wp_remote_retrieve_response_code( $response ) { return $response['status']; }
function wp_remote_retrieve_body( $response ) { return json_encode( $response['body'] ); }
function sanitize_text_field( $value ) { return strip_tags( $value ); }
function rest_ensure_response( $value ) { return $value; }
require dirname( __DIR__, 2 ) . '/staging/wp-content/plugins/ktk-storefront/includes/class-ktk-storefront.php';
$checks = 0;
function check( $ok, $message ) { if ( ! $ok ) throw new RuntimeException( $message ); ++$GLOBALS['checks']; }
$body = array( 'cartVersionProtocol' => 1, 'cartVersion' => str_repeat( 'a', 64 ), 'items' => array() );
$request = new WP_REST_Request( $body );
$message = 'This cart changed on another device. Review your selections before continuing.';
$GLOBALS['response'] = array( 'status' => 409, 'body' => array( 'error' => array( 'message' => $message, 'reference' => 'fixture' ) ) );
$result = KTK_Storefront::proxy_cart_quote( $request );
check( $result instanceof WP_Error, 'Conflict stays an error' );
check( $result->message === $message, 'Nested review-required error reaches the browser' );
check( $result->data['status'] === 409, 'Conflict status is preserved' );
check( json_decode( $GLOBALS['sent']['body'], true ) === $body, 'Revision protocol and value are forwarded unchanged' );
$GLOBALS['response'] = array( 'status' => 409, 'body' => array( 'error' => array( 'message' => '<b>Payment is being confirmed.</b>' ) ) );
check( KTK_Storefront::proxy_cart_quote( $request )->message === 'Payment is being confirmed.', 'Payment error text is sanitized' );
$GLOBALS['response'] = array( 'status' => 400, 'body' => array( 'message' => 'Legacy error' ) );
check( KTK_Storefront::proxy_cart_quote( $request )->message === 'Legacy error', 'Top-level errors remain compatible' );
$GLOBALS['response'] = array( 'status' => 400, 'body' => array( 'message' => array( 'invalid' ), 'error' => array( 'message' => array( 'invalid' ) ) ) );
check( KTK_Storefront::proxy_cart_quote( $request )->message === 'Unable to load the experience catalog.', 'Non-string errors use a safe fallback' );
$GLOBALS['response'] = array( 'status' => 200, 'body' => array( 'ongoingCart' => array( 'cartVersion' => str_repeat( 'b', 64 ) ) ) );
check( KTK_Storefront::proxy_cart_quote( $request ) === $GLOBALS['response']['body'], 'Success revision is returned unchanged' );
$GLOBALS['response'] = array( 'status' => 200, 'body' => array( 'ok' => true ) );
$withdraw = array( 'confirmationToken' => str_repeat( 'b', 43 ), 'choiceId' => '44444444-7777-4444-8444-777777777777', 'action' => 'withdraw' );
$opt = array_merge( $withdraw, array( 'action' => 'request', 'version' => 'ktk-confirmation-picks-v1', 'decidedAt' => 1797999100000, 'source' => 'custom-email' ) );
foreach ( array( $opt, $withdraw ) as $choice ) {
    check( KTK_Storefront::proxy_confirmation_activities( new WP_REST_Request( $choice ) ) === array( 'ok' => true ), 'Explicit order choice can be forwarded' );
    check( str_ends_with( $GLOBALS['sentUrl'], '/orders/22222222-4444-4444-8444-222222222222/confirmation-activities' ), 'Order-only path with no contact, confirmation credentials or choice parameters' );
    check( 'POST' === $GLOBALS['sent']['method'] && json_decode( $GLOBALS['sent']['body'], true ) === $choice, 'Uncached, exact POST body' );
}
foreach ( array( array( 'marketing' => true ), $opt + array( 'email' => 'test@example.invalid' ), $withdraw + array( 'metadata' => array() ) ) as $invalid ) {
    $GLOBALS['sent'] = null;
    check( KTK_Storefront::proxy_confirmation_activities( new WP_REST_Request( $invalid ) ) instanceof WP_Error && ! $GLOBALS['sent'], 'Decline unrelated or extra data before calling the backend' );
}
$token = '99999999-1111-4111-8111-999999999999';
$campaign = array( 'utm_source' => 'omnilodge', 'utm_medium' => 'email', 'utm_campaign' => 'NYE & party', 'utm_content' => 'first_recovery_email' );
foreach ( array( $token, $token . '.' . str_repeat( 'c', 64 ) ) as $rt ) {
    if ( $rt !== $token ) $campaign['utm_content'] = 'personal_discount_followup';
    $valid = array( 'rt' => $rt ) + $campaign;
    KTK_Storefront::proxy_ongoing_cart( new WP_REST_Request( $valid + array( 'email' => 'private', 'gclid' => 'unrelated', 'utm_term' => 'private' ) ) );
    parse_str( parse_url( $GLOBALS['sentUrl'], PHP_URL_QUERY ), $forwarded );
    check( $valid === $forwarded, 'Forward the exact token and four email tags only' );
    check( 'GET' === $GLOBALS['sent']['method'], 'A recovery read never initiates a payment' );
}
foreach ( array( $token . '.short', array( $token ), $token . "\n", null ) as $rt ) {
    KTK_Storefront::proxy_ongoing_cart( new WP_REST_Request( array( 'rt' => $rt ) + $campaign ) );
    check( null === parse_url( $GLOBALS['sentUrl'], PHP_URL_QUERY ), 'No campaign without a syntactically valid token' );
}
KTK_Storefront::proxy_ongoing_cart( new WP_REST_Request( array( 'rt' => $token, 'utm_source' => array( 'bad' ), 'utm_medium' => "bad\n", 'utm_content' => str_repeat( 'x', 1025 ) ) ) );
check( 'rt=' . $token === parse_url( $GLOBALS['sentUrl'], PHP_URL_QUERY ), 'Discard malformed campaign parameters' );
echo json_encode( array( 'checks' => $checks, 'passed' => $checks ) ) . PHP_EOL;
