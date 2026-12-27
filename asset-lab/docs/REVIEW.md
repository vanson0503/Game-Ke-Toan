# Bản bàn giao demo v1

Trạng thái: chạy cục bộ, chờ duyệt hình ảnh trước khi tích hợp. Không có thay đổi vào game chính, tài khoản hay cơ sở dữ liệu. Chưa commit/push thư mục bộ asset.

## Đầu ra

| Hạng mục | Số lượng |
|---|---:|
| Nhân vật gốc | 12 |
| Clip mỗi nhân vật | 14 |
| Hướng mỗi clip PNG | 8 |
| Khung mỗi hướng | 8 |
| Tổng khung nhân vật | 10.752 |
| Đồ vật / mô-đun | 79 |
| Bối cảnh | 5 |
| GLB | 96 |
| Sprite sheet nhân vật | 168 |
| Sprite sheet đồ vật | 79 |

## Đã kiểm tra

- Chuyển giữa 5 bối cảnh, chọn 12 nhân vật, 14 hành động và 8 hướng.
- Tư thế các clip khác nhau và thay đổi theo thời gian.
- WASD theo trục map, dừng khi thả phím, nhấp/chạm nền đất để đi.
- Phát hoạt ảnh từ sprite PNG đã xuất.
- Nạp lại GLB bằng GLTFLoader và dùng AnimationMixer để kiểm tra chân chuyển động trong clip đi bộ, cốc xuất hiện trong clip uống.
- 96 GLB có header và kích thước hợp lệ; 12 GLB nhân vật có đủ 14 clip.
- PNG có alpha trong suốt, kích thước atlas đúng, mọi hướng có chuyển động. Không có khung nhân vật chạm mép gây cắt hình.
- Trình duyệt ở 1440 × 1000 và 390 × 844 không có lỗi JavaScript chưa xử lý hoặc tràn ngang.

Ảnh kiểm tra trong `output/review`. Báo cáo alpha và khung hình ở `output/review/texture-audit.json`.

## Khi xem

Ưu tiên nhận xét nét nhân vật, tỷ lệ đầu/thân, độ bo tròn đồ đạc, sắc độ màu, cảm giác đi/ngồi/ăn/uống, mức chi tiết của văn phòng và công viên. Ảnh concept là định hướng; bản dựng thật có thể xem gần và xoay trong demo.

Sau khi duyệt mới thực hiện ánh xạ bộ được chọn vào map game thật, cập nhật renderer và hành vi NPC, đo lại tải trang và hiệu năng, kiểm tra multiplayer rồi mới commit/push.
