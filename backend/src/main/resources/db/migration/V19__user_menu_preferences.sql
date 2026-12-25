-- V19__user_menu_preferences.sql

CREATE TABLE user_menu_preferences (
    user_id    BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    page_href  VARCHAR(100) NOT NULL,
    visible    BOOLEAN NOT NULL DEFAULT TRUE,
    sort_order INT NOT NULL DEFAULT 0,
    PRIMARY KEY (user_id, page_href)
);

CREATE INDEX idx_ump_user ON user_menu_preferences(user_id);
