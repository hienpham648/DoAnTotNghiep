package vn.viecsv.recruitment.internal;

import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import vn.viecsv.common.ApiException;
import vn.viecsv.recruitment.job.ApplicationRepository;

/**
 * API nội bộ cho dịch vụ khác gọi trực tiếp (không đi qua API Gateway, Gateway chặn mọi đường dẫn /internal).
 * communication-service gọi vào đây khi người dùng mở cuộc trò chuyện từ một đơn ứng tuyển,
 * để biết đơn đó của ai, vào tin của nhà tuyển dụng nào và đang ở trạng thái gì.
 */
@RestController
@RequestMapping("/internal")
public class InternalController {

    /** @param status pending, accepted, rejected hoặc cancelled */
    public record ApplicationRef(Long id, Long studentId, Long companyId, String status, String jobTitle) {
    }

    private final ApplicationRepository applications;

    public InternalController(ApplicationRepository applications) {
        this.applications = applications;
    }

    @GetMapping("/applications/{id}")
    @Transactional(readOnly = true)
    public ApplicationRef application(@PathVariable Long id) {
        return applications.findById(id)
                .map(a -> new ApplicationRef(a.getId(), a.getStudent().getUserId(),
                        a.getJob().getCompany().getUserId(), a.getStatus().name(), a.getJob().getTitle()))
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy đơn ứng tuyển."));
    }
}
