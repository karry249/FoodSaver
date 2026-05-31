<?php
require_once __DIR__.'/helpers.php';
require_once __DIR__.'/../config/db.php';

$method = $_SERVER['REQUEST_METHOD'];
$data = body();
$action = $data['action'] ?? ($_GET['action'] ?? '');

if ($method === 'POST' && $action === 'report') {
    $user = require_login();
    if ($user['role'] !== 'customer') fail('Only customers can report hygiene concerns', 403);
    require_fields($data, ['listing_id', 'concern']);
    $stmt = $pdo->prepare('SELECT f.id, f.restaurant_id FROM food_listings f WHERE f.id=? LIMIT 1');
    $stmt->execute([intval($data['listing_id'])]);
    $listing = $stmt->fetch(PDO::FETCH_ASSOC);
    if (!$listing) fail('Listing not found', 404);
    $stmt = $pdo->prepare('INSERT INTO hygiene_reports(listing_id,customer_id,restaurant_id,concern,status) VALUES(?,?,?,?,?)');
    $stmt->execute([$listing['id'], $user['id'], $listing['restaurant_id'], trim($data['concern']), 'new']);
    $pdo->prepare('UPDATE hygiene_sops SET compliance_status="warning" WHERE food_listing_id=? ORDER BY id DESC LIMIT 1')->execute([$listing['id']]);
    ok(['message'=>'Hygiene concern reported']);
}

$user = require_role('restaurant');
$stmt = $pdo->prepare('SELECT id FROM restaurants WHERE user_id=? LIMIT 1');
$stmt->execute([$user['id']]);
$restaurant = $stmt->fetch(PDO::FETCH_ASSOC);
if (!$restaurant) fail('Restaurant profile not found', 404);

if ($method === 'GET') {
    $stmt = $pdo->prepare("SELECT h.*, f.title AS listing_title, f.pickup_time, f.expiry_date,
        (SELECT COUNT(*) FROM hygiene_reports hr WHERE hr.listing_id=h.food_listing_id AND hr.status IN ('new','flagged')) AS warning_count
        FROM hygiene_sops h
        LEFT JOIN food_listings f ON h.food_listing_id=f.id
        WHERE h.restaurant_id=?
        ORDER BY h.id DESC LIMIT 25");
    $stmt->execute([$restaurant['id']]);

    $reports = $pdo->prepare("SELECT hr.*, f.title AS listing_title, u.name AS customer_name
        FROM hygiene_reports hr
        JOIN food_listings f ON hr.listing_id=f.id
        LEFT JOIN users u ON hr.customer_id=u.id
        WHERE hr.restaurant_id=?
        ORDER BY hr.id DESC LIMIT 20");
    $reports->execute([$restaurant['id']]);

    ok(['sops'=>$stmt->fetchAll(PDO::FETCH_ASSOC), 'reports'=>$reports->fetchAll(PDO::FETCH_ASSOC)]);
}

if ($method === 'POST') {
    if (($data['action'] ?? '') === 'update') {
        require_fields($data, ['sop_id']);
        $compliant = !empty($data['temperature_checked']) && !empty($data['packaging_sealed']) && !empty($data['allergen_labelled']) && !empty($data['staff_hygiene_checked']) && !empty($data['expiry_verified']) && !empty($data['compliance_confirmed']);
        $stmt = $pdo->prepare('UPDATE hygiene_sops SET preparation_date=?, pickup_deadline=?, temperature_checked=?, packaging_sealed=?, allergen_labelled=?, staff_hygiene_checked=?, expiry_verified=?, compliance_confirmed=?, compliance_status=?, certificate_image=?, notes=? WHERE id=? AND restaurant_id=?');
        $stmt->execute([
            $data['preparation_date'] ?? null,
            $data['pickup_deadline'] ?? '',
            !empty($data['temperature_checked']),
            !empty($data['packaging_sealed']),
            !empty($data['allergen_labelled']),
            !empty($data['staff_hygiene_checked']),
            !empty($data['expiry_verified']),
            !empty($data['compliance_confirmed']),
            $compliant ? 'compliant' : 'warning',
            $data['certificate_image'] ?? '',
            $data['notes'] ?? '',
            intval($data['sop_id']),
            $restaurant['id']
        ]);
        ok(['message'=>'Hygiene SOP updated']);
    }

    $stmt = $pdo->prepare('INSERT INTO hygiene_sops(restaurant_id,date_submitted,temperature_checked,packaging_sealed,allergen_labelled,staff_hygiene_checked,expiry_verified,compliance_confirmed,compliance_status,notes) VALUES(?,?,?,?,?,?,?,?,?,?)');
    $stmt->execute([$restaurant['id'], date('Y-m-d'), !empty($data['temperature_checked']), !empty($data['packaging_sealed']), !empty($data['allergen_labelled']), !empty($data['staff_hygiene_checked']), !empty($data['expiry_verified']), !empty($data['compliance_confirmed']), !empty($data['compliance_confirmed']) ? 'compliant' : 'warning', $data['notes'] ?? '']);
    ok(['message'=>'Hygiene SOP submitted']);
}

fail('Method not allowed', 405);
?>
