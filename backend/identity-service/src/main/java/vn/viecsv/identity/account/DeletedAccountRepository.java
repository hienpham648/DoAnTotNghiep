package vn.viecsv.identity.account;

import java.time.Instant;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface DeletedAccountRepository extends JpaRepository<DeletedAccount, Long> {

    Optional<DeletedAccount> findFirstByEmailHashAndDeletedAtAfterOrderByDeletedAtDesc(String emailHash, Instant after);

    Optional<DeletedAccount> findFirstByPhoneHashAndDeletedAtAfterOrderByDeletedAtDesc(String phoneHash, Instant after);
}
