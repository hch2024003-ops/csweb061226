# Sẵn sàng thương mại: những gì đã có và những gì còn phải làm

Tài liệu này nói thẳng tình trạng hiện tại để bạn quyết định trước khi bán. Danh sách chi tiết tự sinh nằm ở `docs/ASSETS-LICENSE-AUDIT.md` (chạy `npm run license:audit`).

## Đã có trong code
- **Bản thương mại** bằng cờ `HACHIHI_COMMERCIAL=1`: loại các bản đồ trong `tools/commercial-blocklist.json` (hiện là `mansion`) khỏi bundle client (không còn dữ liệu trong `bundle.js`), khỏi danh sách phòng ở server và khỏi đường dẫn tĩnh `/assets/maps`. Trên Render đặt biến môi trường này cho cả Build lẫn Runtime (Build Command giữ nguyên, thêm biến `HACHIHI_COMMERCIAL=1`).
- **Cảm giác di chuyển camera** (`client/src/game/cameraFeel.js`): nhún đầu theo nhịp bước, nghiêng nhẹ khi đi ngang, hụt khi tiếp đất, giãn FOV khi chạy. Chỉ là hình ảnh; không đổi hướng bắn, hitbox hay mạng; có test (`client/test/camerafeel.mjs`). Người chơi giảm/tắt bằng `localStorage.setItem('hachihi.camfeel', 0..1)`.
- **Công cụ kiểm tra**: `npm run license:audit` (giấy phép tài nguyên, nhãn hiệu trong mã), `npm run check:deploy`.

## Cần làm trước khi bán (mình KHÔNG làm thay được)
1. **Bản đồ phái sinh:** `mansion` phải thay bằng thiết kế gốc của bạn (hoặc giữ chỉ để dùng nội bộ, không phát hành). Đã loại trong bản thương mại.
2. **20 file tài nguyên chưa có nguồn/giấy phép:** logo, `art/ma-dao.webp` và các gói bản đồ trong `maps/packs/*`. Hoặc là bạn tự tạo (ghi nhận quyền tác giả của bạn), hoặc có hợp đồng/giấy phép, hoặc thay thế. Sau đó thêm vào `client/assets/licenses.json`.
3. **Tên và nhãn hiệu:** đổi các tên liên quan Counter-Strike, mã `cs_crest` trong skin (`classic-cs`, `ct-woodland-cz`, ...), và tên súng thật (AK-47, Desert Eagle, ...) sang tên riêng của bạn; viết lại tài liệu nhắc Valve.
4. **Hình ảnh nhân vật, súng, bản đồ:** hiện tại là phong cách tự sinh bằng code. Muốn chất lượng thương mại cần họa sĩ 3D hoặc gói tài nguyên có giấy phép thương mại cho game web (kiểm tra điều khoản phân phối file, vì game web gửi file về trình duyệt).
5. **Pháp lý bán hàng:** điều khoản sử dụng, chính sách riêng tư (dữ liệu người chơi), phân loại độ tuổi, thanh toán, và bảo trì máy chủ. Nên hỏi luật sư hoặc người tư vấn sở hữu trí tuệ trước khi phát hành.
