package vn.viecsv.recruitment.user;

import org.springframework.data.jpa.repository.JpaRepository;

public interface CompanyRepository extends JpaRepository<Company, Long> {

    long countByCity(String city);

}
