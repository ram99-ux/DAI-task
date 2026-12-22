-- ---------------------------------------------------------------------------
-- TaskFlow - MySQL schema (section 4.3: committed schema.sql, runnable from
-- the README).
--
--   mysql -u root -p -e "CREATE DATABASE IF NOT EXISTS taskflow
--                        CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci"
--   mysql -u root -p taskflow < src/db/schema.sql
--
-- Or, using the project's own runner (reads credentials from .env):
--   npm run db:schema
--
-- Tables are created in dependency order. Every statement is IF NOT EXISTS,
-- so re-running the file will not destroy existing data.
-- ---------------------------------------------------------------------------

SET NAMES utf8mb4;

-- ---------------------------------------------------------------------------
-- users
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `users` (
  `id`                    INT UNSIGNED  NOT NULL AUTO_INCREMENT,
  `name`                  VARCHAR(100)  NOT NULL,
  `email`                 VARCHAR(255)  NOT NULL,
  -- Section 2.1: bcrypt hash, never the plain password
  `password_hash`         VARCHAR(255)  NOT NULL,
  `role`                  ENUM('admin','member') NOT NULL DEFAULT 'member',
  -- Section 2.1: the account stays inactive until the email OTP is verified
  `is_verified`           TINYINT(1)    NOT NULL DEFAULT 0,
  -- Section 2.3: lock for 15 minutes after 5 failed password attempts
  `failed_login_attempts` INT           NOT NULL DEFAULT 0,
  `locked_until`          DATETIME      NULL,
  `created_at`            DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`            DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP
                                        ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  -- Section 4.2 / 4.3: email must be unique
  UNIQUE KEY `users_email_unique` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------------
-- otps - one row per issued code, for registration and for login
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `otps` (
  `id`          INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id`     INT UNSIGNED NOT NULL,
  `purpose`     ENUM('register','login','reset') NOT NULL,
  -- Section 2.3: ties the OTP step of login back to the password step.
  -- Issued by POST /login and required again by POST /verify-login, so the
  -- password check cannot be skipped by asking for an OTP directly.
  `challenge_id` CHAR(64)    NOT NULL,
  -- Section 2.1: the 6-digit code is stored hashed, never in plain text
  `code_hash`   VARCHAR(255) NOT NULL,
  -- Section 2.1: expires in 5 minutes
  `expires_at`  DATETIME     NOT NULL,
  -- Section 2.1: at most 3 wrong attempts before a new code is required
  `attempts`    INT          NOT NULL DEFAULT 0,
  -- Set once accepted, which is what makes the code single use
  `consumed_at` DATETIME     NULL,
  `created_at`  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP
                             ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `otps_user_id_purpose_idx` (`user_id`, `purpose`),
  KEY `otps_challenge_id_idx` (`challenge_id`),
  CONSTRAINT `fk_otps_user`
    FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------------
-- refresh_tokens - section 2.4, one row per issued refresh token
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `refresh_tokens` (
  `id`         INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id`    INT UNSIGNED NOT NULL,
  -- Section 2.4: only a SHA-256 hash of the token is stored
  `token_hash` CHAR(64)     NOT NULL,
  -- Section 2.4: refresh tokens expire in 7 days
  `expires_at` DATETIME     NOT NULL,
  -- Set when rotated away or logged out; a replay of a revoked token is
  -- treated as theft and revokes every session for that user
  `revoked_at` DATETIME     NULL,
  `created_at` DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP
                            ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `refresh_tokens_token_hash_unique` (`token_hash`),
  KEY `refresh_tokens_user_id_idx` (`user_id`),
  CONSTRAINT `fk_refresh_tokens_user`
    FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------------
-- tasks - section 3.2
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `tasks` (
  `id`            INT UNSIGNED  NOT NULL AUTO_INCREMENT,
  `title`         VARCHAR(100)  NOT NULL,
  `description`   VARCHAR(1000) NULL,
  `status`        ENUM('todo','in_progress','done') NOT NULL DEFAULT 'todo',
  `priority`      ENUM('low','medium','high')       NOT NULL DEFAULT 'medium',
  `due_date`      DATE          NULL,
  -- Section 3.2: assignee is required
  `assignee_id`   INT UNSIGNED  NOT NULL,
  -- Section 3.2: always set by the server from the token
  `created_by_id` INT UNSIGNED  NOT NULL,
  `created_at`    DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`    DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP
                                ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  -- Section 4.2 [Should]: compound index on (assignee_id, status)
  KEY `tasks_assignee_id_status_idx` (`assignee_id`, `status`),
  KEY `tasks_created_by_id_idx` (`created_by_id`),
  CONSTRAINT `fk_tasks_assignee`
    FOREIGN KEY (`assignee_id`) REFERENCES `users` (`id`)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_tasks_created_by`
    FOREIGN KEY (`created_by_id`) REFERENCES `users` (`id`)
    ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------------
-- notifications - section 3.5
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `notifications` (
  `id`         INT UNSIGNED NOT NULL AUTO_INCREMENT,
  -- The user the notification belongs to (the assignee)
  `user_id`    INT UNSIGNED NOT NULL,
  `task_id`    INT UNSIGNED NULL,
  `message`    VARCHAR(255) NOT NULL,
  `is_read`    TINYINT(1)   NOT NULL DEFAULT 0,
  `created_at` DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP
                            ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `notifications_user_id_is_read_idx` (`user_id`, `is_read`),
  KEY `notifications_task_id_idx` (`task_id`),
  CONSTRAINT `fk_notifications_user`
    FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_notifications_task`
    FOREIGN KEY (`task_id`) REFERENCES `tasks` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
