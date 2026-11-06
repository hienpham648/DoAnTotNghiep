import CatalogManager from '../../components/CatalogManager'
import { adminApi } from '../../lib/endpoints'
import type { CategoryRow } from '../../types'

/** Quản lý danh mục ngành nghề: thêm, đổi tên, xóa (ngành nghề đang có tin dùng thì chỉ đổi tên được). */
export default function AdminCategoriesPage() {
  return (
    <CatalogManager<CategoryRow>
      title="Ngành nghề"
      description="Danh mục ngành nghề dùng khi đăng tin và tìm việc. Ngành nghề đang có tin sử dụng thì không xóa được, chỉ đổi tên."
      noun="ngành nghề"
      placeholder="Ví dụ: Chăm sóc thú cưng"
      load={adminApi.categories}
      create={adminApi.createCategory}
      rename={adminApi.renameCategory}
      remove={adminApi.deleteCategory}
      columns={[
        { label: 'Tin tuyển dụng', value: c => c.jobs },
      ]}
      // Tin tìm việc cũ của sinh viên (chức năng đã bỏ) vẫn nằm trong database nên vẫn tính là đang dùng
      inUse={c => c.jobs + c.posts}
      sort={(a, b) => a.name.localeCompare(b.name, 'vi')}
    />
  )
}
