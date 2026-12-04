<?php
/** Offline DOM-backed stand-in for the public tag traversal used by the guard. */
if (!class_exists('WP_HTML_Tag_Processor')) {
    class WP_HTML_Tag_Processor {
        private $nodes; private $index = -1; private $node;
        function __construct($html) { $doc=new DOMDocument(); @$doc->loadHTML($html); $this->nodes=$doc->getElementsByTagName('*'); }
        function next_tag($name=null) {
            while (++$this->index < $this->nodes->length) {
                $this->node=$this->nodes->item($this->index);
                if (null===$name || strtoupper($this->node->tagName)===strtoupper($name)) return true;
            }
            $this->node=null; return false;
        }
        function get_tag() { return $this->node ? strtoupper($this->node->tagName) : null; }
        function get_attribute($name) { return $this->node && $this->node->hasAttribute($name) ? $this->node->getAttribute($name) : null; }
    }
}
