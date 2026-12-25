# Chạy game trên VPS

Máy chủ cần Node.js 24 trở lên, npm và Python 3. Game chạy bằng một tiến trình Node.js, sử dụng HTTP và WebSocket trên cùng một cổng. Thư mục dữ liệu phải được lưu bền vững qua các lần cập nhật.

## Cài đặt trên Linux

```bash
git clone https://github.com/vanson0503/Game-Ke-Toan.git
cd Game-Ke-Toan
npm ci
npm run build
npm test
```

Mã nguồn công khai giữ asset có điều khoản hạn chế trong `multiplayer.html` đã đóng gói. Lệnh build sử dụng asset trong file này nếu file sprite gốc không có trong bản clone. Cần giữ `multiplayer.html` trong thư mục khi build lại.

Tạo tài khoản admin riêng trên VPS. Lệnh sẽ yêu cầu nhập mật khẩu mà không hiện lên màn hình.

```bash
export ADMIN_USERNAME=admin
read -r -s -p 'Mật khẩu admin: ' ADMIN_PASSWORD; echo
export ADMIN_PASSWORD
npm run create-admin
unset ADMIN_PASSWORD
```

Chạy thử từ thư mục dự án.

```bash
HOST=127.0.0.1 PORT=3000 npm start
```

Địa chỉ kiểm tra trên VPS là `http://127.0.0.1:3000/auth`. Dùng reverse proxy có HTTPS để đưa game lên Internet. Proxy phải chuyển tiếp WebSocket. Ví dụ với Caddy và tên miền đã trỏ về VPS

```caddyfile
game.example.com {
    reverse_proxy 127.0.0.1:3000
}
```

Thay `game.example.com` bằng tên miền của bạn. Chạy tiến trình dưới systemd hoặc trình quản lý tiến trình tương đương để tự khởi động lại. Cấu hình thư mục làm việc là thư mục đã clone và lệnh khởi chạy là `npm start`.

## Dữ liệu và cập nhật

- Mặc định, tài khoản ở `server-data/accounts.sqlite`, còn tiến trình và chat ở `server-data/game.json`. Cả hai cần được sao lưu cùng nhau khi máy chủ đã dừng để tránh lệch dữ liệu.
- Khi khởi động bản có tính năng khóa tài khoản lần đầu, cơ sở dữ liệu tài khoản cũ được cập nhật cấu trúc tự động. Hãy sao lưu dữ liệu trước khi cập nhật như hướng dẫn bên dưới.
- Có thể đặt `GAME_DATA_DIR` thành đường dẫn tuyệt đối tới thư mục dữ liệu bền vững. Dùng cùng biến này khi chạy `npm start`, `npm run create-admin` và `npm run records`.
- Thư mục `server-data` không có trong Git. Muốn giữ tài khoản và tiến trình từ máy cũ, dừng cả hai máy chủ và chuyển dữ liệu bằng kênh riêng trước khi khởi động VPS. Không đưa dữ liệu này lên repository.
- Phiên đăng nhập lưu trong bộ nhớ. Khi khởi động lại, người chơi cần đăng nhập lại. Chạy một tiến trình máy chủ với một thư mục dữ liệu.
- Khi cập nhật mã nguồn, dừng máy chủ, sao lưu dữ liệu, chạy `git pull`, `npm ci`, `npm run build`, `npm test` rồi khởi động lại.

Các bản quyền asset đi kèm nằm trong thư mục `assets`. Tệp giấy phép Office Characters trong bộ hiện có được ghi là bản dự thảo, cần kiểm tra điều khoản hiện hành trước khi phát hành công khai.
