package vn.viecsv.recruitment.category;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.viecsv.common.ApiException;
import vn.viecsv.common.events.CityEvent;
import vn.viecsv.common.events.EventPublisher;
import vn.viecsv.common.events.Topics;
import vn.viecsv.recruitment.job.City;
import vn.viecsv.recruitment.job.CityRepository;
import vn.viecsv.recruitment.job.JobRepository;
import vn.viecsv.recruitment.post.StudentPostRepository;
import vn.viecsv.recruitment.user.CompanyRepository;
import vn.viecsv.recruitment.user.StudentProfileRepository;

/**
 * Quản lý danh mục thành phố (địa điểm): quản trị viên thêm, đổi tên, xóa.
 *
 * Danh mục này có bản sao ở identity-service (hồ sơ sinh viên, doanh nghiệp chọn thành phố từ đó).
 * recruitment-service là nơi quản lý; mỗi thay đổi phát một sự kiện lên topic recruitment.city để các
 * dịch vụ khác cập nhật bản sao. Giữa lúc phát và lúc nhận (thường dưới một giây) bản sao có thể chậm hơn.
 *
 * Đổi tên: các bảng lưu tên thành phố có khóa ngoại ON UPDATE CASCADE nên tin, hồ sơ tự đổi theo.
 * Xóa: chỉ xóa được thành phố chưa có tin hay hồ sơ nào dùng.
 */
@Service
public class CityService {

    public record CityRequest(
            @NotBlank(message = "Vui lòng nhập tên địa điểm.")
            @Size(min = 2, max = 100, message = "Tên địa điểm từ 2 đến 100 ký tự.")
            String name) {
    }

    /**
     * @param jobs     số tin tuyển dụng ở thành phố này (mọi trạng thái)
     * @param posts    số tin tìm việc của sinh viên
     * @param profiles số hồ sơ sinh viên và doanh nghiệp đang chọn thành phố này
     */
    public record CityRow(Integer id, String name, long jobs, long posts, long profiles) {
    }

    private final CityRepository cities;
    private final JobRepository jobs;
    private final StudentPostRepository posts;
    private final CompanyRepository companies;
    private final StudentProfileRepository students;
    private final EventPublisher publisher;

    public CityService(CityRepository cities, JobRepository jobs, StudentPostRepository posts,
                       CompanyRepository companies, StudentProfileRepository students, EventPublisher publisher) {
        this.cities = cities;
        this.jobs = jobs;
        this.posts = posts;
        this.companies = companies;
        this.students = students;
        this.publisher = publisher;
    }

    @Transactional(readOnly = true)
    public List<CityRow> list() {
        return cities.findAllByOrderBySortOrderAscNameAsc().stream().map(this::row).toList();
    }

    /** Thành phố mới xếp cuối danh sách. */
    @Transactional
    public CityRow create(String name) {
        String clean = clean(name);
        if (cities.existsByNameIgnoreCase(clean)) {
            throw new ApiException(HttpStatus.CONFLICT, "Địa điểm \"" + clean + "\" đã có trong danh mục.");
        }
        City saved = cities.save(new City(clean, (short) (cities.maxSortOrder() + 1)));
        publish(new CityEvent(CityEvent.SAVED, saved.getName(), null, saved.getSortOrder()));
        return row(saved);
    }

    @Transactional
    public CityRow rename(Integer id, String name) {
        City city = find(id);
        String clean = clean(name);
        String old = city.getName();
        if (old.equals(clean)) {
            return row(city);
        }
        // Cho phép sửa hoa thường của chính nó; chỉ chặn khi trùng với thành phố khác
        if (!old.equalsIgnoreCase(clean) && cities.existsByNameIgnoreCase(clean)) {
            throw new ApiException(HttpStatus.CONFLICT, "Địa điểm \"" + clean + "\" đã có trong danh mục.");
        }
        city.rename(clean);
        // Ghi xuống database ngay để khóa ngoại đổi tên trong các bảng tin, hồ sơ trước khi đếm lại
        cities.flush();
        publish(new CityEvent(CityEvent.SAVED, clean, old, city.getSortOrder()));
        return row(city);
    }

    @Transactional
    public void delete(Integer id) {
        City city = find(id);
        CityRow usage = row(city);
        long used = usage.jobs() + usage.posts() + usage.profiles();
        if (used > 0) {
            throw new ApiException(HttpStatus.CONFLICT, "Địa điểm \"" + city.getName() + "\" đang được " + used
                    + " tin hoặc hồ sơ sử dụng nên không xóa được. Bạn có thể đổi tên.");
        }
        cities.delete(city);
        publish(new CityEvent(CityEvent.DELETED, city.getName(), null, city.getSortOrder()));
    }

    public boolean exists(String name) {
        return cities.existsByNameIgnoreCase(clean(name));
    }

    // ----------------------------------------------------------------

    private void publish(CityEvent event) {
        // Cùng một key để các thay đổi tới bên nhận theo đúng thứ tự đã thực hiện
        publisher.publish(Topics.RECRUITMENT_CITY, "cities", event);
    }

    private City find(Integer id) {
        return cities.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy địa điểm."));
    }

    private CityRow row(City c) {
        String name = c.getName();
        return new CityRow(c.getId(), name, jobs.countByCity(name), posts.countByCity(name),
                companies.countByCity(name) + students.countByCity(name));
    }

    /** Bỏ khoảng trắng thừa ở hai đầu và giữa các từ. */
    private static String clean(String name) {
        return name.trim().replaceAll("\\s+", " ");
    }
}
