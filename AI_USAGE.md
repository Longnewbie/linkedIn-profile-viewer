# Sử dụng AI

## Công cụ đã dùng

Trong quá trình triển khai, có sử dụng trợ lý lập trình AI (Copilot SDK trong VS Code).

## Các phần có AI hỗ trợ

- Đánh giá kho mã nguồn và sắp xếp thứ tự triển khai.
- Khởi tạo dự án React/Vite và Express/TypeScript.
- Dịch vụ cung cấp dữ liệu ở máy chủ, ánh xạ hồ sơ, bộ nhớ đệm Redis, lưu trữ MongoDB và luồng API.
- Biểu mẫu giao diện, hiển thị hồ sơ, xác thực và trạng thái lỗi/đang tải.
- Tạo kiểm thử đơn vị, kiểm thử tích hợp và kiểm thử Playwright.
- Cấu hình CI, triển khai và tài liệu dự án.

## Ví dụ về nội dung AI đã chỉnh sửa

Luồng tra cứu dùng khóa Redis riêng theo nguồn dữ liệu và hồ sơ lưu trong MongoDB. Hồ sơ cũ từ đúng nguồn được dùng lại mà không gọi SocialFetch; hồ sơ từ nguồn khác không được dùng thay thế. Người dùng có thể chủ động yêu cầu cập nhật hồ sơ cũ.

Các yêu cầu SocialFetch chỉ được thực hiện ở máy chủ, không gọi trực tiếp từ trình duyệt, để khóa API không bị lộ trong giao diện.
