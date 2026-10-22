import CatalogManager from '../../components/CatalogManager'
import { resetCities } from '../../components/CitySelect'
import { adminApi } from '../../lib/endpoints'
import type { CityRow } from '../../types'

/**
 * Quản lý danh mục địa điểm (thành phố): thêm, đổi tên, xóa. Địa điểm mới xếp cuối danh sách.
 * Đổi tên thì mọi tin và hồ sơ đang chọn địa điểm đó đổi theo; địa điểm đang được dùng thì không xóa được.
 */
export default function AdminCitiesPage() {
  return (
    <CatalogManager<CityRow>
      title="Địa điểm"
      description="Danh mục thành phố dùng trong tin tuyển dụng và hồ sơ. Đổi tên thì tin và hồ sơ đang chọn địa điểm đó đổi theo; địa điểm đang được sử dụng thì không xóa được."
      noun="địa điểm"
      placeholder="Ví dụ: Cần Thơ"
      load={adminApi.cityRows}
      create={adminApi.createCity}
      rename={adminApi.renameCity}
      remove={adminApi.deleteCity}
      columns={[
        { label: 'Tin tuyển dụng', value: c => c.jobs },
        { label: 'Hồ sơ', value: c => c.profiles },
      ]}
      // Tin tìm việc cũ của sinh viên (chức năng đã bỏ) vẫn nằm trong database nên vẫn tính là đang dùng
      inUse={c => c.jobs + c.posts + c.profiles}
      // Các ô chọn thành phố trên web tải lại danh mục sau mỗi lần sửa
      onChanged={resetCities}
    />
  )
}
