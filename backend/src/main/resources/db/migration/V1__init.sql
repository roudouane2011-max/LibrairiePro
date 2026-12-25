-- V1__init.sql
-- LibrairiePro - initial schema
-- Phase 1: minimal schema just to verify Flyway works

CREATE TABLE app_info (
    id              BIGSERIAL PRIMARY KEY,
    name            VARCHAR(100) NOT NULL,
    version         VARCHAR(50)  NOT NULL,
    installed_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

INSERT INTO app_info (name, version) VALUES ('LibrairiePro', '1.0.0-SNAPSHOT');
