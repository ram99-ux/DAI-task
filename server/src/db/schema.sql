SET NAMES utf8mb4;

CREATE TABLE IF NOT EXISTS `users` (
  `id`                    INT UNSIGNED  NOT NULL AUTO_INCREMENT,
  `name`                  VARCHAR(100)  NOT NULL,
  `email`                 VARCHAR(255)  NOT NULL,
  `password_hash`         VARCHAR(255)  NOT NULL,
  `role`                  ENUM('admin','member') NOT NULL DEFAULT 'member',
  `is_verified`           TINYINT(1)    NOT NULL DEFAULT 0,
  `failed_login_attempts` INT           NOT NULL DEFAULT 0,
  `locked_until`          DATETIME      NULL,
  `created_at`            DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`            DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP
                                        ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `users_email_unique` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `otps` (
  `id`          INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id`     INT UNSIGNED NOT NULL,
  `purpose`     ENUM('register','login','reset') NOT NULL,
  `challenge_id` CHAR(64)    NOT NULL,
  `code_hash`   VARCHAR(255) NOT NULL,
  `expires_at`  DATETIME     NOT NULL,
  `attempts`    INT          NOT NULL DEFAULT 0,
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

CREATE TABLE IF NOT EXISTS `refresh_tokens` (
  `id`         INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id`    INT UNSIGNED NOT NULL,
  `token_hash` CHAR(64)     NOT NULL,
  `expires_at` DATETIME     NOT NULL,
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

CREATE TABLE IF NOT EXISTS `tasks` (
  `id`            INT UNSIGNED  NOT NULL AUTO_INCREMENT,
  `title`         VARCHAR(100)  NOT NULL,
  `description`   VARCHAR(1000) NULL,
  `status`        ENUM('todo','in_progress','done') NOT NULL DEFAULT 'todo',
  `priority`      ENUM('low','medium','high')       NOT NULL DEFAULT 'medium',
  `due_date`      DATE          NULL,
  `assignee_id`   INT UNSIGNED  NOT NULL,
  `created_by_id` INT UNSIGNED  NOT NULL,
  `created_at`    DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`    DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP
                                ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `tasks_assignee_id_status_idx` (`assignee_id`, `status`),
  KEY `tasks_created_by_id_idx` (`created_by_id`),
  CONSTRAINT `fk_tasks_assignee`
    FOREIGN KEY (`assignee_id`) REFERENCES `users` (`id`)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_tasks_created_by`
    FOREIGN KEY (`created_by_id`) REFERENCES `users` (`id`)
    ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `notifications` (
  `id`         INT UNSIGNED NOT NULL AUTO_INCREMENT,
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
