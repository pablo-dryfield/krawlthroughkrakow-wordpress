<?php
/** Bounded native-config replacement. No hooks, network, database or automatic rollback. */
if (!defined('KTK_NATIVE_CAMPAIGN_OPERATOR_ALLOWED') || KTK_NATIVE_CAMPAIGN_OPERATOR_ALLOWED !== true) {
    throw new RuntimeException('Explicit native campaign operator caller required');
}

function ktk_campaign_atomic_config_replace(string $target, string $beforeHash, string $replacement, string $temporary, int $actorUid, callable $guard): array
{
    $normalize = static fn(string $path): string => str_replace('\\', '/', $path);
    $target = $normalize($target);
    $temporary = $normalize($temporary);
    $afterHash = hash('sha256', $replacement);
    if (!preg_match('/^[a-f0-9]{64}$/D', $beforeHash) || $beforeHash === $afterHash || $replacement === '' || strlen($replacement) > 65536 ||
        basename($target) !== 'krawlthroughkrakow.com.staging.php' || dirname($temporary) !== dirname($target) ||
        !preg_match('/^\.ktk-native-campaign-[a-f0-9]{32}\.php$/D', basename($temporary))) {
        throw new RuntimeException('Exact bounded native config targets required');
    }
    for ($path = dirname($target); ; $path = dirname($path)) {
        if (is_link($path)) throw new RuntimeException('Native config ancestor is linked');
        if (dirname($path) === $path) break;
    }
    clearstatcache(true, $target);
    if (is_link($target) || !is_file($target) || $normalize((string)realpath($target)) !== $target ||
        fileowner($target) !== $actorUid || hash_file('sha256', $target) !== $beforeHash ||
        file_exists($temporary) || is_link($temporary)) {
        throw new RuntimeException('Native config source or temporary target differs');
    }
    $original = lstat($target);
    $mode = $original['mode'] & 0777;
    $guard('before-write');
    $handle = null;
    $created = null;
    $committed = false;
    try {
        $handle = fopen($temporary, 'xb');
        if ($handle === false) throw new RuntimeException('Native config temporary creation failed');
        $created = fstat($handle);
        $offset = 0;
        while ($offset < strlen($replacement)) {
            $written = fwrite($handle, substr($replacement, $offset));
            if ($written === false || $written === 0) throw new RuntimeException('Native config temporary write incomplete');
            $offset += $written;
        }
        if (!fflush($handle)) throw new RuntimeException('Native config temporary flush failed');
        if (function_exists('fsync') && !fsync($handle)) throw new RuntimeException('Native config temporary sync failed');
        fclose($handle);
        $handle = null;
        if (!chmod($temporary, $mode)) throw new RuntimeException('Native config original permissions could not be preserved');
        clearstatcache(true, $temporary);
        if (is_link($temporary) || fileowner($temporary) !== $actorUid || hash_file('sha256', $temporary) !== $afterHash) {
            throw new RuntimeException('Native config temporary body or actor differs');
        }
        $guard('before-rename');
        clearstatcache(true, $target);
        $current = lstat($target);
        if (is_link($target) || $current === false || $current['ino'] !== $original['ino'] || $current['dev'] !== $original['dev'] ||
            $current['uid'] !== $original['uid'] || ($current['mode'] & 0777) !== $mode || hash_file('sha256', $target) !== $beforeHash) {
            throw new RuntimeException('Native config changed before atomic commit');
        }
        if (!rename($temporary, $target)) throw new RuntimeException('Native config atomic rename failed');
        $committed = true;
        clearstatcache(true, $target);
        if (is_link($target) || fileowner($target) !== $actorUid || hash_file('sha256', $target) !== $afterHash || file_exists($temporary)) {
            throw new RuntimeException('Native config committed readback differs; inspect before any next action');
        }
        $guard('after-rename');
        return array('beforeSHA256' => $beforeHash, 'afterSHA256' => $afterHash, 'atomicRename' => true, 'originalMode' => sprintf('%04o', $mode), 'temporaryAbsent' => true);
    } finally {
        if (is_resource($handle)) fclose($handle);
        if (!$committed && $created !== null && (file_exists($temporary) || is_link($temporary))) {
            clearstatcache(true, $temporary);
            $current = lstat($temporary);
            if (is_link($temporary) || $current === false || $current['ino'] !== $created['ino'] || $current['dev'] !== $created['dev'] || $current['uid'] !== $actorUid || !unlink($temporary)) {
                throw new RuntimeException('Owned native temporary cleanup refused; inspect without retry');
            }
        }
    }
}
