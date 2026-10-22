package vn.viecsv.payment;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.ConfigurationPropertiesScan;

/**
 * payment-service: thanh toán phí đăng tin qua cổng payOS (mã QR chuyển khoản), lịch sử giao dịch, doanh thu.
 * Tiền về thì phát sự kiện payment.paid để recruitment-service cho tin hiển thị.
 * Dữ liệu nằm trong schema "payment".
 */
@ConfigurationPropertiesScan
// Không quét gói lưu file của common-lib: dịch vụ này không lưu file
@SpringBootApplication(scanBasePackages = {"vn.viecsv.payment", "vn.viecsv.common.events", "vn.viecsv.common.security",
        "vn.viecsv.common.web"})
public class PaymentServiceApplication {

    public static void main(String[] args) {
        SpringApplication.run(PaymentServiceApplication.class, args);
    }
}
