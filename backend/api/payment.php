<?php
require_once __DIR__.'/helpers.php';
require_once __DIR__.'/../config/db.php';
ensure_advanced_schema($pdo);
$user = require_login();
$d = body();
if ($user['role'] !== 'customer') fail('Only customers can pay for reservations');
require_fields($d, ['reservation_id']);
$stmt = $pdo->prepare('UPDATE reservations SET payment_status="paid", transaction_id=?, card_last4=?, paid_at=NOW() WHERE id=? AND customer_id=? AND payment_status!="paid"');
$stmt->execute([$d['transaction_id'] ?? null, $d['card_last4'] ?? null, $d['reservation_id'], $user['id']]);
if ($stmt->rowCount() === 0) fail('Reservation not found or already paid', 404);
$pdo->prepare('INSERT INTO order_status_history(reservation_id,status,created_by,note) VALUES(?,?,?,?)')->execute([$d['reservation_id'], 'confirmed', $user['id'], 'Payment completed']);
$pdo->prepare("UPDATE reservations SET order_status='confirmed' WHERE id=? AND order_status='pending'")->execute([$d['reservation_id']]);
create_notification($pdo, $user['id'], 'Payment successful', 'Your FoodSaver payment was confirmed.', 'payment', 'customer');
ok(['message'=>'Demo payment successful']);
?>
