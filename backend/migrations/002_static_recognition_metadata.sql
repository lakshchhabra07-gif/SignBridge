SET @has_webcam_supported = (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'gestures' AND COLUMN_NAME = 'webcam_supported'
);
SET @sql = IF(@has_webcam_supported = 0,
  'ALTER TABLE gestures ADD COLUMN webcam_supported BOOLEAN NOT NULL DEFAULT FALSE',
  'SELECT 1');
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @has_recognition_implementation = (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'gestures' AND COLUMN_NAME = 'recognition_implementation'
);
SET @sql = IF(@has_recognition_implementation = 0,
  "ALTER TABLE gestures ADD COLUMN recognition_implementation ENUM('unsupported','static','dynamic','two_hand','advanced') NOT NULL DEFAULT 'unsupported'",
  'SELECT 1');
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @has_physical_test_status = (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'gestures' AND COLUMN_NAME = 'physical_test_status'
);
SET @sql = IF(@has_physical_test_status = 0,
  "ALTER TABLE gestures ADD COLUMN physical_test_status ENUM('not-tested','passed','failed') NOT NULL DEFAULT 'not-tested'",
  'SELECT 1');
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

UPDATE gestures
SET recognition_pattern = NULL,
    recognition_type = 'illustrative',
    webcam_supported = FALSE,
    recognition_implementation = 'unsupported'
WHERE gesture_name IN ('One', 'Five');

UPDATE gestures
SET recognition_pattern = NULL,
    webcam_supported = FALSE,
    recognition_implementation = 'unsupported'
WHERE gesture_name NOT IN (
  'Hello','Yes','Good','Wait','Peace','Three','Four','Call Me','Letter L',
  'I Love You','Please','Thank You','No','Six','Hang Loose'
);

UPDATE gestures
SET recognition_pattern = CASE gesture_name
      WHEN 'Hello' THEN '11111'
      WHEN 'Yes' THEN '00000'
      WHEN 'Good' THEN '10000'
      WHEN 'Wait' THEN '01000'
      WHEN 'Peace' THEN '01100'
      WHEN 'Three' THEN '01110'
      WHEN 'Four' THEN '01111'
      WHEN 'Call Me' THEN '10001'
      WHEN 'Letter L' THEN '11000'
      WHEN 'I Love You' THEN '11001'
      WHEN 'Please' THEN '11100'
      WHEN 'Thank You' THEN '00111'
      WHEN 'No' THEN '00100'
      WHEN 'Six' THEN '00001'
      WHEN 'Hang Loose' THEN '01001'
    END,
    recognition_type = 'static_fingers',
    webcam_supported = (physical_test_status = 'passed'),
    recognition_implementation = 'static'
WHERE gesture_name IN (
  'Hello','Yes','Good','Wait','Peace','Three','Four','Call Me','Letter L',
  'I Love You','Please','Thank You','No','Six','Hang Loose'
);
