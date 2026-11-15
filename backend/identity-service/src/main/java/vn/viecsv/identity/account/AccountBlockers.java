package vn.viecsv.identity.account;

import java.time.Duration;
import java.util.ArrayList;
import java.util.List;
import org.springframework.cloud.client.circuitbreaker.CircuitBreakerFactory;
import org.springframework.cloud.client.loadbalancer.LoadBalancerClient;
import org.springframework.stereotype.Component;
import vn.viecsv.common.client.InternalClient;

/**
 * Hỏi recruitment-service và review-service xem tài khoản còn việc dang dở không (chưa cho xóa):
 * sinh viên còn lần làm việc chưa xong; nhà tuyển dụng còn tin đang hiển thị, chờ duyệt, chờ thanh toán,
 * hoặc còn sinh viên đang làm việc chưa xong.
 */
@Component
public class AccountBlockers {

    private final InternalClient recruitment;
    private final InternalClient review;

    public AccountBlockers(LoadBalancerClient loadBalancer, CircuitBreakerFactory<?, ?> breakers) {
        this.recruitment = new InternalClient("recruitment-service", loadBalancer, breakers, Duration.ofSeconds(5));
        this.review = new InternalClient("review-service", loadBalancer, breakers, Duration.ofSeconds(5));
    }

    /** Các lý do chưa cho xóa (rỗng là xóa được). */
    public List<String> of(Long userId, boolean employer) {
        List<String> reasons = new ArrayList<>();
        Integer works = review.get("/internal/reviews/open-works/{id}?role={role}", Integer.class, userId, employer ? "employer" : "student");
        if (works != null && works > 0) {
            reasons.add(employer
                    ? "Còn " + works + " sinh viên đang làm việc với bạn. Hai bên cần bấm \"Đã làm xong\" ở mục Đánh giá trước."
                    : "Bạn còn " + works + " công việc đang làm. Hai bên cần bấm \"Đã làm xong\" ở mục Đánh giá trước.");
        }
        if (employer) {
            Integer jobs = recruitment.get("/internal/accounts/{id}/open-jobs", Integer.class, userId);
            if (jobs != null && jobs > 0) {
                reasons.add("Còn " + jobs + " tin tuyển dụng đang hiển thị, chờ duyệt hoặc chờ thanh toán. Hãy đóng các tin này trước.");
            }
        }
        return reasons;
    }

    /** Tài khoản đã xóa: recruitment-service tự rút các đơn ứng tuyển đang chờ và bỏ bản chụp CV. */
    public void cleanUp(Long userId, boolean employer) {
        recruitment.post("/internal/accounts/{id}/deleted?role={role}", null, Void.class, userId, employer ? "employer" : "student");
    }
}
