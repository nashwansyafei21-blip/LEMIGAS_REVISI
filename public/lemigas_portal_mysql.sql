-- ============================================================================
-- BASIS DATA MYSQL / MARIADB — PORTAL DIGITAL LEMIGAS
-- Balai Besar Pengujian Minyak dan Gas Bumi "LEMIGAS" (Kementerian ESDM RI)
-- ============================================================================
-- Kompatibel dengan : MySQL 8.0+, MySQL 5.7+, MariaDB 10.4+ (XAMPP / Laragon)
-- Engine            : InnoDB (Mendukung Foreign Key & Transaksi ACID)
-- Charset           : utf8mb4 / utf8mb4_unicode_ci
-- Skema             : 20 Tabel Ternormalisasi (3NF) sesuai ERD_Portal_LEMIGAS_Detail.pdf
-- Tanggal Pembuatan : 22 Desember 2026
-- ============================================================================
-- CARA MEMBUKA DI MYSQL:
--   1. phpMyAdmin (XAMPP/Laragon): Buka menu Import -> pilih file ini -> Klik Go/Kirim
--   2. MySQL Workbench: Server -> Data Import -> Import from Self-Contained File
--   3. Terminal/CLI: mysql -u root -p < lemigas_portal_mysql.sql
-- ============================================================================

CREATE DATABASE IF NOT EXISTS `lemigas_portal`
  DEFAULT CHARACTER SET utf8mb4
  DEFAULT COLLATE utf8mb4_unicode_ci;

USE `lemigas_portal`;

SET NAMES utf8mb4;
SET time_zone = '+07:00';
SET FOREIGN_KEY_CHECKS = 0;

-- Bersihkan tabel lama jika file diimpor ulang
DROP VIEW IF EXISTS `v_sample_tracking_summary`;
DROP VIEW IF EXISTS `v_publication_with_authors`;
DROP VIEW IF EXISTS `v_lab_tariff_catalog`;

DROP TABLE IF EXISTS `consultation_messages`;
DROP TABLE IF EXISTS `faqs`;
DROP TABLE IF EXISTS `videos`;
DROP TABLE IF EXISTS `news_articles`;
DROP TABLE IF EXISTS `profile_milestones`;
DROP TABLE IF EXISTS `accreditations`;
DROP TABLE IF EXISTS `publication_authors`;
DROP TABLE IF EXISTS `authors`;
DROP TABLE IF EXISTS `publications`;
DROP TABLE IF EXISTS `lab_capabilities`;
DROP TABLE IF EXISTS `lab_instruments`;
DROP TABLE IF EXISTS `quotation_items`;
DROP TABLE IF EXISTS `quotations`;
DROP TABLE IF EXISTS `shu_certificates`;
DROP TABLE IF EXISTS `test_request_parameters`;
DROP TABLE IF EXISTS `test_requests`;
DROP TABLE IF EXISTS `test_parameters`;
DROP TABLE IF EXISTS `laboratories`;
DROP TABLE IF EXISTS `customers`;
DROP TABLE IF EXISTS `institution_info`;

-- ============================================================================
-- DOMAIN 3 (Bagian Profil Institusi — Parent bagi Laboratories & Akreditasi)
-- ============================================================================

CREATE TABLE `institution_info` (
  `id` INT UNSIGNED NOT NULL,
  `full_name` VARCHAR(160) NOT NULL,
  `ministry` VARCHAR(140) NOT NULL,
  `directorate` VARCHAR(120) NOT NULL,
  `status` VARCHAR(80) NOT NULL,
  `founded_date` DATE NOT NULL,
  `head_of_lemigas` VARCHAR(120) NOT NULL,
  `address` TEXT NOT NULL,
  `phone_office` VARCHAR(60) NOT NULL,
  `phone_pilt` VARCHAR(40) NOT NULL,
  `whatsapp_number` VARCHAR(25) NOT NULL,
  `whatsapp_url` VARCHAR(120) NOT NULL,
  `fax` VARCHAR(40) DEFAULT NULL,
  `email_official` VARCHAR(120) NOT NULL,
  `email_pilt` VARCHAR(120) NOT NULL,
  `call_center` VARCHAR(60) NOT NULL,
  `operating_hours` VARCHAR(160) NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `accreditations` (
  `code` VARCHAR(30) NOT NULL,
  `institution_id` INT UNSIGNED NOT NULL,
  `org_name` VARCHAR(40) NOT NULL,
  `standard_code` VARCHAR(60) NOT NULL,
  `description` TEXT NOT NULL,
  `valid_until` DATE DEFAULT NULL,
  PRIMARY KEY (`code`),
  KEY `idx_accreditations_inst` (`institution_id`),
  CONSTRAINT `fk_accreditations_institution`
    FOREIGN KEY (`institution_id`) REFERENCES `institution_info` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `profile_milestones` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `institution_id` INT UNSIGNED NOT NULL,
  `year` CHAR(4) NOT NULL,
  `title` VARCHAR(120) NOT NULL,
  `description` TEXT NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_milestones_inst` (`institution_id`),
  CONSTRAINT `fk_milestones_institution`
    FOREIGN KEY (`institution_id`) REFERENCES `institution_info` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- DOMAIN 2: LABORATORIUM & PUBLIKASI ILMIAH (6 TABEL)
-- ============================================================================

CREATE TABLE `laboratories` (
  `id` VARCHAR(30) NOT NULL,
  `institution_id` INT UNSIGNED NOT NULL,
  `name` VARCHAR(160) NOT NULL,
  `division` ENUM('hilir', 'hulu', 'penunjang') NOT NULL,
  `description` TEXT NOT NULL,
  `image_url` VARCHAR(255) DEFAULT NULL,
  `kan_accreditation` VARCHAR(120) NOT NULL,
  `head_name` VARCHAR(120) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_labs_inst` (`institution_id`),
  KEY `idx_labs_division` (`division`),
  CONSTRAINT `fk_labs_institution`
    FOREIGN KEY (`institution_id`) REFERENCES `institution_info` (`id`)
    ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `lab_instruments` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `lab_id` VARCHAR(30) NOT NULL,
  `instrument_name` VARCHAR(180) NOT NULL,
  `calibration_status` ENUM('Valid', 'In Calibration', 'Maintenance') NOT NULL DEFAULT 'Valid',
  PRIMARY KEY (`id`),
  KEY `idx_lab_instruments_lab` (`lab_id`),
  CONSTRAINT `fk_instruments_lab`
    FOREIGN KEY (`lab_id`) REFERENCES `laboratories` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `lab_capabilities` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `lab_id` VARCHAR(30) NOT NULL,
  `capability_desc` TEXT NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_lab_capabilities_lab` (`lab_id`),
  CONSTRAINT `fk_capabilities_lab`
    FOREIGN KEY (`lab_id`) REFERENCES `laboratories` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `publications` (
  `id` VARCHAR(20) NOT NULL,
  `title` TEXT NOT NULL,
  `journal` ENUM('LPMGB', 'SCOG', 'Prosiding') NOT NULL,
  `volume` VARCHAR(40) NOT NULL,
  `year` SMALLINT UNSIGNED NOT NULL,
  `abstract` TEXT NOT NULL,
  `doi` VARCHAR(100) NOT NULL,
  `download_count` INT UNSIGNED NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_publications_doi` (`doi`),
  KEY `idx_publications_journal_year` (`journal`, `year`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `authors` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `full_name` VARCHAR(120) NOT NULL,
  `affiliation` VARCHAR(180) NOT NULL DEFAULT 'LEMIGAS - Kementerian ESDM RI',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_authors_fullname` (`full_name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `publication_authors` (
  `publication_id` VARCHAR(20) NOT NULL,
  `author_id` INT UNSIGNED NOT NULL,
  `author_order` SMALLINT UNSIGNED NOT NULL DEFAULT 1,
  PRIMARY KEY (`publication_id`, `author_id`),
  KEY `idx_pub_authors_author` (`author_id`),
  CONSTRAINT `fk_pub_authors_pub`
    FOREIGN KEY (`publication_id`) REFERENCES `publications` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_pub_authors_author`
    FOREIGN KEY (`author_id`) REFERENCES `authors` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- DOMAIN 1: PENGUJIAN PILT, TARIF BLU & SERTIFIKAT SHU (7 TABEL)
-- ============================================================================

CREATE TABLE `customers` (
  `id` CHAR(36) NOT NULL,
  `company_name` VARCHAR(150) NOT NULL,
  `contact_email` VARCHAR(120) NOT NULL,
  `phone_number` VARCHAR(30) DEFAULT NULL,
  `address` TEXT DEFAULT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_customers_email` (`contact_email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `test_parameters` (
  `id` VARCHAR(16) NOT NULL,
  `lab_id` VARCHAR(30) NOT NULL,
  `name` VARCHAR(180) NOT NULL,
  `method` VARCHAR(60) NOT NULL,
  `price` DECIMAL(12,2) NOT NULL,
  `unit` VARCHAR(40) NOT NULL,
  `duration_days` INT UNSIGNED NOT NULL,
  `category` ENUM('bbm', 'pelumas', 'gas', 'reservoir', 'korosi', 'lingkungan', 'kalibrasi') NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_test_params_lab` (`lab_id`),
  KEY `idx_test_params_category` (`category`),
  CONSTRAINT `fk_params_lab`
    FOREIGN KEY (`lab_id`) REFERENCES `laboratories` (`id`)
    ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `test_requests` (
  `sample_code` VARCHAR(32) NOT NULL,
  `customer_id` CHAR(36) NOT NULL,
  `sample_type` VARCHAR(180) NOT NULL,
  `commodity_category` ENUM('bbm', 'pelumas', 'gas', 'reservoir', 'korosi', 'lingkungan', 'kalibrasi') NOT NULL,
  `submission_date` DATE NOT NULL,
  `estimated_done_date` DATE NOT NULL,
  `current_step` TINYINT UNSIGNED NOT NULL DEFAULT 1,
  `status` ENUM('Penerimaan', 'Kaji Ulang', 'Pengujian', 'Validasi SHU', 'Selesai') NOT NULL DEFAULT 'Penerimaan',
  `progress_percent` TINYINT UNSIGNED NOT NULL DEFAULT 0,
  `notes` TEXT DEFAULT NULL,
  PRIMARY KEY (`sample_code`),
  KEY `idx_test_requests_customer` (`customer_id`),
  KEY `idx_test_requests_status` (`status`),
  CONSTRAINT `fk_requests_customer`
    FOREIGN KEY (`customer_id`) REFERENCES `customers` (`id`)
    ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `test_request_parameters` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `sample_code` VARCHAR(32) NOT NULL,
  `parameter_id` VARCHAR(16) DEFAULT NULL,
  `param_name` VARCHAR(150) NOT NULL,
  `method_code` VARCHAR(50) NOT NULL,
  `spec_limit` VARCHAR(100) NOT NULL,
  `result_value` VARCHAR(100) NOT NULL,
  `test_status` ENUM('Pending', 'In Progress', 'Completed') NOT NULL DEFAULT 'Pending',
  PRIMARY KEY (`id`),
  KEY `idx_req_params_sample` (`sample_code`),
  KEY `idx_req_params_param` (`parameter_id`),
  CONSTRAINT `fk_req_params_sample`
    FOREIGN KEY (`sample_code`) REFERENCES `test_requests` (`sample_code`)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_req_params_param`
    FOREIGN KEY (`parameter_id`) REFERENCES `test_parameters` (`id`)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `shu_certificates` (
  `shu_number` VARCHAR(60) NOT NULL,
  `sample_code` VARCHAR(32) NOT NULL,
  `qr_verify_hash` VARCHAR(128) NOT NULL,
  `issued_date` DATE NOT NULL,
  `tech_manager_name` VARCHAR(100) NOT NULL,
  `tech_manager_nip` VARCHAR(30) NOT NULL,
  `bsre_signed_at` TIMESTAMP NULL DEFAULT NULL,
  `pdf_url` VARCHAR(255) DEFAULT NULL,
  PRIMARY KEY (`shu_number`),
  UNIQUE KEY `uq_shu_sample` (`sample_code`),
  UNIQUE KEY `uq_shu_qr_hash` (`qr_verify_hash`),
  CONSTRAINT `fk_shu_request`
    FOREIGN KEY (`sample_code`) REFERENCES `test_requests` (`sample_code`)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `quotations` (
  `id` CHAR(36) NOT NULL,
  `quotation_number` VARCHAR(40) NOT NULL,
  `customer_id` CHAR(36) DEFAULT NULL,
  `total_amount` DECIMAL(14,2) NOT NULL DEFAULT 0.00,
  `estimated_days` INT UNSIGNED NOT NULL DEFAULT 1,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_quotations_number` (`quotation_number`),
  KEY `idx_quotations_customer` (`customer_id`),
  CONSTRAINT `fk_quotations_customer`
    FOREIGN KEY (`customer_id`) REFERENCES `customers` (`id`)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `quotation_items` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `quotation_id` CHAR(36) NOT NULL,
  `parameter_id` VARCHAR(16) NOT NULL,
  `quantity` INT UNSIGNED NOT NULL DEFAULT 1,
  `unit_price` DECIMAL(12,2) NOT NULL,
  `subtotal` DECIMAL(14,2) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_quot_items_quot` (`quotation_id`),
  KEY `idx_quot_items_param` (`parameter_id`),
  CONSTRAINT `fk_quot_items_quotation`
    FOREIGN KEY (`quotation_id`) REFERENCES `quotations` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_quot_items_parameter`
    FOREIGN KEY (`parameter_id`) REFERENCES `test_parameters` (`id`)
    ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- DOMAIN 3 (Lanjutan): BERITA, VIDEO, FAQ & PESAN KONSULTASI (4 TABEL)
-- ============================================================================

CREATE TABLE `news_articles` (
  `id` VARCHAR(20) NOT NULL,
  `title` VARCHAR(220) NOT NULL,
  `category` ENUM('Berita', 'Siaran Pers', 'Kegiatan', 'Pengumuman') NOT NULL,
  `published_date` DATE NOT NULL,
  `summary` TEXT NOT NULL,
  `content` TEXT NOT NULL,
  `author_name` VARCHAR(120) NOT NULL,
  `image_url` VARCHAR(255) DEFAULT NULL,
  `read_time` VARCHAR(30) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_news_category_date` (`category`, `published_date`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `videos` (
  `id` VARCHAR(20) NOT NULL,
  `title` VARCHAR(180) NOT NULL,
  `category` VARCHAR(60) NOT NULL,
  `duration` VARCHAR(12) NOT NULL,
  `video_url` VARCHAR(255) NOT NULL,
  `thumbnail_url` VARCHAR(255) DEFAULT NULL,
  `summary` TEXT DEFAULT NULL,
  `published_date` DATE NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `faqs` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `question` TEXT NOT NULL,
  `answer` TEXT NOT NULL,
  `sort_order` SMALLINT UNSIGNED NOT NULL DEFAULT 1,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `consultation_messages` (
  `id` CHAR(36) NOT NULL,
  `ticket_code` VARCHAR(24) DEFAULT NULL,
  `customer_id` CHAR(36) DEFAULT NULL,
  `sender_name` VARCHAR(120) NOT NULL,
  `sender_email` VARCHAR(120) NOT NULL,
  `message_body` TEXT NOT NULL,
  `channel` ENUM('Web Form', 'WhatsApp') NOT NULL DEFAULT 'Web Form',
  `status` ENUM('Baru', 'Diproses', 'Selesai') NOT NULL DEFAULT 'Baru',
  `admin_reply` TEXT DEFAULT NULL,
  `replied_at` DATETIME DEFAULT NULL,
  `replied_by` VARCHAR(120) DEFAULT NULL,
  `submitted_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_messages_ticket_code` (`ticket_code`),
  KEY `idx_consult_customer` (`customer_id`),
  KEY `idx_consult_status` (`status`),
  CONSTRAINT `fk_consult_customer`
    FOREIGN KEY (`customer_id`) REFERENCES `customers` (`id`)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

SET FOREIGN_KEY_CHECKS = 1;

-- ============================================================================
-- DATA AWAL (SEED DATA) SESUAI ISI WEBSITE PORTAL LEMIGAS
-- ============================================================================

INSERT INTO `institution_info`
  (`id`, `full_name`, `ministry`, `directorate`, `status`, `founded_date`, `head_of_lemigas`, `address`, `phone_office`, `phone_pilt`, `whatsapp_number`, `whatsapp_url`, `fax`, `email_official`, `email_pilt`, `call_center`, `operating_hours`)
VALUES
  (1, 'Balai Besar Pengujian Minyak dan Gas Bumi "LEMIGAS"', 'Kementerian Energi dan Sumber Daya Mineral Republik Indonesia', 'Direktorat Jenderal Minyak dan Gas Bumi', 'Badan Layanan Umum (BLU)', '1965-06-11', 'Muhammad Iksan Kiat, B.Eng., M.Eng., M.Sc', 'Jl. Ciledug Raya Kav. 109, Cipulir, Kebayoran Lama, Jakarta Selatan 12230', '+62 (021) 7394422 / 7246150', '(+62-21) 7246167', '+62 811-6344-422', 'https://wa.me/628116344422', '+62 (021) 7246150', 'info.lemigas@esdm.go.id', 'pilt.lemigas@esdm.go.id', '136 (Contact Center ESDM)', 'Senin - Jumat: 08.00 - 15.30 WIB (Pusat Informasi Layanan Terpadu - PILT)');

INSERT INTO `accreditations` (`code`, `institution_id`, `org_name`, `standard_code`, `description`, `valid_until`) VALUES
  ('LP-001-IDN', 1, 'KAN', 'SNI ISO/IEC 17025:2017', 'Laboratorium Pengujian Pertama di Indonesia', '2030-12-31'),
  ('LK-001-IDN', 1, 'KAN', 'SNI ISO/IEC 17025:2017', 'Laboratorium Kalibrasi Pertama di Indonesia', '2030-12-31'),
  ('LSPro-031-IDN', 1, 'KAN', 'SNI ISO/IEC 17065:2012', 'Lembaga Sertifikasi Produk Pelumas & Migas', '2029-12-31'),
  ('PUP-005-IDN', 1, 'KAN', 'SNI ISO/IEC 17043:2010', 'Penyelenggara Uji Profisiensi Migas', '2029-12-31'),
  ('ISO 9001:2015', 1, 'TUV / BSI', 'Sistem Manajemen Mutu', 'Pelayanan Publik & PILT Prima', '2028-12-31');

INSERT INTO `profile_milestones` (`institution_id`, `year`, `title`, `description`) VALUES
  (1, '1965', 'Pendirian LEMIGAS', 'Didirikan pada 11 Juni 1965 dengan nama Lembaga Minyak dan Gas Bumi oleh Dr. Ibnu Sutowo, dirancang sebagai pusat riset dan keahlian migas nasional pertama di tanah air.'),
  (1, '1977', 'Pusat Pengembangan Teknologi Minyak & Gas Bumi', 'Bertransformasi menjadi PPTMGB LEMIGAS di bawah Departemen Pertambangan dan Energi, menjadi kiblat riset hulu hingga hilir minyak dan gas bumi.'),
  (1, '1990', 'Akreditasi Pertama di Indonesia', 'Laboratorium LEMIGAS dinobatkan sebagai institusi pengujian dan kalibrasi pertama yang memperoleh akreditasi KAN dengan kode LP-001-IDN dan LK-001-IDN.'),
  (1, '2008', 'Penetapan Pola Pengelolaan Keuangan BLU', 'Berdasarkan Keputusan Menteri Keuangan RI, LEMIGAS resmi mengadopsi status Badan Layanan Umum (BLU) untuk mempercepat dan meningkatkan mutu pelayanan komersial serta publik.'),
  (1, '2021', 'Restrukturisasi Balai Besar Pengujian Migas', 'Sesuai Permen ESDM No. 6 Tahun 2021, ditetapkan sebagai Balai Besar Pengujian Minyak dan Gas Bumi (LEMIGAS) di bawah Direktorat Jenderal Minyak dan Gas Bumi.'),
  (1, '2026', 'Era Modern & Transisi Energi', 'Memperluas kapasitas laboratorium untuk pengujian Biofuel B35-B40, SAF (Sustainable Aviation Fuel), hidrogen, geothermal, CCS/CCUS, dan perkuatan pengawasan pasokan energi nasional.');

INSERT INTO `laboratories` (`id`, `institution_id`, `name`, `division`, `description`, `image_url`, `kan_accreditation`, `head_name`) VALUES
  ('lab-bbm', 1, 'Laboratorium Bahan Bakar Minyak & Biofuel', 'hilir', 'Laboratorium pengujian kualitas dan spesifikasi seluruh jenis BBM komersial, bensin, minyak solar, avtur, kerosene, bioetanol, dan biodiesel (FAME B35 & B40) sesuai Kepdirjen Migas dan standar internasional.', '/images/news_biofuel_b40_1797583352912.webp', 'KAN LP-001-IDN (Metode ASTM & SNI)', 'Dr. Ir. Hendra Wardhana, M.Si.'),
  ('lab-pelumas', 1, 'Laboratorium Minyak Pelumas & Gemuk (Lubricants)', 'hilir', 'Pusat pengujian dan sertifikasi mutu pelumas mesin kendaraan bermotor, pelumas industri, transmisi, hidrolik, dan gemuk lumas (grease) untuk penerbitan NPT (Nomor Pelumas Terdaftar) dan SNI Wajib.', '/images/hero_lemigas_lab_1797583351738.webp', 'KAN LP-001-IDN & LSPro-031-IDN', 'Ir. Ratna Kusumaningsih, M.Eng.'),
  ('lab-gas', 1, 'Laboratorium Gas Bumi & Petrokimia', 'hilir', 'Pengujian komposisi gas bumi pipa, LNG, LPG subsidi & non-subsidi, CNG, serta produk turunan petrokimia untuk penentuan nilai kalor, impuritas, dan kesesuaian transaksi komersial (custody transfer).', '/images/hero_lemigas_refinery_1797583351844.webp', 'KAN LP-001-IDN (GPA 2261 & ASTM D1945)', 'Drs. Agus Budiono, M.T.'),
  ('lab-korosi', 1, 'Laboratorium Korosi & Metalurgi Migas', 'penunjang', 'Solusi riset dan penanggulangan korosi pada sistem perpipaan migas, instalasi geothermal, fasilitas lepas pantai (offshore), evaluasi inhibitor korosi, serta Failure Analysis struktur logam.', '/images/news_corrosion_pipeline_1797583352773.webp', 'KAN LP-001-IDN (NACE / AMPP Standards)', 'Dr. Taufik Hidayat, S.T., M.T.'),
  ('lab-eksplorasi', 1, 'Laboratorium Eksplorasi Migas (Sedimentologi & Geokimia)', 'hulu', 'Analisis stratigrafi, sedimentologi batuan reservoir, geokimia minyak mentah dan gas bumi, biostratigrafi mikrofosil, serta karakterisasi batuan induk (source rock) untuk studi potensi migas cekungan.', '/images/hero_lemigas_lab_1797583351738.webp', 'KAN LP-001-IDN', 'Prof. Dr. Ir. Wahyudi Pratama, M.Sc.'),
  ('lab-eksploitasi', 1, 'Laboratorium Eksploitasi & Core Analysis (Reservoir)', 'hulu', 'Pengujian sifat fisik batuan reservoir inti bor (core plug), fluida reservoir PVT (Pressure-Volume-Temperature), simulasi Enhanced Oil Recovery (EOR), serta evaluasi lumpur pemboran (drilling mud).', '/images/news_corrosion_pipeline_1797583352773.webp', 'KAN LP-001-IDN (API RP 40 & RP 13B)', 'Ir. Bambang Triyono, M.Eng.'),
  ('lab-kalibrasi', 1, 'Laboratorium Kalibrasi & Instrumentasi Metrologi', 'penunjang', 'Layanan kalibrasi alat ukur industri migas, instrumen laboratorium, serta sistem metering custody transfer yang tertelusur ke Standar Nasional Satuan Ukuran (SNSU) dan BIPM internasional.', '/images/lab_calibration_metrology_1797583352572.webp', 'KAN LK-001-IDN (ISO/IEC 17025:2017)', 'Suryo Danu, S.Si., M.T.'),
  ('lab-lingkungan', 1, 'Laboratorium Lingkungan & Keselamatan Migas', 'penunjang', 'Pengujian sampel limbah air terproduksi (produced water), emisi gas buang cerobong genset/flare, sludge minyak, dan kualitas udara ambien di area kerja operasional hulu maupun hilir migas.', '/images/hero_lemigas_refinery_1797583351844.webp', 'KAN LP-001-IDN & Rekomendasi KLHK', 'Dra. Endang Sulistyowati, M.Sc.');

INSERT INTO `lab_instruments` (`lab_id`, `instrument_name`, `calibration_status`) VALUES
  ('lab-bbm', 'CFR F1 & F2 Engine (Octane / Cetane Rating)', 'Valid'),
  ('lab-bbm', 'Automatic Distillation Units ASTM D86', 'Valid'),
  ('lab-bbm', 'Karl Fischer Coulometer', 'Valid'),
  ('lab-bbm', 'Densimeter Anton Paar DMA 4500M', 'Valid'),
  ('lab-bbm', 'GC-SCD Sulfur Analyzer', 'Valid'),
  ('lab-pelumas', 'Viskometer Kinematik Otomatis ASTM D445', 'Valid'),
  ('lab-pelumas', 'ICP-OES Spectrometer (Wear & Additive Metals)', 'Valid'),
  ('lab-pelumas', 'Cold Cranking Simulator (CCS)', 'Valid'),
  ('lab-pelumas', 'Noack Volatility Evaporation Tester', 'Valid'),
  ('lab-pelumas', 'Four-Ball Wear Test Machine', 'Valid'),
  ('lab-gas', 'Gas Chromatograph (GC-TCD, GC-FID, GC-FPD)', 'Valid'),
  ('lab-gas', 'Dew Point Analyzer (Hydrocarbon & Water)', 'Valid'),
  ('lab-gas', 'Bomb Calorimeter Isoperibol', 'Valid'),
  ('lab-gas', 'Total Sulfur Gas Analyzer TS-100', 'Valid'),
  ('lab-gas', 'Mass Spectrometer', 'Valid'),
  ('lab-korosi', 'High Pressure High Temperature (HPHT) Autoclave', 'Valid'),
  ('lab-korosi', 'Rotating Cylinder Electrode (RCE)', 'Valid'),
  ('lab-korosi', 'Bubble Test Apparatus', 'Valid'),
  ('lab-korosi', 'Potentiostat / Galvanostat VersaSTAT', 'Valid'),
  ('lab-korosi', 'Scanning Electron Microscope (SEM-EDX)', 'Valid'),
  ('lab-eksplorasi', 'Rock-Eval 6 Pyrolyzer', 'Valid'),
  ('lab-eksplorasi', 'X-Ray Diffraction (XRD) Rigaku', 'Valid'),
  ('lab-eksplorasi', 'Petrographic Polarizing Microscope', 'Valid'),
  ('lab-eksplorasi', 'Gas Chromatography - Mass Spectrometry (GC-MS Biomarker)', 'Valid'),
  ('lab-eksplorasi', 'Total Organic Carbon (TOC) Analyzer', 'Valid'),
  ('lab-eksploitasi', 'Core Flooding System HPHT EOR', 'Valid'),
  ('lab-eksploitasi', 'Helium Porosimeter & Gas Permeameter', 'Valid'),
  ('lab-eksploitasi', 'Mercury Injection Capillary Pressure (MICP)', 'Valid'),
  ('lab-eksploitasi', 'PVT Mercury-Free Fluid Analysis Cell', 'Valid'),
  ('lab-eksploitasi', 'HPHT Filter Press & Fann VG Meter', 'Valid'),
  ('lab-kalibrasi', 'Dead Weight Tester (DWT) Desgranges & Huot', 'Valid'),
  ('lab-kalibrasi', 'Temperature Bath Fluke Calibration Hart Scientific', 'Valid'),
  ('lab-kalibrasi', 'Microbalance Mettler Toledo 6 Desimal', 'Valid'),
  ('lab-kalibrasi', 'Volumetric Prover Tank Standard', 'Valid'),
  ('lab-kalibrasi', 'Precision Digital Multimeter Fluke 8508A', 'Valid'),
  ('lab-lingkungan', 'Flue Gas Analyzer Testo 350', 'Valid'),
  ('lab-lingkungan', 'Atomic Absorption Spectrophotometer (AAS)', 'Valid'),
  ('lab-lingkungan', 'Oil & Grease IR Spectrophotometer', 'Valid'),
  ('lab-lingkungan', 'Sound Level Meter & Dust Sampler High Volume', 'Valid'),
  ('lab-lingkungan', 'UV-Vis Spectrophotometer Double Beam', 'Valid');

INSERT INTO `lab_capabilities` (`lab_id`, `capability_desc`) VALUES
  ('lab-bbm', 'Pengujian Angka Oktan Riset (RON) & Motor (MON)'),
  ('lab-bbm', 'Angka Setana & Indeks Setana Mesin Diesel'),
  ('lab-bbm', 'Distilasi Fraksi Ringan & Berat'),
  ('lab-bbm', 'Kandungan Belerang Ultra-Low Sulfur (ULSD)'),
  ('lab-bbm', 'Stabilitas Oksidasi Biofuel FAME'),
  ('lab-pelumas', 'Viskositas Kinematik 40°C & 100°C serta Indeks Viskositas'),
  ('lab-pelumas', 'Total Base Number (TBN) & Total Acid Number (TAN)'),
  ('lab-pelumas', 'Uji Unsur Aditif Logam (Zn, Ca, Mg, P, Mo)'),
  ('lab-pelumas', 'Titik Nyala Flash Point & Titik Tuang Pour Point'),
  ('lab-pelumas', 'Uji Karakteristik Busa & Stabilitas Geser'),
  ('lab-gas', 'Analisis Komposisi Gas C1 s/d C6+ (Methane, Ethane, Propane, Butane)'),
  ('lab-gas', 'Gross Heating Value (GHV) & Wobbe Index'),
  ('lab-gas', 'Kandungan H2S, Mercaptans & Total Sulfur'),
  ('lab-gas', 'Titik Embun Hidrokarbon & Kadar Air Gas Pipa'),
  ('lab-gas', 'Komposisi LPG Campuran Komersial'),
  ('lab-korosi', 'Evaluasi Efisiensi Inhibitor Korosi CO2 & H2S'),
  ('lab-korosi', 'Uji Korosi Celah & Pitting Corrosion Logam'),
  ('lab-korosi', 'Pengukuran Ketebalan Material & Ultrasonic Testing'),
  ('lab-korosi', 'Analisis Kegagalan Komponen (Failure Analysis)'),
  ('lab-korosi', 'Pemodelan Laju Korosi Jalur Pipa'),
  ('lab-eksplorasi', 'Pirolisis Rock-Eval & Penentuan Tipe Kerogen'),
  ('lab-eksplorasi', 'Analisis Biomarker Sterana & Terpana Minyak Bumi'),
  ('lab-eksplorasi', 'Petrografi Batuan Sayatan Tipis & Komposisi Mineral XRD'),
  ('lab-eksplorasi', 'Biostratigrafi Foraminifera & Nannoplankton'),
  ('lab-eksplorasi', 'Analisis Isotop Stabil Karbon & Hidrogen'),
  ('lab-eksploitasi', 'Porositas, Permeabilitas Rutin & Khusus (RCAL & SCAL)'),
  ('lab-eksploitasi', 'Analisis PVT Minyak Mentah (CCE, Flash, DLE, Viscosity)'),
  ('lab-eksploitasi', 'Uji Injeksi Kimia Polimer & Surfaktan EOR'),
  ('lab-eksploitasi', 'Tekanan Kapiler & Wetabilitas Batuan Reservoir'),
  ('lab-eksploitasi', 'Reologi & Sifat Fisik Lumpur Pemboran'),
  ('lab-kalibrasi', 'Kalibrasi Tekanan (Gauge, Barometer, Transmitter)'),
  ('lab-kalibrasi', 'Kalibrasi Suhu (Thermometer, Sensor RTD/TC, Oven, Incubator)'),
  ('lab-kalibrasi', 'Kalibrasi Massa & Timbangan Analitik Presisi'),
  ('lab-kalibrasi', 'Kalibrasi Alat Ukur Volume (Pipet, Buret, Labu Ukur)'),
  ('lab-kalibrasi', 'Kalibrasi Flowmeter & Prover Loop Migas'),
  ('lab-lingkungan', 'Kadar Minyak & Lemak (Oil & Grease) Air Buangan'),
  ('lab-lingkungan', 'Kandungan Logam Berat (Pb, Cd, Cr, As, Hg, Ni)'),
  ('lab-lingkungan', 'Chemical Oxygen Demand (COD) & BOD5'),
  ('lab-lingkungan', 'Emisi Gas Buang SO2, NOx, CO, O2, Opasitas'),
  ('lab-lingkungan', 'Karakterisasi Limbah B3 Sludge Migas');

INSERT INTO `test_parameters` (`id`, `lab_id`, `name`, `method`, `price`, `unit`, `duration_days`, `category`) VALUES
  ('bbm-01', 'lab-bbm', 'Angka Oktan Riset (RON) Mesin CFR', 'ASTM D2699', 1650000.00, 'Sampel', 3, 'bbm'),
  ('bbm-02', 'lab-bbm', 'Angka Setana (Cetane Number) Mesin CFR', 'ASTM D613', 1850000.00, 'Sampel', 3, 'bbm'),
  ('bbm-03', 'lab-bbm', 'Distilasi Atmosferik ASTM D86', 'ASTM D86', 450000.00, 'Sampel', 2, 'bbm'),
  ('bbm-04', 'lab-bbm', 'Massa Jenis / Densitas pada 15°C', 'ASTM D4052', 275000.00, 'Sampel', 1, 'bbm'),
  ('bbm-05', 'lab-bbm', 'Kandungan Belerang (Sulfur Content)', 'ASTM D4294 / D5453', 650000.00, 'Sampel', 2, 'bbm'),
  ('bbm-06', 'lab-bbm', 'Kadar Bioetanol / Etanol dalam Bensin', 'ASTM D4815 / GC', 850000.00, 'Sampel', 3, 'bbm'),
  ('bbm-07', 'lab-bbm', 'Kadar Biodiesel (FAME Content B35/B40)', 'EN 14078 / FT-IR', 750000.00, 'Sampel', 2, 'bbm'),
  ('bbm-08', 'lab-bbm', 'Titik Nyala Flash Point Abel / PMCC', 'ASTM D93 / IP 170', 350000.00, 'Sampel', 1, 'bbm'),
  ('lub-01', 'lab-pelumas', 'Viskositas Kinematik 40°C & 100°C + VI', 'ASTM D445', 550000.00, 'Sampel', 2, 'pelumas'),
  ('lub-02', 'lab-pelumas', 'Total Base Number (TBN)', 'ASTM D2896', 420000.00, 'Sampel', 2, 'pelumas'),
  ('lub-03', 'lab-pelumas', 'Total Acid Number (TAN)', 'ASTM D664', 420000.00, 'Sampel', 2, 'pelumas'),
  ('lub-04', 'lab-pelumas', 'Kandungan Logam Keausan & Aditif (ICP 22 Unsur)', 'ASTM D5185', 950000.00, 'Sampel', 3, 'pelumas'),
  ('lub-05', 'lab-pelumas', 'Kecenderungan Berbusa (Foaming Tendency)', 'ASTM D892', 480000.00, 'Sampel', 2, 'pelumas'),
  ('lub-06', 'lab-pelumas', 'Titik Tuang (Pour Point)', 'ASTM D97', 320000.00, 'Sampel', 1, 'pelumas'),
  ('lub-07', 'lab-pelumas', 'Kadar Air Karl Fischer Coulo', 'ASTM D6304', 380000.00, 'Sampel', 1, 'pelumas'),
  ('gas-01', 'lab-gas', 'Analisis Komposisi Gas C1 - C6+ (Kromatografi Gas)', 'GPA 2261 / ASTM D1945', 1250000.00, 'Sampel', 3, 'gas'),
  ('gas-02', 'lab-gas', 'Gross Heating Value (GHV) & Relative Density', 'GPA 2172 / ISO 6976', 650000.00, 'Perhitungan', 1, 'gas'),
  ('gas-03', 'lab-gas', 'Kandungan H2S & Total Sulfur Gas Bumi', 'ASTM D5504 / GC-FPD', 950000.00, 'Sampel', 3, 'gas'),
  ('gas-04', 'lab-gas', 'Komposisi Campuran LPG (Propana & Butana)', 'ASTM D2163', 1100000.00, 'Sampel', 2, 'gas'),
  ('gas-05', 'lab-gas', 'Tekanan Uap Relatif LPG pada 37.8°C', 'ASTM D1267', 420000.00, 'Sampel', 2, 'gas'),
  ('res-01', 'lab-eksploitasi', 'Porositas & Permeabilitas Batuan (Routine Core)', 'API RP 40', 650000.00, 'Core Plug', 4, 'reservoir'),
  ('res-02', 'lab-eksploitasi', 'Saturasi Fluida Inti Batuan (Dean-Stark)', 'API RP 40', 580000.00, 'Core Plug', 3, 'reservoir'),
  ('res-03', 'lab-eksplorasi', 'Petrografi Sayatan Tipis Batuan & Diagenesis', 'Visual & Point Counting', 950000.00, 'Sayatan', 5, 'reservoir'),
  ('res-04', 'lab-eksploitasi', 'Analisis Fluida PVT Minyak Mentah (Full Package)', 'SPE / OEM Cell', 18500000.00, 'Paket PVT', 14, 'reservoir'),
  ('cor-01', 'lab-korosi', 'Uji Laju Korosi Bubble Test Inhibitor CO2', 'NACE 1D182', 2850000.00, 'Titik Uji', 5, 'korosi'),
  ('cor-02', 'lab-korosi', 'Rotating Cylinder Electrode (RCE) Simulasi Aliran', 'ASTM G185', 4200000.00, 'Parameter', 6, 'korosi'),
  ('cor-03', 'lab-korosi', 'Pengujian Autoclave HPHT Korosi H2S/CO2', 'NACE TM0177', 7800000.00, 'Spesimen', 10, 'korosi'),
  ('cal-01', 'lab-kalibrasi', 'Kalibrasi Pressure Gauge / Pressure Transmitter', 'DWT & Deadweight Standar', 450000.00, 'Alat', 3, 'kalibrasi'),
  ('cal-02', 'lab-kalibrasi', 'Kalibrasi Sensor Suhu RTD / Thermocouple', 'Fluke Dry Well Calibrator', 420000.00, 'Titik', 3, 'kalibrasi'),
  ('cal-03', 'lab-kalibrasi', 'Kalibrasi Timbangan Digital / Analitik Presisi', 'Anak Timbang Kelas E2/F1', 550000.00, 'Unit', 3, 'kalibrasi');

INSERT INTO `customers` (`id`, `company_name`, `contact_email`, `phone_number`, `address`) VALUES
  ('11111111-1111-4111-8111-000000000001', 'PT Pertamina Patra Niaga Regional WBB', 'lab.wbb@pertamina-example.co.id', '021-5550101', 'Terminal BBM Plumpang, Jakarta Utara'),
  ('11111111-1111-4111-8111-000000000002', 'PT Shell Indonesia Lubricants Supply', 'qc.lubricants@shell-example.co.id', '021-5550202', 'Marunda Center, Bekasi'),
  ('11111111-1111-4111-8111-000000000003', 'PT Perusahaan Gas Negara Tbk (PGN SOR II)', 'metering.sor2@pgn-example.co.id', '021-5550303', 'Jl. KH Zainul Arifin, Jakarta Barat');

INSERT INTO `test_requests` (`sample_code`, `customer_id`, `sample_type`, `commodity_category`, `submission_date`, `estimated_done_date`, `current_step`, `status`, `progress_percent`, `notes`) VALUES
  ('LMG-2026-BBM-0492', '11111111-1111-4111-8111-000000000001', 'Bahan Bakar Minyak - Biosolar B35 (Terminal BBM Plumpang)', 'bbm', '2026-10-24', '2026-10-29', 5, 'Selesai', 100, 'Seluruh parameter memenuhi Kepdirjen Migas No. 146.K/10/DJM/2020. Sertifikat Hasil Uji telah diterbitkan secara digital dengan QR-Code terverifikasi.'),
  ('LMG-2026-LUB-1088', '11111111-1111-4111-8111-000000000002', 'Pelumas Mesin Kendaraan Bensin SAE 0W-20 API SP Fully Synthetic', 'pelumas', '2026-10-27', '2026-11-02', 3, 'Pengujian', 65, 'Pengujian instrumen ICP-OES dan Viskositas Kinematik telah selesai. Tahap uji Foaming dan Noack Volatility sedang berlangsung.'),
  ('LMG-2026-GAS-0315', '11111111-1111-4111-8111-000000000003', 'Gas Bumi Pipa Transmisi (Natural Gas Pipeline)', 'gas', '2026-10-28', '2026-10-31', 4, 'Validasi SHU', 88, 'Seluruh analisis kromatografi gas dan Gross Heating Value telah selesai dihitung. Menunggu tanda tangan elektronik Manajer Teknis.');

INSERT INTO `test_request_parameters` (`sample_code`, `parameter_id`, `param_name`, `method_code`, `spec_limit`, `result_value`, `test_status`) VALUES
  ('LMG-2026-BBM-0492', 'bbm-02', 'Angka Setana (Cetane Number)', 'ASTM D613', 'Min. 51.0', '53.2', 'Completed'),
  ('LMG-2026-BBM-0492', 'bbm-04', 'Massa Jenis pada 15°C', 'ASTM D4052', '815 - 860 kg/m³', '838.4 kg/m³', 'Completed'),
  ('LMG-2026-BBM-0492', 'bbm-07', 'Kandungan Biodiesel FAME', 'EN 14078', '34.0 - 36.0% vol', '35.1% vol', 'Completed'),
  ('LMG-2026-BBM-0492', 'bbm-08', 'Titik Nyala PMCC', 'ASTM D93', 'Min. 52.0°C', '62.0°C', 'Completed'),
  ('LMG-2026-BBM-0492', 'lub-07', 'Kadar Air', 'ASTM D6304', 'Maks. 350 mg/kg', '240 mg/kg', 'Completed'),
  ('LMG-2026-BBM-0492', 'bbm-05', 'Kandungan Sulfur', 'ASTM D4294', 'Maks. 50.0 mg/kg (Euro 4)', '42.8 mg/kg', 'Completed'),
  ('LMG-2026-LUB-1088', 'lub-01', 'Viskositas Kinematik pada 100°C', 'ASTM D445', '6.9 - 9.3 cSt', '8.45 cSt', 'Completed'),
  ('LMG-2026-LUB-1088', NULL, 'Indeks Viskositas (VI)', 'ASTM D2270', 'Min. 150', '172', 'Completed'),
  ('LMG-2026-LUB-1088', NULL, 'Cold Cranking Simulator (-35°C)', 'ASTM D5293', 'Maks. 6200 mPa.s', '5420 mPa.s', 'Completed'),
  ('LMG-2026-LUB-1088', 'lub-04', 'Logam Aditif (Zn, P, Ca)', 'ASTM D5185', 'Memenuhi Syarat API SP', 'Sesuai Formulasi', 'Completed'),
  ('LMG-2026-LUB-1088', NULL, 'Penguapan Noack', 'ASTM D5800', 'Maks. 14.0%', 'Sedang Berlangsung', 'In Progress'),
  ('LMG-2026-LUB-1088', 'lub-05', 'Kecenderungan Berbusa', 'ASTM D892', 'Maks. 10/0 ml', 'Dalam Antrean Mesin', 'Pending'),
  ('LMG-2026-GAS-0315', 'gas-01', 'Metana (Methane C1)', 'GPA 2261', 'Min. 85.0% mol', '91.42% mol', 'Completed'),
  ('LMG-2026-GAS-0315', 'gas-01', 'Etana (Ethane C2)', 'GPA 2261', 'Maks. 7.0% mol', '4.85% mol', 'Completed'),
  ('LMG-2026-GAS-0315', 'gas-01', 'Karbon Dioksida (CO2)', 'GPA 2261', 'Maks. 3.0% mol', '2.14% mol', 'Completed'),
  ('LMG-2026-GAS-0315', 'gas-02', 'Gross Heating Value (GHV)', 'ISO 6976', '950 - 1150 BTU/scf', '1042 BTU/scf', 'Completed'),
  ('LMG-2026-GAS-0315', 'gas-03', 'H2S Content', 'ASTM D5504', 'Maks. 4.0 ppmv', '< 2.0 ppmv', 'Completed');

INSERT INTO `shu_certificates` (`shu_number`, `sample_code`, `qr_verify_hash`, `issued_date`, `tech_manager_name`, `tech_manager_nip`, `bsre_signed_at`, `pdf_url`) VALUES
  ('SHU-BBM/LEMIGAS/10/2026/0492', 'LMG-2026-BBM-0492', 'BSRE-SHA256-LMG2026BBM0492-VERIFIED', '2026-10-29', 'Dr. Ir. Hendra Wardhana, M.Si.', '19740815 199903 1 002', '2026-10-29 14:20:00', '/downloads/SHU-BBM-LEMIGAS-10-2026-0492.pdf');

INSERT INTO `quotations` (`id`, `quotation_number`, `customer_id`, `total_amount`, `estimated_days`) VALUES
  ('22222222-2222-4222-8222-000000000001', 'QUO-BLU/LMG/2026/0001', '11111111-1111-4111-8111-000000000001', 2875000.00, 3);

INSERT INTO `quotation_items` (`quotation_id`, `parameter_id`, `quantity`, `unit_price`, `subtotal`) VALUES
  ('22222222-2222-4222-8222-000000000001', 'bbm-02', 1, 1850000.00, 1850000.00),
  ('22222222-2222-4222-8222-000000000001', 'bbm-04', 1, 275000.00, 275000.00),
  ('22222222-2222-4222-8222-000000000001', 'bbm-07', 1, 750000.00, 750000.00);

INSERT INTO `publications` (`id`, `title`, `journal`, `volume`, `year`, `abstract`, `doi`, `download_count`) VALUES
  ('pub-01', 'Evaluasi Stabilitas Oksidasi dan Karakteristik Deposit Campuran Bahan Bakar B40 pada Ruang Bakar Mesin Diesel Heavy Duty', 'LPMGB', 'Vol. 58 No. 2 (2026)', 2026, 'Kajian ini menganalisis pengaruh penambahan FAME 40% pada bahan bakar solar terhadap laju pembentukan deposit pada injektor dan stabilitas penyimpanan selama 180 hari. Pengujian menggunakan instrumen Rancimat dan rig engine dyno LEMIGAS membuktikan bahwa formulasi aditif antioksidan berbasis fenolik menjaga induction period di atas 20 jam.', '10.29017/LPMGB.58.2.1482', 428),
  ('pub-02', 'Characterization of CO2 Corrosion Kinetics on API 5L X65 Carbon Steel Pipelines under High Shear Stress Using Rotating Cylinder Electrode', 'SCOG', 'Vol. 47 No. 1 (2026)', 2026, 'This paper evaluates the inhibition efficiency of imidazoline derivative corrosion inhibitor in multiphase flow conditions simulating deepwater gas pipelines. Polarization resistance and EIS methods show the protective film stability up to 3000 RPM equivalent linear velocity.', '10.29017/SCOG.47.1.982', 651),
  ('pub-03', 'Geochemical Characterization and Source Rock Potential in Pre-Tertiary Strata of Western Arafura Basin', 'LPMGB', 'Vol. 57 No. 3 (2025)', 2025, 'Studi geokimia organik menggunakan Rock-Eval Pyrolysis dan kromatografi gas biomarker terhadap 32 sampel inti batuan mengungkap indikasi kematangan termal puncak pada Formasi Kembelangan dengan kerogen Tipe II/III, mengindikasikan potensi hidrokarbon kondensat dan gas basah.', '10.29017/LPMGB.57.3.1390', 814),
  ('pub-04', 'Development of Standard Reference Gas Mixtures for High-Accuracy Fiscal Metering Verification in Indonesia', 'SCOG', 'Vol. 46 No. 2 (2025)', 2025, 'A gravimetric preparation method was developed at LEMIGAS Gas Metrology Division to produce primary natural gas calibration mixtures certified according to ISO 6142-1, yielding relative expanded uncertainties lower than 0.05%.', '10.29017/SCOG.46.2.871', 390);

INSERT INTO `authors` (`id`, `full_name`) VALUES
  (1, 'Hendra Wardhana'),
  (2, 'Rian Anggoro'),
  (3, 'Budi Santoso'),
  (4, 'Taufik Hidayat'),
  (5, 'Nurul Aini'),
  (6, 'Bambang Soegijono'),
  (7, 'Wahyudi Pratama'),
  (8, 'Siti Rahmawati'),
  (9, 'Dedi Mulyadi'),
  (10, 'Agus Budiono'),
  (11, 'Suryo Danu'),
  (12, 'Achmad Faisal');

INSERT INTO `publication_authors` (`publication_id`, `author_id`, `author_order`) VALUES
  ('pub-01', 1, 1), ('pub-01', 2, 2), ('pub-01', 3, 3),
  ('pub-02', 4, 1), ('pub-02', 5, 2), ('pub-02', 6, 3),
  ('pub-03', 7, 1), ('pub-03', 8, 2), ('pub-03', 9, 3),
  ('pub-04', 10, 1), ('pub-04', 11, 2), ('pub-04', 12, 3);

INSERT INTO `news_articles` (`id`, `title`, `category`, `published_date`, `summary`, `content`, `author_name`, `image_url`, `read_time`) VALUES
  ('news-01', 'LEMIGAS Pastikan Kualitas B40 Siap Diterapkan Penuh untuk Sektor Transportasi dan Pembangkit', 'Siaran Pers', '2026-10-28', 'Hasil uji komprehensif pada uji jalan kendaraan dan uji statis genset menunjukkan stabilitas oksidasi serta kinerja filter bahan bakar memenuhi standar mutu tertinggi.', 'Balai Besar Pengujian Minyak dan Gas Bumi (LEMIGAS) Direktorat Jenderal Minyak dan Gas Bumi Kementerian ESDM menegaskan kesiapan uji mutu program mandatori Biodiesel 40% (B40).', 'Biro Komunikasi, Layanan Informasi Publik, dan Kerja Sama ESDM', '/images/news_biofuel_b40_1797583352912.webp', '4 menit baca'),
  ('news-02', 'Perkuat Peran BLU, LEMIGAS Dampingi Pengawasan Kualitas Pengadaan Minyak Mentah Nasional', 'Berita', '2026-10-25', 'Sesuai regulasi terbaru, LEMIGAS berperan strategis mengawal verifikasi kualitas crude oil impor dan domestik guna mengamankan keandalan kilang minyak dalam negeri.', 'Sebagai Badan Layanan Umum (BLU) terdepan di lingkungan Kementerian ESDM, LEMIGAS terus memperkuat perannya dalam mendukung ketahanan energi nasional.', 'Tim Humas LEMIGAS', '/images/hero_lemigas_refinery_1797583351844.webp', '3 menit baca'),
  ('news-03', 'Diseminasi Teknologi: Inovasi Penanggulangan Korosi Fasilitas Panas Bumi dan Pipa Migas Lepas Pantai', 'Kegiatan', '2026-10-21', 'Laboratorium Korosi dan Metalurgi LEMIGAS memaparkan riset mutakhir pemanfaatan inhibitor korosi ramah lingkungan untuk sumur geotermal bersuhu tinggi.', 'LEMIGAS sukses menyelenggarakan Forum Ilmiah dan Knowledge Sharing bertajuk Strategi Manajemen Integritas Aset dan Mitigasi Korosi pada Fasilitas Migas & Geothermal.', 'Laboratorium Korosi LEMIGAS', '/images/news_corrosion_pipeline_1797583352773.webp', '5 menit baca'),
  ('news-04', 'KAN Perpanjang Akreditasi ISO/IEC 17025 LEMIGAS dengan Penambahan 42 Ruang Lingkup Pengujian Baru', 'Pengumuman', '2026-10-15', 'Komite Akreditasi Nasional (KAN) mengukuhkan status LP-001-IDN dan LK-001-IDN LEMIGAS dengan rekam jejak konsistensi mutu tak terputus selama puluhan tahun.', 'Kementerian ESDM mengapresiasi pencapaian Balai Besar Pengujian Minyak dan Gas Bumi LEMIGAS yang berhasil mempertahankan predikat akreditasi KAN LP-001-IDN dan LK-001-IDN.', 'Subbagian Humas & Publikasi', '/images/lab_calibration_metrology_1797583352572.webp', '3 menit baca');

INSERT INTO `videos` (`id`, `title`, `category`, `duration`, `video_url`, `thumbnail_url`, `summary`, `published_date`) VALUES
  ('vid-01', 'Mengenal Fasilitas Pengujian Biofuel B40 di Laboratorium BBM LEMIGAS', 'Liputan Teknologi', '00:13', '/videos/biofuel_b40.mp4', '/images/news_biofuel_b40_1797583352912.webp', 'Penjelasan proses pengujian angka setana, viskositas suhu rendah, dan ketahanan oksidasi campuran biodiesel B40 untuk sektor transportasi dan kelistrikan nasional.', '2026-10-26'),
  ('vid-02', 'Simulasi Penanggulangan Korosi Pipa Migas & Geothermal Bertekanan Tinggi', 'Diseminasi Riset', '00:13', '/videos/korosi_hpht.mp4', '/images/news_corrosion_pipeline_1797583352773.webp', 'Demonstrasi alat HPHT Autoclave dan Rotating Cylinder Electrode (RCE) di Laboratorium Korosi LEMIGAS untuk mengevaluasi efisiensi inhibitor korosi CO2 dan H2S.', '2026-10-19'),
  ('vid-03', 'Metrologi & Kalibrasi Custody Transfer Migas Tertelusur Standar Internasional', 'Profil Layanan', '00:13', '/videos/kalibrasi_lk001.mp4', '/images/lab_calibration_metrology_1797583352572.webp', 'Profil Laboratorium Kalibrasi LK-001-IDN LEMIGAS dalam menjaga akurasi instrumen tekanan, suhu, massa, dan meter arus di kilang maupun terminal migas.', '2026-10-12');

INSERT INTO `faqs` (`question`, `answer`, `sort_order`, `is_active`) VALUES
  ('Bagaimana alur pengiriman sampel pengujian ke PILT LEMIGAS?', 'Pelanggan dapat membawa sampel langsung ke Pusat Informasi Layanan Terpadu (PILT) di Kampus LEMIGAS Cipulir, atau mengirimkan melalui jasa kurir terpercaya yang dilengkapi Formulir Permohonan Pengujian (FPPU) online serta Safety Data Sheet (SDS) bahan.', 1, 1),
  ('Berapa volume minimal sampel BBM dan Pelumas yang harus diserahkan?', 'Untuk pengujian spesifikasi lengkap BBM komersial dibutuhkan minimal 5 liter (dalam wadah kaleng tertutup khusus atau botol kaca amber). Untuk sampel pelumas dibutuhkan 1 hingga 2 liter tergantung paket parameter yang dipilih.', 2, 1),
  ('Bagaimana cara memeriksa keaslian Sertifikat Hasil Uji (SHU) LEMIGAS?', 'Setiap SHU resmi yang diterbitkan LEMIGAS memiliki kode unik dan QR Code bertanda tangan elektronik tersertifikasi BSrE / BSSN. Pindai QR Code tersebut pada portal resmi lemigas.esdm.go.id.', 3, 1),
  ('Apakah LEMIGAS melayani kalibrasi alat ukur langsung di lokasi (on-site)?', 'Ya, Laboratorium Kalibrasi LEMIGAS (KAN LK-001-IDN) melayani kalibrasi in-situ / on-site untuk instrumen stasiun metering migas, prover tank, tangki timbun, dan instrumen industri.', 4, 1),
  ('Bagaimana mekanisme pembayaran biaya pengujian BLU LEMIGAS?', 'Pembayaran dilakukan secara non-tunai melalui sistem SIMPONI (Sistem Informasi PNBP Online) Kementerian Keuangan menggunakan Kode Billing yang diterbitkan oleh Bagian Keuangan LEMIGAS.', 5, 1);

INSERT INTO `consultation_messages` (`id`, `customer_id`, `sender_name`, `sender_email`, `message_body`, `channel`, `status`) VALUES
  ('33333333-3333-4333-8333-000000000001', '11111111-1111-4111-8111-000000000001', 'Budi - PT Pertamina Patra Niaga', 'lab.wbb@pertamina-example.co.id', 'Mohon informasi jadwal pengujian ulang sampel Biosolar B35 batch Oktober 2026.', 'Web Form', 'Baru');

-- ============================================================================
-- VIEW PENDUKUNG UNTUK MEMUDAHKAN PEMERIKSAAN DI MYSQL
-- ============================================================================

CREATE VIEW `v_sample_tracking_summary` AS
SELECT
  tr.`sample_code`,
  c.`company_name`,
  tr.`sample_type`,
  tr.`commodity_category`,
  tr.`submission_date`,
  tr.`estimated_done_date`,
  tr.`current_step`,
  tr.`status`,
  tr.`progress_percent`,
  COUNT(trp.`id`) AS `total_parameters`,
  sc.`shu_number`,
  sc.`issued_date` AS `shu_issued_date`
FROM `test_requests` tr
JOIN `customers` c ON c.`id` = tr.`customer_id`
LEFT JOIN `test_request_parameters` trp ON trp.`sample_code` = tr.`sample_code`
LEFT JOIN `shu_certificates` sc ON sc.`sample_code` = tr.`sample_code`
GROUP BY
  tr.`sample_code`, c.`company_name`, tr.`sample_type`, tr.`commodity_category`,
  tr.`submission_date`, tr.`estimated_done_date`, tr.`current_step`,
  tr.`status`, tr.`progress_percent`, sc.`shu_number`, sc.`issued_date`;

CREATE VIEW `v_publication_with_authors` AS
SELECT
  p.`id`,
  p.`journal`,
  p.`volume`,
  p.`year`,
  p.`title`,
  GROUP_CONCAT(a.`full_name` ORDER BY pa.`author_order` SEPARATOR ', ') AS `authors`,
  p.`doi`,
  p.`download_count`
FROM `publications` p
JOIN `publication_authors` pa ON pa.`publication_id` = p.`id`
JOIN `authors` a ON a.`id` = pa.`author_id`
GROUP BY p.`id`, p.`journal`, p.`volume`, p.`year`, p.`title`, p.`doi`, p.`download_count`;

CREATE VIEW `v_lab_tariff_catalog` AS
SELECT
  l.`id` AS `lab_id`,
  l.`name` AS `laboratory_name`,
  l.`division`,
  tp.`id` AS `parameter_id`,
  tp.`name` AS `parameter_name`,
  tp.`method`,
  tp.`price`,
  tp.`unit`,
  tp.`duration_days`,
  tp.`category`
FROM `test_parameters` tp
JOIN `laboratories` l ON l.`id` = tp.`lab_id`
ORDER BY l.`division`, l.`name`, tp.`id`;

-- ============================================================================
-- TABEL AUTENTIKASI ADMIN, SESI BEARER, & RATE LIMIT LOGIN
-- ============================================================================

CREATE TABLE IF NOT EXISTS `admin_users` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `username` VARCHAR(50) NOT NULL,
  `email` VARCHAR(120) DEFAULT NULL,
  `full_name` VARCHAR(120) NOT NULL,
  `password_hash` VARCHAR(255) NOT NULL,
  `role` ENUM('admin', 'editor') NOT NULL DEFAULT 'admin',
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_admin_username` (`username`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `admin_sessions` (
  `token_hash` CHAR(64) NOT NULL,
  `admin_id` INT UNSIGNED NOT NULL,
  `expires_at` DATETIME NOT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `last_seen_at` DATETIME NOT NULL,
  PRIMARY KEY (`token_hash`),
  KEY `idx_admin_sessions_expires` (`expires_at`),
  CONSTRAINT `fk_admin_sessions_user`
    FOREIGN KEY (`admin_id`) REFERENCES `admin_users` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `admin_login_attempts` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `ip_address` VARCHAR(45) NOT NULL,
  `attempted_at` DATETIME NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_login_attempts_ip_time` (`ip_address`, `attempted_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `public_submission_attempts` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `ip_address` VARCHAR(45) NOT NULL,
  `endpoint` VARCHAR(32) NOT NULL,
  `created_at` DATETIME NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_pub_attempts_ip_ep_time` (`ip_address`, `endpoint`, `created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- SELESAI — SILAKAN JALANKAN CONTOH QUERY DI BAWAH UNTUK MEMVERIFIKASI:
--   SELECT * FROM v_sample_tracking_summary;
--   SELECT * FROM v_publication_with_authors;
--   SELECT * FROM v_lab_tariff_catalog;
-- ============================================================================
