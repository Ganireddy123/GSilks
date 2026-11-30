USE `defaultdb`;

ALTER TABLE `categories`
  ADD COLUMN `sort_order` INT NOT NULL DEFAULT 0;

ALTER TABLE `products`
  ADD COLUMN `fabric` VARCHAR(120) NULL,
  ADD COLUMN `weave` VARCHAR(120) NULL,
  ADD COLUMN `occasion` VARCHAR(40) NULL,
  ADD COLUMN `compare_at_price` DECIMAL(10,2) NULL,
  ADD COLUMN `stock_quantity` INT UNSIGNED NOT NULL DEFAULT 0,
  ADD COLUMN `images` JSON NULL,
  ADD COLUMN `is_new_arrival` BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN `care_instructions` TEXT NULL,
  ADD COLUMN `weight_grams` INT UNSIGNED NULL,
  ADD COLUMN `status` ENUM('active', 'draft', 'archived') NOT NULL DEFAULT 'active';

UPDATE `products`
SET `fabric` = `material`,
    `compare_at_price` = `original_price`,
    `stock_quantity` = `stock`,
    `images` = CASE
      WHEN `image_url` IS NULL OR `image_url` = '' THEN JSON_ARRAY()
      ELSE JSON_ARRAY(`image_url`)
    END,
    `status` = IF(`is_active` = 1, 'active', 'archived');

ALTER TABLE `users`
  ADD COLUMN `can_order` BOOLEAN NOT NULL DEFAULT TRUE;

ALTER TABLE `orders`
  MODIFY COLUMN `order_status` ENUM('PENDING', 'CONFIRMED', 'PACKED', 'SHIPPED', 'DELIVERED', 'CANCELLED') NOT NULL DEFAULT 'PENDING',
  ADD COLUMN `customer_name` VARCHAR(100) NULL,
  ADD COLUMN `customer_email` VARCHAR(150) NULL,
  ADD COLUMN `customer_phone` VARCHAR(20) NULL,
  ADD COLUMN `subtotal` DECIMAL(12,2) NOT NULL DEFAULT 0,
  ADD COLUMN `shipping_fee` DECIMAL(10,2) NOT NULL DEFAULT 0,
  ADD COLUMN `payment_method` VARCHAR(40) NULL,
  ADD COLUMN `cancelled_at` TIMESTAMP NULL,
  ADD COLUMN `cancelled_reason` TEXT NULL,
  ADD COLUMN `stripe_checkout_session_id` VARCHAR(255) NULL,
  ADD COLUMN `stripe_payment_intent_id` VARCHAR(255) NULL,
  ADD UNIQUE KEY `uq_orders_stripe_session` (`stripe_checkout_session_id`);

UPDATE `orders` o
JOIN `users` u ON u.id = o.user_id
SET o.customer_name = u.name,
    o.customer_email = u.email,
    o.customer_phone = COALESCE(o.shipping_phone, u.phone, ''),
    o.subtotal = o.total_amount;

ALTER TABLE `order_items`
  ADD COLUMN `product_slug` VARCHAR(300) NULL,
  ADD COLUMN `image_url` VARCHAR(500) NULL,
  ADD COLUMN `unit_price` DECIMAL(10,2) NULL,
  ADD COLUMN `line_total` DECIMAL(12,2) NULL;

UPDATE `order_items` oi
LEFT JOIN `products` p ON p.id = oi.product_id
SET oi.product_slug = p.slug,
    oi.image_url = p.image_url,
    oi.unit_price = oi.product_price,
    oi.line_total = oi.subtotal;

CREATE TABLE `addresses` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id` BIGINT UNSIGNED NOT NULL,
  `label` VARCHAR(80) NOT NULL DEFAULT 'Home',
  `full_name` VARCHAR(100) NOT NULL,
  `phone` VARCHAR(20) NOT NULL,
  `line1` VARCHAR(255) NOT NULL,
  `line2` VARCHAR(255) NULL,
  `city` VARCHAR(100) NOT NULL,
  `state` VARCHAR(100) NOT NULL,
  `pincode` VARCHAR(20) NOT NULL,
  `is_default` BOOLEAN NOT NULL DEFAULT FALSE,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_addresses_user_id` (`user_id`),
  CONSTRAINT `fk_addresses_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `wishlist_items` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id` BIGINT UNSIGNED NOT NULL,
  `product_id` BIGINT UNSIGNED NOT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_wishlist_user_product` (`user_id`, `product_id`),
  CONSTRAINT `fk_wishlist_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_wishlist_product` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `order_status_events` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `order_id` BIGINT UNSIGNED NOT NULL,
  `status` VARCHAR(30) NOT NULL,
  `note` TEXT NULL,
  `created_by` BIGINT UNSIGNED NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_order_status_events_order_id` (`order_id`),
  CONSTRAINT `fk_order_status_events_order` FOREIGN KEY (`order_id`) REFERENCES `orders` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_order_status_events_user` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `store_settings` (
  `id` TINYINT UNSIGNED NOT NULL,
  `brand_name` VARCHAR(120) NOT NULL DEFAULT 'GSilks',
  `tagline` VARCHAR(255) NOT NULL DEFAULT '',
  `brand_story` TEXT NOT NULL,
  `announcement` VARCHAR(255) NOT NULL DEFAULT '',
  `whatsapp_number` VARCHAR(30) NOT NULL DEFAULT '',
  `support_email` VARCHAR(150) NOT NULL DEFAULT '',
  `support_phone` VARCHAR(30) NOT NULL DEFAULT '',
  `instagram_url` VARCHAR(500) NOT NULL DEFAULT '',
  `shipping_fee` DECIMAL(10,2) NOT NULL DEFAULT 0,
  `free_shipping_threshold` DECIMAL(10,2) NOT NULL DEFAULT 0,
  `order_prefix` VARCHAR(20) NOT NULL DEFAULT 'GS',
  `shipping_policy` TEXT NOT NULL,
  `return_policy` TEXT NOT NULL,
  `privacy_policy` TEXT NOT NULL,
  `terms_text` TEXT NOT NULL,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `chk_store_settings_singleton` CHECK (`id` = 1)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `store_settings` (`id`, `brand_story`, `shipping_policy`, `return_policy`, `privacy_policy`, `terms_text`)
VALUES (1, '', '', '', '', '');

CREATE TABLE `newsletter_subscribers` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `email` VARCHAR(150) NOT NULL,
  `source` VARCHAR(80) NOT NULL DEFAULT 'footer',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_newsletter_email` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `order_status_events` (`order_id`, `status`, `note`, `created_by`, `created_at`)
SELECT o.id, o.order_status, 'Existing order imported during the storefront feature migration.', NULL, o.created_at
FROM `orders` o
WHERE NOT EXISTS (
  SELECT 1 FROM `order_status_events` e WHERE e.order_id = o.id
);
