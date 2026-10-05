package vn.viecsv.identity.user;

import org.springframework.data.jpa.repository.JpaRepository;

public interface CompanyRepository extends JpaRepository<Company, Long> {

    /** Mã số thuế đã được doanh nghiệp khác dùng chưa (khớp ràng buộc UNIQUE trong database). */
    boolean existsByTaxCodeAndUserIdNot(String taxCode, Long userId);
}
