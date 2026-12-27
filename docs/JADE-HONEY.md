# Jade & Honey trong game chính

Sàn công ty dùng chung một hệ tọa độ và họa tiết gạch liên tục qua hành lang và các phòng. Sân, lối đi và khu vui chơi có vật liệu riêng trên các vùng sàn không chồng nhau. Ghế được xoay về cạnh bàn gần nhất trong phòng. Tường được chia thành từng đoạn để chỉ làm mờ phần che nhân vật. Nhãn phòng nhường chỗ cho nhãn nhân vật khi chúng trùng nhau.

Game dùng mô hình 3D trực giao của bộ Jade & Honey, kiểu tóc V1. Nhân vật chạy hoạt ảnh khớp ở 24 lần/giây, trong khi camera và di chuyển cập nhật theo khung hình. Ghế, xích đu và bập bênh dùng điểm ngồi của mô hình. Người chơi đến gần và nhấn E để mở tương tác. Trò chơi công viên và nghiệp vụ vẫn mở theo các điểm tương tác hiện có.

`config/chill-assets.json` ánh xạ đồ vật trên bản đồ và nhân vật của tài khoản cũ sang bộ mới. `assets/chill/` chứa tài nguyên chạy game, giấy phép Three.js và cấu hình hoạt ảnh. `src/chill-renderer.js` là nguồn bộ dựng. Khi WebGL không khởi tạo được, game tải lại bằng bộ ảnh 2D dự phòng trong phiên trình duyệt. Bộ dự phòng không hiển thị tư thế ngồi đồng bộ.

Chạy `npm ci`, `npm run build`, `npm start` để mở game. Chạy `npm test` để kiểm tra logic. Với Chrome trên Windows, khi server đang chạy ở cổng 3002, chạy `node tools/smoke-chill.mjs` để kiểm tra màn hình, chọn nhân vật và ngồi. Bật `CHILL_MOBILE=1` để kiểm tra kích thước điện thoại. Bài kiểm tra tạo tài khoản thử trên server đang chọn, vì vậy hãy dùng cơ sở dữ liệu thử riêng.

Khi chỉnh nguồn trong `asset-lab/src`, cài thư viện của studio rồi chạy `python tools/publish_chill_assets.py` từ thư mục gốc và dựng lại game. Bản dựng đã chứa các tệp chạy nên không cần cài studio để chơi. Nguồn và đầu ra của studio được giữ riêng để chỉnh sửa.
