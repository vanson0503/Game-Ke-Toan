# Kế toán chill · Jade & Honey

Bộ asset nguyên bản, phiên bản demo 0.3.0, để duyệt trước khi tích hợp vào game chính. Toàn bộ nguồn và đầu ra nằm riêng trong `asset-lab`. Demo chạy ở <http://localhost:3001>, độc lập với game online ở cổng 3000.

Bản hiện tại đã khôi phục tóc V1 theo lựa chọn của người dùng, giữ khuôn mặt đã chỉnh và phát sprite HD ở mục tiêu 24 FPS. Xem `docs/SPRITE-HD.md` để biết định dạng atlas mới và cách kiểm tra.

## Xem demo

```powershell
cd asset-lab
npm ci
npm start
```

- **Khám phá bối cảnh** có văn phòng, pantry, sân văn phòng, công viên và nhà tù KPI. WASD đi theo trục bản đồ, nhấp nền đất để tìm đường, E để ngồi hoặc đứng dậy.
- **Nhân vật & hành động** xem gần 12 nhân vật, chọn 22 hành động, xoay 8 hướng, tạm dừng và đổi tốc độ. Các tư thế ngồi có ghế, tư thế gõ máy có bàn và máy tính trong bản dựng 3D.
- **Ghế & sân chơi** chọn trong 9 loại ghế/đồ chơi, đổi chỗ và rời chỗ. Xích đu có chuyển động người/ghế/dây cùng nhịp, bập bênh có hai người đối diện. Chi tiết bản v2 xem `docs/REVIEW-V2.md`.
- **Sprite 2.5D** phát ảnh HD 24 FPS theo từng hướng, dùng bộ nhớ đệm và chuẩn bị trang kế tiếp. Ảnh nguồn được chọn theo mật độ pixel màn hình; bản dựng sẵn có khung 384 × 576 và 480 × 720 px.
- **Thư viện đồ vật** có 79 món chia theo nhóm, xem mô hình từ nhiều phía và tải GLB.
- **Bản mẫu hình ảnh** là concept bằng imagegen. Mô hình trong demo là bản dựng có thể chỉnh sửa, không phải ảnh concept được cắt thành sprite.

## Nội dung đã tạo

- 12 nhân vật với tóc, trang phục, màu da, kính và vai trò khác nhau.
- 22 clip cho từng nhân vật gồm đứng nghỉ, đi bộ, chạy, ngồi, gõ máy, ăn trưa, uống cà phê, vẫy chào, ăn mừng, suy nghĩ, quét rác, mang hồ sơ, nghe điện thoại, ngủ gật, ngồi riêng trên ghế xoay/ghế ăn/ghế đẩu/ghế công viên/sofa/bàn dã ngoại, chơi xích đu và bập bênh.
- 79 đồ vật và mô-đun nguyên bản gồm sàn/tường/cửa, nội thất văn phòng, pantry, sân vườn, 6 đồ chơi công viên, trang trí Tết và nhà tù.
- 5 bối cảnh minh họa với bố cục, vị trí ngồi và vùng va chạm riêng.
- 105 file GLB gồm 12 nhân vật có hoạt ảnh, 79 đồ vật, 5 cảnh tĩnh và 9 mẫu tương tác đồng bộ.
- 264 sprite sheet nhân vật, 79 sprite sheet đồ vật, 12 ảnh đại diện và 79 ảnh thư viện.

## Cấu trúc

```text
asset-lab/
  config/                 Bảng màu, tỷ lệ, nhân vật, hành động, khu vực
  src/
    shapes.js             Hình học, vật liệu, bảng chữ và bóng chân
    characters.js         Nhân vật và hệ khớp độc lập
    animations.js         Tư thế, giải tay chạm đạo cụ, xuất keyframe
    props.js              79 đồ vật và danh mục
    scenes.js             Bố cục, điểm ngồi, vùng va chạm, gộp mesh
    rendering.js          Camera trực giao, ánh sáng và tìm đường
  app.js                  Công cụ xem, điều khiển và xuất asset
  output/
    manifest.json         Ánh xạ toàn bộ đầu ra
    models/               GLB nhân vật, đồ vật và bối cảnh
    sprites/              Sprite sheet PNG trong suốt
    portraits/            Ảnh nhân vật
    thumbnails/           Ảnh đồ vật
    layouts/              Vị trí đồ vật, điểm ngồi và va chạm
    previews/             Ảnh demo
    review/               Ảnh và báo cáo kiểm tra
  docs/                   Định hướng, nghiên cứu, prompt và concept
  licenses/               Giấy phép thư viện Three.js
  tools/                  Xuất bộ asset và kiểm tra
```

## Chỉnh sửa và tái tạo

Sửa nhân vật ở `config/characters.json`, thời lượng và nhãn ở `config/actions.json`, bảng màu và tỷ lệ ở `config/palette.json`, tham số cảnh ở `config/scenes.json`. Định nghĩa hình học và bố cục nằm trong `src`. Không cần tải thêm model hay texture để chạy demo.

Mở server demo trước, sau đó ở cửa sổ terminal khác chạy

```powershell
npm run render
npm run verify
```

Kiểm tra mobile bằng PowerShell

```powershell
$env:ASSET_VIEWPORT='390x844'
npm run verify
```

## Giới hạn của bản duyệt

Đây là một thư viện asset và sân thử chuyển động. Chưa thay bộ Meru/Cozy trong game chính. NPC trong demo đang trình diễn hoạt ảnh tại các điểm sinh hoạt; chưa mang toàn bộ nghiệp vụ, chat và hình phạt từ server game sang công cụ này.

Nhân vật v2 có skeleton và SkinnedMesh liên tục cho tay, chân; đầu, ngón tay, tóc và trang phục có các khớp riêng. Các khớp biến dạng kéo theo bề mặt để tránh đứt đoạn ở khuỷu và đầu gối. Chuyển động được tạo riêng, không dùng clip Mixamo hoặc nguồn chuyển động bên thứ ba. Các sprite được render từ chính mô hình và cùng điểm neo, không dùng biến dạng một ảnh tĩnh để giả hoạt ảnh.

Ảnh concept có nhiều chi tiết minh họa hơn mô hình nhẹ trong demo. Cần duyệt phong cách, tỷ lệ, động tác và mức chi tiết trước khi thay asset sản xuất. Khi tích hợp sẽ ánh xạ từng đồ vật theo footprint, kiểm tra che khuất, điểm ngồi và hiệu năng trên map thật.

Nguồn nghiên cứu, nguồn gốc hình ảnh và thư viện xem tại `docs/ART-DIRECTION.md` và `docs/SOURCES.md`.


