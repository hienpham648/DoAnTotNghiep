package vn.viecsv.recruitment.job;

import java.io.IOException;
import java.io.InputStream;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import vn.viecsv.common.ApiException;
import vn.viecsv.common.storage.FileStorage;
import vn.viecsv.recruitment.job.JobEnums.JobStatus;

/**
 * Ảnh đính kèm tin tuyển dụng (ảnh cửa hàng, nơi làm việc), tối đa 5 ảnh JPG, PNG, WebP, mỗi ảnh tối đa 5 MB.
 * Dung lượng ảnh được tính vào phí đăng tin (xem JobFees). Chỉ đổi ảnh được khi tin đang chờ duyệt (lúc đăng và sửa tin),
 * vì tin đã tính phí thì phí đã chốt theo dung lượng ảnh.
 */
@Service
public class JobImageService {

    /** Một ảnh để trả về cho trình duyệt. */
    public record Image(Resource content, MediaType type) {
    }

    private static final String PREFIX = "recruitment/job-images/";

    private final JobRepository jobs;
    private final FileStorage storage;

    public JobImageService(JobRepository jobs, FileStorage storage) {
        this.jobs = jobs;
        this.storage = storage;
    }

    /** Thêm ảnh vào tin của nhà tuyển dụng. Trả về số ảnh hiện có. */
    @Transactional
    public int add(Long companyId, Long jobId, List<MultipartFile> files) {
        Job job = editable(companyId, jobId);
        List<MultipartFile> list = files == null ? List.of() : files.stream().filter(f -> f != null && !f.isEmpty()).toList();
        if (list.isEmpty()) {
            return job.imageCount();
        }
        if (job.imageCount() + list.size() > JobFees.MAX_IMAGES) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Mỗi tin có tối đa " + JobFees.MAX_IMAGES + " ảnh.");
        }
        // Kiểm tra mọi ảnh trước khi lưu, để không lưu dở dang khi có một ảnh sai
        List<String> types = list.stream().map(JobImageService::imageType).toList();
        List<String> entries = new ArrayList<>(job.imageEntries());
        for (int i = 0; i < list.size(); i++) {
            String type = types.get(i);
            String key = PREFIX + jobId + "/" + UUID.randomUUID() + "." + type.substring(type.indexOf('/') + 1);
            try (InputStream in = list.get(i).getInputStream()) {
                storage.save(key, in);
            } catch (IOException e) {
                throw new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "Không lưu được ảnh, vui lòng thử lại.");
            }
            entries.add(key + ":" + list.get(i).getSize());
        }
        job.setImageEntries(entries);
        return job.imageCount();
    }

    /** Xóa một ảnh (thứ tự từ 0). Trả về số ảnh còn lại. */
    @Transactional
    public int remove(Long companyId, Long jobId, int index) {
        Job job = editable(companyId, jobId);
        List<String> entries = new ArrayList<>(job.imageEntries());
        if (index < 0 || index >= entries.size()) {
            throw new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy ảnh.");
        }
        String key = entries.remove(index);
        job.setImageEntries(entries);
        try {
            storage.delete(key.substring(0, key.lastIndexOf(':')));
        } catch (RuntimeException ignored) {
            // File không còn thì thôi, dữ liệu trong database đã đúng
        }
        return job.imageCount();
    }

    /**
     * Một ảnh của tin. Tin đang hiển thị hoặc đã đóng thì ai cũng xem được. Tin chưa duyệt, đang chờ thanh toán
     * hoặc bị từ chối thì chỉ chủ tin và quản trị viên xem được.
     */
    @Transactional(readOnly = true)
    public Image load(Long jobId, int index, Long viewerId, String viewerRole) {
        Job job = jobs.findById(jobId).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy ảnh."));
        boolean publicJob = job.getStatus() == JobStatus.approved || job.getStatus() == JobStatus.closed;
        boolean privileged = "admin".equals(viewerRole) || (viewerId != null && viewerId.equals(job.getCompany().getUserId()));
        if (!publicJob && !privileged) {
            throw new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy ảnh.");
        }
        List<String> keys = job.imageKeys();
        if (index < 0 || index >= keys.size()) {
            throw new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy ảnh.");
        }
        String key = keys.get(index);
        MediaType type = key.endsWith(".png") ? MediaType.IMAGE_PNG
                : key.endsWith(".webp") ? MediaType.parseMediaType("image/webp") : MediaType.IMAGE_JPEG;
        return new Image(storage.load(key), type);
    }

    private Job editable(Long companyId, Long jobId) {
        Job job = jobs.findByIdForUpdate(jobId)
                .filter(j -> j.getCompany().getUserId().equals(companyId))
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy tin tuyển dụng."));
        if (job.getStatus() != JobStatus.pending) {
            throw new ApiException(HttpStatus.BAD_REQUEST,
                    "Chỉ đổi được ảnh khi sửa tin (lúc tin đang chờ duyệt). Hãy bấm Sửa tin rồi thêm ảnh.", "JOB_FEE_LOCKED");
        }
        return job;
    }

    /** Nhận JPG, PNG, WebP, mỗi ảnh tối đa 5 MB. Xác định loại bằng các byte đầu của file, không tin vào tên file. */
    private static String imageType(MultipartFile file) {
        if (file.getSize() > JobFees.MAX_IMAGE_BYTES) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Mỗi ảnh tối đa 5 MB.");
        }
        byte[] head = new byte[12];
        int read;
        try (InputStream in = file.getInputStream()) {
            read = in.readNBytes(head, 0, head.length);
        } catch (IOException e) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Không đọc được file ảnh.");
        }
        if (read >= 3 && (head[0] & 0xFF) == 0xFF && (head[1] & 0xFF) == 0xD8 && (head[2] & 0xFF) == 0xFF) {
            return "image/jpeg";
        }
        if (read >= 8 && (head[0] & 0xFF) == 0x89 && head[1] == 'P' && head[2] == 'N' && head[3] == 'G') {
            return "image/png";
        }
        if (read >= 12 && head[0] == 'R' && head[1] == 'I' && head[2] == 'F' && head[3] == 'F'
                && head[8] == 'W' && head[9] == 'E' && head[10] == 'B' && head[11] == 'P') {
            return "image/webp";
        }
        throw new ApiException(HttpStatus.BAD_REQUEST, "Ảnh chỉ nhận JPG, PNG hoặc WebP.");
    }
}
