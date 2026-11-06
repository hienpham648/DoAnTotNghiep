package vn.viecsv.identity.events;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.json.JsonMapper;
import vn.viecsv.common.events.CityEvent;
import vn.viecsv.common.events.Topics;
import vn.viecsv.identity.user.City;
import vn.viecsv.identity.user.CityRepository;
import vn.viecsv.identity.user.CompanyRepository;
import vn.viecsv.identity.user.StudentProfileRepository;

/**
 * Nhận thay đổi danh mục thành phố từ recruitment-service (Consumer) và cập nhật bản sao trong schema identity,
 * để hồ sơ sinh viên, doanh nghiệp chọn được thành phố mới mà không phải gọi sang recruitment-service.
 *
 * Mỗi bước đều kiểm tra trạng thái hiện có trước khi ghi nên nhận trùng hay nhận lại từ đầu vẫn đúng.
 */
@Component
public class CityConsumer {

    private static final Logger log = LoggerFactory.getLogger(CityConsumer.class);

    private final JsonMapper json;
    private final CityRepository cities;
    private final CompanyRepository companies;
    private final StudentProfileRepository students;

    public CityConsumer(JsonMapper json, CityRepository cities, CompanyRepository companies,
                        StudentProfileRepository students) {
        this.json = json;
        this.cities = cities;
        this.companies = companies;
        this.students = students;
    }

    @KafkaListener(topics = Topics.RECRUITMENT_CITY)
    @Transactional
    public void onCity(String payload) {
        CityEvent e = json.readValue(payload, CityEvent.class);
        if (CityEvent.DELETED.equals(e.type())) {
            delete(e.name());
        } else if (e.oldName() != null && cities.findByName(e.oldName()).isPresent() && !cities.existsByName(e.name())) {
            // Đổi tên: khóa ngoại ON UPDATE CASCADE tự đổi thành phố trong hồ sơ sinh viên, doanh nghiệp
            cities.findByName(e.oldName()).ifPresent(c -> c.rename(e.name()));
        } else if (!cities.existsByName(e.name())) {
            cities.save(new City(e.name(), e.sortOrder()));
        }
    }

    private void delete(String name) {
        // recruitment-service chỉ cho xóa thành phố không còn ai dùng; nếu bên này vừa có hồ sơ chọn nó
        // (sự kiện tới chậm) thì giữ lại, không làm hỏng hồ sơ
        if (companies.existsByCity(name) || students.existsByCity(name)) {
            log.warn("Không xóa thành phố \"{}\" khỏi bản sao vì vẫn có hồ sơ đang dùng", name);
            return;
        }
        cities.findByName(name).ifPresent(cities::delete);
    }
}
