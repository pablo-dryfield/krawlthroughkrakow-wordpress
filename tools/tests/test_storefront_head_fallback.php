<?php
/** The exact template head must work during both controller generations. No network. */
if (($argv[1] ?? '') === 'new') {
    class KTK_Storefront { public static function performance_head_html($html) { return str_replace('unused-font', '', $html); } }
} else { class KTK_Storefront {} }
function wp_head() { echo '<meta name="preserved" content="exact"><!--unused-font-->'; }
$source=file_get_contents(dirname(__DIR__,2).'/staging/wp-content/plugins/ktk-storefront/templates/storefront.php');
if (!preg_match('/<\?php ob_start\(\); wp_head\(\);.*?\?>/', $source, $match)) { throw new RuntimeException('Exact template head required'); }
ob_start(); eval('?>'.$match[0]); $html=ob_get_clean();
$expected='<meta name="preserved" content="exact"><!--'.(($argv[1] ?? '') === 'new' ? '' : 'unused-font').'-->';
if ($html!==$expected) { throw new RuntimeException('Template head fallback or active cleanup differs'); }
echo 'Storefront template '.(($argv[1] ?? '')==='new'?'new':'old')." controller: passed\n";
