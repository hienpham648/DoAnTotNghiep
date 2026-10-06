package vn.viecsv.communication.user;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface CompanyRepository extends JpaRepository<Company, Long> {

    @Modifying
    @Query("update Company c set c.city = :to where c.city = :from")
    int renameCity(@Param("from") String from, @Param("to") String to);
}
