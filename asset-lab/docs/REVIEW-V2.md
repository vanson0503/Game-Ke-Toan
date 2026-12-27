# Bản sửa nhân vật và tương tác · v2

Demo cục bộ ở <http://localhost:3001>. Xem gần nhân vật ở thẻ **Nhân vật**. Xem các cặp người/đồ vật ở **Ghế & sân chơi**. Có thể vào thẳng [xích đu](http://localhost:3001/?mode=interaction&furniture=swings) hoặc [bập bênh](http://localhost:3001/?mode=interaction&furniture=seesaw).

## Hình dáng nhân vật

- Đầu và má có đường cong mềm, mắt có mống mắt, phản quang và chớp mắt. Vẫy chào và ăn mừng có mắt cười và miệng cười riêng.
- Tóc được tạo bằng các lọn cong, có khối phía sau và kiểu búi, buộc, bob, dài, xoăn hoặc vuốt khác nhau.
- Áo có thân cong, cổ áo, nẹp, cúc, nếp và thẻ nhân viên. Giày có mũi và đế bo tròn.
- Bàn tay có lòng bàn tay, ngón cái và bốn ngón. Khi cầm vật, các ngón co lại; khi vẫy tay, các ngón mở ra.
- Tay/chân dùng SkinnedMesh với skeleton và các khớp biến dạng. Bề mặt quần và da uốn qua khớp, thay cho các khối chi rời của v1.

## Tương tác đã có

| Đồ vật | Chỗ ngồi | Động tác |
|---|---:|---|
| Ghế xoay văn phòng | 1 | Tay tựa ghế, cả người và ghế xoay nhẹ |
| Ghế gỗ/ghế ăn | 1 | Ngồi thẳng, tay trên đùi |
| Ghế đẩu pantry | 1 | Không tựa lưng, chân kê thanh ngang |
| Ghế công viên | 3 | Ngồi thư giãn, một tay chống cạnh ghế |
| Sofa | 2 | Tựa lưng, kê tay lên thành, hai chân ở phía trước đệm |
| Bàn dã ngoại | 4 | Ngồi trên băng ghế, quay mặt vào bàn |
| Ghế phòng giam | 1 | Ngồi đúng mặt ghế, dùng độ cao kê chân riêng |
| Xích đu | 2 | Tay nắm dây, chân co/duỗi, người đi cùng ghế theo con lắc |
| Bập bênh | 2 | Hai người đối diện, tay bám tay cầm, hai đầu lên xuống ngược nhau |

Nút **Ngồi/Chơi**, **Đổi chỗ**, **Rời chỗ** dùng cùng controller. Chỗ đang có người sẽ không được cấp cho người khác. Khi đi khám phá bối cảnh, nhấp vào ghế để đi đến rồi ngồi, hoặc đến gần và nhấn E. Bắt đầu đi bộ khi đang ngồi sẽ rời chỗ trước.

Các NPC trong công viên dùng chính cơ chế này. Có một đồng nghiệp chơi xích đu và hai đồng nghiệp chơi bập bênh. Các đồng nghiệp ngồi làm việc và ăn ở pantry cũng gắn vào đúng mặt ghế.

## Đầu ra

- 22 clip trên mỗi nhân vật, gồm 14 clip cơ bản và các clip ngồi/chơi riêng.
- 264 sprite sheet nhân vật, mỗi sheet có 8 khung × 8 hướng. Khung v2 là 96 × 144 px, điểm neo chân (48, 124), thêm khoảng trống cho tóc và động tác giơ tay.
- 9 mẫu GLB tương tác chứa người, đồ vật, skeleton và một clip đồng bộ. Nút tải trong demo xuất theo nhân vật đang chọn. Các mẫu đóng gói sẵn dùng Minh, bập bênh có thêm Hà.
- 9 sprite sheet tương tác ghép người/đồ vật, 16 khung × 8 hướng, cỡ khung 256 × 256 px.
- Cấu hình ghế, điểm ngồi, chiều quay, độ cao, thời lượng và điểm ra nằm ở `config/interactions.json`.

## Kiểm tra

`tools/verify-interactions.mjs` kiểm tra chín loại đồ vật tại nhiều thời điểm, điểm tiếp xúc hông/ghế, tay nắm dây/tay cầm, đổi chỗ, rời/ngồi lại, NPC công viên và nạp lại GLB để phát hoạt ảnh. `tools/audit_pngs.py` kiểm tra alpha, kích thước atlas, chuyển động và cắt mép. Báo cáo/ảnh ở `output/review`.

Thư mục vẫn ở local để duyệt trước. Chưa thay asset trong game chính và chưa đẩy Git.
