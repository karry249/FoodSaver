<?php
require_once __DIR__.'/helpers.php';
require_once __DIR__.'/../config/db.php';
$action = $_GET['action'] ?? '';
if ($action === 'me') { ok(['user' => $_SESSION['user'] ?? null]); }
if ($action === 'logout') { session_destroy(); ok(['message'=>'Logged out']); }
$data = body();
if ($action === 'login') {
    require_fields($data, ['email', 'password']);
    $stmt = $pdo->prepare('SELECT * FROM users WHERE email=? LIMIT 1');
    $stmt->execute([$data['email'] ?? '']);
    $user = $stmt->fetch(PDO::FETCH_ASSOC);
    if (!$user || !password_verify($data['password'] ?? '', $user['password'])) fail('Invalid email or password');
    $_SESSION['user'] = ['id'=>$user['id'], 'name'=>$user['name'], 'email'=>$user['email'], 'role'=>$user['role']];
    ok(['user'=>$_SESSION['user']]);
}
if ($action === 'register') {
    require_fields($data, ['name', 'email', 'password']);
    $role = in_array($data['role'] ?? 'customer', ['customer','restaurant']) ? $data['role'] : 'customer';
    if ($role === 'restaurant') require_fields($data, ['restaurant_name']);
    $hash = password_hash($data['password'] ?? 'password123', PASSWORD_DEFAULT);
    $stmt = $pdo->prepare('INSERT INTO users(name,email,password,role,phone,address) VALUES(?,?,?,?,?,?)');
    try { $stmt->execute([$data['name'],$data['email'],$hash,$role,$data['phone'] ?? '',$data['address'] ?? '']); }
    catch(Exception $e) { fail('Email already exists or missing required details'); }
    $id = $pdo->lastInsertId();
    if ($role === 'restaurant') {
        $stmt2 = $pdo->prepare('INSERT INTO restaurants(user_id,restaurant_name,cuisine,verified) VALUES(?,?,?,0)');
        $stmt2->execute([$id, $data['restaurant_name'] ?? $data['name'], $data['cuisine'] ?? 'General']);
    }
    ok(['message'=>'Registration successful']);
}
fail('Unknown auth action');
?>
