<?php
require_once __DIR__.'/helpers.php';
require_once __DIR__.'/../config/db.php';
ensure_advanced_schema($pdo);

$method = $_SERVER['REQUEST_METHOD'];

function review_select_sql($where) {
    return "SELECT rev.id, rev.rating, rev.comment, rev.created_at, rev.listing_id, rev.reservation_id,
        u.name AS customer_name, f.title AS listing_title, r.restaurant_name, r.id AS restaurant_id
        FROM reviews rev
        JOIN users u ON rev.customer_id = u.id
        JOIN food_listings f ON rev.listing_id = f.id
        JOIN restaurants r ON rev.restaurant_id = r.id
        $where
        ORDER BY rev.created_at DESC, rev.id DESC";
}

function summary($rows) {
    $count = count($rows);
    if ($count === 0) return ['average' => 0, 'count' => 0];
    $total = array_reduce($rows, fn($carry, $row) => $carry + intval($row['rating']), 0);
    return ['average' => round($total / $count, 1), 'count' => $count];
}

if ($method === 'GET') {
    if (isset($_GET['mine'])) {
        $user = require_role('restaurant');
        $stmt = $pdo->prepare(review_select_sql('WHERE r.user_id=?'));
        $stmt->execute([$user['id']]);
        $rows = $stmt->fetchAll(PDO::FETCH_ASSOC);
        ok(['reviews' => $rows, 'summary' => summary($rows)]);
    }

    if (isset($_GET['listing_id'])) {
        $stmt = $pdo->prepare(review_select_sql('WHERE rev.listing_id=?'));
        $stmt->execute([intval($_GET['listing_id'])]);
        $rows = $stmt->fetchAll(PDO::FETCH_ASSOC);
        ok(['reviews' => $rows, 'summary' => summary($rows)]);
    }

    $stmt = $pdo->query(review_select_sql(''));
    $rows = $stmt->fetchAll(PDO::FETCH_ASSOC);
    ok(['reviews' => $rows, 'summary' => summary($rows)]);
}

if ($method === 'POST') {
    $user = require_login();
    if ($user['role'] !== 'customer') fail('Only customers can post reviews', 403);
    $data = body();
    require_fields($data, ['rating', 'comment']);
    $rating = intval($data['rating']);
    if ($rating < 1 || $rating > 5) fail('Rating must be between 1 and 5');

    if (!empty($data['reservation_id'])) {
        $stmt = $pdo->prepare("SELECT res.id AS reservation_id, f.id AS listing_id, r.id AS restaurant_id
            FROM reservations res
            JOIN food_listings f ON res.listing_id = f.id
            JOIN restaurants r ON f.restaurant_id = r.id
            WHERE res.id=? AND res.customer_id=? LIMIT 1");
        $stmt->execute([intval($data['reservation_id']), $user['id']]);
    } else {
        require_fields($data, ['listing_id']);
        $stmt = $pdo->prepare("SELECT NULL AS reservation_id, f.id AS listing_id, r.id AS restaurant_id
            FROM food_listings f
            JOIN restaurants r ON f.restaurant_id = r.id
            WHERE f.id=? LIMIT 1");
        $stmt->execute([intval($data['listing_id'])]);
    }

    $target = $stmt->fetch(PDO::FETCH_ASSOC);
    if (!$target) fail('Review target not found', 404);

    $stmt = $pdo->prepare('INSERT INTO reviews(reservation_id,listing_id,customer_id,restaurant_id,rating,comment) VALUES(?,?,?,?,?,?)');
    $stmt->execute([
        $target['reservation_id'],
        $target['listing_id'],
        $user['id'],
        $target['restaurant_id'],
        $rating,
        trim($data['comment'])
    ]);
    $restaurantUser = $pdo->prepare('SELECT user_id FROM restaurants WHERE id=?');
    $restaurantUser->execute([$target['restaurant_id']]);
    create_notification($pdo, $restaurantUser->fetchColumn(), 'New customer review', 'A customer posted a new '.$rating.' star review.', 'review', 'restaurant');
    create_notification($pdo, $user['id'], 'Review submitted', 'Thanks for sharing your FoodSaver feedback.', 'review', 'customer');

    ok(['message' => 'Review posted']);
}

fail('Method not allowed', 405);
?>
