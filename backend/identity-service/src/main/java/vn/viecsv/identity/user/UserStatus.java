package vn.viecsv.identity.user;

/**
 * Khớp với kiểu ENUM user_status trong PostgreSQL.
 */
public enum UserStatus {
    unverified,
    active,
    locked
}
