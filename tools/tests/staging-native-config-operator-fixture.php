<?php
if (PHP_SAPI !== 'cli') exit;
define('KTK_NATIVE_CAMPAIGN_OPERATOR_ALLOWED', true);
require dirname(__DIR__) . '/staging-campaign-native-config-operator.php';
$input = json_decode(stream_get_contents(STDIN), true, 512, JSON_THROW_ON_ERROR);
$calls = array();
$guard = static function(string $stage) use (&$calls, $input): void {
    $calls[] = $stage;
    if (($input['fault'] ?? '') === $stage) throw new RuntimeException('Isolated guard refusal at ' . $stage);
    if (($input['fault'] ?? '') === 'external-replacement' && $stage === 'before-rename') file_put_contents($input['target'], 'external fixture edit');
};
try {
    $result = ktk_campaign_atomic_config_replace($input['target'], $input['before'], $input['replacement'], $input['temporary'], $input['actor'] ?? fileowner($input['target']), $guard);
    echo json_encode(array('ok' => true, 'result' => $result, 'calls' => $calls), JSON_THROW_ON_ERROR);
} catch (Throwable $error) {
    echo json_encode(array('ok' => false, 'error' => $error->getMessage(), 'calls' => $calls), JSON_THROW_ON_ERROR);
}
