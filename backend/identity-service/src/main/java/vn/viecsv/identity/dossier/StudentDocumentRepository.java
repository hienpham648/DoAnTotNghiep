package vn.viecsv.identity.dossier;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface StudentDocumentRepository extends JpaRepository<StudentDocument, Long> {

    List<StudentDocument> findByStudentIdOrderByIdAsc(Long studentId);

    Optional<StudentDocument> findByIdAndStudentId(Long id, Long studentId);

    Optional<StudentDocument> findByStudentIdAndKind(Long studentId, String kind);

    long countByStudentIdAndKind(Long studentId, String kind);
}
