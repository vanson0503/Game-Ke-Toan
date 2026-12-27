# Kế toán chill · Jade & Honey

Bộ asset nguyên bản của Kế toán chill. Studio xem mô hình chạy ở <http://localhost:3001>; game và trình chỉnh bản đồ chạy ở cổng 3000.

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
- **Thư viện đồ vật** có 504 mẫu. Ngoài 300 biến thể hoàn thiện thuộc 30 nhóm, có 60 đồ vật đặc sắc với 60 kiểu dáng riêng. Lọc **Đồ đặc sắc** hoặc **Tông hồng** để xem riêng, tìm theo tên, xoay mô hình và tải GLB.
- **Bản mẫu hình ảnh** là concept bằng imagegen. Mô hình trong demo là bản dựng có thể chỉnh sửa, không phải ảnh concept được cắt thành sprite.

## Nội dung đã tạo

- 12 nhân vật với tóc, trang phục, màu da, kính và vai trò khác nhau.
- 22 clip cho từng nhân vật gồm đứng nghỉ, đi bộ, chạy, ngồi, gõ máy, ăn trưa, uống cà phê, vẫy chào, ăn mừng, suy nghĩ, quét rác, mang hồ sơ, nghe điện thoại, ngủ gật, ngồi riêng trên ghế xoay/ghế ăn/ghế đẩu/ghế công viên/sofa/bàn dã ngoại, chơi xích đu và bập bênh.
- 300 mẫu mới gồm 150 mẫu thường và 150 mẫu hồng cho văn phòng, pantry, sân vườn, sân chơi và Tết. Đây là vật thể 3D có thể đặt trong trình chỉnh bản đồ; chưa đặt sẵn vào map.
- 60 đồ vật khác nhau về hình dáng và công dụng, gồm két lương, kệ thư, xe trà sữa, nhà kính, cầu hồ koi, ống chui, đầu lân, gian thư pháp và nhiều món khác. Có 11 đồ vật thiết kế hồng riêng trong nhóm này.
- 504 mẫu trong thư viện chỉnh map, tính cả đồ vật trước đây và đồ hiện có trên bản đồ.
- 5 bối cảnh minh họa với bố cục, vị trí ngồi và vùng va chạm riêng.
- Gói xuất cũ có 105 file GLB gồm nhân vật, đồ vật, cảnh tĩnh và mẫu tương tác đồng bộ. Các mẫu mới có thể xuất GLB trực tiếp từ studio.
- 360 ảnh xem trước mới trong `collection-previews/`, đồng bộ sang `../assets/chill/previews/` để dùng trong game và trình chỉnh map.

## Cấu trúc

```text
asset-lab/
  config/                 Bảng màu, tỷ lệ, nhân vật, hành động, khu vực
  src/
    shapes.js             Hình học, vật liệu, bảng chữ và bóng chân
    characters.js         Nhân vật và hệ khớp độc lập
    animations.js         Tư thế, giải tay chạm đạo cụ, xuất keyframe
    props.js              Điểm vào chung cho toàn bộ đồ vật
    expansion-data.js     Danh mục 30 nhóm và 10 kiểu hoàn thiện
    expansion.js          Hình học 3D cho 300 mẫu mới
    feature-data.js       Danh mục 60 đồ vật với kiểu dáng riêng
    feature.js            Hình học 3D của từng đồ vật đặc sắc
    scenes.js             Bố cục, điểm ngồi, vùng va chạm, gộp mesh
    rendering.js          Camera trực giao, ánh sáng và tìm đường
  app.js                  Công cụ xem, điều khiển và xuất asset
  collection-previews/    Ảnh xem trước cho các bộ sưu tập mở rộng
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

Sửa 30 nhóm đồ vật hoặc 10 kiểu hoàn thiện trong `src/expansion-data.js`; chỉnh hình học trong `src/expansion.js`. Sau đó đồng bộ danh mục và xuất ảnh xem trước

```powershell
node tools/sync-expansion.mjs
node tools/render-collection.mjs --expansion
node tools/sync-feature.mjs
node tools/render-collection.mjs --feature
```

Từ thư mục gốc dự án, chạy `node tools/run_python.mjs tools/publish_chill_assets.py` rồi `npm run build` để cập nhật bản game.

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

Studio là nơi xem, xoay và xuất đồ vật. Các mẫu mới hiện có trong thư viện chỉnh bản đồ nhưng chưa được đặt sẵn vào các phòng hoặc công viên. NPC trong studio chỉ trình diễn hoạt ảnh; nghiệp vụ, chat và hình phạt nằm trong game chính.

Nhân vật v2 có skeleton và SkinnedMesh liên tục cho tay, chân; đầu, ngón tay, tóc và trang phục có các khớp riêng. Các khớp biến dạng kéo theo bề mặt để tránh đứt đoạn ở khuỷu và đầu gối. Chuyển động được tạo riêng, không dùng clip Mixamo hoặc nguồn chuyển động bên thứ ba. Các sprite được render từ chính mô hình và cùng điểm neo, không dùng biến dạng một ảnh tĩnh để giả hoạt ảnh.

Ảnh concept có nhiều chi tiết minh họa hơn mô hình nhẹ trong demo. Mỗi mẫu mới có footprint và chiều cao riêng để đặt trong bản đồ. Các mẫu này là đồ trang trí; chưa có hoạt ảnh hoặc tương tác nhân vật riêng.

Nguồn nghiên cứu, nguồn gốc hình ảnh và thư viện xem tại `docs/ART-DIRECTION.md` và `docs/SOURCES.md`.


