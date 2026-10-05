package vn.viecsv.recruitment.payment;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * Cấu hình payOS (app.payment.payos.* trong application.yml / services/local.properties).
 * Ba khóa lấy ở trang quản lý payOS, mục kênh thanh toán. KHÔNG ghi khóa vào mã nguồn.
 *
 * @param clientId    Client ID của kênh thanh toán
 * @param apiKey      API Key của kênh thanh toán
 * @param checksumKey Checksum Key, dùng để ký yêu cầu gửi đi và kiểm tra thông báo gửi về
 * @param baseUrl     địa chỉ API của payOS
 */
@ConfigurationProperties(prefix = "app.payment.payos")
public record PayOsProperties(String clientId, String apiKey, String checksumKey, String baseUrl) {

    public boolean isConfigured() {
        return filled(clientId) && filled(apiKey) && filled(checksumKey);
    }

    private static boolean filled(String s) {
        return s != null && !s.isBlank();
    }
}
