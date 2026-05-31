<?php
require_once __DIR__.'/helpers.php';
require_once __DIR__.'/../config/db.php';
ensure_advanced_schema($pdo);

$completed = $pdo->query("SELECT COALESCE(SUM(quantity),0) AS meals FROM reservations WHERE order_status IN ('completed','ready_for_pickup','confirmed') OR payment_status='paid'")->fetch(PDO::FETCH_ASSOC);
$meals = intval($completed['meals'] ?? 0);
$kg = round($meals * 0.45, 1);
$co2 = round($meals * 1.2, 1);
ok(['impact'=>['meals_saved'=>$meals,'food_waste_kg'=>$kg,'co2_saved_kg'=>$co2]]);
?>
