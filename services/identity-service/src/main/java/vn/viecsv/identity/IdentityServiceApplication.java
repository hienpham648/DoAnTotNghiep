package vn.viecsv.identity;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.ConfigurationPropertiesScan;

/**
 * identity-service: tài khoản, đăng nhập, OTP, JWT, hồ sơ sinh viên và CV, hồ sơ doanh nghiệp,
 * quản lý người dùng, xác minh doanh nghiệp. Dữ liệu nằm trong schema "identity".
 */
@SpringBootApplication(scanBasePackages = {"vn.viecsv.identity", "vn.viecsv.common"})
@ConfigurationPropertiesScan
public class IdentityServiceApplication {

    public static void main(String[] args) {
        SpringApplication.run(IdentityServiceApplication.class, args);
    }
}
