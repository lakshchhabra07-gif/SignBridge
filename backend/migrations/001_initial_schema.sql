CREATE TABLE IF NOT EXISTS users (
  user_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(255) NOT NULL,
  phone VARCHAR(24) NULL,
  password_hash VARCHAR(255) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  account_status ENUM('active','disabled','deleted') NOT NULL DEFAULT 'active',
  PRIMARY KEY (user_id),
  UNIQUE KEY uq_users_email (email),
  UNIQUE KEY uq_users_phone (phone),
  INDEX idx_users_status_created (account_status, created_at)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS user_profiles (
  profile_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id BIGINT UNSIGNED NOT NULL,
  profile_image VARCHAR(2048) NULL,
  bio VARCHAR(500) NULL,
  preferred_language VARCHAR(20) NOT NULL DEFAULT 'en-US',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (profile_id),
  UNIQUE KEY uq_profiles_user (user_id),
  CONSTRAINT fk_profiles_user FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS gesture_categories (
  category_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  category_name VARCHAR(80) NOT NULL,
  description VARCHAR(255) NOT NULL,
  PRIMARY KEY (category_id),
  UNIQUE KEY uq_category_name (category_name)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS gestures (
  gesture_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  gesture_name VARCHAR(120) NOT NULL,
  category_id BIGINT UNSIGNED NOT NULL,
  description VARCHAR(1000) NOT NULL,
  example_sentence VARCHAR(500) NULL,
  recognition_type ENUM('static_fingers','movement','orientation','facial_expression','trained_ml','illustrative') NOT NULL,
  recognition_pattern VARCHAR(100) NULL,
  visual_instruction VARCHAR(500) NULL,
  reference_status ENUM('reference-backed','reference-needed','illustrative') NOT NULL DEFAULT 'reference-needed',
  difficulty ENUM('beginner','intermediate','advanced') NOT NULL DEFAULT 'beginner',
  reference_url VARCHAR(2048) NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  PRIMARY KEY (gesture_id),
  UNIQUE KEY uq_gesture_name (gesture_name),
  INDEX idx_gesture_category_active (category_id, is_active),
  CONSTRAINT fk_gestures_category FOREIGN KEY (category_id) REFERENCES gesture_categories(category_id) ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS translation_sessions (
  session_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id BIGINT UNSIGNED NOT NULL,
  session_type ENUM('sign','text','voice','conversation','practice') NOT NULL,
  started_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  ended_at TIMESTAMP NULL,
  total_duration BIGINT UNSIGNED NOT NULL DEFAULT 0,
  PRIMARY KEY (session_id),
  INDEX idx_sessions_user_started (user_id, started_at),
  CONSTRAINT fk_sessions_user FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS translation_history (
  history_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id BIGINT UNSIGNED NOT NULL,
  session_id BIGINT UNSIGNED NULL,
  gesture_id BIGINT UNSIGNED NULL,
  input_text VARCHAR(2000) NULL,
  translated_text VARCHAR(2000) NOT NULL,
  translation_type ENUM('sign','text','voice','conversation') NOT NULL,
  confidence DECIMAL(5,4) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (history_id),
  INDEX idx_history_user_created (user_id, created_at),
  INDEX idx_history_user_type (user_id, translation_type),
  CONSTRAINT fk_history_user FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
  CONSTRAINT fk_history_session FOREIGN KEY (session_id) REFERENCES translation_sessions(session_id) ON DELETE SET NULL,
  CONSTRAINT fk_history_gesture FOREIGN KEY (gesture_id) REFERENCES gestures(gesture_id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS saved_phrases (
  phrase_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id BIGINT UNSIGNED NOT NULL,
  phrase_text VARCHAR(2000) NOT NULL,
  category VARCHAR(80) NOT NULL DEFAULT 'General',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (phrase_id),
  INDEX idx_saved_phrase_user_category (user_id, category),
  INDEX idx_phrases_user_created (user_id, created_at),
  CONSTRAINT fk_phrases_user FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS conversations (
  conversation_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id BIGINT UNSIGNED NOT NULL,
  title VARCHAR(180) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (conversation_id),
  INDEX idx_conversations_user_updated (user_id, updated_at),
  CONSTRAINT fk_conversations_user FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS conversation_messages (
  message_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  conversation_id BIGINT UNSIGNED NOT NULL,
  sender_type ENUM('me','them','system') NOT NULL,
  message_text VARCHAR(4000) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (message_id),
  INDEX idx_messages_conversation_created (conversation_id, created_at),
  CONSTRAINT fk_messages_conversation FOREIGN KEY (conversation_id) REFERENCES conversations(conversation_id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS user_settings (
  settings_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id BIGINT UNSIGNED NOT NULL,
  theme ENUM('light','dark','system') NOT NULL DEFAULT 'system',
  preferred_voice VARCHAR(255) NULL,
  preferred_language VARCHAR(20) NOT NULL DEFAULT 'en-US',
  recognition_sensitivity TINYINT UNSIGNED NOT NULL DEFAULT 5,
  speech_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (settings_id),
  UNIQUE KEY uq_settings_user (user_id),
  CONSTRAINT fk_settings_user FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
  CONSTRAINT chk_sensitivity CHECK (recognition_sensitivity BETWEEN 1 AND 10)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS user_gesture_progress (
  progress_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id BIGINT UNSIGNED NOT NULL,
  gesture_id BIGINT UNSIGNED NOT NULL,
  practice_count INT UNSIGNED NOT NULL DEFAULT 0,
  correct_count INT UNSIGNED NOT NULL DEFAULT 0,
  last_practiced_at TIMESTAMP NULL,
  mastery_level TINYINT UNSIGNED NOT NULL DEFAULT 0,
  PRIMARY KEY (progress_id),
  UNIQUE KEY uq_progress_user_gesture (user_id, gesture_id),
  INDEX idx_progress_user_mastery (user_id, mastery_level),
  CONSTRAINT fk_progress_user FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
  CONSTRAINT fk_progress_gesture FOREIGN KEY (gesture_id) REFERENCES gestures(gesture_id) ON DELETE CASCADE,
  CONSTRAINT chk_progress_counts CHECK (correct_count <= practice_count),
  CONSTRAINT chk_mastery_level CHECK (mastery_level BETWEEN 0 AND 100)
) ENGINE=InnoDB;
