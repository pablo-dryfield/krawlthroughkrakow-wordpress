<?php
/** Pure fingerprint comparison; no hooks, database/file writes or release authorization. */
if (!defined('KTK_PRODUCTION_SEO_GUARDS_ALLOWED') || KTK_PRODUCTION_SEO_GUARDS_ALLOWED !== true) { throw new RuntimeException('Explicit production release guard caller required'); }

function ktk_production_seo_guard_fingerprint(array $state, string $originalClock, array $expectedMaintenance, array $observedMaintenance, int $now, array $excludedHomeFiles = array()): string {
    $identity = $state['identity'] ?? array();
    if (($identity['home'] ?? '') !== 'https://krawlthroughkrakow.com/' || ($identity['siteurl'] ?? '') !== 'https://krawlthroughkrakow.com/' || ($identity['blogPublic'] ?? null) !== 1 ||
        !preg_match('/^[0-9]{10}$/D', $originalClock) || $now < (int)$originalClock || $expectedMaintenance !== $observedMaintenance ||
        array_keys($expectedMaintenance) !== array('ecwid_check_api_cache','ecwid_regular_cache_check')) { throw new RuntimeException('Verified production identity/maintenance binding required'); }
    foreach ($expectedMaintenance as $hash) { if (!is_string($hash) || !preg_match('/^[a-f0-9]{64}$/D', $hash)) { throw new RuntimeException('Exact loaded maintenance source hashes required'); } }
    $database = $state['database'] ?? null; $files = $state['protectedFiles'] ?? null;
    if (!is_array($database) || !is_array($database['options'] ?? null) || !is_array($files)) { throw new RuntimeException('Complete selected production state required'); }
    $found = 0;
    foreach ($database['options'] as &$row) {
        if (($row['option_name'] ?? '') !== 'ecwid_last_api_cache_check') { continue; }
        $found++;
        $value = $row['option_value'] ?? null;
        if (!is_string($value) || !preg_match('/^[0-9]{10}$/D', $value) || (int)$value < (int)$originalClock || (int)$value > $now + 60) { throw new RuntimeException('Unexpected automatic maintenance clock'); }
        // Only the independently source-verified automatic clock is normalized.
        // No real database value is changed or restored.
        $row['option_value'] = $originalClock;
    }
    unset($row);
    if ($found !== 1) { throw new RuntimeException('One exact automatic clock required'); }
    foreach ($excludedHomeFiles as $name) {
        if (!is_string($name) || !preg_match('#^(?:ktk-homepage-shortcode\.php|ktk-homepage-assets/[A-Za-z0-9._/-]+)$#D', $name) || array_intersect(explode('/',$name),array('','.','..'))) { throw new RuntimeException('Only explicitly planned homepage files may be excluded'); }
        unset($files['mu/'.$name]);
    }
    ksort($files);
    $encode = static fn($value) => json_encode($value, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR);
    return hash('sha256',$encode(array('identity'=>$identity,'databaseSha256'=>hash('sha256',$encode($database)),'files'=>$files)));
}
