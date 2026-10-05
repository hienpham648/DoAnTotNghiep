package vn.viecsv.recruitment.job;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CityRepository extends JpaRepository<City, Integer> {

    List<City> findAllByOrderBySortOrderAscNameAsc();

    boolean existsByName(String name);
}
