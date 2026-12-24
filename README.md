# Trình xem hồ sơ LinkedIn

Ứng dụng React và Express tra cứu, chuẩn hóa và hiển thị hồ sơ LinkedIn. Có thể dùng SocialFetch hoặc provider giả lập.

## Công nghệ

- FE: React, TypeScript, Vite, Tailwind CSS.
- BE: Node.js, Express, MongoDB, Upstash Redis.

## Kiến trúc

```text
Client (React) -> Server (Express API) -> Upstash Redis
                                      ├─ Có dữ liệu -> trả kết quả
                                      └─ Không có   -> MongoDB
                                                       ├─ Có hồ sơ -> nạp Redis, trả kết quả
                                                       └─ Chưa có   -> SocialFetch/mock
                                                                     -> lưu MongoDB + Redis

Refresh thủ công -> Server -> SocialFetch/mock -> cập nhật MongoDB + Redis
```

Redis là cache; MongoDB lưu hồ sơ lâu dài. Khi Redis miss, máy chủ đọc MongoDB và nạp lại cache. Bản ghi MongoDB quá TTL vẫn được trả về, đánh dấu cũ và không tự gọi SocialFetch. Chỉ thao tác refresh mới buộc lấy dữ liệu mới. Nếu Redis lỗi, MongoDB vẫn là nguồn dự phòng. API key chỉ nằm ở máy chủ.

## Chạy cục bộ

Yêu cầu: Node.js 22+, npm và MongoDB cục bộ hoặc MongoDB Atlas.

1. Cài package và tạo file cấu hình:

```powershell
npm ci
Copy-Item .env.example apps/api/.env
```

2. Trong `apps/api/.env`, đặt `MONGODB_URI`. Mặc định dùng `PROFILE_PROVIDER=mock`. Để gọi SocialFetch, đặt `PROFILE_PROVIDER=socialfetch` và `SOCIALFETCH_API_KEY`.

3. (Tùy chọn) Tạo Upstash Redis và điền cả `UPSTASH_REDIS_REST_URL` lẫn `UPSTASH_REDIS_REST_TOKEN`.

4. Khởi động ứng dụng:

```powershell
npm run dev
```

- Giao diện: http://localhost:5173
- API health: http://localhost:5000/health

## Biến môi trường

Tạo `apps/api/.env` từ `.env.example`.

| Biến | Mục đích | Mặc định / ghi chú |
|---|---|---|
| `MONGODB_URI` | Kết nối MongoDB (**bắt buộc**) | MongoDB cục bộ |
| `PROFILE_PROVIDER` | `mock` hoặc `socialfetch` | `mock` |
| `SOCIALFETCH_API_KEY` | Khóa SocialFetch | Bắt buộc nếu chọn SocialFetch |
| `SOCIALFETCH_BASE_URL` | Địa chỉ SocialFetch API | `https://api.socialfetch.dev` |
| `SOCIALFETCH_TIMEOUT_MS` | Thời gian chờ SocialFetch | `10000` ms |
| `UPSTASH_REDIS_REST_URL` + `UPSTASH_REDIS_REST_TOKEN` | Bật Redis cache | Tùy chọn; cần cả hai |
| `PROFILE_CACHE_TTL_SECONDS` | TTL Redis | `86400` giây |
| `PORT` | Cổng máy chủ | `5000` |
| `CLIENT_URL` | Origin giao diện được phép | `http://localhost:5173` |
| `NODE_ENV` | Môi trường chạy | `development` |
| `VITE_API_URL` | Địa chỉ API cho giao diện | `http://localhost:5000` trong `.env.example`; có thể để trống để dùng URL tương đối |

Tạo Redis database tại [Upstash](https://console.upstash.com/) để lấy REST URL và token. Cần cấu hình cả hai biến để bật cache; nếu không, ứng dụng dùng MongoDB làm nguồn dự phòng. Không commit `.env` hoặc token.

## API

- `POST /api/v1/profiles` — tra cứu hồ sơ; dùng Redis, sau đó MongoDB, rồi mới gọi provider khi chưa có bản ghi phù hợp.
- `POST /api/v1/profiles/refresh` — bỏ qua cache và yêu cầu provider lấy dữ liệu mới. Có thể tiêu tốn credits; thành công sẽ cập nhật MongoDB và Redis.

Body cho cả hai endpoint:

```json
{ "url": "https://www.linkedin.com/in/example-profile/" }
```

Response gồm `data` hồ sơ và `meta` (`source`, `cached`, `stale`, `fetchedAt`). Thông tin chi tiết nằm trong mã nguồn API.

## Quyết định và đánh đổi

- **Redis cache, MongoDB lưu lâu dài:** đọc nhanh và vẫn có dữ liệu khi Redis lỗi; đổi lại cần vận hành hai dịch vụ.
- **Không tự refresh hồ sơ stale:** tránh tiêu credits SocialFetch ngoài ý muốn; đổi lại dữ liệu có thể cũ đến khi người dùng chủ động cập nhật.
- **Refresh theo yêu cầu:** người dùng quyết định lúc lấy mới; mỗi lần gọi SocialFetch có thể tốn credits hoặc thất bại nếu hạn mức không đủ.
- **Tách dữ liệu theo nguồn:** không nhầm dữ liệu mock với SocialFetch; khi đổi provider, có thể cần gọi provider mới.
- **Chuẩn hóa ở máy chủ:** response nhất quán và API key không lộ ra trình duyệt; cần cập nhật mapper nếu định dạng provider thay đổi.

## SocialFetch và dữ liệu cũ

Tích hợp dùng `GET https://api.socialfetch.dev/v2/linkedin/profiles`, xác thực bằng header `x-api-key` và tham số `handle`. Tài liệu hiện ghi 5 credits cho mỗi lần tra cứu thành công. Tài khoản đã kiểm thử báo 25 credits miễn phí (đủ 5 lượt); đây là hạn mức miễn phí của tài khoản đó, không khẳng định giới hạn request chung của API.

Khi dữ liệu quá TTL, ứng dụng tiếp tục trả bản lưu trong MongoDB dưới dạng stale thay vì tự gọi SocialFetch. Refresh thủ công có thể lấy dữ liệu mới nhưng có thể tiêu tốn credits.

Tham khảo [tài liệu API SocialFetch](https://www.socialfetch.dev/docs/api/v2/linkedin/profiles/get), [điều khoản](https://www.socialfetch.dev/terms) và [chính sách quyền riêng tư](https://www.socialfetch.dev/privacy).

## Kiểm thử và triển khai

```powershell
npm run typecheck
npm run lint
npm run test
npm run test:e2e
npm run build
```

Kiểm thử không gọi SocialFetch thật. Cấu hình CI nằm trong `.github/workflows/ci.yml`; hướng dẫn triển khai Render/Vercel ở [DEPLOYMENT.md](./DEPLOYMENT.md). Chưa có môi trường production được xác minh.

## Việc nên làm tiếp theo

1. Xuất hồ sơ dưới dạng JSON hoặc PDF một trang
2. So sánh hai hồ sơ cạnh nhau
