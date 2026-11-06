package vn.viecsv.common.events;

/**
 * Thay đổi trong danh mục thành phố (topic recruitment.city). recruitment-service quản lý danh mục;
 * các dịch vụ khác giữ bản sao của mình và cập nhật theo sự kiện này.
 *
 * @param type      SAVED: thêm mới hoặc đổi tên; DELETED: xóa
 * @param name      tên hiện tại của thành phố (với DELETED là tên bị xóa)
 * @param oldName   tên trước khi đổi; null nếu là thêm mới hoặc xóa
 * @param sortOrder thứ tự hiển thị trong các ô chọn
 */
public record CityEvent(String type, String name, String oldName, short sortOrder) {

    public static final String SAVED = "SAVED";
    public static final String DELETED = "DELETED";
}
