package vn.viecsv.backend.user;

/**
 * Khớp với kiểu ENUM user_status trong PostgreSQL.
 */
public enum UserStatus {
    unverified,
    active,
    locked
}
