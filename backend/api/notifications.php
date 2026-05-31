<?php
require_once __DIR__.'/helpers.php';
require_once __DIR__.'/../config/db.php';
ensure_advanced_schema($pdo);

$user = require_login();

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    $stmt = $pdo->prepare('SELECT * FROM notifications WHERE user_id=? ORDER BY id DESC LIMIT 30');
    $stmt->execute([$user['id']]);
    ok(['notifications'=>$stmt->fetchAll(PDO::FETCH_ASSOC)]);
}

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $data = body();
    if (($data['action'] ?? '') === 'read') {
        $stmt = $pdo->prepare('UPDATE notifications SET is_read=1 WHERE user_id=?');
        $stmt->execute([$user['id']]);
        ok(['message'=>'Notifications marked read']);
    }
    fail('Unknown notification action');
}

fail('Method not allowed', 405);
?>
