<?php
require_once __DIR__.'/helpers.php';
require_once __DIR__.'/../config/db.php';
ensure_advanced_schema($pdo);
$method = $_SERVER['REQUEST_METHOD'];

function listing_input() {
    $contentType = $_SERVER['CONTENT_TYPE'] ?? '';
    return stripos($contentType, 'multipart/form-data') !== false ? $_POST : body();
}

function truthy($value) {
    if (is_bool($value)) return $value;
    return in_array(strtolower((string)$value), ['1', 'true', 'yes', 'on'], true);
}

function public_upload_url($fileName) {
    $scheme = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') ? 'https' : 'http';
    $host = $_SERVER['HTTP_HOST'] ?? 'localhost';
    $apiDir = str_replace('\\', '/', dirname($_SERVER['SCRIPT_NAME']));
    $backendDir = dirname($apiDir);
    return $scheme.'://'.$host.$backendDir.'/public/uploads/listings/'.$fileName;
}

function save_listing_image() {
    if (empty($_FILES['image_file']) || $_FILES['image_file']['error'] === UPLOAD_ERR_NO_FILE) return '';
    $file = $_FILES['image_file'];
    if ($file['error'] !== UPLOAD_ERR_OK) fail('Image upload failed');
    if ($file['size'] > 2 * 1024 * 1024) fail('Image file must be 2MB or smaller');

    $finfo = new finfo(FILEINFO_MIME_TYPE);
    $mime = $finfo->file($file['tmp_name']);
    $allowed = [
        'image/jpeg' => 'jpg',
        'image/png' => 'png',
        'image/webp' => 'webp'
    ];
    if (!isset($allowed[$mime])) fail('Only JPG, JPEG, PNG and WEBP images are allowed');

    $original = pathinfo($file['name'], PATHINFO_FILENAME);
    $safeName = preg_replace('/[^a-zA-Z0-9_-]+/', '-', strtolower($original));
    $safeName = trim($safeName, '-') ?: 'food';
    $fileName = $safeName.'-'.bin2hex(random_bytes(6)).'.'.$allowed[$mime];
    $uploadDir = realpath(__DIR__.'/../public/uploads/listings');
    if ($uploadDir === false) {
        $targetDir = __DIR__.'/../public/uploads/listings';
        if (!is_dir($targetDir)) mkdir($targetDir, 0775, true);
        $uploadDir = realpath($targetDir);
    }
    $target = $uploadDir.DIRECTORY_SEPARATOR.$fileName;
    if (!move_uploaded_file($file['tmp_name'], $target)) fail('Could not save uploaded image');
    return public_upload_url($fileName);
}

function split_pickup_slots($value) {
    $raw = preg_split('/[\r\n,]+/', (string)$value);
    $slots = [];
    foreach ($raw as $slot) {
        $slot = trim($slot);
        if ($slot !== '' && !in_array($slot, $slots, true)) $slots[] = $slot;
    }
    return $slots;
}

function save_pickup_slots($pdo, $listingId, $slotsValue) {
    $slots = split_pickup_slots($slotsValue);
    $pdo->prepare('DELETE FROM pickup_slots WHERE listing_id=?')->execute([$listingId]);
    if (!$slots) return;
    $stmt = $pdo->prepare('INSERT INTO pickup_slots(listing_id,slot_label,is_available) VALUES(?,?,1)');
    foreach ($slots as $slot) {
        $stmt->execute([$listingId, $slot]);
    }
}

if ($method === 'GET') {
    $where = 'WHERE f.status!="sold_out" AND f.quantity > 0 AND COALESCE(f.is_visible,1)=1';
    $params = [];
    if (isset($_GET['mine'])) {
        $user = require_role('restaurant');
        $where = 'WHERE r.user_id=?';
        $params[] = $user['id'];
    }
    if (!empty($_GET['q'])) {
        $search = '%'.trim($_GET['q']).'%';
        $where .= " AND (f.title LIKE ? OR f.description LIKE ? OR f.category LIKE ? OR f.pickup_time LIKE ? OR f.pickup_slots LIKE ? OR r.restaurant_name LIKE ? OR r.cuisine LIKE ? OR ru.address LIKE ?)";
        array_push($params, $search, $search, $search, $search, $search, $search, $search, $search);
    }
    $stmt = $pdo->prepare("SELECT f.*, r.restaurant_name, r.cuisine, r.hygiene_rating, r.verified, r.availability_status,
        ru.email AS restaurant_email,
        ru.phone AS restaurant_phone,
        ru.address AS restaurant_address,
        h.id AS sop_id,
        h.preparation_date AS sop_preparation_date,
        h.pickup_deadline AS sop_pickup_deadline,
        h.temperature_checked AS sop_temperature_checked,
        h.packaging_sealed AS sop_packaging_sealed,
        h.allergen_labelled AS sop_allergen_labelled,
        h.staff_hygiene_checked AS sop_staff_hygiene_checked,
        h.expiry_verified AS sop_expiry_verified,
        h.compliance_confirmed AS sop_compliance_confirmed,
        h.compliance_status AS sop_compliance_status,
        h.admin_status AS sop_admin_status,
        h.certificate_image AS sop_certificate_image,
        h.notes AS sop_notes,
        h.updated_at AS sop_updated_at,
        COALESCE((SELECT GROUP_CONCAT(ps.slot_label ORDER BY ps.id SEPARATOR '||') FROM pickup_slots ps WHERE ps.listing_id=f.id AND ps.is_available=1), f.pickup_slots, f.pickup_time) AS available_pickup_slots,
        (SELECT COUNT(*) FROM favourites fav WHERE fav.listing_id=f.id) AS favourite_count,
        (SELECT COUNT(*) FROM hygiene_reports hr WHERE hr.listing_id=f.id AND hr.status IN ('new','flagged')) AS hygiene_warning_count
        FROM food_listings f
        JOIN restaurants r ON f.restaurant_id=r.id
        JOIN users ru ON r.user_id=ru.id
        LEFT JOIN hygiene_sops h ON h.id = (SELECT MAX(h2.id) FROM hygiene_sops h2 WHERE h2.food_listing_id=f.id)
        $where
        ORDER BY f.id DESC");
    $stmt->execute($params);
    ok(['listings'=>$stmt->fetchAll(PDO::FETCH_ASSOC)]);
}
$user = require_role('restaurant');
$stmt = $pdo->prepare('SELECT id FROM restaurants WHERE user_id=? LIMIT 1');
$stmt->execute([$user['id']]);
$restaurant = $stmt->fetch(PDO::FETCH_ASSOC);
if (!$restaurant) fail('Restaurant profile not found');
if ($method === 'POST') {
    $d = listing_input();
    if (($d['action'] ?? '') === 'status') {
        require_fields($d, ['listing_id', 'status']);
        if (!in_array($d['status'], ['available', 'reserved', 'sold_out'], true)) fail('Invalid listing status');
        $visible = $d['status'] === 'sold_out' ? 0 : 1;
        $stmt = $pdo->prepare('UPDATE food_listings SET status=?, is_visible=? WHERE id=? AND restaurant_id=?');
        $stmt->execute([$d['status'], $visible, $d['listing_id'], $restaurant['id']]);
        ok(['message'=>'Listing status updated']);
    }
    if (($d['action'] ?? '') === 'availability') {
        require_fields($d, ['availability_status']);
        if (!in_array($d['availability_status'], ['open','closed','temporarily_unavailable'], true)) fail('Invalid availability status');
        $stmt = $pdo->prepare('UPDATE restaurants SET availability_status=? WHERE id=?');
        $stmt->execute([$d['availability_status'], $restaurant['id']]);
        ok(['message'=>'Restaurant availability updated']);
    }
    if (($d['action'] ?? '') === 'update') {
        require_fields($d, ['listing_id', 'title', 'category', 'quantity', 'original_price', 'discounted_price', 'pickup_time', 'expiry_date', 'status']);
        if (!in_array($d['status'], ['available', 'reserved', 'sold_out'], true)) fail('Invalid listing status');
        $imagePath = save_listing_image();
        $pdo->beginTransaction();
        $donation = truthy($d['is_donation'] ?? false);
        $price = $donation ? 0 : $d['discounted_price'];
        $visible = ($d['status'] === 'sold_out' || intval($d['quantity']) <= 0) ? 0 : 1;
        $stmt = $pdo->prepare('UPDATE food_listings SET title=?, description=?, category=?, quantity=?, original_price=?, discounted_price=?, pickup_time=?, pickup_slots=?, expiry_date=?, image_url=?, image_file_path=COALESCE(NULLIF(?, ""), image_file_path), status=?, is_donation=?, is_visible=? WHERE id=? AND restaurant_id=?');
        $stmt->execute([$d['title'],$d['description'] ?? '',$d['category'],$d['quantity'],$d['original_price'],$price,$d['pickup_time'],$d['pickup_slots'] ?? $d['pickup_time'],$d['expiry_date'],$d['image_url'] ?? '',$imagePath,$d['status'],$donation,$visible,$d['listing_id'],$restaurant['id']]);
        save_pickup_slots($pdo, $d['listing_id'], $d['pickup_slots'] ?? $d['pickup_time']);
        $compliant = truthy($d['temperature_checked'] ?? false) && truthy($d['packaging_sealed'] ?? false) && truthy($d['allergen_labelled'] ?? false) && truthy($d['staff_hygiene_checked'] ?? false) && truthy($d['expiry_verified'] ?? false) && truthy($d['compliance_confirmed'] ?? false);
        $sop = $pdo->prepare('UPDATE hygiene_sops SET preparation_date=?, pickup_deadline=?, temperature_checked=?, packaging_sealed=?, allergen_labelled=?, staff_hygiene_checked=?, expiry_verified=?, compliance_confirmed=?, compliance_status=?, certificate_image=COALESCE(NULLIF(?, ""), certificate_image), notes=? WHERE food_listing_id=? AND restaurant_id=? ORDER BY id DESC LIMIT 1');
        $sop->execute([
            $d['preparation_date'] ?? $d['expiry_date'],
            $d['pickup_deadline'] ?? $d['pickup_time'],
            truthy($d['temperature_checked'] ?? false),
            truthy($d['packaging_sealed'] ?? false),
            truthy($d['allergen_labelled'] ?? false),
            truthy($d['staff_hygiene_checked'] ?? false),
            truthy($d['expiry_verified'] ?? false),
            truthy($d['compliance_confirmed'] ?? false),
            $compliant ? 'compliant' : 'warning',
            $d['certificate_image'] ?? '',
            $d['sop_notes'] ?? '',
            $d['listing_id'],
            $restaurant['id']
        ]);
        $exists = $pdo->prepare('SELECT id FROM hygiene_sops WHERE food_listing_id=? AND restaurant_id=? LIMIT 1');
        $exists->execute([$d['listing_id'], $restaurant['id']]);
        if (!$exists->fetch(PDO::FETCH_ASSOC)) {
            $insertSop = $pdo->prepare('INSERT INTO hygiene_sops(restaurant_id,food_listing_id,date_submitted,preparation_date,pickup_deadline,temperature_checked,packaging_sealed,allergen_labelled,staff_hygiene_checked,expiry_verified,compliance_confirmed,compliance_status,admin_status,certificate_image,notes) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)');
            $insertSop->execute([$restaurant['id'],$d['listing_id'],date('Y-m-d'),$d['preparation_date'] ?? $d['expiry_date'],$d['pickup_deadline'] ?? $d['pickup_time'],truthy($d['temperature_checked'] ?? false),truthy($d['packaging_sealed'] ?? false),truthy($d['allergen_labelled'] ?? false),truthy($d['staff_hygiene_checked'] ?? false),truthy($d['expiry_verified'] ?? false),truthy($d['compliance_confirmed'] ?? false),$compliant ? 'compliant' : 'warning','pending',$d['certificate_image'] ?? '',$d['sop_notes'] ?? '']);
        }
        $pdo->commit();
        ok(['message'=>'Listing updated','image_file_path'=>$imagePath]);
    }
    require_fields($d, ['title', 'category', 'quantity', 'original_price', 'discounted_price', 'pickup_time', 'expiry_date']);
    $imagePath = save_listing_image();
    $pdo->beginTransaction();
    $donation = truthy($d['is_donation'] ?? false);
    $price = $donation ? 0 : $d['discounted_price'];
    $stmt = $pdo->prepare('INSERT INTO food_listings(restaurant_id,title,description,category,quantity,original_price,discounted_price,pickup_time,pickup_slots,expiry_date,image_url,image_file_path,status,is_donation,is_visible) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)');
    $stmt->execute([$restaurant['id'],$d['title'],$d['description'] ?? '',$d['category'],$d['quantity'],$d['original_price'],$price,$d['pickup_time'],$d['pickup_slots'] ?? $d['pickup_time'],$d['expiry_date'],$d['image_url'] ?? '', $imagePath, 'available',$donation,1]);
    $listingId = $pdo->lastInsertId();
    save_pickup_slots($pdo, $listingId, $d['pickup_slots'] ?? $d['pickup_time']);
    $compliant = truthy($d['temperature_checked'] ?? false) && truthy($d['packaging_sealed'] ?? false) && truthy($d['allergen_labelled'] ?? false) && truthy($d['staff_hygiene_checked'] ?? false) && truthy($d['expiry_verified'] ?? false) && truthy($d['compliance_confirmed'] ?? false);
    $sop = $pdo->prepare('INSERT INTO hygiene_sops(restaurant_id,food_listing_id,date_submitted,preparation_date,pickup_deadline,temperature_checked,packaging_sealed,allergen_labelled,staff_hygiene_checked,expiry_verified,compliance_confirmed,compliance_status,admin_status,certificate_image,notes) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)');
    $sop->execute([
        $restaurant['id'],
        $listingId,
        date('Y-m-d'),
        $d['preparation_date'] ?? $d['expiry_date'],
        $d['pickup_deadline'] ?? $d['pickup_time'],
        truthy($d['temperature_checked'] ?? false),
        truthy($d['packaging_sealed'] ?? false),
        truthy($d['allergen_labelled'] ?? false),
        truthy($d['staff_hygiene_checked'] ?? false),
        truthy($d['expiry_verified'] ?? false),
        truthy($d['compliance_confirmed'] ?? false),
        $compliant ? 'compliant' : 'warning',
        'pending',
        $d['certificate_image'] ?? '',
        $d['sop_notes'] ?? ''
    ]);
    $pdo->commit();
    ok(['message'=>'Listing created','image_file_path'=>$imagePath]);
}
fail('Method not allowed', 405);
?>
