### Dịch vụ assistant-service

#### Sơ đồ lớp

assistant-service là trợ lý AI cho sinh viên và nhà tuyển dụng, không có cơ sở dữ liệu riêng nên chỉ có sơ đồ lớp. Lịch sử trò chuyện và bộ đếm câu hỏi mỗi ngày lưu trong Redis (`StringRedisTemplate`). `AssistantService` nhận câu hỏi, gọi mô hình AI qua interface `AiClient`, lớp `GeminiClient` cài đặt bằng Gemini, nên đổi nhà cung cấp chỉ cần viết lớp mới. `AssistantTools` là các công cụ chỉ đọc mô hình được phép gọi (tìm tin đang tuyển, xem chi tiết tin, xem hồ sơ của chính sinh viên đang hỏi), dữ liệu lấy từ recruitment-service qua `RecruitmentClient` (REST nội bộ). `GeminiClient` cho phép tối đa 4 vòng gọi công cụ cho một câu hỏi, mỗi công cụ trả tối đa 6 kết quả. Dịch vụ không có thực thể nên không có bảng đặc tả.

![Sơ đồ lớp của assistant-service](hinh/class-assistant)

<!-- NGUON: services/assistant-service/src/main/java/vn/viecsv/assistant/AssistantController.java, AssistantService.java, AiClient.java, GeminiClient.java, AssistantTools.java, AssistantProperties.java, RecruitmentClient.java -->
