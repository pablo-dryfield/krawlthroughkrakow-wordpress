<?php
/** Offline tag stand-in only; actual captured WordPress core is verified separately. */
if ( ! class_exists( 'WP_HTML_Tag_Processor' ) ) {
    class WP_HTML_Tag_Processor {
        private $document;
        private $node;
        function __construct( $html ) {
            $this->document = new DOMDocument();
            @$this->document->loadHTML( $html, LIBXML_HTML_NOIMPLIED | LIBXML_HTML_NODEFDTD );
        }
        function get_token_type() { return $this->node ? '#tag' : null; }
        function next_tag( $name ) {
            $this->node = $this->document->getElementsByTagName( strtolower( $name ) )->item( 0 );
            return null !== $this->node;
        }
        function set_attribute( $name, $value ) { $this->node->setAttribute( $name, $value ); }
        function get_updated_html() { return $this->document->saveHTML(); }
    }
}
