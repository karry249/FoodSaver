CREATE DATABASE IF NOT EXISTS foodsaver_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE foodsaver_db;

DROP TABLE IF EXISTS reviews;
DROP TABLE IF EXISTS order_status_history;
DROP TABLE IF EXISTS notifications;
DROP TABLE IF EXISTS favourites;
DROP TABLE IF EXISTS pickup_slots;
DROP TABLE IF EXISTS hygiene_reports;
DROP TABLE IF EXISTS hygiene_sops;
DROP TABLE IF EXISTS reservations;
DROP TABLE IF EXISTS food_listings;
DROP TABLE IF EXISTS restaurants;
DROP TABLE IF EXISTS contact_messages;
DROP TABLE IF EXISTS users;

CREATE TABLE users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(120) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL,
  role ENUM('customer','restaurant','admin') NOT NULL DEFAULT 'customer',
  phone VARCHAR(30),
  address VARCHAR(255),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE restaurants (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  restaurant_name VARCHAR(150) NOT NULL,
  cuisine VARCHAR(80),
  hygiene_rating DECIMAL(2,1) DEFAULT 5.0,
  availability_status ENUM('open','closed','temporarily_unavailable') DEFAULT 'open',
  verified TINYINT(1) DEFAULT 0,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE food_listings (
  id INT AUTO_INCREMENT PRIMARY KEY,
  restaurant_id INT NOT NULL,
  title VARCHAR(150) NOT NULL,
  description TEXT,
  category VARCHAR(80),
  quantity INT NOT NULL DEFAULT 1,
  original_price DECIMAL(10,2) NOT NULL,
  discounted_price DECIMAL(10,2) NOT NULL,
  pickup_time VARCHAR(80) NOT NULL,
  pickup_slots TEXT NULL,
  expiry_date DATE NOT NULL,
  image_url VARCHAR(255),
  image_file_path VARCHAR(255),
  is_donation TINYINT(1) DEFAULT 0,
  is_visible TINYINT(1) DEFAULT 1,
  status ENUM('available','reserved','sold_out') DEFAULT 'available',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (restaurant_id) REFERENCES restaurants(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE reservations (
  id INT AUTO_INCREMENT PRIMARY KEY,
  customer_id INT NOT NULL,
  listing_id INT NOT NULL,
  quantity INT NOT NULL DEFAULT 1,
  total_amount DECIMAL(10,2) NOT NULL,
  payment_status ENUM('pending','paid','failed','refunded') DEFAULT 'pending',
  pickup_status ENUM('reserved','ready','picked_up','cancelled') DEFAULT 'reserved',
  order_status ENUM('pending','confirmed','preparing','ready_for_pickup','completed','cancelled') DEFAULT 'pending',
  pickup_slot VARCHAR(80),
  transaction_id VARCHAR(80),
  card_last4 VARCHAR(4),
  paid_at DATETIME,
  reservation_code VARCHAR(20) NOT NULL UNIQUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (customer_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (listing_id) REFERENCES food_listings(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE pickup_slots (
  id INT AUTO_INCREMENT PRIMARY KEY,
  listing_id INT NOT NULL,
  slot_label VARCHAR(80) NOT NULL,
  is_available TINYINT(1) DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (listing_id) REFERENCES food_listings(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE favourites (
  id INT AUTO_INCREMENT PRIMARY KEY,
  customer_id INT NOT NULL,
  listing_id INT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY unique_favourite (customer_id, listing_id),
  FOREIGN KEY (customer_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (listing_id) REFERENCES food_listings(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE notifications (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  role VARCHAR(30),
  title VARCHAR(150) NOT NULL,
  message TEXT NOT NULL,
  type VARCHAR(50) DEFAULT 'info',
  is_read TINYINT(1) DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE order_status_history (
  id INT AUTO_INCREMENT PRIMARY KEY,
  reservation_id INT NOT NULL,
  status VARCHAR(40) NOT NULL,
  note TEXT,
  created_by INT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (reservation_id) REFERENCES reservations(id) ON DELETE CASCADE,
  FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE hygiene_sops (
  id INT AUTO_INCREMENT PRIMARY KEY,
  restaurant_id INT NOT NULL,
  food_listing_id INT NULL,
  date_submitted DATE NOT NULL,
  preparation_date DATE NULL,
  pickup_deadline VARCHAR(80),
  temperature_checked TINYINT(1) DEFAULT 0,
  packaging_sealed TINYINT(1) DEFAULT 0,
  allergen_labelled TINYINT(1) DEFAULT 0,
  staff_hygiene_checked TINYINT(1) DEFAULT 0,
  expiry_verified TINYINT(1) DEFAULT 0,
  compliance_confirmed TINYINT(1) DEFAULT 0,
  compliance_status ENUM('pending','compliant','warning','unsafe') DEFAULT 'pending',
  admin_status ENUM('pending','approved','rejected','flagged') DEFAULT 'pending',
  certificate_image LONGTEXT,
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (restaurant_id) REFERENCES restaurants(id) ON DELETE CASCADE,
  FOREIGN KEY (food_listing_id) REFERENCES food_listings(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE hygiene_reports (
  id INT AUTO_INCREMENT PRIMARY KEY,
  listing_id INT NOT NULL,
  customer_id INT NULL,
  restaurant_id INT NOT NULL,
  concern TEXT NOT NULL,
  status ENUM('new','approved','rejected','flagged') DEFAULT 'new',
  admin_note TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (listing_id) REFERENCES food_listings(id) ON DELETE CASCADE,
  FOREIGN KEY (customer_id) REFERENCES users(id) ON DELETE SET NULL,
  FOREIGN KEY (restaurant_id) REFERENCES restaurants(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE reviews (
  id INT AUTO_INCREMENT PRIMARY KEY,
  reservation_id INT NULL,
  listing_id INT NOT NULL,
  customer_id INT NOT NULL,
  restaurant_id INT NOT NULL,
  rating INT NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (reservation_id) REFERENCES reservations(id) ON DELETE SET NULL,
  FOREIGN KEY (listing_id) REFERENCES food_listings(id) ON DELETE CASCADE,
  FOREIGN KEY (customer_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (restaurant_id) REFERENCES restaurants(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE contact_messages (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(120) NOT NULL,
  message TEXT NOT NULL,
  status ENUM('new','reviewed','closed') DEFAULT 'new',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

INSERT INTO users (name,email,password,role,phone,address) VALUES
('Admin User','admin@foodsaver.com','$2y$12$1wOgnLxCrxHgk549XQeaz.0okAcD3uKUtmesO3cLCqNEzbVQ19jne','admin','0400000000','Sydney'),
('Student Customer','customer@foodsaver.com','$2y$12$1wOgnLxCrxHgk549XQeaz.0okAcD3uKUtmesO3cLCqNEzbVQ19jne','customer','0411111111','Sydney CBD'),
('Green Bowl Manager','restaurant@foodsaver.com','$2y$12$1wOgnLxCrxHgk549XQeaz.0okAcD3uKUtmesO3cLCqNEzbVQ19jne','restaurant','0422222222','Darlinghurst'),
('Harbour Bakery Manager','bakery@foodsaver.com','$2y$12$1wOgnLxCrxHgk549XQeaz.0okAcD3uKUtmesO3cLCqNEzbVQ19jne','restaurant','0433333333','Surry Hills');

INSERT INTO restaurants (user_id, restaurant_name, cuisine, hygiene_rating, verified) VALUES
(3,'Green Bowl Cafe','Healthy Meals',4.8,1),
(4,'Harbour Bakery','Bakery',4.7,1);

INSERT INTO food_listings (restaurant_id,title,description,category,quantity,original_price,discounted_price,pickup_time,pickup_slots,expiry_date,image_url,status,is_donation,is_visible) VALUES
(1,'Veggie Rice Bowl','Fresh rice bowl with vegetables, sealed and ready for pickup.','Vegetarian',8,16.00,7.50,'5:00 PM - 7:00 PM','5:00 PM - 5:30 PM, 5:30 PM - 6:00 PM, 6:00 PM - 7:00 PM',CURDATE(),'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=900&q=80','available',0,1),
(1,'Paneer Wrap Combo','Paneer wraps packed safely with allergen label.','Halal',4,14.00,6.50,'6:00 PM - 8:00 PM','6:00 PM - 6:30 PM, 7:00 PM - 8:00 PM',CURDATE(),'https://images.unsplash.com/photo-1604908176997-125f25cc6f3d?auto=format&fit=crop&w=900&q=80','available',0,1),
(2,'Bakery Surprise Bag','Mixed pastries and bread from today batch.','Bakery',5,18.00,6.00,'4:30 PM - 6:30 PM','4:30 PM - 5:00 PM, 5:30 PM - 6:30 PM',CURDATE(),'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=900&q=80','available',0,1),
(2,'Cafe Lunch Pack','Sandwich, fruit and a small dessert packed for pickup.','Meals',6,19.50,8.00,'2:30 PM - 5:00 PM','2:30 PM - 3:30 PM, 4:00 PM - 5:00 PM',CURDATE(),'https://images.unsplash.com/photo-1528735602780-2552fd46c7af?auto=format&fit=crop&w=900&q=80','available',0,1);

INSERT INTO pickup_slots (listing_id,slot_label,is_available) VALUES
(1,'5:00 PM - 5:30 PM',1),(1,'5:30 PM - 6:00 PM',1),(1,'6:00 PM - 7:00 PM',1),
(2,'6:00 PM - 6:30 PM',1),(2,'7:00 PM - 8:00 PM',1),
(3,'4:30 PM - 5:00 PM',1),(3,'5:30 PM - 6:30 PM',1),
(4,'2:30 PM - 3:30 PM',1),(4,'4:00 PM - 5:00 PM',1);

INSERT INTO hygiene_sops (restaurant_id,food_listing_id,date_submitted,preparation_date,pickup_deadline,temperature_checked,packaging_sealed,allergen_labelled,staff_hygiene_checked,expiry_verified,compliance_confirmed,compliance_status,admin_status,certificate_image,notes) VALUES
(1,1,CURDATE(),CURDATE(),'5:00 PM - 7:00 PM',1,1,1,1,1,1,'compliant','approved','','All surplus meals chilled, labelled and sealed before listing.'),
(1,2,CURDATE(),CURDATE(),'6:00 PM - 8:00 PM',1,1,1,1,1,1,'compliant','approved','','Paneer wraps packed with visible allergen labels.'),
(2,3,CURDATE(),CURDATE(),'4:30 PM - 6:30 PM',1,1,1,1,1,1,'compliant','approved','','Bakery items packed in dated bags with allergen labels.'),
(2,4,CURDATE(),CURDATE(),'2:30 PM - 5:00 PM',1,1,1,1,1,1,'compliant','approved','','Lunch packs sealed after preparation.');

INSERT INTO hygiene_reports (listing_id,customer_id,restaurant_id,concern,status,admin_note) VALUES
(2,2,1,'Please double-check the allergen label for dairy-sensitive customers.','new','');

INSERT INTO reviews (reservation_id,listing_id,customer_id,restaurant_id,rating,comment) VALUES
(NULL,1,2,1,5,'Fresh, easy pickup and very good value.'),
(NULL,2,2,1,4,'Good portion size and the allergen label was clear.'),
(NULL,3,2,2,5,'The pastries were packed neatly and still tasted fresh.');

INSERT INTO contact_messages (name,email,message,status) VALUES
('Demo Visitor','visitor@example.com','Can you add more pickup suburbs?','new');
