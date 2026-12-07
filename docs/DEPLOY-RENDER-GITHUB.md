# Đưa AHIHI CS lên GitHub và chơi bằng trình duyệt trên Render

Một dịch vụ web trên Render vừa **phục vụ trang game** vừa **chạy server WebSocket**. Người chơi chỉ cần mở đường dẫn `https://<tên>.onrender.com` bằng trình duyệt (Chrome, Edge, Firefox), không cần cài gì. Trang game tự nối WebSocket (`wss://`) về đúng địa chỉ đó.

## 1. Kiểm tra trước khi đưa lên
```bash
npm install
npm run check:deploy     # kiểm tra cấu hình Render, file tham chiếu, bản đồ, dung lượng
npm run build            # đóng gói client (giống bước build trên Render)
npm test                 # test server (và: npm run test:client)
npm start                # thử cục bộ: mở http://localhost:3000
```
`npm install` tạo thêm `package-lock.json`; nên commit file này để mọi lần build dùng đúng phiên bản thư viện.

## 2. Đưa mã nguồn lên GitHub
1. Vào https://github.com/new, đặt tên (ví dụ `ahihi-cs`), chọn Private hoặc Public, **không** tick "Add README".
2. Trong thư mục dự án:
```bash
git init
git add .
git commit -m "AHIHI CS - bản đầu tiên"
git branch -M main
git remote add origin https://github.com/<tên-bạn>/ahihi-cs.git
git push -u origin main
```
`.gitignore` đã bỏ `node_modules/` và `client/dist/` (Render tự build lại). Mỗi lần push, GitHub Actions (`.github/workflows/ci.yml`) tự chạy kiểm tra và test.

## 3. Deploy lên Render
**Cách nhanh (Blueprint):**
1. Đăng ký/đăng nhập https://render.com và liên kết tài khoản GitHub.
2. New + → **Blueprint** → chọn repo vừa đẩy → **Apply**. Render đọc `render.yaml` và tạo dịch vụ `ahihi-cs` (khu vực Singapore, gói free).
3. Chờ build xong (vài phút). Mở `https://ahihi-cs.onrender.com` (tên có thể khác nếu bị trùng; Render hiện địa chỉ ở đầu trang dịch vụ).

**Cách thủ công:** New + → Web Service → chọn repo, Runtime **Node**, Build Command `npm install --no-audit --no-fund && node client/build.js --min`, Start Command `node server/server.js`, Health Check Path `/health`, thêm biến `NODE_VERSION=20`.

## 4. Chơi
- Mở đường dẫn, vào menu chọn **Online / Server Online**, địa chỉ tự điền là chính trang đó. Tạo phòng, gửi **mã PIN 4 số** hoặc đường dẫn cho bạn bè.
- Chế độ **Chơi một mình (Offline với Bot)** chạy hoàn toàn trong trình duyệt, kể cả khi server đang ngủ.
- Kiểm tra server sống: mở `https://<tên>.onrender.com/health` sẽ thấy `{"ok":true,...}`.

## 5. Giới hạn của gói free (nên biết)
- **Ngủ sau 15 phút không có truy cập**: lần mở đầu tiên sau đó mất khoảng 30–60 giây để server khởi động lại. Đang có người chơi (kết nối WebSocket) thì không bị ngủ. Muốn luôn sẵn sàng thì nâng lên gói trả phí (Starter).
- **0,1 CPU và 512 MB RAM**: đủ cho một vài phòng nhỏ; nhiều phòng đồng thời có thể giật. Giữ `HACHIHI_TICK_MS=33` (30 lần/giây).
- **Ổ đĩa tạm**: hồ sơ người chơi lưu ở `server/data` sẽ mất sau mỗi lần deploy/khởi động lại. Muốn lưu lâu dài cần gói trả phí kèm Disk hoặc cơ sở dữ liệu ngoài.
- **750 giờ chạy miễn phí mỗi tháng** cho mỗi tài khoản (xem trang giá của Render để biết điều kiện hiện hành).

## 5b. Chống lạm dụng khi công khai
Mỗi IP mặc định tối đa 24 kết nối đồng thời và 30 lần nối mới trong 10 giây (LAN/localhost không giới hạn). Quán net hay ký túc xá dùng chung một IP công cộng đông người thì tăng bằng biến môi trường `HACHIHI_MAX_PER_IP` (ví dụ `60`). Server tự tính IP thật từ proxy của Render (`x-forwarded-for`, phần tử cuối).

## 6. Cập nhật phiên bản
Sửa mã, `git push`. Render tự build và triển khai lại (`autoDeploy: true`). Người chơi đang ở trong trận sẽ bị ngắt kết nối khi triển khai lại.

## 7. Sự cố thường gặp
| Hiện tượng | Cách xử lý |
|---|---|
| Build lỗi "Cannot find package three/esbuild" | Kiểm tra `package.json` gốc có `three` và `esbuild` trong `dependencies`; chạy `npm run check:deploy` |
| Trang mở được nhưng không vào được phòng | Mở Console (F12) xem lỗi WebSocket; địa chỉ phải là `wss://` cùng tên miền; đừng mở bằng `http://` |
| Màn hình trắng, Draw 0 | Trình duyệt mất WebGL: cập nhật driver, thử trình duyệt khác, hạ Đồ họa xuống Thấp, mở với `?safe=1` |
| Lần đầu rất chậm | Server free đang thức dậy (mục 5) |
| Tải trang chậm | Bản build có nén gzip nếu đã cài `compression` (có trong `package.json`); gói free vẫn phụ thuộc đường truyền |

## 8. Lưu ý pháp lý
- **Tên và hình ảnh:** "Counter-Strike" là nhãn hiệu của Valve. Đừng dùng tên này (hoặc logo, tên bản đồ gốc) cho tên repo, trang web hay quảng cáo; hãy dùng tên riêng như AHIHI CS và ghi rõ đây là dự án độc lập lấy cảm hứng.
- **Tài nguyên:** nhân vật Quaternius (CC0) và các model/texture khác cần kiểm tra giấy phép trong `client/assets/licenses.json`; model giấy phép CC-BY (ví dụ nếu dùng súng từ Sketchfab) bắt buộc ghi công (tên model, tác giả, link, giấy phép) trong trò chơi hoặc README.
- Nếu repo để **Public**, hãy chắc chắn bạn có quyền phân phối mọi file trong `client/assets`.
