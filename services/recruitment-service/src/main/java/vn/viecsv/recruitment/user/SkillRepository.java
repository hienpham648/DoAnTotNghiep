package vn.viecsv.recruitment.user;

import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface SkillRepository extends JpaRepository<Skill, Integer> {

    /** Tìm kỹ năng không phân biệt hoa thường, khớp chỉ mục duy nhất lower(name) trong database. */
    Optional<Skill> findByNameIgnoreCase(String name);
}
