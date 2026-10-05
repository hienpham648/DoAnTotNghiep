package vn.viecsv.communication.user;

import org.springframework.stereotype.Component;

/**
 * Tên hiển thị của tài khoản: họ tên sinh viên, tên doanh nghiệp hoặc tên quản trị viên
 * (lấy từ bảng hồ sơ theo vai trò; chưa có hồ sơ thì dùng email).
 */
@Component
public class UserNames {

    private final StudentProfileRepository students;
    private final CompanyRepository companies;
    private final AdminProfileRepository admins;

    public UserNames(StudentProfileRepository students, CompanyRepository companies, AdminProfileRepository admins) {
        this.students = students;
        this.companies = companies;
        this.admins = admins;
    }

    public String of(User user) {
        return switch (user.getRole()) {
            case student -> students.findById(user.getId()).map(StudentProfile::getFullName).orElse(user.getEmail());
            case employer -> companies.findById(user.getId()).map(Company::getCompanyName).orElse(user.getEmail());
            case admin -> admins.findById(user.getId()).map(AdminProfile::getFullName).orElse(user.getEmail());
        };
    }
}
