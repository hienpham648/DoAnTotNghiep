package vn.viecsv.recruitment.internal;

import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import vn.viecsv.recruitment.job.ApplicationRepository;
import vn.viecsv.recruitment.job.JobEnums.ApplicationStatus;

/** API nội bộ cho identity-service khi nhà tuyển dụng xin xem hồ sơ giấy tờ của sinh viên. */
@RestController
@RequestMapping("/internal/hiring")
public class HiringDataController {

    private final ApplicationRepository applications;

    public HiringDataController(ApplicationRepository applications) {
        this.applications = applications;
    }

    /** Nhà tuyển dụng đang nhận sinh viên này: có đơn được nhận và công việc chưa hoàn thành. */
    @GetMapping("/active")
    @Transactional(readOnly = true)
    public boolean active(@RequestParam Long companyId, @RequestParam Long studentId) {
        return applications.existsByJob_Company_UserIdAndStudent_UserIdAndStatusAndCompletedAtIsNull(companyId, studentId,
                ApplicationStatus.accepted);
    }
}
