<?php
require_once __DIR__.'/helpers.php';
require_once __DIR__.'/../config/db.php';
ensure_advanced_schema($pdo);
$d = body();
require_fields($d, ['name', 'email', 'message']);
$stmt = $pdo->prepare('INSERT INTO contact_messages(name,email,message) VALUES(?,?,?)');
$stmt->execute([$d['name'],$d['email'],$d['message']]);
$restaurants = $pdo->query("SELECT user_id FROM restaurants")->fetchAll(PDO::FETCH_COLUMN);
foreach ($restaurants as $restaurantUserId) {
    create_notification($pdo, $restaurantUserId, 'New enquiry received', 'A FoodSaver contact enquiry was submitted.', 'enquiry', 'restaurant');
}
ok(['message'=>'Message sent']);
?>
