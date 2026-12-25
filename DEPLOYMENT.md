# Triển khai

## Tích hợp liên tục (CI)

GitHub Actions chạy khi đẩy thay đổi lên `main` và khi tạo yêu cầu kéo (pull request):

1. Cài các gói phụ thuộc theo lockfile.
2. Kiểm tra kiểu dữ liệu.
3. Rà soát mã nguồn.
4. Chạy kiểm thử máy chủ.
5. Đóng gói giao diện và máy chủ.
6. Chạy kiểm thử đầu cuối bằng Playwright trên Chromium.

Quy trình CI không cần khóa SocialFetch hoặc thông tin bí mật của cơ sở dữ liệu trong môi trường vận hành thực tế.

## Dịch vụ lưu trữ giao diện được khuyến nghị

Gói Vercel Hobby phù hợp để triển khai giao diện React/Vite. Đặt biến:

- `VITE_API_URL=https://<render-api-host>`

Kho mã nguồn có file `vercel.json`.

## Dịch vụ lưu trữ máy chủ được khuyến nghị

Gói Render Free phù hợp cho triển khai đánh giá; lưu ý dịch vụ có thể tự tạm dừng khi không hoạt động.

Các biến môi trường cần thiết:

- `NODE_ENV=production`
- `MONGODB_URI=<MongoDB Atlas connection string>`
- `UPSTASH_REDIS_REST_URL=<Upstash REST URL>`
- `UPSTASH_REDIS_REST_TOKEN=<Upstash REST token>`
- `CLIENT_URL=https://<frontend-domain>`
- `PROFILE_PROVIDER=mock` hoặc `socialfetch`
- `SOCIALFETCH_API_KEY=<secret>`
- `SOCIALFETCH_BASE_URL=https://api.socialfetch.dev`
- `SOCIALFETCH_TIMEOUT_MS=10000`
- `PROFILE_CACHE_TTL_SECONDS=604800`

Đặt `UPSTASH_REDIS_REST_URL` và `UPSTASH_REDIS_REST_TOKEN` trong cấu hình **dịch vụ API trên Render** (không phải Vercel). Đặt `VITE_API_URL` trong cấu hình build frontend trên Vercel, trỏ đến URL API Render. `render.yaml` khai báo hai biến Upstash để nhập giá trị trong dashboard.

## Khuyến nghị bảo vệ nhánh

Sau khi kết nối kho mã nguồn GitHub, cấu hình bảo vệ nhánh để yêu cầu các bước kiểm tra `Typecheck, lint, tests and build` và `Playwright E2E` thành công trước khi gộp vào `main`. Chỉ bật tự động triển khai khi các bước kiểm tra này đạt. Chỉ riêng kho mã nguồn không thể tự cấu hình bảo vệ nhánh hoặc triển khai.

Thư mục làm việc hiện chưa có GitHub remote, địa chỉ đã triển khai hoặc thông tin bí mật cho môi trường vận hành thực tế.
