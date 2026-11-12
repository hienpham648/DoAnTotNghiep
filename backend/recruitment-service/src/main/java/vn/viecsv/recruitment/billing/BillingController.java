package vn.viecsv.recruitment.billing;

import java.time.Instant;
import java.time.LocalDate;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import vn.viecsv.common.ApiException;
import vn.viecsv.recruitment.candidate.CandidatePasses;
import vn.viecsv.recruitment.job.JobRepository;
import vn.viecsv.recruitment.user.CompanyRepository;
import vn.viecsv.recruitment.user.VerificationStatus;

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
     * @param price  phí đăng tin nếu thanh toán hôm nay: đơn giá mỗi ngày theo loại tin × số ngày hiển thị + phí ảnh (đồng)
     */
    public record JobBilling(Long id, Long companyId, String companyName, String title, String tier, int price,
                             String status, LocalDate deadline) {
    }

    /**
     * Thông tin để mở khóa xem hồ sơ 24 giờ.
     *
     * @param verified    doanh nghiệp đã được xác minh (chưa xác minh thì không dùng được mục Tìm ứng viên)
     * @param activeUntil hạn của gói đang có (null là chưa có gói còn hạn)
     */
    public record PassBilling(Long companyId, String companyName, boolean verified, int price, Instant activeUntil) {
    }

    private final JobRepository jobs;
    private final CompanyRepository companies;
    private final CandidatePasses passes;

    public BillingController(JobRepository jobs, CompanyRepository companies, CandidatePasses passes) {
        this.jobs = jobs;
        this.companies = companies;
        this.passes = passes;
    }

    @GetMapping("/candidate-pass/{companyId}")
    @Transactional(readOnly = true)
    public PassBilling candidatePass(@PathVariable Long companyId) {
        return companies.findById(companyId)
                .map(c -> new PassBilling(c.getUserId(), c.getCompanyName(),
                        c.getVerificationStatus() == VerificationStatus.verified, CandidatePasses.PRICE,
                        passes.activeUntil(companyId)))
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy hồ sơ nhà tuyển dụng."));
    }

    @GetMapping("/jobs/{id}")
    @Transactional(readOnly = true)
    public JobBilling job(@PathVariable Long id) {
        return jobs.findById(id)
                .map(j -> new JobBilling(j.getId(), j.getCompany().getUserId(), j.getCompany().getCompanyName(),
                        j.getTitle(), j.getTier().name(), vn.viecsv.recruitment.job.JobFees.fee(j), j.getStatus().name(), j.getDeadline()))
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy tin tuyển dụng."));
    }
}
