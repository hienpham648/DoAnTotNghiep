# ViệcSV - ứng dụng Android cho sinh viên

Ứng dụng di động viết bằng React Native (Expo, Expo Router, TypeScript), dùng chung hệ thống API với trang web.
Chỉ dành cho tài khoản sinh viên. Nhà tuyển dụng và quản trị viên dùng trang web.

## Chức năng

- **Trang chủ:** banner, danh mục, mục Việc tuyển gấp, tìm từ khóa, bộ lọc nâng cao (khu vực, ngành, hình thức, ca, yêu cầu CV, loại tin, sắp xếp), cuộn tải thêm, kéo làm mới
- **Chi tiết tin:** ảnh tin, lương, ca, hạn nộp, mức độ phù hợp, lưu việc, chỉ đường, trang nhà tuyển dụng (giới thiệu, việc đang tuyển, đánh giá), báo xấu
- **Đánh giá:** xác nhận Đã làm xong, đánh giá nhà tuyển dụng (sao, tiêu chí, nhận xét, ảnh minh chứng khi chấm thấp), đánh giá đã viết, đánh giá về bạn và phản hồi
- **Lời mời ứng tuyển** và danh sách nhà tuyển dụng đã xem hồ sơ
- **Tài khoản:** đăng ký (mã xác nhận qua email), quên mật khẩu, đổi mật khẩu, xóa tài khoản (mã xác nhận qua email), màn hình tài khoản bị khóa (nhắn giải trình với quản trị viên)
- **Tạo CV trực tuyến:** 3 mẫu, điền sẵn từ hồ sơ, xem trước đúng như file PDF, lưu nháp, tải PDF, dùng làm CV để ứng tuyển
- **Hướng dẫn sử dụng, Điều khoản, Chính sách bảo mật** (nội dung chuyển nguyên văn từ web), đánh giá dịch vụ (gợi ý việc làm, trợ lý AI), cài đặt gửi email thông báo, báo xấu tin kèm ảnh minh chứng
- **Ứng tuyển:** gửi hồ sơ kèm lời nhắn và CV, xem việc đã ứng tuyển, rút hồ sơ, xem thông tin liên hệ khi được nhận
- **Quanh bạn:** gợi ý việc làm thông minh kết hợp vị trí. Bản đồ OpenStreetMap (Leaflet trong WebView), ghim tô màu theo điểm phù hợp, chọn bán kính, đổi cách xếp, tùy chỉnh ca làm
- **Tin nhắn** với nhà tuyển dụng (hỏi lại máy chủ mỗi 4 giây) và số tin chưa đọc
- **Trợ lý AI**, **thông báo**
- **Hồ sơ:** thông tin cá nhân, kỹ năng, CV (PDF), cho phép nhà tuyển dụng tìm thấy hồ sơ
- **Hồ sơ giấy tờ:** lý lịch bổ sung, văn bằng, CCCD, giấy khám sức khỏe (chụp bằng camera), xuất PDF gộp, file nén hoặc Word qua bảng chia sẻ của điện thoại

Chưa có: thông báo đẩy khi app đóng (cần cấu hình Firebase), chế độ tối. Nhà tuyển dụng và quản trị viên dùng trang web.

## Cấu trúc

```
src/app/            các màn hình (Expo Router: mỗi file là một màn hình)
src/app/(tabs)/     5 tab: Việc làm, Quanh bạn, Của tôi, Tin nhắn, Tài khoản
src/components/     thẻ việc làm, bản đồ, hộp chọn ảnh, nút, ô nhập
src/lib/            gọi API (fetch, tự làm mới token), phiên đăng nhập, kiểu dữ liệu, tải và chia sẻ file
```

`src/lib/types.ts`, `labels.ts`, `format.ts` sao chép từ `frontend/src` (cùng kiểu dữ liệu và cách hiển thị với web).

## Chạy thử nhanh trên điện thoại (khi phát triển)

```
cd mobile
npm install
npx expo start
```

Cài ứng dụng Expo Go trên điện thoại, quét mã QR (điện thoại và máy tính cùng Wi-Fi).

## Build ra file cài .apk (thành phẩm)

Cần tài khoản Expo miễn phí (expo.dev). Chạy trong thư mục `mobile`:

```
npx eas-cli@latest login
npx eas-cli@latest build --platform android --profile preview
```

Lần đầu máy hỏi tạo dự án và khóa ký, trả lời `Y`. Build chạy trên máy chủ của Expo (khoảng 10 đến 20 phút).
Xong sẽ có đường link tải file `.apk`, mở link trên điện thoại Android để cài.

Để trang `/download-app` của web (mã QR cuối trang) phát bản mới: dán link đó vào `deploy/app-android.url` rồi đẩy git. Máy chủ tự tải file về (`deploy/tai_app.sh`). Link của Expo chỉ sống khoảng 14 ngày nên làm ngay sau khi build.
Android sẽ hỏi cho phép cài từ nguồn ngoài cửa hàng, bấm cho phép.

## Địa chỉ API

Mặc định dùng máy chủ thật `https://viecsv-api.duckdns.org/api`.
Muốn thử với backend khác: đặt biến `EXPO_PUBLIC_API_URL` trước khi chạy `npx expo start`.

## Cập nhật nhanh qua mạng (không build lại .apk)

App dùng EAS Update: sau khi đã cài một bản .apk có cấu hình này, mỗi lần sửa giao diện hoặc logic (không thêm thư viện gốc) chỉ cần đẩy bản sửa, điện thoại tự tải ở lần mở app kế tiếp (khoảng 1 phút), không cần build và cài lại.

```
cd mobile
npx eas-cli@latest update --branch preview --message "mô tả thay đổi"
```

Mở app, đóng hẳn rồi mở lại một lần để nhận bản mới.

Chỉ phải build lại .apk khi thêm hoặc đổi thư viện có mã gốc (camera, bản đồ, vị trí...). Khi đó tăng ersion trong pp.json (ví dụ 1.0.0 lên 1.1.0) để bản cũ không nhận nhầm bản cập nhật không tương thích.