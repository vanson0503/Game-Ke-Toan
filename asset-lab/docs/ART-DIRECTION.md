# Jade & Honey · Định hướng bộ asset riêng

## Mục tiêu

Một văn phòng Việt Nam dễ gần, có nhịp sinh hoạt và tình huống hài hước. Nhân vật trưởng thành được cách điệu, mềm mại, nhận ra được từ xa; đồ dùng có tỷ lệ nhất quán. Bộ asset bao phủ các khu hiện có, đồng thời giữ nguồn để tiếp tục mở rộng.

## Ngôn ngữ hình ảnh

- Màu chủ đạo xanh ngọc trầm, kem, gỗ mật ong, đất nung và xanh than.
- Hình khối bo cạnh, vật liệu mờ và ánh sáng ấm; hạn chế các chi tiết nhỏ khó đọc ở sprite.
- Nhân vật cao khoảng 1,9 m theo hệ đơn vị dựng, đầu lớn vừa phải, tóc và phụ kiện nhận diện rõ. Bàn cao 0,88 m, mặt ghế khoảng 0,44 m.
- Camera trực giao, góc phương vị 45°, góc cao 30°, cho trục sàn có tỷ lệ hình chiếu 2:1. Việc dùng camera trực giao giữ kích thước hình chiếu không đổi theo khoảng cách. Tham khảo [OrthographicCamera của Three.js](https://threejs.org/docs/pages/OrthographicCamera.html).

## Quyết định về hoạt ảnh

Dựng nhân vật bằng các khớp có quan hệ cha/con để giữ cùng ngoại hình ở mọi hành động và góc nhìn. Hai tay dùng lời giải hai đoạn để bám cốc, bát, đũa, điện thoại, hồ sơ, chổi và bàn phím. Tư thế ngồi hạ hông, gập gối và thay đổi độ dài hiển thị của ống quần để chân chạm sàn.

Xuất GLB chứa các clip được lấy mẫu từ chuyển động gốc. glTF có thể mang mesh, vật liệu và hoạt ảnh trong một asset; công cụ xuất dùng [GLTFExporter chính thức](https://threejs.org/docs/pages/GLTFExporter.html). Đồng thời render PNG 8 hướng, dùng được trong pipeline Canvas 2.5D hiện tại mà không buộc đổi engine game.

## Các khu vực

1. Văn phòng phân lễ tân, tiếp khách, làm việc, họp và hồ sơ. Mặt trước mở để quan sát, các vách kính giữ tầm nhìn.
2. Pantry có tủ bếp, bồn rửa, máy cà phê, tủ lạnh, bàn ăn và sofa. Đồng nghiệp ngồi ăn hoặc đứng uống.
3. Sân văn phòng có cổng, đài phun nước, ghế, xe đạp, cây và người làm công ích.
4. Công viên có đường đi trung tâm, xích đu, cầu trượt, bãi cát, leo núi, bập bênh, mâm xoay, hồ sen và giàn dã ngoại. Có mai, đào, quất và đèn lồng riêng.
5. Nhà tù KPI có giường tầng, song sắt, cửa, vệ sinh, đồng hồ, ghế và dụng cụ quét rác. Phong cách hài hước, không có chi tiết bạo lực.

## Cần duyệt trước khi tích hợp

Người dùng xem demo và quyết định về nét nhân vật, bảng màu, mức độ chibi, độ chi tiết của phòng và nhịp hoạt ảnh. Sau đó mới đưa bộ được chọn vào renderer, vị trí nội thất và hành vi NPC của game chính. Bản này không tự động commit hay push.
