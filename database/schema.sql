-- Wood & Epoxy Workshop — MySQL 8 Relational Schema
-- Compatible with XAMPP (MariaDB 10.4+ / MySQL 8.0+)

CREATE DATABASE IF NOT EXISTS wood_epoxy_workshop
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE wood_epoxy_workshop;

CREATE TABLE admins (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(80) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE categories (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL UNIQUE,
  slug VARCHAR(120) NOT NULL UNIQUE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE products (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  category_id INT UNSIGNED NOT NULL,
  name VARCHAR(160) NOT NULL,
  slug VARCHAR(180) NOT NULL UNIQUE,
  short_description VARCHAR(280) NOT NULL,
  description TEXT NOT NULL,
  wood_type VARCHAR(120) DEFAULT '',
  epoxy_color VARCHAR(120) DEFAULT '',
  materials VARCHAR(240) DEFAULT '',
  dimensions VARCHAR(120) DEFAULT '',
  video_url VARCHAR(500) DEFAULT '',
  is_featured TINYINT(1) NOT NULL DEFAULT 0,
  is_published TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_products_category (category_id),
  INDEX idx_products_published_featured (is_published, is_featured),
  CONSTRAINT fk_products_category
    FOREIGN KEY (category_id) REFERENCES categories(id)
    ON UPDATE CASCADE
    ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE product_images (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  product_id INT UNSIGNED NOT NULL,
  file_path VARCHAR(255) NOT NULL,
  is_main TINYINT(1) NOT NULL DEFAULT 0,
  sort_order INT NOT NULL DEFAULT 0,
  INDEX idx_product_images_product (product_id, sort_order),
  CONSTRAINT fk_product_images_product
    FOREIGN KEY (product_id) REFERENCES products(id)
    ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE inquiries (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  product_id INT UNSIGNED NULL,
  inquiry_type ENUM('contact', 'custom_order') NOT NULL DEFAULT 'contact',
  customer_name VARCHAR(120) NOT NULL,
  phone VARCHAR(60) DEFAULT '',
  email VARCHAR(160) DEFAULT '',
  subject VARCHAR(180) DEFAULT '',
  product_type VARCHAR(120) DEFAULT '',
  wood_type VARCHAR(120) DEFAULT '',
  epoxy_color VARCHAR(120) DEFAULT '',
  dimensions VARCHAR(120) DEFAULT '',
  message TEXT NOT NULL,
  reference_image VARCHAR(255) DEFAULT '',
  preferred_channel VARCHAR(40) DEFAULT 'whatsapp',
  status ENUM('new', 'contacted', 'completed', 'cancelled') NOT NULL DEFAULT 'new',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_inquiries_status_type (status, inquiry_type),
  INDEX idx_inquiries_product (product_id),
  CONSTRAINT fk_inquiries_product
    FOREIGN KEY (product_id) REFERENCES products(id)
    ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE product_reviews (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  product_id INT UNSIGNED NOT NULL,
  customer_name VARCHAR(100) NOT NULL,
  rating TINYINT UNSIGNED NOT NULL CHECK (rating BETWEEN 1 AND 5),
  review_message TEXT NOT NULL,
  is_hidden TINYINT(1) NOT NULL DEFAULT 0,
  ip_hash CHAR(64) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_reviews_product_visible (product_id, is_hidden),
  INDEX idx_reviews_ip_created (ip_hash, created_at),
  CONSTRAINT fk_reviews_product
    FOREIGN KEY (product_id) REFERENCES products(id)
    ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE contact_methods (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  type VARCHAR(40) NOT NULL,
  value VARCHAR(255) NOT NULL,
  is_enabled TINYINT(1) NOT NULL DEFAULT 1,
  is_primary TINYINT(1) NOT NULL DEFAULT 0,
  sort_order INT NOT NULL DEFAULT 0
) ENGINE=InnoDB;

CREATE TABLE website_settings (
  setting_key VARCHAR(80) PRIMARY KEY,
  setting_value TEXT NOT NULL
) ENGINE=InnoDB;

-- Sample seed data
INSERT INTO categories (name, slug) VALUES
  ('Dining Tables', 'dining-tables'),
  ('Coffee Tables', 'coffee-tables'),
  ('Console Tables', 'console-tables'),
  ('Serving Boards', 'serving-boards'),
  ('Wall Pieces', 'wall-pieces');

INSERT INTO contact_methods (type, value, is_enabled, is_primary, sort_order) VALUES
  ('whatsapp', '+251911234567', 1, 1, 1),
  ('phone', '+251911234567', 1, 0, 2),
  ('email', 'studio@walnutandresin.com', 1, 0, 3),
  ('telegram', 'https://t.me/walnutandresin', 1, 0, 4),
  ('instagram', 'https://instagram.com/walnutandresin', 1, 0, 5),
  ('facebook', 'https://facebook.com/walnutandresin', 0, 0, 6);
