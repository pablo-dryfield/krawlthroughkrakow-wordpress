<?php
/** Offline DOM-backed stand-in for the public tag traversal used by the guard. */
if (!class_exists('WP_HTML_Tag_Processor')) {
    class WP_HTML_Tag_Processor {
        private $nodes; private $index = -1; private $node; private $html; private $edits=array();
        function __construct($html) { $this->html=$html; $doc=new DOMDocument(); @$doc->loadHTML($html); $this->nodes=$doc->getElementsByTagName('*'); }
        function next_tag($name=null) {
            while (++$this->index < $this->nodes->length) {
                $this->node=$this->nodes->item($this->index);
                if (null===$name || strtoupper($this->node->tagName)===strtoupper($name)) return true;
            }
            $this->node=null; return false;
        }
        function get_tag() { return $this->node ? strtoupper($this->node->tagName) : null; }
        function get_attribute($name) { return $this->node && $this->node->hasAttribute($name) ? $this->node->getAttribute($name) : null; }
        function get_attribute_names_with_prefix($prefix) {
            if (!$this->node) return null;
            $names=array();foreach($this->node->attributes as $attribute) {
                if (str_starts_with($attribute->name,$prefix)) $names[]=$attribute->name;
            }
            return $names;
        }
        /** Test stand-in for a lossless insertion; native WordPress is checked independently. */
        function set_attribute($name,$value) {
            if (!$this->node || $name!=='data-ktk-style-witness' || $value!=='1' || $this->get_tag()!=='LINK') return false;
            preg_match_all('~<!--[\s\S]*?-->|<(?:script|style)\b[^>]*>[\s\S]*?</(?:script|style)\s*>|<[a-z][^>]*>~i',$this->html,$tokens,PREG_OFFSET_CAPTURE);
            $matches=array();
            foreach($tokens[0] as list($tag,$start)) {
                if (!preg_match('~^<link\b~i',$tag) || !preg_match('~\bid\s*=\s*(?:"([^"]*)"|\x27([^\x27]*)\x27|([^\s>]+))~i',$tag,$id,PREG_UNMATCHED_AS_NULL)) continue;
                if (html_entity_decode($id[1]??$id[2]??$id[3],ENT_QUOTES|ENT_HTML5,'UTF-8')===$this->get_attribute('id')) $matches[]=array($tag,$start);
            }
            if (count($matches)!==1) return false;
            $this->edits[]=array($matches[0][1]+5,' data-ktk-style-witness="1"');
            return true;
        }
        function get_updated_html() {
            $html=$this->html;$edits=$this->edits;usort($edits,static fn($a,$b)=>$b[0]<=>$a[0]);
            foreach($edits as list($start,$addition)) $html=substr_replace($html,$addition,$start,0);
            return $html;
        }
    }
}
