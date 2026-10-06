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
import vn.viecsv.recruitment.category.CityService.CityRequest;
import vn.viecsv.recruitment.category.CityService.CityRow;

/**
 * Quản trị viên quản lý danh mục thành phố. Danh sách công khai cho các ô chọn là GET /api/cities.
 */
@RestController
@RequestMapping("/api/admin/cities")
public class CityController {

    private final CityService service;

    public CityController(CityService service) {
        this.service = service;
    }

    @GetMapping
    public List<CityRow> list() {
        return service.list();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public CityRow create(@Valid @RequestBody CityRequest req) {
        return service.create(req.name());
    }

    @PutMapping("/{id}")
    public CityRow rename(@PathVariable Integer id, @Valid @RequestBody CityRequest req) {
        return service.rename(id, req.name());
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Integer id) {
        service.delete(id);
    }
}
