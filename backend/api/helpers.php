<?php
session_start();
header('Content-Type: application/json');
$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
$allowedOrigins = [
    'http://localhost:5173',
    'http://127.0.0.1:5173',
    'http://localhost:4173',
    'http://127.0.0.1:4173'
];
if (in_array($origin, $allowedOrigins, true)) {
    header("Access-Control-Allow-Origin: $origin");
}
header('Access-Control-Allow-Credentials: true');
header('Access-Control-Allow-Headers: Content-Type');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { exit; }
function body() { return json_decode(file_get_contents('php://input'), true) ?? []; }
function ok($data = []) { echo json_encode(array_merge(['success'=>true], $data)); exit; }
function fail($message, $code = 400) { http_response_code($code); echo json_encode(['success'=>false,'message'=>$message]); exit; }
function require_login() { if (!isset($_SESSION['user'])) fail('Login required', 401); return $_SESSION['user']; }
function require_role($role) { $u = require_login(); if ($u['role'] !== $role && $u['role'] !== 'admin') fail('Access denied', 403); return $u; }
function require_fields($data, $fields) {
    foreach ($fields as $field) {
        if (!isset($data[$field]) || trim((string)$data[$field]) === '') {
            fail("Missing required field: $field");
        }
    }
}
function reservation_code() { return 'FS'.strtoupper(substr(bin2hex(random_bytes(8)), 0, 8)); }
function table_exists($pdo, $table) {
    $stmt = $pdo->prepare('SELECT COUNT(*) FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ?');
    $stmt->execute([$table]);
    return (int)$stmt->fetchColumn() > 0;
}
function column_exists($pdo, $table, $column) {
    $stmt = $pdo->prepare('SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?');
    $stmt->execute([$table, $column]);
    return (int)$stmt->fetchColumn() > 0;
}
function ensure_column($pdo, $table, $column, $definition) {
    if (!column_exists($pdo, $table, $column)) {
        $pdo->exec("ALTER TABLE `$table` ADD COLUMN `$column` $definition");
    }
}
function ensure_advanced_schema($pdo) {
    static $done = false;
    if ($done) return;
    $done = true;

    ensure_column($pdo, 'restaurants', 'availability_status', "ENUM('open','closed','temporarily_unavailable') DEFAULT 'open'");
    ensure_column($pdo, 'food_listings', 'pickup_slots', 'TEXT NULL');
    ensure_column($pdo, 'food_listings', 'is_donation', 'TINYINT(1) DEFAULT 0');
    ensure_column($pdo, 'food_listings', 'is_visible', 'TINYINT(1) DEFAULT 1');
    ensure_column($pdo, 'reservations', 'order_status', "ENUM('pending','confirmed','preparing','ready_for_pickup','completed','cancelled') DEFAULT 'pending'");
    ensure_column($pdo, 'reservations', 'pickup_slot', 'VARCHAR(80) NULL');
    ensure_column($pdo, 'reservations', 'transaction_id', 'VARCHAR(80) NULL');
    ensure_column($pdo, 'reservations', 'card_last4', 'VARCHAR(4) NULL');
    ensure_column($pdo, 'reservations', 'paid_at', 'DATETIME NULL');

    $pdo->exec("CREATE TABLE IF NOT EXISTS favourites (
        id INT AUTO_INCREMENT PRIMARY KEY,
        customer_id INT NOT NULL,
        listing_id INT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY unique_favourite (customer_id, listing_id),
        FOREIGN KEY (customer_id) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (listing_id) REFERENCES food_listings(id) ON DELETE CASCADE
    ) ENGINE=InnoDB");

    $pdo->exec("CREATE TABLE IF NOT EXISTS notifications (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        role VARCHAR(30) NULL,
        title VARCHAR(150) NOT NULL,
        message TEXT NOT NULL,
        type VARCHAR(50) DEFAULT 'info',
        is_read TINYINT(1) DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    ) ENGINE=InnoDB");

    $pdo->exec("CREATE TABLE IF NOT EXISTS pickup_slots (
        id INT AUTO_INCREMENT PRIMARY KEY,
        listing_id INT NOT NULL,
        slot_label VARCHAR(80) NOT NULL,
        is_available TINYINT(1) DEFAULT 1,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (listing_id) REFERENCES food_listings(id) ON DELETE CASCADE
    ) ENGINE=InnoDB");

    $pdo->exec("CREATE TABLE IF NOT EXISTS order_status_history (
        id INT AUTO_INCREMENT PRIMARY KEY,
        reservation_id INT NOT NULL,
        status VARCHAR(40) NOT NULL,
        note TEXT NULL,
        created_by INT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (reservation_id) REFERENCES reservations(id) ON DELETE CASCADE,
        FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
    ) ENGINE=InnoDB");

    $pdo->exec("UPDATE food_listings SET is_visible=0, status='sold_out' WHERE quantity <= 0");
    $pdo->exec("UPDATE reservations SET order_status = CASE
        WHEN pickup_status='ready' THEN 'ready_for_pickup'
        WHEN pickup_status='picked_up' THEN 'completed'
        WHEN pickup_status='cancelled' THEN 'cancelled'
        ELSE COALESCE(order_status, 'pending')
    END WHERE order_status IS NULL OR order_status='pending'");
}
function create_notification($pdo, $userId, $title, $message, $type = 'info', $role = null) {
    if (!$userId || !table_exists($pdo, 'notifications')) return;
    $stmt = $pdo->prepare('INSERT INTO notifications(user_id,role,title,message,type) VALUES(?,?,?,?,?)');
    $stmt->execute([$userId, $role, $title, $message, $type]);
}
?>
