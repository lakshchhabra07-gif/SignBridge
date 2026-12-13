SET @has_visual_asset_url = (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'gestures' AND COLUMN_NAME = 'visual_asset_url'
);
SET @sql = IF(@has_visual_asset_url = 0,
  'ALTER TABLE gestures ADD COLUMN visual_asset_url VARCHAR(2048) NULL',
  'SELECT 1');
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @has_visual_asset_type = (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'gestures' AND COLUMN_NAME = 'visual_asset_type'
);
SET @sql = IF(@has_visual_asset_type = 0,
  "ALTER TABLE gestures ADD COLUMN visual_asset_type ENUM('image','gif','video') NULL",
  'SELECT 1');
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @has_visual_asset_status = (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'gestures' AND COLUMN_NAME = 'visual_asset_status'
);
SET @sql = IF(@has_visual_asset_status = 0,
  "ALTER TABLE gestures ADD COLUMN visual_asset_status ENUM('missing','unverified','verified') NOT NULL DEFAULT 'missing'",
  'SELECT 1');
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;
