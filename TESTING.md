# Chiến lược kiểm thử máy chủ

## Các lệnh

```bash
npm run test
npm run test:coverage
npm run lint
npm run build
npm run test:e2e
```

## Kiểm thử đơn vị

- Xác thực và chuẩn hóa URL LinkedIn.
- Trích xuất mã định danh hồ sơ.
- Ánh xạ phản hồi giả lập và SocialFetch.
- Hành vi có/không có dữ liệu trong bộ nhớ đệm.
- Ánh xạ lỗi cơ sở dữ liệu.
- Xác thực dịch vụ cung cấp, thời gian chờ và tạo đường dẫn API.
- Làm mới hồ sơ cũ theo yêu cầu, cập nhật MongoDB và Redis.

## Kiểm thử tích hợp

- Tra cứu URL hồ sơ LinkedIn hợp lệ.
- Từ chối URL sai và máy chủ giả mạo có nội dung giống LinkedIn.
- Phản hồi từ dịch vụ giả lập.
- Thông tin bộ nhớ đệm ở các lần tra cứu lặp lại.
- Hồ sơ MongoDB quá thời hạn lưu trong cache được đánh dấu là dữ liệu cũ.
- Đường dẫn cập nhật chủ động gọi dịch vụ và trả dữ liệu mới.
- Xử lý trường hợp không tìm thấy hồ sơ và phản hồi dịch vụ sai định dạng.

## Tách biệt môi trường

Kiểm thử dùng kho dữ liệu trong bộ nhớ và mô phỏng fetch. Không cần:

- SocialFetch API key.
- Gọi SocialFetch thật.
- MongoDB của môi trường thật.
- MongoDB Memory Server.
