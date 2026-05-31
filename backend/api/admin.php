<?php
require_once __DIR__.'/helpers.php';
require_once __DIR__.'/../config/db.php';
ensure_advanced_schema($pdo);
$user = require_role('admin');
$data = body();

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    if (($data['action'] ?? '') === 'sop_status') {
        require_fields($data, ['sop_id', 'admin_status']);
        if (!in_array($data['admin_status'], ['pending','approved','rejected','flagged'], true)) fail('Invalid SOP status');
        $compliance = $data['admin_status'] === 'flagged' || $data['admin_status'] === 'rejected' ? 'unsafe' : 'compliant';
        $stmt = $pdo->prepare('UPDATE hygiene_sops SET admin_status=?, compliance_status=? WHERE id=?');
        $stmt->execute([$data['admin_status'], $compliance, intval($data['sop_id'])]);
        ok(['message'=>'Hygiene status updated']);
    }
    if (($data['action'] ?? '') === 'report_status') {
        require_fields($data, ['report_id', 'status']);
        if (!in_array($data['status'], ['new','approved','rejected','flagged'], true)) fail('Invalid report status');
        $stmt = $pdo->prepare('UPDATE hygiene_reports SET status=?, admin_note=? WHERE id=?');
        $stmt->execute([$data['status'], $data['admin_note'] ?? '', intval($data['report_id'])]);
        if ($data['status'] === 'flagged') {
            $pdo->prepare('UPDATE hygiene_sops h JOIN hygiene_reports hr ON h.food_listing_id=hr.listing_id SET h.compliance_status="unsafe", h.admin_status="flagged" WHERE hr.id=?')->execute([intval($data['report_id'])]);
        }
        ok(['message'=>'Report status updated']);
    }
    fail('Unknown admin action');
}

$users = $pdo->query('SELECT id,name,email,role,created_at FROM users ORDER BY id DESC')->fetchAll(PDO::FETCH_ASSOC);
$listings = $pdo->query('SELECT COUNT(*) AS total FROM food_listings')->fetch(PDO::FETCH_ASSOC)['total'];
$soldOutListings = $pdo->query('SELECT COUNT(*) AS total FROM food_listings WHERE status="sold_out" OR quantity <= 0')->fetch(PDO::FETCH_ASSOC)['total'];
$reservations = $pdo->query('SELECT COUNT(*) AS total FROM reservations')->fetch(PDO::FETCH_ASSOC)['total'];
$restaurants = $pdo->query('SELECT COUNT(*) AS total FROM restaurants')->fetch(PDO::FETCH_ASSOC)['total'];
$sops = $pdo->query('SELECT COUNT(*) AS total FROM hygiene_sops')->fetch(PDO::FETCH_ASSOC)['total'];
$unsafe = $pdo->query('SELECT COUNT(*) AS total FROM hygiene_sops WHERE compliance_status IN ("warning","unsafe") OR admin_status IN ("pending","flagged","rejected")')->fetch(PDO::FETCH_ASSOC)['total'];
$hygieneReports = $pdo->query('SELECT COUNT(*) AS total FROM hygiene_reports WHERE status IN ("new","flagged")')->fetch(PDO::FETCH_ASSOC)['total'];
$messages = $pdo->query('SELECT COUNT(*) AS total FROM contact_messages WHERE status="new"')->fetch(PDO::FETCH_ASSOC)['total'];
$revenue = $pdo->query('SELECT COALESCE(SUM(total_amount),0) AS total FROM reservations WHERE payment_status="paid"')->fetch(PDO::FETCH_ASSOC)['total'];
$reviews = $pdo->query('SELECT COUNT(*) AS total FROM reviews')->fetch(PDO::FETCH_ASSOC)['total'];
$mealsSaved = $pdo->query("SELECT COALESCE(SUM(quantity),0) AS total FROM reservations WHERE order_status IN ('confirmed','ready_for_pickup','completed') OR payment_status='paid'")->fetch(PDO::FETCH_ASSOC)['total'];
$sopRows = $pdo->query("SELECT h.*, f.title AS listing_title, r.restaurant_name
    FROM hygiene_sops h
    LEFT JOIN food_listings f ON h.food_listing_id=f.id
    JOIN restaurants r ON h.restaurant_id=r.id
    ORDER BY h.id DESC LIMIT 25")->fetchAll(PDO::FETCH_ASSOC);
$reports = $pdo->query("SELECT hr.*, f.title AS listing_title, r.restaurant_name, u.name AS customer_name
    FROM hygiene_reports hr
    JOIN food_listings f ON hr.listing_id=f.id
    JOIN restaurants r ON hr.restaurant_id=r.id
    LEFT JOIN users u ON hr.customer_id=u.id
    ORDER BY hr.id DESC LIMIT 25")->fetchAll(PDO::FETCH_ASSOC);
$soldOutRows = $pdo->query("SELECT f.id, f.title, f.quantity, f.status, f.discounted_price, f.image_url, f.image_file_path, f.created_at, r.restaurant_name
    FROM food_listings f
    JOIN restaurants r ON f.restaurant_id=r.id
    WHERE f.status='sold_out' OR f.quantity <= 0
    ORDER BY f.id DESC LIMIT 25")->fetchAll(PDO::FETCH_ASSOC);
$listingRecords = $pdo->query("SELECT f.id, f.title, f.description, f.category, f.quantity, f.original_price, f.discounted_price, f.pickup_time, f.expiry_date, f.image_url, f.image_file_path, f.status, f.created_at, r.restaurant_name
    FROM food_listings f
    JOIN restaurants r ON f.restaurant_id=r.id
    ORDER BY f.id DESC LIMIT 30")->fetchAll(PDO::FETCH_ASSOC);
$reservationRows = $pdo->query("SELECT res.id, res.quantity, res.total_amount, res.payment_status, res.pickup_status, res.order_status, res.pickup_slot, res.reservation_code, res.created_at,
        f.title, r.restaurant_name, u.name AS customer_name
    FROM reservations res
    JOIN food_listings f ON res.listing_id=f.id
    JOIN restaurants r ON f.restaurant_id=r.id
    JOIN users u ON res.customer_id=u.id
    ORDER BY res.id DESC LIMIT 40")->fetchAll(PDO::FETCH_ASSOC);
ok(['users'=>$users,'hygiene_sops'=>$sopRows,'hygiene_reports'=>$reports,'sold_out_listings'=>$soldOutRows,'listing_records'=>$listingRecords,'reservations'=>$reservationRows,'impact'=>['meals_saved'=>(int)$mealsSaved,'food_waste_kg'=>round($mealsSaved * 0.45, 1),'co2_saved_kg'=>round($mealsSaved * 1.2, 1)],'stats'=>['listings'=>$listings,'sold_out_listings'=>$soldOutListings,'reservations'=>$reservations,'restaurants'=>$restaurants,'sops'=>$sops,'unsafe'=>$unsafe,'hygiene_reports'=>$hygieneReports,'messages'=>$messages,'revenue'=>$revenue,'reviews'=>$reviews]]);
?>
