CREATE DATABASE IF NOT EXISTS ecommerce CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE ecommerce;

/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;
DROP TABLE IF EXISTS `account`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `account` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `google_id` varchar(255) DEFAULT NULL,
  `name` varchar(100) NOT NULL,
  `email` varchar(100) NOT NULL,
  `profile_picture` varchar(255) DEFAULT NULL,
  `bio` text DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `email` (`email`),
  UNIQUE KEY `google_id` (`google_id`),
  KEY `idx_email` (`email`),
  KEY `idx_google_id` (`google_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `account` WRITE;
/*!40000 ALTER TABLE `account` DISABLE KEYS */;
/*!40000 ALTER TABLE `account` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `account_sessions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `account_sessions` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `account_id` int(11) NOT NULL,
  `session_token` varchar(255) NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `expires_at` datetime NOT NULL,
  PRIMARY KEY (`id`),
  KEY `account_id` (`account_id`),
  KEY `idx_session_token` (`session_token`),
  KEY `idx_expires_at` (`expires_at`),
  CONSTRAINT `account_sessions_ibfk_1` FOREIGN KEY (`account_id`) REFERENCES `account` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `account_sessions` WRITE;
/*!40000 ALTER TABLE `account_sessions` DISABLE KEYS */;
/*!40000 ALTER TABLE `account_sessions` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `admin_audit_log`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `admin_audit_log` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `actor_id` int(11) DEFAULT NULL,
  `actor_username` varchar(100) NOT NULL,
  `action` varchar(50) NOT NULL,
  `target_admin_id` int(11) DEFAULT NULL,
  `old_values` text DEFAULT NULL,
  `new_values` text DEFAULT NULL,
  `ip_address` varchar(45) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `idx_admin_audit_created` (`created_at`),
  KEY `idx_admin_audit_target` (`target_admin_id`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `admin_audit_log` WRITE;
/*!40000 ALTER TABLE `admin_audit_log` DISABLE KEYS */;
INSERT INTO `admin_audit_log` (`id`, `actor_id`, `actor_username`, `action`, `target_admin_id`, `old_values`, `new_values`, `ip_address`, `created_at`) VALUES (1,154,'netsmos100','login',NULL,NULL,NULL,'::1','2026-11-02 03:53:35');
/*!40000 ALTER TABLE `admin_audit_log` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `admin_login_attempts`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `admin_login_attempts` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `ip_address` varchar(45) NOT NULL,
  `identity_hash` char(64) NOT NULL,
  `attempted_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `idx_admin_login_ip_time` (`ip_address`,`attempted_at`),
  KEY `idx_admin_login_identity_time` (`identity_hash`,`attempted_at`),
  KEY `idx_admin_login_attempted` (`attempted_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `admin_login_attempts` WRITE;
/*!40000 ALTER TABLE `admin_login_attempts` DISABLE KEYS */;
/*!40000 ALTER TABLE `admin_login_attempts` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `admin_notifications`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `admin_notifications` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `notification_type` varchar(32) NOT NULL,
  `title` varchar(160) NOT NULL,
  `message` varchar(500) NOT NULL,
  `target_url` varchar(255) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `read_at` datetime DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_admin_notifications_unread` (`read_at`,`created_at`),
  KEY `idx_admin_notifications_type` (`notification_type`,`created_at`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `admin_notifications` WRITE;
/*!40000 ALTER TABLE `admin_notifications` DISABLE KEYS */;
INSERT INTO `admin_notifications` (`id`, `notification_type`, `title`, `message`, `target_url`, `created_at`, `read_at`) VALUES (1,'low_stock','Low stock: TREE Stores | MenΓÇÖs, WomenΓÇÖs & KidsΓÇÖ Fashion in Egypt','Stock is now 0 unit(s), at or below its alert threshold.','operations.php?view=inventory','2026-11-02 04:32:07',NULL);
/*!40000 ALTER TABLE `admin_notifications` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `admin_sessions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `admin_sessions` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `admin_id` int(11) NOT NULL,
  `session_hash` char(64) NOT NULL,
  `ip_address` varchar(45) DEFAULT NULL,
  `user_agent` varchar(255) NOT NULL DEFAULT '',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `last_seen_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `expires_at` datetime NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_admin_session_hash` (`session_hash`),
  KEY `idx_admin_session_admin` (`admin_id`),
  KEY `idx_admin_session_expiry` (`expires_at`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `admin_sessions` WRITE;
/*!40000 ALTER TABLE `admin_sessions` DISABLE KEYS */;
INSERT INTO `admin_sessions` (`id`, `admin_id`, `session_hash`, `ip_address`, `user_agent`, `created_at`, `last_seen_at`, `expires_at`) VALUES (1,154,'482677a0f1af5b3768e821752502cf9b4ab198e5ead2e4e01c6b959b23d14843','::1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/156.0.0.0 Safari/537.36','2026-11-02 03:53:35','2026-11-02 05:24:49','2026-11-02 22:53:35');
/*!40000 ALTER TABLE `admin_sessions` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `admin_google_accounts`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `admin_google_accounts` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `admin_id` int(11) NOT NULL,
  `google_email` varchar(255) NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_admin_google_email` (`google_email`),
  UNIQUE KEY `uq_admin_google_account` (`admin_id`,`google_email`),
  KEY `idx_admin_google_admin` (`admin_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

DROP TABLE IF EXISTS `admins`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `admins` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `username` varchar(100) NOT NULL,
  `password` varchar(255) NOT NULL,
  `role` varchar(20) NOT NULL DEFAULT 'admin',
  `permissions` text DEFAULT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT 1,
  PRIMARY KEY (`id`),
  UNIQUE KEY `username` (`username`)
) ENGINE=InnoDB AUTO_INCREMENT=155 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `admins` WRITE;
/*!40000 ALTER TABLE `admins` DISABLE KEYS */;
INSERT INTO `admins` (`id`, `username`, `password`, `role`, `permissions`, `is_active`) VALUES (154,'netsmos100','$2y$10$irn4aO/mzBkAuGRK.fnYwuVT4yI8rcBXUuX.7Qxs.eKhVYBsx95bO','admin',NULL,1);
/*!40000 ALTER TABLE `admins` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `audit_logs`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `audit_logs` (
  `log_id` int(11) NOT NULL AUTO_INCREMENT,
  `user_id` int(11) DEFAULT NULL,
  `action` varchar(50) NOT NULL,
  `table_name` varchar(50) DEFAULT NULL,
  `record_id` int(11) DEFAULT NULL,
  `old_values` text DEFAULT NULL,
  `new_values` text DEFAULT NULL,
  `ip_address` varchar(45) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`log_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `audit_logs` WRITE;
/*!40000 ALTER TABLE `audit_logs` DISABLE KEYS */;
/*!40000 ALTER TABLE `audit_logs` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `customer_profiles`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `customer_profiles` (
  `phone_normalized` varchar(32) NOT NULL,
  `phone_number` varchar(32) NOT NULL,
  `customer_name` varchar(100) NOT NULL,
  `notes` text DEFAULT NULL,
  `is_blocked` tinyint(1) NOT NULL DEFAULT 0,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`phone_normalized`),
  KEY `idx_customer_name` (`customer_name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `customer_profiles` WRITE;
/*!40000 ALTER TABLE `customer_profiles` DISABLE KEYS */;
/*!40000 ALTER TABLE `customer_profiles` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `discount_coupons`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `discount_coupons` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `coupon_code` varchar(40) NOT NULL,
  `discount_type` varchar(12) NOT NULL,
  `discount_value` decimal(10,2) NOT NULL,
  `minimum_subtotal` decimal(10,2) NOT NULL DEFAULT 0.00,
  `max_uses` int(10) unsigned DEFAULT NULL,
  `uses_count` int(10) unsigned NOT NULL DEFAULT 0,
  `starts_at` datetime DEFAULT NULL,
  `expires_at` datetime DEFAULT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT 1,
  `created_by` int(11) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_discount_coupon_code` (`coupon_code`),
  KEY `idx_discount_coupon_active_expiry` (`is_active`,`expires_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `discount_coupons` WRITE;
/*!40000 ALTER TABLE `discount_coupons` DISABLE KEYS */;
/*!40000 ALTER TABLE `discount_coupons` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `inventory_adjustments`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `inventory_adjustments` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `product_id` int(11) DEFAULT NULL,
  `product_name` varchar(255) NOT NULL,
  `change_amount` int(11) NOT NULL,
  `stock_before` int(10) unsigned NOT NULL,
  `stock_after` int(10) unsigned NOT NULL,
  `reason` varchar(255) NOT NULL,
  `actor` varchar(100) NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `idx_inventory_adjustments_product` (`product_id`),
  KEY `idx_inventory_adjustments_created` (`created_at`)
) ENGINE=InnoDB AUTO_INCREMENT=7 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `inventory_adjustments` WRITE;
/*!40000 ALTER TABLE `inventory_adjustments` DISABLE KEYS */;
INSERT INTO `inventory_adjustments` (`id`, `product_id`, `product_name`, `change_amount`, `stock_before`, `stock_after`, `reason`, `actor`, `created_at`) VALUES (1,1,'Jeans',21,0,21,'Initial stock from product form','netsmos100','2026-11-02 04:08:47'),(2,2,'TREE Stores | MenΓÇÖs, WomenΓÇÖs',5,0,5,'Stock changed in product form','netsmos100','2026-11-02 04:33:05'),(3,3,'Diesel Men\'s Jeans: Straight, Tapered, Baggy, Bootcut, Skinny, Wide',45,0,45,'Initial stock from product form','netsmos100','2026-11-02 04:34:06'),(4,4,'Jackets and Hoodies',45,0,45,'Initial stock from product form','netsmos100','2026-11-02 04:35:38'),(5,5,'Men\'s Hoodies',30,0,30,'Initial stock from product form','netsmos100','2026-11-02 04:37:03'),(6,6,'Men\'s Hoodies',30,0,30,'Initial stock from product form','netsmos100','2026-11-02 04:37:03');
/*!40000 ALTER TABLE `inventory_adjustments` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `login`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `login` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `google_id` varchar(255) NOT NULL,
  `name` varchar(255) DEFAULT NULL,
  `email` varchar(255) DEFAULT NULL,
  `picture` text DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `google_id` (`google_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `login` WRITE;
/*!40000 ALTER TABLE `login` DISABLE KEYS */;
/*!40000 ALTER TABLE `login` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `messages`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `messages` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `name` varchar(100) NOT NULL,
  `email` varchar(100) NOT NULL,
  `message` text NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `messages` WRITE;
/*!40000 ALTER TABLE `messages` DISABLE KEYS */;
/*!40000 ALTER TABLE `messages` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `pos_transactions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `pos_transactions` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `reference` varchar(40) NOT NULL,
  `customer_name` varchar(100) NOT NULL,
  `phone_number` varchar(32) NOT NULL,
  `location` varchar(300) NOT NULL,
  `payment_method` varchar(20) NOT NULL,
  `total` decimal(10,2) NOT NULL,
  `cash_received` decimal(10,2) DEFAULT NULL,
  `change_due` decimal(10,2) NOT NULL DEFAULT 0.00,
  `cashier` varchar(100) NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `idx_pos_transactions_reference` (`reference`),
  KEY `idx_pos_transactions_created_at` (`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `pos_transactions` WRITE;
/*!40000 ALTER TABLE `pos_transactions` DISABLE KEYS */;
/*!40000 ALTER TABLE `pos_transactions` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `product_activity`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `product_activity` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `product_id` int(11) DEFAULT NULL,
  `product_name` varchar(255) NOT NULL,
  `action` varchar(20) NOT NULL,
  `actor` varchar(100) NOT NULL,
  `old_values` text DEFAULT NULL,
  `new_values` text DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `idx_product_activity_created_at` (`created_at`),
  KEY `idx_product_activity_product_id` (`product_id`)
) ENGINE=InnoDB AUTO_INCREMENT=40 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `product_activity` WRITE;
/*!40000 ALTER TABLE `product_activity` DISABLE KEYS */;
INSERT INTO `product_activity` (`id`, `product_id`, `product_name`, `action`, `actor`, `old_values`, `new_values`, `created_at`) VALUES (1,1,'Jeans','add','netsmos100',NULL,'{\"name\":\"Jeans\",\"description\":\"11507a0e2f5e69d5dfa40a62a1bd7b6ee57e6bcd85c67c9b8431b36fff21c437\",\"price\":12,\"cost_price\":9,\"stock\":21,\"image\":\"https://sanvt.com/cdn/shop/files/RelaxedJeansLightBlue-packshot.jpg?v=1775738944\"}','2026-11-02 04:08:47'),(2,2,'TREE Stores | MenΓÇÖs, WomenΓÇÖs & KidsΓÇÖ Fashion in Egypt','add','netsmos100',NULL,'{\"name\":\"TREE Stores | MenΓÇÖs, WomenΓÇÖs & KidsΓÇÖ Fashion in Egypt\",\"description\":\"7e54a93350ad3396b95971dfd5df89c7ac020d3b1d4eb995b5663d06c853dc8e\",\"price\":13,\"cost_price\":10,\"stock\":0,\"image\":\"http://tree-stores.com/cdn/shop/files/LOGO1-02.png?v=1785922089\"}','2026-11-02 04:32:07'),(3,2,'TREE Stores | MenΓÇÖs, WomenΓÇÖs & KidsΓÇÖ Fashion in Egypt','edit','netsmos100','{\"name\":\"TREE Stores | MenΓÇÖs, WomenΓÇÖs & KidsΓÇÖ Fashion in Egypt\",\"description\":\"7e54a93350ad3396b95971dfd5df89c7ac020d3b1d4eb995b5663d06c853dc8e\",\"price\":13,\"cost_price\":10,\"stock\":0,\"image\":\"http://tree-stores.com/cdn/shop/files/LOGO1-02.png?v=1785922089\"}','{\"name\":\"TREE Stores | MenΓÇÖs, WomenΓÇÖs & KidsΓÇÖ Fashion in Egypt\",\"description\":\"7e54a93350ad3396b95971dfd5df89c7ac020d3b1d4eb995b5663d06c853dc8e\",\"price\":13,\"cost_price\":10,\"stock\":0,\"image\":\"https://tree-stores.com/cdn/shop/files/63_5771d317-e6b6-4fdf-8734-fad76593d1aa.png?v=1791296240&width=1792\"}','2026-11-02 04:32:46'),(4,2,'TREE Stores | MenΓÇÖs, WomenΓÇÖs','edit','netsmos100','{\"name\":\"TREE Stores | MenΓÇÖs, WomenΓÇÖs & KidsΓÇÖ Fashion in Egypt\",\"description\":\"7e54a93350ad3396b95971dfd5df89c7ac020d3b1d4eb995b5663d06c853dc8e\",\"price\":13,\"cost_price\":10,\"stock\":0,\"image\":\"https://tree-stores.com/cdn/shop/files/63_5771d317-e6b6-4fdf-8734-fad76593d1aa.png?v=1791296240&width=1792\"}','{\"name\":\"TREE Stores | MenΓÇÖs, WomenΓÇÖs\",\"description\":\"7e54a93350ad3396b95971dfd5df89c7ac020d3b1d4eb995b5663d06c853dc8e\",\"price\":13,\"cost_price\":10,\"stock\":5,\"image\":\"https://tree-stores.com/cdn/shop/files/63_5771d317-e6b6-4fdf-8734-fad76593d1aa.png?v=1791296240&width=1792\"}','2026-11-02 04:33:05'),(5,3,'Diesel Men\'s Jeans: Straight, Tapered, Baggy, Bootcut, Skinny, Wide','add','netsmos100',NULL,'{\"name\":\"Diesel Men\'s Jeans: Straight, Tapered, Baggy, Bootcut, Skinny, Wide\",\"description\":\"2b3ae8d55c56347288ca4aec27f7946b5d1f6216ec074906617a0ff507b084c0\",\"price\":15,\"cost_price\":13,\"stock\":45,\"image\":\"https://gr.diesel.com/on/demandware.static/-/Library-Sites-DieselMFSharedLibrary/default/dw4dfa08e6/HIGHLIGHTS/HIGHLIGHT_2_NEWIN.jpg\"}','2026-11-02 04:34:06'),(6,3,'Diesel Men\'s Jeans','edit','netsmos100','{\"name\":\"Diesel Men\'s Jeans: Straight, Tapered, Baggy, Bootcut, Skinny, Wide\",\"description\":\"2b3ae8d55c56347288ca4aec27f7946b5d1f6216ec074906617a0ff507b084c0\",\"price\":15,\"cost_price\":13,\"stock\":45,\"image\":\"https://gr.diesel.com/on/demandware.static/-/Library-Sites-DieselMFSharedLibrary/default/dw4dfa08e6/HIGHLIGHTS/HIGHLIGHT_2_NEWIN.jpg\"}','{\"name\":\"Diesel Men\'s Jeans\",\"description\":\"2b3ae8d55c56347288ca4aec27f7946b5d1f6216ec074906617a0ff507b084c0\",\"price\":15,\"cost_price\":13,\"stock\":45,\"image\":\"https://gr.diesel.com/on/demandware.static/-/Sites-diesel-master-catalog/default/dw4a0905a8/images/large/00SU1X_0BEDA_01_I.jpg\"}','2026-11-02 04:34:28'),(7,3,'Diesel Men\'s Jeans','edit','netsmos100','{\"name\":\"Diesel Men\'s Jeans\",\"description\":\"2b3ae8d55c56347288ca4aec27f7946b5d1f6216ec074906617a0ff507b084c0\",\"price\":15,\"cost_price\":13,\"stock\":45,\"image\":\"https://gr.diesel.com/on/demandware.static/-/Sites-diesel-master-catalog/default/dw4a0905a8/images/large/00SU1X_0BEDA_01_I.jpg\"}','{\"name\":\"Diesel Men\'s Jeans\",\"description\":\"2b3ae8d55c56347288ca4aec27f7946b5d1f6216ec074906617a0ff507b084c0\",\"price\":15,\"cost_price\":13,\"stock\":45,\"image\":\"https://gr.diesel.com/on/demandware.static/-/Sites-diesel-master-catalog/default/dw4a0905a8/images/large/00SU1X_0BEDA_01_I.jpg\"}','2026-11-02 04:34:29'),(8,4,'Jackets and Hoodies','add','netsmos100',NULL,'{\"name\":\"Jackets and Hoodies\",\"description\":\"fa52b7d93436bd65ae0dd02aca580a6bad1b7c8090dd4befa27ab3b381f83fbe\",\"price\":18,\"cost_price\":15,\"stock\":45,\"image\":\"https://cdn.shopify.com/s/files/1/0337/9413/0052/files/BlueFusion_9a4190ac-98f1-45f8-8f32-87e3bac15783.jpg?v=1793101057\"}','2026-11-02 04:35:38'),(9,5,'Men\'s Hoodies','add','netsmos100',NULL,'{\"name\":\"Men\'s Hoodies\",\"description\":\"4b62d07f8f46e51115d2c1acd172356426bf6e27e032a244d91d262701a6e0a3\",\"price\":5,\"cost_price\":8,\"stock\":30,\"image\":\"https://static.nike.com/a/images/t_web_pw_592_v2/f_auto/u_9ddf04c7-2a9a-4d76-add1-d15af8f0263d,c_scale,fl_relative,w_1.0,h_1.0,fl_layer_apply/1f8bdb4b-3e4b-49bd-a9d5-8926b6e46602/M+NK+TCH+TF+BOREAS+FZ+HOODIE.png\"}','2026-11-02 04:37:03'),(10,6,'Men\'s Hoodies','add','netsmos100',NULL,'{\"name\":\"Men\'s Hoodies\",\"description\":\"4b62d07f8f46e51115d2c1acd172356426bf6e27e032a244d91d262701a6e0a3\",\"price\":5,\"cost_price\":8,\"stock\":30,\"image\":\"https://static.nike.com/a/images/t_web_pw_592_v2/f_auto/u_9ddf04c7-2a9a-4d76-add1-d15af8f0263d,c_scale,fl_relative,w_1.0,h_1.0,fl_layer_apply/1f8bdb4b-3e4b-49bd-a9d5-8926b6e46602/M+NK+TCH+TF+BOREAS+FZ+HOODIE.png\"}','2026-11-02 04:37:03'),(11,5,'Men\'s Hoodies','delete','netsmos100','{\"name\":\"Men\'s Hoodies\",\"description\":\"4b62d07f8f46e51115d2c1acd172356426bf6e27e032a244d91d262701a6e0a3\",\"price\":5,\"cost_price\":8,\"stock\":30,\"image\":\"https://static.nike.com/a/images/t_web_pw_592_v2/f_auto/u_9ddf04c7-2a9a-4d76-add1-d15af8f0263d,c_scale,fl_relative,w_1.0,h_1.0,fl_layer_apply/1f8bdb4b-3e4b-49bd-a9d5-8926b6e46602/M+NK+TCH+TF+BOREAS+FZ+HOODIE.png\"}',NULL,'2026-11-02 04:39:15'),(12,77,'Men Cropped Hoodie ├╗ White','delete','netsmos100','{\"name\":\"Men Cropped Hoodie ├╗ White\",\"description\":\"57f95e7925558a024f518a1e250d2c2811ab88a385a9df50605a0e30f73fd7de\",\"price\":22,\"cost_price\":11,\"stock\":50,\"image\":\"https://images.unsplash.com/photo-1556821840-3a63f15732ce?w=600&q=80\"}',NULL,'2026-11-02 05:18:00'),(13,88,'Men Zip-Up Hoodie ├╗ Charcoal','delete','netsmos100','{\"name\":\"Men Zip-Up Hoodie ├╗ Charcoal\",\"description\":\"b0c360ecf95ad5e7d59ddab939058f5022b622932c1fd5b403b6cf0951b17592\",\"price\":26,\"cost_price\":13,\"stock\":50,\"image\":\"https://images.unsplash.com/photo-1615886752894-0cb6aef3e17a?w=600&q=80\"}',NULL,'2026-11-02 05:18:10'),(14,121,'Women Checked Plaid Trousers','delete','netsmos100','{\"name\":\"Women Checked Plaid Trousers\",\"description\":\"221a8e7aae02182c51dd03657d5e06657ba50cf612f12c957f8023b121d65acc\",\"price\":26,\"cost_price\":13,\"stock\":35,\"image\":\"https://images.unsplash.com/photo-1594938298603-c8148c4b4f8b?w=600&q=80\"}',NULL,'2026-11-02 05:18:19'),(15,76,'Men Drawstring Linen Shorts','delete','netsmos100','{\"name\":\"Men Drawstring Linen Shorts\",\"description\":\"3eaa08cc63cbc036c54ae9322a83cbc41552c8b474c1e38e1bc0b2df9769879a\",\"price\":15,\"cost_price\":7.5,\"stock\":55,\"image\":\"https://images.unsplash.com/photo-1591195853828-11db59a44f43?w=600&q=80\"}',NULL,'2026-11-02 05:18:29'),(16,145,'Women Oversized Check Coat','delete','netsmos100','{\"name\":\"Women Oversized Check Coat\",\"description\":\"80b4802faed6305d43d5399dc9d233f11a68602971e49160fa769b285b0349a7\",\"price\":58,\"cost_price\":29,\"stock\":15,\"image\":\"https://images.unsplash.com/photo-1594938373591-b6e23fcf7f33?w=600&q=80\"}',NULL,'2026-11-02 05:18:36'),(17,148,'Women Cropped Leather Jacket','delete','netsmos100','{\"name\":\"Women Cropped Leather Jacket\",\"description\":\"cbe735f05013f143e5ea051343652277a6d3b22e6233d2a5c78a1ef41c003576\",\"price\":42,\"cost_price\":21,\"stock\":20,\"image\":\"https://images.unsplash.com/photo-1601933513793-578fd8a0ff72?w=600&q=80\"}',NULL,'2026-11-02 05:18:43'),(18,142,'Women Denim Midi Skirt','delete','netsmos100','{\"name\":\"Women Denim Midi Skirt\",\"description\":\"6a8c6b9f5f1ed1a6b4b49ac7c534923f98b0cdf6d4b0b53ad72fe72867b67f89\",\"price\":22,\"cost_price\":11,\"stock\":45,\"image\":\"https://images.unsplash.com/photo-1583496661160-fb5218afa9a3?w=600&q=80\"}',NULL,'2026-11-02 05:18:49'),(19,147,'Women Embroidered Denim Shorts','delete','netsmos100','{\"name\":\"Women Embroidered Denim Shorts\",\"description\":\"df0d60e8907613ce6e5eb6998e822a2322af17b8a50bc3b5d0ea1e5457397364\",\"price\":18,\"cost_price\":9,\"stock\":50,\"image\":\"https://images.unsplash.com/photo-1591195853828-11db59a44f43?w=600&q=80\"}',NULL,'2026-11-02 05:18:56'),(20,138,'Women Wrap Midi Skirt ├╗ Floral','delete','netsmos100','{\"name\":\"Women Wrap Midi Skirt ├╗ Floral\",\"description\":\"c674590f82ee5f353e50cc82037b3cf4c3d855cbe44f3625035ae2ddbddc23c9\",\"price\":20,\"cost_price\":10,\"stock\":40,\"image\":\"https://images.unsplash.com/photo-1583496661160-fb5218afa9a3?w=600&q=80\"}',NULL,'2026-11-02 05:19:04'),(21,136,'Women Paperbag Waist Shorts','delete','netsmos100','{\"name\":\"Women Paperbag Waist Shorts\",\"description\":\"eef829f010daf25b161e518cf3e1af23f49a9de0bddca24c51c3ecce2d41c0da\",\"price\":16,\"cost_price\":8,\"stock\":50,\"image\":\"https://images.unsplash.com/photo-1591195853828-11db59a44f43?w=600&q=80\"}',NULL,'2026-11-02 05:19:15'),(22,130,'Women Cropped Trench Coat','delete','netsmos100','{\"name\":\"Women Cropped Trench Coat\",\"description\":\"a78482a02105a6045357e428b355c63248f0f0a58d46d6ecf490c53f28282b71\",\"price\":40,\"cost_price\":20,\"stock\":20,\"image\":\"https://images.unsplash.com/photo-1594938373591-b6e23fcf7f33?w=600&q=80\"}',NULL,'2026-11-02 05:21:16'),(23,127,'Women Tailored Cigarette Trousers','delete','netsmos100','{\"name\":\"Women Tailored Cigarette Trousers\",\"description\":\"c558aa05a2b30dd95ce3f9dce973ac5f38d7632a576f401f3b5c4508ab3dc6c1\",\"price\":24,\"cost_price\":12,\"stock\":40,\"image\":\"https://images.unsplash.com/photo-1594938298603-c8148c4b4f8b?w=600&q=80\"}',NULL,'2026-11-02 05:21:24'),(24,115,'Women Pleated Maxi Skirt ├╗ Beige','delete','netsmos100','{\"name\":\"Women Pleated Maxi Skirt ├╗ Beige\",\"description\":\"ad05f7a7a665fdf5698ba82a8e3059b441cb542748de5614e71013eb28d2c84a\",\"price\":22,\"cost_price\":11,\"stock\":40,\"image\":\"https://images.unsplash.com/photo-1583496661160-fb5218afa9a3?w=600&q=80\"}',NULL,'2026-11-02 05:21:32'),(25,122,'Women Pink Faux-Fur Coat','delete','netsmos100','{\"name\":\"Women Pink Faux-Fur Coat\",\"description\":\"47552d9ad36ba6107159b00c952795dab7aca7c86f99202fa99d024e45bbe3a5\",\"price\":55,\"cost_price\":27.5,\"stock\":15,\"image\":\"https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=600&q=80\"}',NULL,'2026-11-02 05:21:42'),(26,75,'Men Tie-Dye Oversized Tee','delete','netsmos100','{\"name\":\"Men Tie-Dye Oversized Tee\",\"description\":\"b87295c1f8f868e08bab0b884c59a0cb626cf2948ca729a22a07a3b6d97256e2\",\"price\":14,\"cost_price\":7,\"stock\":65,\"image\":\"https://images.unsplash.com/photo-1611162617213-7d7a39e9b1d7?w=600&q=80\"}',NULL,'2026-11-02 05:21:56'),(27,144,'Women High-Neck Sleeveless Top','delete','netsmos100','{\"name\":\"Women High-Neck Sleeveless Top\",\"description\":\"cf3d7e825e76bdffbab1b509a7f8da98dd075edb9f2b60dd4d29e6f81cb7be60\",\"price\":13,\"cost_price\":6.5,\"stock\":60,\"image\":\"https://images.unsplash.com/photo-1503944583220-79d8926ad5e2?w=600&q=80\"}',NULL,'2026-11-02 05:22:04'),(28,137,'Women Colorblock Tracksuit','delete','netsmos100','{\"name\":\"Women Colorblock Tracksuit\",\"description\":\"1294033f728d425edb0d9a3a8e7e2c37ec8712a2a84c051332e497295e317b57\",\"price\":38,\"cost_price\":19,\"stock\":30,\"image\":\"https://images.unsplash.com/photo-1611162617213-7d7a39e9b1d7?w=600&q=80\"}',NULL,'2026-11-02 05:22:14'),(29,126,'Women Floral Smocked Crop Top','delete','netsmos100','{\"name\":\"Women Floral Smocked Crop Top\",\"description\":\"b93cccccdafe94558ca1c7f5e9c6551db9b4ed1e8f1ca3b7a65718960e1d7cbf\",\"price\":13,\"cost_price\":6.5,\"stock\":60,\"image\":\"https://images.unsplash.com/photo-1503944583220-79d8926ad5e2?w=600&q=80\"}',NULL,'2026-11-02 05:22:22'),(30,131,'Women Mesh Long-Sleeve Top','delete','netsmos100','{\"name\":\"Women Mesh Long-Sleeve Top\",\"description\":\"fde8f553b5626fe234c4e0bbe75f0fa38a9810942fa71d08ae22d2cb72c9aa3d\",\"price\":14,\"cost_price\":7,\"stock\":55,\"image\":\"https://images.unsplash.com/photo-1503944583220-79d8926ad5e2?w=600&q=80\"}',NULL,'2026-11-02 05:22:29'),(31,135,'Women Knit Bralette Top','delete','netsmos100','{\"name\":\"Women Knit Bralette Top\",\"description\":\"d46326d6e543a6a4f88000a414d1303555438392f7109835acee2c899f10110c\",\"price\":11,\"cost_price\":5.5,\"stock\":65,\"image\":\"https://images.unsplash.com/photo-1503944583220-79d8926ad5e2?w=600&q=80\"}',NULL,'2026-11-02 05:22:36'),(32,82,'Men Denim Overshirt','delete','netsmos100','{\"name\":\"Men Denim Overshirt\",\"description\":\"ef2f2278e144283068ffd855069610f13f7898922de2962493a81dbde5a90ead\",\"price\":22,\"cost_price\":11,\"stock\":40,\"image\":\"https://images.unsplash.com/photo-1527718946096-a51bb92eb7c7?w=600&q=80\"}',NULL,'2026-11-02 05:22:55'),(33,123,'Women Oversized Hoodie Dress','delete','netsmos100','{\"name\":\"Women Oversized Hoodie Dress\",\"description\":\"2c7fd023640019f8a82951ea21b1e52825f3998501ccc539caa595719e5b070c\",\"price\":26,\"cost_price\":13,\"stock\":40,\"image\":\"https://images.unsplash.com/photo-1611162617213-7d7a39e9b1d7?w=600&q=80\"}',NULL,'2026-11-02 05:23:03'),(34,140,'Women Satin Pyjama Set','delete','netsmos100','{\"name\":\"Women Satin Pyjama Set\",\"description\":\"5861520c50df70ae146f99ed20a11694dd05969ae0bd132c800cc10b980d8afd\",\"price\":30,\"cost_price\":15,\"stock\":35,\"image\":\"https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=600&q=80\"}',NULL,'2026-11-02 05:23:12'),(35,124,'Women Square-Neck Bodysuit','delete','netsmos100','{\"name\":\"Women Square-Neck Bodysuit\",\"description\":\"673d0cebb6c5be8dbbfe4fdac300611555e9a41b263f122256e8fa20557df3ca\",\"price\":16,\"cost_price\":8,\"stock\":60,\"image\":\"https://images.unsplash.com/photo-1503944583220-79d8926ad5e2?w=600&q=80\"}',NULL,'2026-11-02 05:23:21'),(36,119,'Women Ruched Midi Dress','delete','netsmos100','{\"name\":\"Women Ruched Midi Dress\",\"description\":\"dee44abfee57ae7712a2b1dedfc5c1dfd5664558868f161be009aab013ab4c4e\",\"price\":28,\"cost_price\":14,\"stock\":30,\"image\":\"https://images.unsplash.com/photo-1572804013309-59a88b7e92f1?w=600&q=80\"}',NULL,'2026-11-02 05:23:42'),(37,114,'Women Knit Tube Top','delete','netsmos100','{\"name\":\"Women Knit Tube Top\",\"description\":\"49a4d87297648bdd44c6c127a67d17d13c620b96c8e043fc2ca9cac82bb97452\",\"price\":10,\"cost_price\":5,\"stock\":75,\"image\":\"https://images.unsplash.com/photo-1503944583220-79d8926ad5e2?w=600&q=80\"}',NULL,'2026-11-02 05:23:53'),(38,129,'Women Broderie Anglaise Dress','delete','netsmos100','{\"name\":\"Women Broderie Anglaise Dress\",\"description\":\"f42dab6a91ed98ea4d8aa5d4edd9c438e191def1f16d4da42f5cea0c1243cc0f\",\"price\":30,\"cost_price\":15,\"stock\":30,\"image\":\"https://images.unsplash.com/photo-1572804013309-59a88b7e92f1?w=600&q=80\"}',NULL,'2026-11-02 05:24:42'),(39,132,'Women Velvet Mini Dress ├╗ Black','delete','netsmos100','{\"name\":\"Women Velvet Mini Dress ├╗ Black\",\"description\":\"a42a31d16a4145d0dc228d44f742d9d64873c3691c8a1cb7fc85aef0d1446cd5\",\"price\":34,\"cost_price\":17,\"stock\":25,\"image\":\"https://images.unsplash.com/photo-1566174053879-31528523f8ae?w=600&q=80\"}',NULL,'2026-11-02 05:24:49');
/*!40000 ALTER TABLE `product_activity` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `products`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `products` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `name` varchar(255) NOT NULL,
  `description` text DEFAULT NULL,
  `price` decimal(10,2) DEFAULT NULL,
  `cost_price` decimal(10,2) DEFAULT NULL,
  `image` varchar(255) DEFAULT NULL,
  `stock` int(10) unsigned NOT NULL DEFAULT 0,
  `low_stock_threshold` int(10) unsigned NOT NULL DEFAULT 5,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=151 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `products` WRITE;
/*!40000 ALTER TABLE `products` DISABLE KEYS */;
INSERT INTO `products` (`id`, `name`, `description`, `price`, `cost_price`, `image`, `stock`, `low_stock_threshold`, `created_at`) VALUES (1,'Men Classic White T-Shirt','Premium 100% cotton classic fit white tee. Soft, breathable, and perfect for everyday wear.',12.00,6.00,'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=600&q=80',80,5,'2026-11-02 04:49:27'),(2,'Men Black Slim-Fit Jeans','Slim fit stretch denim jeans in deep black. Comfortable all-day wear with modern tapered leg.',22.00,11.00,'https://images.unsplash.com/photo-1542272454315-4c01d7abdf4a?w=600&q=80',60,5,'2026-11-02 04:49:27'),(3,'Men Navy Blue Polo Shirt','Classic polo shirt in navy blue. Breathable pique fabric, ribbed collar and cuffs. Great for smart-casual looks.',15.00,7.50,'https://images.unsplash.com/photo-1586363104862-3a5e2ab60d99?w=600&q=80',70,5,'2026-11-02 04:49:27'),(4,'Men Khaki Chino Pants','Slim-cut chino trousers in khaki. Versatile everyday pants that pair with both casual and smart outfits.',20.00,10.00,'https://images.unsplash.com/photo-1473966968600-fa801b869a1a?w=600&q=80',55,5,'2026-11-02 04:49:27'),(5,'Men Olive Green Hoodie','Pullover hoodie in washed olive green. Soft fleece interior, kangaroo pocket, drawstring hood.',25.00,12.50,'https://images.unsplash.com/photo-1556821840-3a63f15732ce?w=600&q=80',45,5,'2026-11-02 04:49:27'),(6,'Men Grey Crew Neck Sweatshirt','Classic crew-neck sweatshirt in heather grey. Relaxed fit, brushed interior. Ideal for layering.',20.00,10.00,'https://images.unsplash.com/photo-1614495839994-c6be9e9e7e16?w=600&q=80',50,5,'2026-11-02 04:49:27'),(7,'Men Blue Oxford Button-Down Shirt','Crisp Oxford weave button-down shirt in light blue. Chest pocket, button-down collar. Smart casual staple.',18.00,9.00,'https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?w=600&q=80',40,5,'2026-11-02 04:49:27'),(8,'Men Black Bomber Jacket','Classic bomber jacket in matte black. Ribbed cuffs and hem, zip-up front. A timeless streetwear essential.',35.00,17.50,'https://images.unsplash.com/photo-1548883354-94bcfe321cbb?w=600&q=80',30,5,'2026-11-02 04:49:27'),(9,'Men Light Wash Denim Jacket','Vintage-style light wash denim jacket. Chest pockets, button-up closure. Perfect casual layering piece.',30.00,15.00,'https://images.unsplash.com/photo-1527718946096-a51bb92eb7c7?w=600&q=80',35,5,'2026-11-02 04:49:27'),(10,'Men Striped Long-Sleeve Tee','Long-sleeve crew-neck tee with thin navy stripes. Slim fit, soft cotton blend. Great for transitional weather.',14.00,7.00,'https://images.unsplash.com/photo-1529391409740-59f2ce93e4d0?w=600&q=80',65,5,'2026-11-02 04:49:27'),(11,'Men Black Jogger Pants','Tapered jogger pants in black. Elastic waistband with drawstring, side and back pockets. Comfortable and stylish.',18.00,9.00,'https://images.unsplash.com/photo-1552902865-b72c031ac5ea?w=600&q=80',55,5,'2026-11-02 04:49:27'),(12,'Men Formal White Dress Shirt','Crisp white formal dress shirt. Slim fit, spread collar, button cuffs. Ideal for office and formal occasions.',20.00,10.00,'https://images.unsplash.com/photo-1620012253295-c15cc3e65df4?w=600&q=80',40,5,'2026-11-02 04:49:27'),(13,'Men Camel Trench Coat','Classic double-breasted trench coat in camel. Water-resistant shell, belt tie, epaulettes. A wardrobe staple.',55.00,27.50,'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=600&q=80',20,5,'2026-11-02 04:49:27'),(14,'Men Dark Grey Slim Chinos','Slim-fit chino trousers in dark grey. Flat front, stretch fabric for comfort. Smart-casual versatility.',21.00,10.50,'https://images.unsplash.com/photo-1624378439575-d8705ad7ae80?w=600&q=80',45,5,'2026-11-02 04:49:27'),(15,'Men Graphic Print T-Shirt','Crew-neck graphic tee with bold minimalist print. 100% cotton, regular fit. Street-ready style.',13.00,6.50,'https://images.unsplash.com/photo-1503341504253-dff4815485f1?w=600&q=80',75,5,'2026-11-02 04:49:27'),(16,'Men Black Slim Dress Pants','Flat-front slim dress trousers in black. Pressed crease, belt loops, hidden clasp. Office and evening ready.',24.00,12.00,'https://images.unsplash.com/photo-1594938298603-c8148c4b4f8b?w=600&q=80',40,5,'2026-11-02 04:49:27'),(17,'Men Burgundy V-Neck Sweater','Soft V-neck sweater in rich burgundy. Fine knit, slim fit. Layer over a shirt or wear solo.',22.00,11.00,'https://images.unsplash.com/photo-1576566588028-4147f3842f27?w=600&q=80',35,5,'2026-11-02 04:49:27'),(18,'Men Cargo Shorts','Multi-pocket cargo shorts in olive. Relaxed fit, drawstring waist. Perfect for outdoor and casual weekends.',16.00,8.00,'https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?w=600&q=80',60,5,'2026-11-02 04:49:27'),(19,'Men Athletic Track Jacket','Lightweight track jacket with contrast stripe. Full zip, stand collar. Great for gym or casual outings.',28.00,14.00,'https://images.unsplash.com/photo-1539794830467-1f1755804d13?w=600&q=80',40,5,'2026-11-02 04:49:27'),(20,'Men Linen Short-Sleeve Shirt','Relaxed linen shirt in off-white. Short sleeves, chest pocket, casual hem. Ideal for hot weather.',17.00,8.50,'https://images.unsplash.com/photo-1604006852748-903fccbc4019?w=600&q=80',50,5,'2026-11-02 04:49:27'),(21,'Men Navy Zip-Up Fleece Hoodie','Full zip fleece hoodie in navy. Soft brushed interior, two front pockets, adjustable hood. Winter comfort.',27.00,13.50,'https://images.unsplash.com/photo-1615886752894-0cb6aef3e17a?w=600&q=80',45,5,'2026-11-02 04:49:27'),(22,'Men Slim Fit Chino Shorts','Slim-fit chino shorts in beige. Mid-thigh length, belt loops, side and back pockets. Summer essential.',14.00,7.00,'https://images.unsplash.com/photo-1591195853828-11db59a44f43?w=600&q=80',70,5,'2026-11-02 04:49:27'),(23,'Men Korean Style Mock-Neck Tee','Trendy mock-neck short-sleeve tee. Slim fit, ribbed neckline, solid black. Popular Korean street fashion.',14.00,7.00,'https://images.unsplash.com/photo-1602143407151-7111542de6e8?w=600&q=80',65,5,'2026-11-02 04:49:27'),(24,'Men Oversized Drop-Shoulder Tee','Oversized drop-shoulder tee in washed grey. Boxy fit, heavy cotton. The streetwear essential.',13.00,6.50,'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=600&q=80',80,5,'2026-11-02 04:49:27'),(25,'Men Brown Leather-Look Belt','Classic faux leather belt in dark brown. Silver buckle, standard width. Fits waist 28-40 inches.',8.00,4.00,'https://images.unsplash.com/photo-1624222247344-550fb60fe8ff?w=600&q=80',90,5,'2026-11-02 04:49:27'),(26,'Women Floral Wrap Dress','Beautiful floral wrap dress with V-neckline and tie waist. Flowing fabric, midi length. Perfect for all occasions.',28.00,14.00,'https://images.unsplash.com/photo-1572804013309-59a88b7e92f1?w=600&q=80',40,5,'2026-11-02 04:49:27'),(27,'Women High-Waist Skinny Jeans','High-waist skinny jeans in classic blue. Stretch denim, figure-flattering fit. A closet staple for every woman.',24.00,12.00,'https://images.unsplash.com/photo-1541099649105-f69ad21f3246?w=600&q=80',55,5,'2026-11-02 04:49:27'),(28,'Women White Linen Blouse','Relaxed linen blouse in crisp white. V-neckline, short sleeves, flowy silhouette. Light and elegant.',18.00,9.00,'https://images.unsplash.com/photo-1485462537746-965f33f7f6a7?w=600&q=80',50,5,'2026-11-02 04:49:27'),(29,'Women Black Midi Skirt','Sleek black midi skirt with elastic waistband. A-line silhouette, smooth fabric. Effortlessly chic for any look.',20.00,10.00,'https://images.unsplash.com/photo-1583496661160-fb5218afa9a3?w=600&q=80',45,5,'2026-11-02 04:49:27'),(30,'Women Dusty Pink Knit Sweater','Soft chunky knit sweater in dusty pink. Relaxed oversized fit, ribbed hem. Cozy and stylish for cool days.',25.00,12.50,'https://images.unsplash.com/photo-1591047139829-d91aecb6caea?w=600&q=80',35,5,'2026-11-02 04:49:27'),(31,'Women Satin Slip Dress','Elegant satin slip dress in champagne. Adjustable spaghetti straps, bias cut. Can be worn alone or layered.',32.00,16.00,'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=600&q=80',30,5,'2026-11-02 04:49:27'),(32,'Women Cropped Denim Jacket','Classic cropped denim jacket in light wash. Button-up front, chest pockets. A timeless casual essential.',27.00,13.50,'https://images.unsplash.com/photo-1601933513793-578fd8a0ff72?w=600&q=80',35,5,'2026-11-02 04:49:27'),(34,'Women Ribbed Crop Top','Fitted ribbed crop top in white. Scoop neckline, stretch fabric. Pairs perfectly with high-waist bottoms.',12.00,6.00,'https://images.unsplash.com/photo-1503944583220-79d8926ad5e2?w=600&q=80',70,5,'2026-11-02 04:49:27'),(35,'Women Flowy Maxi Dress','Boho-style maxi dress with floral print. Sleeveless, empire waist, sweep hem. Ideal for beach or garden.',30.00,15.00,'https://images.unsplash.com/photo-1496217590455-aa63a8350eea?w=600&q=80',35,5,'2026-11-02 04:49:27'),(36,'Women Blazer Camel','Structured single-button blazer in camel. Notch lapel, slim fit. Elevates any outfit instantly.',38.00,19.00,'https://images.unsplash.com/photo-1594938373591-b6e23fcf7f33?w=600&q=80',25,5,'2026-11-02 04:49:27'),(37,'Women Pleated Mini Skirt','Cute pleated mini skirt in pastel blue. Elastic waist, flirty movement. Great for school or casual outings.',15.00,7.50,'https://images.unsplash.com/photo-1594534475808-b18fc33b045e?w=600&q=80',50,5,'2026-11-02 04:49:27'),(38,'Women Striped Knit Cardigan','Open-front striped cardigan in navy and white. Soft knit, long sleeves. Perfect for layering over dresses or tanks.',24.00,12.00,'https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=600&q=80',35,5,'2026-11-02 04:49:27'),(39,'Women Black Bodycon Dress','Sleek bodycon dress in matte black. V-neckline, sleeveless, fitted silhouette. Perfect for evenings out.',28.00,14.00,'https://images.unsplash.com/photo-1566174053879-31528523f8ae?w=600&q=80',30,5,'2026-11-02 04:49:27'),(40,'Women Tie-Dye Crop Hoodie','Trendy tie-dye pullover crop hoodie. Oversized fit, kangaroo pocket. Casual and fun street style.',22.00,11.00,'https://images.unsplash.com/photo-1611162617213-7d7a39e9b1d7?w=600&q=80',45,5,'2026-11-02 04:49:27'),(42,'Women High-Waist Yoga Leggings','High-waist compression leggings in solid black. 4-way stretch, moisture-wicking. Gym or athleisure ready.',20.00,10.00,'https://images.unsplash.com/photo-1506629082955-511b1aa562c8?w=600&q=80',65,5,'2026-11-02 04:49:27'),(43,'Women Checked Blazer Beige','Chic double-breasted checked blazer in beige. Structured shoulders, slim fit. Statement piece for any wardrobe.',40.00,20.00,'https://images.unsplash.com/photo-1590330297626-d7aff25a0431?w=600&q=80',20,5,'2026-11-02 04:49:27'),(45,'Women Puff-Sleeve Mini Dress','Flirty puff-sleeve mini dress in sage green. Square neckline, fitted waist, flared hem. Perfect for parties.',26.00,13.00,'https://images.unsplash.com/photo-1508214751196-bcfd4ca60f91?w=600&q=80',30,5,'2026-11-02 04:49:27'),(46,'Women Mom-Fit Jeans Blue','Relaxed mom-fit jeans in classic blue denim. High rise, straight leg, comfortable all-day fit.',22.00,11.00,'https://images.unsplash.com/photo-1543508282-6319a3e2621f?w=600&q=80',50,5,'2026-11-02 04:49:27'),(47,'Women Lace Trim Camisole','Delicate lace-trim camisole in ivory. Adjustable straps, soft fabric. Wear as a top or layer under blazers.',13.00,6.50,'https://images.unsplash.com/photo-1469334031218-e382a71b716b?w=600&q=80',60,5,'2026-11-02 04:49:27'),(51,'Men Slim Fit Black Turtleneck','Fitted turtleneck in solid black. Ribbed knit, long sleeves. Minimalist and versatile for any smart look.',16.00,8.00,'https://images.unsplash.com/photo-1578587018452-892bacefd3f2?w=600&q=80',55,5,'2026-11-02 05:08:11'),(53,'Men Plaid Flannel Shirt','Classic plaid flannel shirt in red and black. Relaxed fit, chest pockets. Great for casual autumn layering.',17.00,8.50,'https://images.unsplash.com/photo-1589310243389-96a5483213a8?w=600&q=80',50,5,'2026-11-02 05:08:11'),(59,'Men Tan Suede Chelsea Boots','Sleek Chelsea boots in tan faux suede. Elastic side panels, stacked heel. Sharp casual footwear.',45.00,22.50,'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=600&q=80',20,5,'2026-11-02 05:08:11');
/*!40000 ALTER TABLE `products` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `sales_order_history`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `sales_order_history` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `order_id` bigint(20) unsigned NOT NULL,
  `event_type` varchar(32) NOT NULL,
  `old_value` varchar(120) DEFAULT NULL,
  `new_value` varchar(120) DEFAULT NULL,
  `note` varchar(500) DEFAULT NULL,
  `transaction_id` varchar(120) DEFAULT NULL,
  `amount` decimal(10,2) DEFAULT NULL,
  `actor` varchar(100) NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `idx_order_history_order_id` (`order_id`),
  KEY `idx_order_history_type` (`event_type`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `sales_order_history` WRITE;
/*!40000 ALTER TABLE `sales_order_history` DISABLE KEYS */;
/*!40000 ALTER TABLE `sales_order_history` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `sales_orders`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `sales_orders` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `product_id` int(11) DEFAULT NULL,
  `product_name` varchar(255) NOT NULL,
  `customer_name` varchar(100) NOT NULL,
  `phone_number` varchar(32) NOT NULL,
  `location` varchar(300) NOT NULL,
  `quantity` int(10) unsigned NOT NULL DEFAULT 1,
  `unit_price` decimal(10,2) NOT NULL,
  `unit_cost` decimal(10,2) DEFAULT NULL,
  `order_reference` varchar(40) DEFAULT NULL,
  `payment_method` varchar(20) DEFAULT NULL,
  `status` varchar(20) NOT NULL DEFAULT 'Pending',
  `payment_status` varchar(20) NOT NULL DEFAULT 'pending',
  `payment_transaction_id` varchar(120) DEFAULT NULL,
  `paid_amount` decimal(10,2) DEFAULT NULL,
  `receipt_filename` varchar(100) DEFAULT NULL,
  `receipt_mime` varchar(100) DEFAULT NULL,
  `inventory_reserved` tinyint(1) NOT NULL DEFAULT 0,
  `phone_normalized` varchar(32) DEFAULT NULL,
  `coupon_id` bigint(20) unsigned DEFAULT NULL,
  `coupon_code` varchar(40) DEFAULT NULL,
  `discount_amount` decimal(10,2) NOT NULL DEFAULT 0.00,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `idx_sales_created_at` (`created_at`),
  KEY `idx_sales_product_id` (`product_id`),
  KEY `idx_sales_phone_normalized` (`phone_normalized`),
  KEY `idx_sales_status_created` (`status`,`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `sales_orders` WRITE;
/*!40000 ALTER TABLE `sales_orders` DISABLE KEYS */;
/*!40000 ALTER TABLE `sales_orders` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `system_settings`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `system_settings` (
  `setting_id` int(11) NOT NULL AUTO_INCREMENT,
  `setting_name` varchar(50) NOT NULL,
  `setting_value` text NOT NULL,
  `description` text DEFAULT NULL,
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`setting_id`),
  UNIQUE KEY `setting_name` (`setting_name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `system_settings` WRITE;
/*!40000 ALTER TABLE `system_settings` DISABLE KEYS */;
/*!40000 ALTER TABLE `system_settings` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `users`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `users` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `username` varchar(100) DEFAULT NULL,
  `password` varchar(255) DEFAULT NULL,
  `google_id` varchar(255) DEFAULT NULL,
  `name` varchar(100) DEFAULT NULL,
  `email` varchar(100) DEFAULT NULL,
  `profile_picture` varchar(255) DEFAULT NULL,
  `bio` text DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `username` (`username`)
) ENGINE=InnoDB AUTO_INCREMENT=11 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `users` WRITE;
/*!40000 ALTER TABLE `users` DISABLE KEYS */;
INSERT INTO `users` (`id`, `username`, `password`, `google_id`, `name`, `email`, `profile_picture`, `bio`, `created_at`, `updated_at`) VALUES (1,'nhorneth1@gmail.com','$2y$10$6DfHhdv3yIRXZ.PmpgcLqueMQ7I/.KVnjf8AnC2Q0F8FFz6lTXdpy',NULL,NULL,NULL,NULL,NULL,'2026-11-02 03:53:26','2026-11-02 03:53:26'),(2,'yyou19492@gmail.com','$2y$10$03RDoY4pHozM5bnKQ88GheS34fKmB62od.GFFGYC8.8aAj/QA1F8.',NULL,NULL,NULL,NULL,NULL,'2026-11-02 03:53:26','2026-11-02 03:53:26'),(3,'aicheat184@gmail.com','$2y$10$njm0CQKwahl8iGXe4uYWQ.Hhs9Z/rtsBmuNoMGwvIX.SROCcJootS',NULL,NULL,NULL,NULL,NULL,'2026-11-02 03:53:26','2026-11-02 03:53:26'),(4,'phaklovgaming@gmail.com','$2y$10$ih7.vXLO3cfH9bOF3GgZ6ua8kVq2pa9r3Dy6aWQNXWxpLjlYcoCYi',NULL,NULL,NULL,NULL,NULL,'2026-11-02 03:53:26','2026-11-02 03:53:26'),(5,'nethnhor1@gmail.com','$2y$10$zKde3eEpMuPpwJ2L6ELFc.2nPCWoKL6MBTC8TEA9JABFF/K7PMa2O',NULL,NULL,NULL,NULL,NULL,'2026-11-02 03:53:26','2026-11-02 03:53:26'),(6,'netsmos100','$2y$10$.nIOKRxLoo5ZnslrlwIFH.YLo5nJsTGMGHhEzkI.MKziIorHpCvIi',NULL,NULL,NULL,NULL,NULL,'2026-11-02 03:53:26','2026-11-02 03:53:26'),(7,'net','$2y$10$EqQnn.Cx.msTVQvLdJ2/Zup5a6/P1n0ZsPJoAOzZe8/KZ0XYrSNfa',NULL,NULL,NULL,NULL,NULL,'2026-11-02 03:53:26','2026-11-02 03:53:26'),(8,'plo','$2y$10$ATi3OvtcvDw2t4yeg1u3iuK299VyFkuNyp2Szu19KaeKhCFmC4zhy',NULL,NULL,NULL,NULL,NULL,'2026-11-02 03:53:26','2026-11-02 03:53:26'),(9,'plobplub@gmail.com','$2y$10$uBG4f5VMByUvZGUD9Vi9gOVJZM197ndGa9QDl.WLqmRnIMKixBpEC',NULL,NULL,NULL,NULL,NULL,'2026-11-02 03:53:26','2026-11-02 03:53:26'),(10,'plobplub11@gmail.com','$2y$10$9D72cEGC7mx3QSVFlL/e1.VScrg5r9jh.rfUMVmKIFb02A3UHbCQe',NULL,NULL,NULL,NULL,NULL,'2026-11-02 03:53:26','2026-11-02 03:53:26');
/*!40000 ALTER TABLE `users` ENABLE KEYS */;
UNLOCK TABLES;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

