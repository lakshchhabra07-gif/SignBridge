SET @has_validation_status = (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'gestures' AND COLUMN_NAME = 'validation_status'
);
SET @sql = IF(@has_validation_status = 0,
  "ALTER TABLE gestures ADD COLUMN validation_status ENUM('active','pending-validation','disabled') NULL DEFAULT NULL",
  'SELECT 1');
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @has_gesture_code = (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'gestures' AND COLUMN_NAME = 'gesture_code'
);
SET @sql = IF(@has_gesture_code = 0,
  'ALTER TABLE gestures ADD COLUMN gesture_code VARCHAR(64) NULL',
  'SELECT 1');
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @has_emoji = (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'gestures' AND COLUMN_NAME = 'emoji'
);
SET @sql = IF(@has_emoji = 0,
  'ALTER TABLE gestures ADD COLUMN emoji VARCHAR(16) NULL',
  'SELECT 1');
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

UPDATE gestures
SET validation_status = CASE
  WHEN gesture_name IN (
    'Hello','Yes','Good','Wait','Peace','Three','Four','Call Me','Letter L',
    'I Love You','Please','Thank You','No','Six','Hang Loose'
  ) THEN 'active'
  ELSE 'disabled'
END
WHERE validation_status IS NULL;

ALTER TABLE gestures
  MODIFY COLUMN validation_status ENUM('active','pending-validation','disabled')
  NOT NULL DEFAULT 'disabled';

SET @has_gesture_code_index = (
  SELECT COUNT(*) FROM information_schema.STATISTICS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'gestures' AND INDEX_NAME = 'uq_gesture_code'
);
SET @sql = IF(@has_gesture_code_index = 0,
  'ALTER TABLE gestures ADD UNIQUE KEY uq_gesture_code (gesture_code)',
  'SELECT 1');
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;
