<?php
require_once __DIR__.'/helpers.php';
require_once __DIR__.'/../config/db.php';
ensure_advanced_schema($pdo);
$user = require_login();
if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    if ($user['role'] === 'restaurant') {
        $stmt = $pdo->prepare("SELECT res.*, f.title, f.is_donation, u.name AS customer_name FROM reservations res JOIN food_listings f ON res.listing_id=f.id JOIN restaurants r ON f.restaurant_id=r.id JOIN users u ON res.customer_id=u.id WHERE r.user_id=? ORDER BY res.id DESC");
        $stmt->execute([$user['id']]);
    } elseif ($user['role'] === 'admin') {
        $stmt = $pdo->query("SELECT res.*, f.title, f.is_donation, r.restaurant_name, u.name AS customer_name
            FROM reservations res
            JOIN food_listings f ON res.listing_id=f.id
            JOIN restaurants r ON f.restaurant_id=r.id
            JOIN users u ON res.customer_id=u.id
            ORDER BY res.id DESC");
    } else {
        $stmt = $pdo->prepare("SELECT res.*, f.title, f.is_donation, r.restaurant_name, r.availability_status FROM reservations res JOIN food_listings f ON res.listing_id=f.id JOIN restaurants r ON f.restaurant_id=r.id WHERE res.customer_id=? ORDER BY res.id DESC");
        $stmt->execute([$user['id']]);
    }
    ok(['reservations'=>$stmt->fetchAll(PDO::FETCH_ASSOC)]);
}
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $d = body();
    if (($d['action'] ?? '') === 'pickup_status' || ($d['action'] ?? '') === 'order_status') {
        if ($user['role'] !== 'restaurant' && $user['role'] !== 'admin') fail('Only restaurants can update pickup status');
        require_fields($d, ['reservation_id']);
        $status = $d['order_status'] ?? $d['pickup_status'];
        $legacyMap = [
            'reserved' => 'confirmed',
            'ready' => 'ready_for_pickup',
            'picked_up' => 'completed'
        ];
        $status = $legacyMap[$status] ?? $status;
        if (!in_array($status, ['pending','confirmed','preparing','ready_for_pickup','completed','cancelled'], true)) fail('Invalid order status');
        $pickupMap = [
            'pending' => 'reserved',
            'confirmed' => 'reserved',
            'preparing' => 'reserved',
            'ready_for_pickup' => 'ready',
            'completed' => 'picked_up',
            'cancelled' => 'cancelled'
        ];
        if ($user['role'] === 'admin') {
            $stmt = $pdo->prepare("UPDATE reservations SET order_status=?, pickup_status=? WHERE id=?");
            $stmt->execute([$status, $pickupMap[$status], $d['reservation_id']]);
            $lookup = $pdo->prepare("SELECT customer_id FROM reservations WHERE id=?");
            $lookup->execute([$d['reservation_id']]);
        } else {
            $stmt = $pdo->prepare("UPDATE reservations res JOIN food_listings f ON res.listing_id=f.id JOIN restaurants r ON f.restaurant_id=r.id SET res.order_status=?, res.pickup_status=? WHERE res.id=? AND r.user_id=?");
            $stmt->execute([$status, $pickupMap[$status], $d['reservation_id'], $user['id']]);
            $lookup = $pdo->prepare("SELECT res.customer_id FROM reservations res JOIN food_listings f ON res.listing_id=f.id JOIN restaurants r ON f.restaurant_id=r.id WHERE res.id=? AND r.user_id=?");
            $lookup->execute([$d['reservation_id'], $user['id']]);
        }
        if ($stmt->rowCount() === 0) fail('Reservation not found', 404);
        $customerId = $lookup->fetchColumn();
        $pdo->prepare('INSERT INTO order_status_history(reservation_id,status,created_by) VALUES(?,?,?)')->execute([$d['reservation_id'], $status, $user['id']]);
        create_notification($pdo, $customerId, 'Order status updated', 'Your FoodSaver order is now '.str_replace('_', ' ', $status).'.', 'order_status', 'customer');
        ok(['message'=>'Order status updated']);
    }
    if ($user['role'] !== 'customer') fail('Only customers can reserve food');
    require_fields($d, ['listing_id', 'pickup_slot']);
    $pdo->beginTransaction();
    $stmt = $pdo->prepare("SELECT f.*, r.user_id AS restaurant_user_id, r.availability_status
        FROM food_listings f
        JOIN restaurants r ON f.restaurant_id=r.id
        WHERE f.id=? AND f.status='available' AND COALESCE(f.is_visible,1)=1
        FOR UPDATE");
    $stmt->execute([$d['listing_id']]);
    $listing = $stmt->fetch(PDO::FETCH_ASSOC);
    $qty = max(1, intval($d['quantity'] ?? 1));
    if (!$listing || $listing['quantity'] < $qty) { $pdo->rollBack(); fail('Listing not available'); }
    if ($listing['availability_status'] !== 'open') { $pdo->rollBack(); fail('Restaurant is not accepting reservations right now'); }
    if (!empty($listing['expiry_date']) && $listing['expiry_date'] < date('Y-m-d')) { $pdo->rollBack(); fail('Pickup window has expired'); }
    $slot = trim((string)$d['pickup_slot']);
    $slotStmt = $pdo->prepare('SELECT COUNT(*) FROM pickup_slots WHERE listing_id=? AND slot_label=? AND is_available=1');
    $slotStmt->execute([$listing['id'], $slot]);
    $allowedSlots = array_filter(array_map('trim', preg_split('/[\r\n,]+/', (string)($listing['pickup_slots'] ?: $listing['pickup_time']))));
    if ((int)$slotStmt->fetchColumn() === 0 && !in_array($slot, $allowedSlots, true) && $slot !== $listing['pickup_time']) {
        $pdo->rollBack();
        fail('Pickup slot is not available');
    }
    $total = $qty * floatval($listing['discounted_price']);
    $paymentStatus = intval($listing['is_donation'] ?? 0) ? 'paid' : 'pending';
    $code = reservation_code();
    $stmt = $pdo->prepare('INSERT INTO reservations(customer_id,listing_id,quantity,total_amount,payment_status,pickup_status,order_status,pickup_slot,reservation_code) VALUES(?,?,?,?,?,?,?,?,?)');
    $stmt->execute([$user['id'],$listing['id'],$qty,$total,$paymentStatus,'reserved','pending',$slot,$code]);
    $reservationId = $pdo->lastInsertId();
    $pdo->prepare('INSERT INTO order_status_history(reservation_id,status,created_by) VALUES(?,?,?)')->execute([$reservationId, 'pending', $user['id']]);
    $newQty = $listing['quantity'] - $qty;
    $status = $newQty <= 0 ? 'sold_out' : 'available';
    $visible = $newQty <= 0 ? 0 : 1;
    $pdo->prepare('UPDATE food_listings SET quantity=?, status=?, is_visible=? WHERE id=?')->execute([$newQty,$status,$visible,$listing['id']]);
    create_notification($pdo, $user['id'], 'Reservation confirmed', 'Your pickup slot is '.$slot.'.', 'reservation', 'customer');
    create_notification($pdo, $listing['restaurant_user_id'], 'New reservation placed', 'A customer reserved '.$listing['title'].' for '.$slot.'.', 'reservation', 'restaurant');
    $pdo->commit();
    ok(['message'=>'Reservation created','reservation_code'=>$code]);
}
fail('Method not allowed', 405);
?>
