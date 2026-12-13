SET @has_speech_rate = (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'user_settings'
    AND COLUMN_NAME = 'speech_rate'
);
SET @sql = IF(@has_speech_rate = 0,
  'ALTER TABLE user_settings ADD COLUMN speech_rate DECIMAL(3,1) NOT NULL DEFAULT 1.0',
  'SELECT 1');
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @has_speech_pitch = (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'user_settings'
    AND COLUMN_NAME = 'speech_pitch'
);
SET @sql = IF(@has_speech_pitch = 0,
  'ALTER TABLE user_settings ADD COLUMN speech_pitch DECIMAL(3,1) NOT NULL DEFAULT 1.0',
  'SELECT 1');
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @has_show_skeleton = (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'user_settings'
    AND COLUMN_NAME = 'show_skeleton'
);
SET @sql = IF(@has_show_skeleton = 0,
  'ALTER TABLE user_settings ADD COLUMN show_skeleton BOOLEAN NOT NULL DEFAULT TRUE',
  'SELECT 1');
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @has_mirror_camera = (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'user_settings'
    AND COLUMN_NAME = 'mirror_camera'
);
SET @sql = IF(@has_mirror_camera = 0,
  'ALTER TABLE user_settings ADD COLUMN mirror_camera BOOLEAN NOT NULL DEFAULT TRUE',
  'SELECT 1');
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @has_high_contrast = (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'user_settings'
    AND COLUMN_NAME = 'high_contrast'
);
SET @sql = IF(@has_high_contrast = 0,
  'ALTER TABLE user_settings ADD COLUMN high_contrast BOOLEAN NOT NULL DEFAULT FALSE',
  'SELECT 1');
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;
