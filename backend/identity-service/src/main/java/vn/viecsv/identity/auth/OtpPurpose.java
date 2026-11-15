package vn.viecsv.identity.auth;

/**
 * Khớp với kiểu ENUM otp_purpose trong PostgreSQL.
 */
public enum OtpPurpose {
    verify_email,
    reset_password,
    delete_account
}
