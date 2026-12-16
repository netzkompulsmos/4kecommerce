CREATE TABLE IF NOT EXISTS app_php_sessions (
    session_name VARCHAR(64) NOT NULL,
    session_id VARBINARY(128) NOT NULL,
    session_data MEDIUMBLOB NOT NULL,
    expires_at INT UNSIGNED NOT NULL,
    PRIMARY KEY (session_name, session_id),
    KEY idx_app_php_sessions_expiry (expires_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
