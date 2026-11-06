package vn.viecsv.recruitment.category;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.viecsv.common.ApiException;
import vn.viecsv.recruitment.job.Category;
import vn.viecsv.recruitment.job.CategoryRepository;
import vn.viecsv.recruitment.job.JobRepository;
import vn.viecsv.recruitment.post.StudentPostRepository;

/**
 * Quản lý danh mục ngành nghề (UC27): quản trị viên thêm, đổi tên, xóa.
 * Ngành nghề đang có tin dùng thì không xóa được (chỉ đổi tên), để tin cũ không mất ngành nghề.
 */
@Service
public class CategoryService {

    public record CategoryRequest(
            @NotBlank(message = "Vui lòng nhập tên ngành nghề.")
            @Size(min = 2, max = 100, message = "Tên ngành nghề từ 2 đến 100 ký tự.")
            String name) {
    }

    /**
     * @param jobs  số tin tuyển dụng thuộc ngành nghề này (mọi trạng thái)
     * @param posts số tin tìm việc của sinh viên thuộc ngành nghề này
     */
    public record CategoryRow(Integer id, String name, long jobs, long posts) {
    }

    private final CategoryRepository categories;
    private final JobRepository jobs;
    private final StudentPostRepository posts;

    public CategoryService(CategoryRepository categories, JobRepository jobs, StudentPostRepository posts) {
        this.categories = categories;
        this.jobs = jobs;
        this.posts = posts;
    }

    @Transactional(readOnly = true)
    public List<CategoryRow> list() {
        return categories.findAllByOrderByNameAsc().stream().map(this::row).toList();
    }

    @Transactional
    public CategoryRow create(String name) {
        String clean = clean(name);
        if (categories.existsByNameIgnoreCase(clean)) {
            throw new ApiException(HttpStatus.CONFLICT, "Ngành nghề \"" + clean + "\" đã có trong danh mục.");
        }
        return row(categories.save(new Category(clean)));
    }

    @Transactional
    public CategoryRow rename(Integer id, String name) {
        Category category = find(id);
        String clean = clean(name);
        // Cho phép sửa hoa thường của chính nó; chỉ chặn khi trùng với ngành nghề khác
        if (!category.getName().equalsIgnoreCase(clean) && categories.existsByNameIgnoreCase(clean)) {
            throw new ApiException(HttpStatus.CONFLICT, "Ngành nghề \"" + clean + "\" đã có trong danh mục.");
        }
        category.rename(clean);
        return row(category);
    }

    @Transactional
    public void delete(Integer id) {
        Category category = find(id);
        long used = jobs.countByCategory_Id(id) + posts.countByCategory_Id(id);
        if (used > 0) {
            throw new ApiException(HttpStatus.CONFLICT,
                    "Ngành nghề \"" + category.getName() + "\" đang được " + used + " tin sử dụng nên không xóa được. Bạn có thể đổi tên.");
        }
        categories.delete(category);
    }

    public boolean exists(String name) {
        return categories.existsByNameIgnoreCase(clean(name));
    }

    // ----------------------------------------------------------------

    private Category find(Integer id) {
        return categories.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy ngành nghề."));
    }

    private CategoryRow row(Category c) {
        return new CategoryRow(c.getId(), c.getName(), jobs.countByCategory_Id(c.getId()), posts.countByCategory_Id(c.getId()));
    }

    /** Bỏ khoảng trắng thừa ở hai đầu và giữa các từ. */
    private static String clean(String name) {
        return name.trim().replaceAll("\\s+", " ");
    }
}
