# Chỉnh bản đồ trong trang quản trị

Quản trị viên mở **Quản lý người chơi** rồi chọn **Mở trình chỉnh bản đồ**. Quản trị viên có thể cấp **quyền nhà phát triển** cho từng tài khoản trong danh sách tài khoản. Người được cấp quyền sẽ thấy nút **Chỉnh bản đồ** và **Tông hồng** trong game.
Trang chỉnh sửa có đường dẫn `/admin/map`.

Trình chỉnh hiển thị cảnh 2.5D bằng bộ dựng của game. Cảnh cập nhật theo bản nháp khi thay đổi đồ hoặc phòng. Cuộn để phóng to và kéo bằng chuột phải hoặc Shift để xem khu vực khác. Nếu WebGL không khởi tạo được, trang sẽ báo và dùng sơ đồ dự phòng.

- **Chọn** cho phép kéo, xóa, nhân bản, nhập tọa độ và xoay đồ có sẵn. Máy tính, chứng từ và các đồ trên bàn có thể chọn riêng. Khi xóa bàn, trình chỉnh sẽ hỏi trước khi xóa đồ trên bàn.
- **Đặt đồ** mở 144 mẫu, gồm đồ đang dùng trong game và các mẫu trang trí Tết. Chọn nhóm **Đồ hiện có** để tìm các mẫu nội thất và đồ nhỏ đang dùng.
- Đồ treo tường bám vào tường khi kéo đến vị trí phù hợp. Đồ để bàn bám vào mặt bàn hoặc quầy. Có thể chọn kiểu đặt và chỉnh độ cao treo tường trong bảng bên cạnh.
- **Sơn sàn** cho phép kéo một vùng chữ nhật và chọn vật liệu hiển thị.
- **Phòng & cửa** cho phép đổi tên, di chuyển phòng và chỉnh phía hoặc vị trí cửa. Đồ và nhân viên đi theo phòng. Kích thước phòng được giữ nguyên.
- Cuộn để phóng to, dùng chuột phải hoặc Shift khi kéo để di chuyển khung nhìn. **Toàn cảnh** đưa về góc nhìn ban đầu.
- **Hoàn tác** khôi phục bước sửa trước đó. **Về bố cục gốc** chuẩn bị khôi phục toàn bộ đồ và sàn, cần bấm **Lưu bản đồ** để áp dụng.

Bố cục được lưu trong `map-layout.json` cạnh tệp `game.json` của máy chủ. Sao lưu tệp này cùng dữ liệu trò chơi. Người đang chơi nhận thông báo tải lại khi quản trị viên lưu.

Tông hồng là cài đặt chung của máy chủ, lưu trong `game.json`. Khi nhà phát triển bật hoặc tắt, mọi người đang chơi nhận màu mới ngay. Người chơi thông thường thấy màu hiện tại và không thấy nút đổi màu.

Hồ koi, nhà tù và các trạm chơi cố định không thuộc công cụ chỉnh sửa này. Sàn đổi hình hiển thị và không thay đổi vùng đi được. Hãy kiểm tra lối đi sau khi đặt các vật có chặn đường hoặc đổi vị trí cửa.

Ảnh tổng hợp mẫu nằm ở `asset-lab/collection-preview.png` và `asset-lab/tet-collection-preview.png`. Mở Asset Lab tại cổng 3001 và chọn **Đồ vật** để xem từng mẫu 3D. Bộ Tết mới chưa được đặt vào bản đồ mặc định.
