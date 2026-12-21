<?php
if (!defined('ABSPATH')) { exit; }

/** A new, separate staging table. Installation requires the bounded release helper. */
function ktk_consent_receipt_table() {
    global $wpdb;
    if (!ktk_consent_staging_identity() || !preg_match('/^[a-zA-Z0-9_]+$/D', $wpdb->prefix ?? '')) { return null; }
    return $wpdb->prefix . 'ktk_consent_receipts';
}

function ktk_consent_install_receipts() {
    global $wpdb;
    $table = ktk_consent_receipt_table();
    if (!$table || !defined('KTK_CONSENT_SCHEMA_INSTALL') || KTK_CONSENT_SCHEMA_INSTALL !== true) { return false; }
    $existing = $wpdb->get_var($wpdb->prepare('SHOW TABLES LIKE %s', $wpdb->esc_like($table)));
    if ($existing === $table) { return ktk_consent_receipt_schema_ready($table); }
    $charset = $wpdb->get_charset_collate();
    $result = $wpdb->query("CREATE TABLE IF NOT EXISTS `$table` (
        receipt_id char(36) NOT NULL,
        recorded_at datetime NOT NULL,
        decision_at datetime NOT NULL,
        policy_id bigint unsigned NOT NULL,
        revision smallint unsigned NOT NULL,
        notice_sha256 char(64) NOT NULL,
        purposes varchar(100) NOT NULL,
        us_privacy varchar(100) NOT NULL,
        gpc tinyint unsigned NOT NULL,
        payload_sha256 char(64) NOT NULL,
        PRIMARY KEY (receipt_id),
        KEY recorded_at (recorded_at)
    ) $charset");
    return $result !== false && ktk_consent_receipt_schema_ready($table);
}

/** Refuse an incompatible existing table; never alter or repair it automatically. */
function ktk_consent_receipt_schema_ready($table) {
    global $wpdb;
    if ($table !== ktk_consent_receipt_table()) { return false; }
    $expected = array('receipt_id'=>'char(36)','recorded_at'=>'datetime','decision_at'=>'datetime','policy_id'=>'bigint unsigned','revision'=>'smallint unsigned','notice_sha256'=>'char(64)','purposes'=>'varchar(100)','us_privacy'=>'varchar(100)','gpc'=>'tinyint unsigned','payload_sha256'=>'char(64)');
    $columns = $wpdb->get_results("SHOW COLUMNS FROM `$table`", ARRAY_A);
    if (!is_array($columns) || count($columns)!==count($expected)) { return false; }
    foreach ($columns as $column) {
        $type = preg_replace('/\b(bigint|smallint|tinyint)\([0-9]+\)/', '$1', strtolower($column['Type'] ?? ''));
        if (!isset($expected[$column['Field'] ?? '']) || $expected[$column['Field']] !== $type || ($column['Null'] ?? '') !== 'NO') { return false; }
        unset($expected[$column['Field']]);
    }
    $indexes=$wpdb->get_results("SHOW INDEX FROM `$table`",ARRAY_A);
    $keys=array();foreach(is_array($indexes)?$indexes:array() as $index){$keys[$index['Key_name']][]=$index['Column_name'];}
    return !$expected && ($keys['PRIMARY']??null)===array('receipt_id') && ($keys['recorded_at']??null)===array('recorded_at') && count($keys)===2;
}

function ktk_consent_validate_receipt($data, $now) {
    $fields = array('id','at','revision','policy','policyUpdated','noticeHash','purposes','uspr','gpc');
    if (!is_array($data) || count($data) !== count($fields) || array_diff(array_keys($data), $fields)) { return null; }
    if (!is_string($data['id'] ?? null) || !preg_match('/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/D', $data['id'])) { return null; }
    if (($data['revision'] ?? null) !== 1 || ($data['policy'] ?? null) !== 42008139 || ($data['policyUpdated'] ?? null) !== 1765027191) { return null; }
    if (!is_int($data['at'] ?? null) || $data['at'] < ($now - 31536000) * 1000 || $data['at'] > ($now + 60) * 1000) { return null; }
    // Preserve queued decisions with their original notice identity. These
    // anonymous receipts only cover the four cookie purposes, never email.
    $notice_hash = $data['noticeHash'] ?? null;
    $notice_hashes = array(hash_file('sha256', __DIR__ . '/notice.html'), '48fb447b3fa5519be972f34921eb13d8f728c57e8944103281ddaeda4aac707d', '879dc02e771bd809d28d2df84bc20d35ed145049e965a5de5d532318fe50f909');
    if (!is_string($notice_hash) || !in_array($notice_hash, $notice_hashes, true)) { return null; }
    $p = $data['purposes'] ?? null;
    if (!is_array($p) || count($p) !== 4 || array_diff(array_keys($p), array(1,3,4,5)) || ($p[1] ?? null) !== true) { return null; }
    foreach (array(3,4,5) as $id) { if (!is_bool($p[$id] ?? null)) { return null; } }
    $u = $data['uspr'] ?? null;
    if (!is_bool($data['gpc'] ?? null) || !is_array($u) || count($u)!==3 || array_diff(array_keys($u),array('s','sh','adv'))) { return null; }
    foreach(array('s','sh','adv') as $key) { if(!is_bool($u[$key] ?? null) || ($data['gpc'] && $u[$key])) { return null; } }
    return array('id'=>$data['id'], 'at'=>$data['at'], 'revision'=>1, 'policy'=>42008139, 'policyUpdated'=>1765027191, 'noticeHash'=>$notice_hash, 'purposes'=>array(1=>true,3=>$p[3],4=>$p[4],5=>$p[5]),'uspr'=>array('s'=>$u['s'],'sh'=>$u['sh'],'adv'=>$u['adv']),'gpc'=>$data['gpc']);
}

/** Returns a result without emitting it, so the storage contract is independently testable. */
function ktk_consent_store_receipt($data, $now) {
    global $wpdb;
    $table = ktk_consent_receipt_table();
    if (!$table || !defined('KTK_FIRST_PARTY_CONSENT') || KTK_FIRST_PARTY_CONSENT !== true) { return array(403, array('ok'=>false,'error'=>'disabled')); }
    $record = ktk_consent_validate_receipt($data, $now);
    if (!$record) { return array(400, array('ok'=>false,'error'=>'invalid_receipt')); }
    $ready = $wpdb->get_var($wpdb->prepare('SHOW TABLES LIKE %s', $wpdb->esc_like($table)));
    if ($ready !== $table || !ktk_consent_receipt_schema_ready($table)) { return array(503, array('ok'=>false,'error'=>'storage_unavailable')); }
    $hash = hash('sha256', json_encode($record));
    $previous = $wpdb->get_var($wpdb->prepare("SELECT payload_sha256 FROM `$table` WHERE receipt_id = %s", $record['id']));
    if (is_string($previous)) { return hash_equals($previous, $hash) ? array(200, array('ok'=>true,'id'=>$record['id'])) : array(409, array('ok'=>false,'error'=>'receipt_conflict')); }
    $recent = $wpdb->get_var($wpdb->prepare("SELECT COUNT(*) FROM `$table` WHERE recorded_at >= %s", gmdate('Y-m-d H:i:s', $now - 60)));
    if (!is_numeric($recent)) { return array(503, array('ok'=>false,'error'=>'storage_unavailable')); }
    if ((int)$recent >= 120) { return array(429, array('ok'=>false,'error'=>'rate_limited')); }
    $inserted = $wpdb->insert($table, array('receipt_id'=>$record['id'], 'recorded_at'=>gmdate('Y-m-d H:i:s',$now), 'decision_at'=>gmdate('Y-m-d H:i:s',(int)floor($record['at']/1000)), 'policy_id'=>42008139, 'revision'=>1, 'notice_sha256'=>$record['noticeHash'], 'purposes'=>json_encode($record['purposes']), 'us_privacy'=>json_encode($record['uspr']), 'gpc'=>$record['gpc']?1:0, 'payload_sha256'=>$hash));
    if ($inserted !== 1) {
        // A concurrent identical delivery may have won the unique-key insert.
        $previous = $wpdb->get_var($wpdb->prepare("SELECT payload_sha256 FROM `$table` WHERE receipt_id = %s", $record['id']));
        if (is_string($previous) && hash_equals($previous, $hash)) { return array(200, array('ok'=>true,'id'=>$record['id'])); }
        return array(503, array('ok'=>false,'error'=>'storage_unavailable'));
    }
    return array(201, array('ok'=>true,'id'=>$record['id']));
}

function ktk_consent_receipt_request() {
    if (!ktk_consent_staging_identity() || !defined('KTK_FIRST_PARTY_CONSENT') || KTK_FIRST_PARTY_CONSENT !== true || ($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST' || ($_SERVER['HTTP_ORIGIN'] ?? '') !== 'https://krawlthroughkrakow.com') { wp_send_json(array('ok'=>false,'error'=>'forbidden'),403); }
    if (strtolower(trim(explode(';', $_SERVER['CONTENT_TYPE'] ?? '')[0])) !== 'application/json' || (int)($_SERVER['CONTENT_LENGTH'] ?? 0) > 4096) { wp_send_json(array('ok'=>false,'error'=>'invalid_body'),413); }
    $raw = file_get_contents('php://input', false, null, 0, 4097);
    if (strlen($raw) > 4096) { wp_send_json(array('ok'=>false,'error'=>'invalid_body'),413); }
    $result = ktk_consent_store_receipt(json_decode($raw, true), time());
    header('Cache-Control: no-store');
    if ($result[0] === 429) { header('Retry-After: 60'); }
    wp_send_json($result[1], $result[0]);
}
add_action('wp_ajax_nopriv_ktk_consent_receipt', 'ktk_consent_receipt_request');
add_action('wp_ajax_ktk_consent_receipt', 'ktk_consent_receipt_request');
