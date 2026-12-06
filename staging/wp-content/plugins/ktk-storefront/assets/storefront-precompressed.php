<?php
declare(strict_types=1);
// Generated staging-only optional transport. Exact decoded client; no WordPress, cookies, database or provider calls.
/* BEGIN compiled client transport manifest */
$manifest=json_decode(base64_decode('eyJ2ZXJzaW9uIjoxLCJtb2RpZmllZEF0IjoxNzk2NTAwNzg2LCJvcmlnaW5hbCI6eyJieXRlcyI6NDUxOTM2LCJzaGEyNTYiOiI5YzM2ODZjYThmZDY1NTBiMTY1NTMyZWE0MDBjN2RmYjA2Y2ViODI0ZWRjNGQ5ZGE0OThmMjQ0Mjk4YWNkOWNhIn0sInJlcHJlc2VudGF0aW9ucyI6eyJpZGVudGl0eSI6eyJmaWxlIjoic3RvcmVmcm9udC5qcyIsImJ5dGVzIjo0NTE5MzYsInNoYTI1NiI6IjljMzY4NmNhOGZkNjU1MGIxNjU1MzJlYTQwMGM3ZGZiMDZjZWI4MjRlZGM0ZDlkYTQ5OGYyNDQyOThhY2Q5Y2EifSwiYnIiOnsiZmlsZSI6InN0b3JlZnJvbnQtOWMzNjg2Y2E4ZmQ2LmpzLmJyIiwiYnl0ZXMiOjExMjg2Niwic2hhMjU2IjoiNGE1NWI5ZGFjYmIyZTYyMjIwZWZhZGUzNzNjNDEyM2M2MmQxNDRmM2FmNTU2YjhjYzMzNWM1MzRlMWNkZThiNSJ9LCJnemlwIjp7ImZpbGUiOiJzdG9yZWZyb250LTljMzY4NmNhOGZkNi5qcy5neiIsImJ5dGVzIjoxMzIxMDIsInNoYTI1NiI6IjFjMmRhNGQ4ZmMwMGRkNGRiODQwYmQzOTc5Y2U3NWFjODBhMGZmMzY0MGY1ZTNlNWI1OTQ2ZjhmMjhmZTNhYjkifX19',true),true,16,JSON_THROW_ON_ERROR);
/* END compiled client transport manifest */
function ktk_client_asset_quality(?string $field): ?string {
    // Identity is a valid deterministic choice when the visitor sends no field.
    // Avoid choosing a coding an intermediary may decode for that visitor.
    if ($field === null) { return 'identity'; }
    if (strlen($field) > 1024 || preg_match('/[^\x09\x20-\x7e]/', $field)) {
        throw new InvalidArgumentException('Invalid encoding field');
    }
    $parts = explode(',', $field);
    if (count($parts) > 32) { throw new InvalidArgumentException('Too many codings'); }
    $weights = [];
    foreach ($parts as $part) {
        $part = trim($part, " \t");
        if ($part === '') { continue; }
        if (!preg_match('/^([!#$%&\x27*+.^_`|~0-9A-Za-z-]+)(?:[ \t]*;[ \t]*q=(0(?:\.[0-9]{0,3})?|1(?:\.0{0,3})?))?$/iD', $part, $m)) {
            throw new InvalidArgumentException('Malformed coding or weight');
        }
        $coding = strtolower($m[1]);
        $q = $m[2] ?? '1';
        $weight = $q[0] === '1' ? 1000 : (int) str_pad(explode('.', $q, 2)[1] ?? '', 3, '0');
        if (isset($weights[$coding]) && $weights[$coding] !== $weight) {
            throw new InvalidArgumentException('Conflicting duplicate coding');
        }
        $weights[$coding] = $weight;
    }
    if (!$weights) { return 'identity'; }
    $best = null; $highest = 0;
    foreach (['br', 'gzip'] as $coding) {
        // This delivery path offers precompressed variants only for explicitly
        // advertised codings. Its intermediary decodes wildcard-only gzip and
        // weakens the validator. Prefer identity for such requests; if identity
        // is excluded and no explicit coding is supported, return uncached406.
        $q = $weights[$coding] ?? 0;
        if ($q > $highest) { $best = $coding; $highest = $q; }
    }
    // An explicit identity preference participates in ordering. Otherwise it is
    // the acceptable uncompressed fallback, except when excluded by *;q=0.
    $identity = $weights['identity'] ?? (($weights['*'] ?? null) === 0 ? 0 : 1000);
    if (isset($weights['identity']) && $identity > $highest) { return 'identity'; }
    return $best ?? ($identity > 0 ? 'identity' : null);
}

function ktk_client_asset_tag_matches(string $field, string $digest, bool $weak): bool {
    $field = trim($field, " \t");
    if ($field === '*') { return true; }
    if (strlen($field) > 2048 || !preg_match('/^(?:W\/)?"[\x21\x23-\x7e\x80-\xff]*"(?:[ \t]*,[ \t]*(?:W\/)?"[\x21\x23-\x7e\x80-\xff]*")*$/D', $field)) { return false; }
    preg_match_all('/(W\/)?"([^\"]*)"/', $field, $matches, PREG_SET_ORDER);
    foreach ($matches as $tag) {
        if (($weak || $tag[1] === '') && hash_equals($digest, $tag[2])) { return true; }
    }
    return false;
}

function ktk_client_asset_http_date(string $field): ?int {
    if (strlen($field) > 128) { return null; }
    foreach (['!D, d M Y H:i:s \G\M\T', '!l, d-M-y H:i:s \G\M\T', '!D M j H:i:s Y'] as $format) {
        $date = DateTimeImmutable::createFromFormat($format, $field, new DateTimeZone('GMT'));
        $errors = DateTimeImmutable::getLastErrors();
        if ($date !== false && ($errors === false || (!$errors['warning_count'] && !$errors['error_count']))) {
            if ($format === '!l, d-M-y H:i:s \G\M\T' && $date->getTimestamp() > time() + 50 * 366 * 86400) { $date = $date->modify('-100 years'); }
            return $date->getTimestamp();
        }
    }
    return null;
}

function ktk_client_asset_error(int $status, string $message, bool $head): never {
    http_response_code($status);
    header_remove('Content-Encoding'); header_remove('ETag'); header_remove('Last-Modified');
    header_remove('X-KTK-Representation-ETag');
    header_remove('X-KTK-Representation-Encoding');
    header('Cache-Control: no-store, max-age=0, no-transform');
    header('Content-Type: text/plain; charset=utf-8');
    header('Content-Length: ' . strlen($message));
    if (!$head) { echo $message; }
    exit;
}


function ktk_client_asset_fallback(bool $head): never {
    // Constant alternate query bypasses only this prototype's exact rewrite.
    // Normal static delivery owns changed/missing representations and future source.
    http_response_code(307);
    header_remove('Content-Encoding'); header_remove('ETag'); header_remove('Last-Modified');
    header('Cache-Control: no-store, max-age=0');
    header('Location: /staging/wp-content/plugins/ktk-storefront/assets/storefront.js?ver=9c3686ca8fd6&ktk_original=1');
    header('Content-Type: text/plain; charset=utf-8');
    $body="Use original static delivery\n";
    header('Content-Length: '.strlen($body));
    if (!$head) { echo $body; }
    exit;
}
$head=($_SERVER['REQUEST_METHOD']??'')==='HEAD';
@set_time_limit(10);@ini_set('memory_limit','32M');
header('X-Robots-Tag: noindex, nofollow');
header('X-Content-Type-Options: nosniff');
header('Vary: Accept-Encoding');
try {
    if (!in_array($_SERVER['REQUEST_METHOD']??'', ['GET','HEAD'],true)) {
        header('Allow: GET, HEAD'); ktk_client_asset_error(405,"Method not allowed\n",$head);
    }
    if (($_SERVER['HTTP_HOST']??'')!=='krawlthroughkrakow.com'
        || ($_SERVER['REQUEST_URI']??'')!=='/staging/wp-content/plugins/ktk-storefront/assets/storefront.js?ver=9c3686ca8fd6'
        || ($_SERVER['QUERY_STRING']??'')!=='ver=9c3686ca8fd6') {
        ktk_client_asset_error(403,"Forbidden\n",$head);
    }
    $source=__DIR__.'/storefront.js';
    if (is_link($source)||!is_file($source)||filesize($source)!==451936
        || hash_file('sha256',$source)!==$manifest['original']['sha256']) { ktk_client_asset_fallback($head); }
    try { $coding=ktk_client_asset_quality($_SERVER['HTTP_ACCEPT_ENCODING']??null); }
    catch(InvalidArgumentException $e) { ktk_client_asset_error(400,"Invalid Accept-Encoding\n",$head); }
    if ($coding===null) { ktk_client_asset_error(406,"No acceptable representation\n",$head); }
    $entry=$manifest['representations'][$coding]??null;
    $names=['identity'=>'storefront.js','br'=>'storefront-9c3686ca8fd6.js.br','gzip'=>'storefront-9c3686ca8fd6.js.gz'];
    if (!is_array($entry)||($entry['file']??'')!==($names[$coding]??null)) { ktk_client_asset_fallback($head); }
    $path=__DIR__.'/'.$entry['file'];
    if (is_link($path)||!is_file($path)||filesize($path)!==$entry['bytes']||$entry['bytes']<1||$entry['bytes']>1000000) { ktk_client_asset_fallback($head); }
    $body=@file_get_contents($path,false,null,0,1000001);
    if (!is_string($body)||strlen($body)!==$entry['bytes']||!hash_equals($entry['sha256'],hash('sha256',$body))) { ktk_client_asset_fallback($head); }
    $digest=$entry['sha256']; $modified=$manifest['modifiedAt'];
    if (isset($_SERVER['HTTP_IF_MATCH'])) {
        if (!ktk_client_asset_tag_matches($_SERVER['HTTP_IF_MATCH'],$digest,false)) { ktk_client_asset_error(412,"Precondition failed\n",$head); }
    } elseif (isset($_SERVER['HTTP_IF_UNMODIFIED_SINCE'])) {
        $date=ktk_client_asset_http_date($_SERVER['HTTP_IF_UNMODIFIED_SINCE']);
        if ($date!==null&&$modified>$date) { ktk_client_asset_error(412,"Precondition failed\n",$head); }
    }
    // Let the existing edge translate encodings for visitors which need it.
    // No no-transform directive or strong-ETag/account setting is introduced.
    header('Cache-Control: public, max-age=31536000, immutable');
    header('Content-Type: application/javascript; charset=UTF-8');
    header('ETag: "'.$digest.'"');
    header('X-KTK-Representation-ETag: "'.$digest.'"');
    header('Last-Modified: '.gmdate('D, d M Y H:i:s',$modified).' GMT');
    header('Accept-Ranges: none');
    $notModified=isset($_SERVER['HTTP_IF_NONE_MATCH'])
        ? ktk_client_asset_tag_matches($_SERVER['HTTP_IF_NONE_MATCH'],$digest,true)
        : (($date=isset($_SERVER['HTTP_IF_MODIFIED_SINCE'])?ktk_client_asset_http_date($_SERVER['HTTP_IF_MODIFIED_SINCE']):null)!==null&&$modified<=$date);
    if ($notModified) { http_response_code(304); header_remove('Content-Length'); exit; }
    if ($coding!=='identity') { header('Content-Encoding: '.$coding); header('X-KTK-Representation-Encoding: '.$coding); }
    header('Content-Length: '.strlen($body));
    if (!$head) { echo $body; }
} catch(Throwable $e) { ktk_client_asset_error(503,"Client asset unavailable\n",$head); }
