package vn.viecsv.recruitment.billing;

import java.time.LocalDate;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import vn.viecsv.common.ApiException;
import vn.viecsv.recruitment.job.JobRepository;

/**
 * API nội bộ cho payment-service (không đi qua API Gateway): thông tin của tin cần thanh toán,
 * hỏi ngay lúc nhà tuyển dụng bấm "Thanh toán".
 */
@RestController
@RequestMapping("/internal/billing")
public class BillingController {

    /**
     * @param status trạng thái tin (pending, awaiting_payment, approved...)
     * @param tier   loại tin: standard, featured, urgent
     * @param price  phí đăng tin theo loại tin (đồng)
     */
    public record JobBilling(Long id, Long companyId, String companyName, String title, String tier, int price,
                             String status, LocalDate deadline) {
    }

    private final JobRepository jobs;

    public BillingController(JobRepository jobs) {
        this.jobs = jobs;
    }

    @GetMapping("/jobs/{id}")
    @Transactional(readOnly = true)
    public JobBilling job(@PathVariable Long id) {
        return jobs.findById(id)
                .map(j -> new JobBilling(j.getId(), j.getCompany().getUserId(), j.getCompany().getCompanyName(),
                        j.getTitle(), j.getTier().name(), j.getTier().price(), j.getStatus().name(), j.getDeadline()))
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy tin tuyển dụng."));
    }
}
