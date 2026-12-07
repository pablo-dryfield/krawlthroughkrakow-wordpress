<?php
/** Offline tag stand-in only; actual captured WordPress core is verified separately. */
if ( ! class_exists( 'WP_HTML_Tag_Processor' ) ) {
    class WP_HTML_Tag_Processor {
        private $document;
        private $node;
        private $next_index = 0;
        function __construct( $html ) {
            $this->document = new DOMDocument();
            @$this->document->loadHTML( '<!doctype html><html><head></head><body>' . $html . '</body></html>' );
        }
        function get_token_type() { return $this->node ? '#tag' : null; }
        function next_tag( $name ) {
            $this->node = $this->document->getElementsByTagName( strtolower( $name ) )->item( $this->next_index++ );
            return null !== $this->node;
        }
        function get_attribute( $name ) { return $this->node && $this->node->hasAttribute( $name ) ? $this->node->getAttribute( $name ) : null; }
        function set_attribute( $name, $value ) { $this->node->setAttribute( $name, $value ); }
        function get_updated_html() { $html = ''; foreach ( $this->document->getElementsByTagName( 'body' )->item( 0 )->childNodes as $node ) { $html .= $this->document->saveHTML( $node ); } return $html; }
    }
}
