# Tóc V1, khuôn mặt và sprite HD

Theo lựa chọn của người dùng, tóc được khôi phục về **V1 của bản demo đầu tiên**. `src/hair-v1.js` giữ các hình khối, cách bố trí lọn tóc, tóc búi, bob, dài, xoăn, buộc và vuốt của V1. Một phép đổi tỷ lệ lắp tóc lên kích thước đầu hiện tại; không dùng các lọn tóc mới đã thử ở V2/V3.

Khuôn mặt vẫn giữ phần sửa mới. Các đường miệng, mắt cười và lông mày đi theo bề mặt đầu. Mắt/mũi bớt độ nhô, má dùng màu chuyển alpha mềm, miệng cười thay cho hình oval nổi.

## Vì sao sprite cũ mờ và giật

Tab sprite trước dùng khung 96 × 144 px và phóng lên vài lần. Mỗi clip có đúng 8 khung, kể cả clip dài 3,2 giây nên chỉ đổi khoảng 2,5 khung mỗi giây. Việc vẽ Canvas ở mật độ pixel 1 còn làm ảnh kém nét trên màn hình có mật độ pixel cao.

## Đường phát mới

- `config/sprites.json` đặt mục tiêu 24 FPS. Số khung tính theo thời lượng clip: đi bộ 0,9 giây có 22 khung, đứng nghỉ 3,2 giây có 77 khung.
- Kích thước nguồn được chọn theo kích thước hiển thị và mật độ pixel. Những bản dựng sẵn thường dùng khung 384 × 576 hoặc 480 × 720 px.
- Mỗi hướng có atlas riêng. Mỗi trang chứa tối đa 12 khung, xếp 4 cột; không tạo một tấm khổng lồ chứa tất cả nhân vật và mọi hướng.
- Hai trang ảnh được giải mã cho mỗi clip, bộ nhớ đệm giữ tối đa hai clip. Trang kế tiếp được chuẩn bị trước khi phát đến ranh giới trang.
- Những clip/hướng chưa có sẵn được render một lần với tiến độ hiển thị. Vòng chuẩn bị chia nhỏ công việc, có hủy khi đổi lựa chọn. Sau đó phát ảnh raster và dùng lại bộ nhớ đệm.
- Trong lúc phát sprite, renderer 3D của sân thử không tiếp tục vẽ phía sau. Nền Canvas được lưu sẵn, không vẽ lại từng ô ở mỗi khung.

`output/sprites/characters` vẫn là atlas nhỏ để kiểm tra tương thích với pipeline cũ. Tab **Sprite 2.5D** hiện dùng atlas HD mới, không đọc các atlas nhỏ đó.

## Tệp và công cụ

- `src/sprite-atlas.js` chuẩn bị, chia trang, giải mã và quản lý cache.
- `output/sprites-hd/index.json` chứa metadata các atlas HD dựng sẵn. PNG cùng thư mục.
- `tools/render-hd.mjs` xuất atlas HD. Mặc định dựng sẵn đứng/đi của Minh và Hà ở S/SW, hai mức phân giải. Có thể xuất một clip bất kỳ hoặc toàn bộ ma trận bằng tham số.
- `tools/verify-sprite-hd.mjs` kiểm tra độ phân giải nguồn, số khung phát thực tế, qua ranh giới trang, hủy khi đổi nhân vật/động tác nhanh, số trang giải mã và việc renderer 3D ngừng vẽ.

Ví dụ

```powershell
node tools/render-hd.mjs --character=minh --action=walk --direction=SW --scale=4
node tools/verify-sprite-hd.mjs
```

Ảnh và báo cáo hiệu năng ở `output/review/sprite-hd-*`. Các số thời gian trong báo cáo là kết quả trên máy cục bộ dùng để thử demo, không đại diện cho mọi cấu hình thiết bị.

Demo và toàn bộ thay đổi vẫn chờ duyệt ở local, chưa thay bộ asset của game chính và chưa đẩy Git.
