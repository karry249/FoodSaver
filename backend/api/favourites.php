<?php
require_once __DIR__.'/helpers.php';
require_once __DIR__.'/../config/db.php';
ensure_advanced_schema($pdo);

$user = require_login();
if ($user['role'] !== 'customer') fail('Only customers can manage favourites', 403);

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    $stmt = $pdo->prepare("SELECT fav.id AS favourite_id, fav.created_at AS favourited_at,
        f.*, r.restaurant_name, r.cuisine, r.hygiene_rating, r.availability_status
        FROM favourites fav
        JOIN food_listings f ON fav.listing_id=f.id
        JOIN restaurants r ON f.restaurant_id=r.id
        WHERE fav.customer_id=?
        ORDER BY fav.id DESC");
    $stmt->execute([$user['id']]);
    ok(['favourites'=>$stmt->fetchAll(PDO::FETCH_ASSOC)]);
}

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $data = body();
    require_fields($data, ['listing_id']);
    if (($data['action'] ?? 'add') === 'remove') {
        $stmt = $pdo->prepare('DELETE FROM favourites WHERE customer_id=? AND listing_id=?');
        $stmt->execute([$user['id'], intval($data['listing_id'])]);
        ok(['message'=>'Favourite removed']);
    }
    $stmt = $pdo->prepare('INSERT IGNORE INTO favourites(customer_id,listing_id) VALUES(?,?)');
    $stmt->execute([$user['id'], intval($data['listing_id'])]);
    create_notification($pdo, $user['id'], 'Item added to favourites', 'Saved this listing to your FoodSaver favourites.', 'favourite', 'customer');
    ok(['message'=>'Favourite saved']);
}

fail('Method not allowed', 405);
?>
