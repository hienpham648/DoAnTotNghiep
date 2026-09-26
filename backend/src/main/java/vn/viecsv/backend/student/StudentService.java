package vn.viecsv.backend.student;

import java.time.Instant;
import java.time.LocalDate;
import java.util.Comparator;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.viecsv.backend.job.Cities;
import vn.viecsv.backend.notification.NotificationService;
import vn.viecsv.backend.common.ApiException;
import vn.viecsv.backend.job.Application;
import vn.viecsv.backend.job.ApplicationRepository;
import vn.viecsv.backend.job.Job;
import vn.viecsv.backend.job.JobDtos.JobSummary;
import vn.viecsv.backend.job.JobEnums.ApplicationStatus;
import vn.viecsv.backend.job.JobRepository;
import vn.viecsv.backend.job.SavedJob;
import vn.viecsv.backend.job.SavedJobRepository;
import vn.viecsv.backend.student.StudentDtos.ApplyRequest;
import vn.viecsv.backend.student.StudentDtos.MyApplication;
import vn.viecsv.backend.student.StudentDtos.ProfileResponse;
import vn.viecsv.backend.student.StudentDtos.ProfileUpdateRequest;
import vn.viecsv.backend.student.StudentDtos.Slot;
import vn.viecsv.backend.user.Availability;
import vn.viecsv.backend.user.Skill;
import vn.viecsv.backend.user.SkillRepository;
import vn.viecsv.backend.user.StudentProfile;
import vn.viecsv.backend.user.StudentProfileRepository;
import vn.viecsv.backend.user.UserRepository;
import vn.viecsv.backend.user.WorkShift;

/**
 * Chức năng của sinh viên: hồ sơ (UC11), ứng tuyển (UC13), theo dõi (UC14), hủy (UC15), lưu việc (UC16).
 * studentId luôn lấy từ access token, không lấy từ dữ liệu người dùng gửi lên.
 */
@Service
public class StudentService {

    private final StudentProfileRepository profiles;
    private final UserRepository users;
    private final SkillRepository skills;
    private final JobRepository jobs;
    private final ApplicationRepository applications;
    private final SavedJobRepository savedJobs;

    private final NotificationService notifications;

    private final Cities cities;

    public StudentService(StudentProfileRepository profiles, UserRepository users, SkillRepository skills,
                          JobRepository jobs, ApplicationRepository applications, SavedJobRepository savedJobs,
                          NotificationService notifications, Cities cities) {
        this.profiles = profiles;
        this.users = users;
        this.skills = skills;
        this.jobs = jobs;
        this.applications = applications;
        this.savedJobs = savedJobs;
        this.notifications = notifications;
        this.cities = cities;
    }

    // ---------------------------------------------------------------- hồ sơ

    @Transactional(readOnly = true)
    public ProfileResponse profile(Long studentId) {
        return toResponse(profile0(studentId));
    }

    @Transactional
    public ProfileResponse updateProfile(Long studentId, ProfileUpdateRequest req) {
        StudentProfile p = profile0(studentId);
        p.updateInfo(req.fullName().trim(), blankToNull(req.phone()), req.dateOfBirth(), blankToNull(req.school()),
                blankToNull(req.major()), req.studyYear(), cities.optional(req.city()), blankToNull(req.bio()));

        // Kỹ năng: dùng lại kỹ năng đã có trong danh mục (không phân biệt hoa thường), chưa có thì thêm mới
        Set<Skill> newSkills = new LinkedHashSet<>();
        if (req.skills() != null) {
            for (String raw : req.skills()) {
                String name = raw.trim();
                newSkills.add(skills.findByNameIgnoreCase(name).orElseGet(() -> skills.save(new Skill(name))));
            }
        }
        p.getSkills().clear();
        p.getSkills().addAll(newSkills);

        p.getAvailability().clear();
        if (req.availability() != null) {
            req.availability().forEach(s -> p.getAvailability().add(new Availability(s.day(), WorkShift.valueOf(s.shift()))));
        }
        return toResponse(p);
    }

    // ---------------------------------------------------------------- ứng tuyển

    @Transactional
    public MyApplication apply(Long studentId, ApplyRequest req) {
        StudentProfile student = profile0(studentId);
        List<String> missing = student.missingForApplying();
        if (!missing.isEmpty()) {
            throw new ApiException(HttpStatus.FORBIDDEN,
                    "Hãy cập nhật hồ sơ trước khi ứng tuyển. Còn thiếu: " + String.join(", ", missing) + ".",
                    "PROFILE_INCOMPLETE");
        }
        Job job = jobs.findById(req.jobId())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy tin tuyển dụng."));
        if (!job.isOpen(LocalDate.now())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Tin này đã hết hạn hoặc ngừng tuyển.");
        }
        if (applications.countByJob_IdAndStatus(job.getId(), ApplicationStatus.accepted) >= job.getSlots()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Tin này đã tuyển đủ người.");
        }
        if (applications.existsByJob_IdAndStudent_UserIdAndStatusNot(job.getId(), studentId, ApplicationStatus.cancelled)) {
            throw new ApiException(HttpStatus.CONFLICT, "Bạn đã ứng tuyển tin này rồi.");
        }
        String message = blankToNull(req.message());
        Application saved = applications.save(new Application(job, student, message, Instant.now()));
        notifications.notify(job.getCompany().getUserId(), "new_application", "Có ứng viên mới",
                student.getFullName() + " ứng tuyển \"" + job.getTitle() + "\".",
                "/employer/jobs/" + job.getId() + "/applicants");
        return MyApplication.from(saved);
    }

    @Transactional(readOnly = true)
    public List<MyApplication> myApplications(Long studentId) {
        return applications.findByStudent_UserIdOrderByCreatedAtDesc(studentId).stream()
                .map(MyApplication::from)
                .toList();
    }

    @Transactional
    public MyApplication cancel(Long studentId, Long applicationId) {
        Application a = applications.findById(applicationId)
                .filter(x -> x.getStudent().getUserId().equals(studentId))
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy đơn ứng tuyển."));
        if (a.getStatus() != ApplicationStatus.pending) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Chỉ hủy được đơn đang chờ duyệt.");
        }
        a.cancel();
        return MyApplication.from(a);
    }

    // ---------------------------------------------------------------- việc đã lưu

    @Transactional(readOnly = true)
    public List<JobSummary> savedJobs(Long studentId) {
        List<Long> ids = savedJobs.findByIdStudentIdOrderByCreatedAtDesc(studentId).stream()
                .map(s -> s.getId().jobId())
                .toList();
        return jobs.findAllById(ids).stream()
                .sorted(Comparator.comparingInt(j -> ids.indexOf(j.getId())))
                .map(JobSummary::from)
                .toList();
    }

    @Transactional
    public void save(Long studentId, Long jobId) {
        profile0(studentId);
        if (!jobs.existsById(jobId)) {
            throw new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy tin tuyển dụng.");
        }
        SavedJob.Key key = new SavedJob.Key(studentId, jobId);
        if (!savedJobs.existsById(key)) {
            savedJobs.save(new SavedJob(studentId, jobId, Instant.now()));
        }
    }

    @Transactional
    public void unsave(Long studentId, Long jobId) {
        savedJobs.deleteById(new SavedJob.Key(studentId, jobId));
    }

    // ----------------------------------------------------------------

    private StudentProfile profile0(Long studentId) {
        return profiles.findById(studentId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy hồ sơ sinh viên."));
    }

    private ProfileResponse toResponse(StudentProfile p) {
        String email = users.findById(p.getUserId()).map(u -> u.getEmail()).orElse(null);
        List<String> skillNames = p.getSkills().stream().map(Skill::getName).toList();
        List<Slot> slots = p.getAvailability().stream()
                .sorted(Comparator.comparingInt(Availability::getDayOfWeek).thenComparing(Availability::getShift))
                .map(a -> new Slot(a.getDayOfWeek(), a.getShift().name()))
                .toList();
        return new ProfileResponse(p.getFullName(), email, p.getPhone(), p.getDateOfBirth(), p.getSchool(),
                p.getMajor(), p.getStudyYear(), p.getCity(), p.getBio(), skillNames, slots, p.getCvFileName(),
                p.getCvUploadedAt());
    }

    private static String blankToNull(String s) {
        return s == null || s.isBlank() ? null : s.trim();
    }
}
