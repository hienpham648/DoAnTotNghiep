package vn.viecsv.recruitment.category;

import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import vn.viecsv.recruitment.category.CategoryService.CategoryRequest;
import vn.viecsv.recruitment.category.CategoryService.CategoryRow;

/**
 * Quản trị viên quản lý danh mục ngành nghề (UC27). Danh sách công khai cho các ô chọn là GET /api/categories.
 */
@RestController
@RequestMapping("/api/admin/categories")
public class CategoryController {

    private final CategoryService service;

    public CategoryController(CategoryService service) {
        this.service = service;
    }

    @GetMapping
    public List<CategoryRow> list() {
        return service.list();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public CategoryRow create(@Valid @RequestBody CategoryRequest req) {
        return service.create(req.name());
    }

    @PutMapping("/{id}")
    public CategoryRow rename(@PathVariable Integer id, @Valid @RequestBody CategoryRequest req) {
        return service.rename(id, req.name());
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Integer id) {
        service.delete(id);
    }
}
