<?php
define('ABSPATH', dirname(__DIR__));
function add_action(...$args) {}
function content_url($path) { return 'https://krawlthroughkrakow.com/staging/wp-content' . $path; }
function esc_url($value) { return htmlspecialchars($value, ENT_QUOTES, 'UTF-8'); }
require ABSPATH . '/staging/wp-content/mu-plugins/ktk-social-gallery.php';
$html = '<!doctype html><html><head><meta charset="utf-8"><title>Gallery</title></head><body><main><h1>Gallery</h1><div class="et_pb_module et_pb_gallery et_pb_gallery_0 et_pb_bg_layout_light et_pb_gallery_grid"><p>Existing photos</p></div></main></body></html>';
if (($argv[1] ?? '') === '--fixture') { echo KTK_Social_Gallery::render($html); exit; }
function check($ok, $label) { if (!$ok) { throw new RuntimeException($label); } echo "PASS $label\n"; }
$_SERVER = array('HTTP_HOST'=>'krawlthroughkrakow.com','REQUEST_METHOD'=>'GET','REQUEST_URI'=>'/gallery/');
check(KTK_Social_Gallery::route(), 'Production route');
$_SERVER['REQUEST_URI']='/staging/gallery/'; check(KTK_Social_Gallery::route(), 'Staging route');
foreach (array('/','/store2/','/gallery/other/','/gallery') as $route) { $_SERVER['REQUEST_URI']=$route; check(!KTK_Social_Gallery::route(), 'Unrelated route ' . $route); }
$out=KTK_Social_Gallery::render($html);
check(str_contains($out, 'id="ktk-social-gallery"'), 'Gallery inserted');
check(str_contains($out, 'Existing photos') && str_contains($out, '<h1>Gallery</h1>'), 'Original photos and heading retained');
check(KTK_Social_Gallery::render($out)===$out, 'No double insertion');
check(KTK_Social_Gallery::render(str_replace('et_pb_gallery_0','unknown',$html))===str_replace('et_pb_gallery_0','unknown',$html), 'Unknown layout preserved');
