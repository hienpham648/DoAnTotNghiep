package vn.viecsv.recruitment.job;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface CityRepository extends JpaRepository<City, Integer> {

    List<City> findAllByOrderBySortOrderAscNameAsc();

    boolean existsByName(String name);

    boolean existsByNameIgnoreCase(String name);

    /** Thứ tự hiển thị lớn nhất hiện có, để thành phố mới xếp cuối. */
    @Query("select coalesce(max(c.sortOrder), 0) from City c")
    short maxSortOrder();
}
