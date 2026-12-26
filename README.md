# Kế toán chill · Online

## Chơi nhiều người trên mạng LAN

Chế độ nhiều người dùng máy chủ Node.js và tài khoản người chơi. Người chơi thấy nhau trên bản đồ, trò chuyện và xem bảng xếp hạng XP. Trang tài khoản có đăng ký, đăng nhập và phân quyền quản trị.

Tiến trình được gắn với tài khoản đăng nhập. Khi đăng nhập trên thiết bị khác, game tải bản lưu từ máy chủ. Các bản lưu khách cũ vẫn nằm trong dữ liệu máy chủ và có thể xuất rồi nhập qua Cài đặt.

Trên máy chủ, cài Node.js 24 trở lên và Python, sau đó chạy từ thư mục `office-25d`.

Hướng dẫn chạy trên Linux và đưa game lên web nằm trong [DEPLOY.md](DEPLOY.md).

```powershell
npm install
npm run start:multiplayer
```

Mở địa chỉ `http://localhost:3000` trên máy chủ. Người chơi cùng mạng mở địa chỉ LAN được in trong cửa sổ máy chủ. Có thể đặt biến môi trường `PORT` để đổi cổng. Dừng máy chủ bằng Ctrl+C. Trên Windows cũng có thể chạy `start-multiplayer.ps1`.

### Quản lý người chơi trên máy chủ

- Đăng ký hoặc đăng nhập tại `http://localhost:3000/auth`. Tài khoản có vai trò `user` được chuyển về game. Tài khoản có vai trò `admin` được chuyển tới `http://localhost:3000/admin`.
- Tạo tài khoản quản trị đầu tiên bằng PowerShell tại thư mục dự án. Chọn tên và mật khẩu riêng, sau đó chạy các lệnh sau.

```powershell
$env:ADMIN_USERNAME = 'admin'
$env:ADMIN_PASSWORD = Read-Host 'Mật khẩu quản trị' -MaskInput
npm run create-admin
Remove-Item Env:ADMIN_PASSWORD
```

- Tài khoản được lưu trong `server-data/accounts.sqlite`. Phiên đăng nhập hết hạn sau 8 giờ và cần đăng nhập lại khi khởi động lại máy chủ.
- Tiến trình được gắn theo tài khoản. Admin có thể sửa tên nhân vật và XP trực tiếp trên trang `/admin`, kể cả khi người chơi đang trực tuyến.
- Trong mục **Tài khoản người chơi** trên trang quản trị, admin có thể cấp lại mật khẩu và khóa hoặc mở khóa tài khoản, kể cả tài khoản chưa tạo nhân vật. Khi khóa hoặc cấp lại mật khẩu, các phiên đang đăng nhập của tài khoản đó bị kết thúc. Trạng thái khóa được lưu trên máy chủ.
- Khi cấp lại mật khẩu, admin tự đặt mật khẩu mới và chuyển cho người chơi qua kênh riêng. Mật khẩu cũ không thể xem lại trong trang quản trị.
- Đường dẫn `/admin` yêu cầu phiên đăng nhập có vai trò `admin`. Truy cập trực tiếp khi chưa đăng nhập sẽ chuyển tới trang tài khoản.
- Mở `server-data/admin-live.html` bằng trình duyệt trên máy chủ để xem số người đang chơi, danh sách và nhật ký vào/rời phòng, chat, thay đổi XP, kết quả nghiệp vụ. Báo cáo tự tải lại mỗi 10 giây từ lần lưu gần nhất. Có thể lọc theo tên, trạng thái và loại hoạt động, xem chi tiết hoặc xuất nhật ký và bản lưu từng lượt.
- Mở `admin.html` để chỉnh sửa bản dữ liệu. Dừng máy chủ, chọn `server-data/game.json`, sửa tên hoặc XP, xuất `game.json` rồi thay file dữ liệu cũ. Sao lưu file cũ trước khi thay.
- Nhật ký lưu tối đa 1.000 hoạt động gần nhất. Khi máy chủ dừng bình thường, báo cáo ghi số người đang chơi bằng 0.
- Sau khi cập nhật mã nguồn, khởi động lại máy chủ để dùng phiên bản báo cáo và nhật ký mới.

Dữ liệu lượt chơi gắn với mã tài khoản và 100 tin nhắn gần nhất nằm trong `server-data/game.json`. Dùng `npm run records` để xem danh sách hoặc `npm run records -- --json` để xuất toàn bộ dữ liệu ra màn hình. Dùng `npm run records -- --export ID` để xuất tiến trình một lượt chơi thành JSON có thể nhập qua Cài đặt trong game. Tiến trình trên trình duyệt cũng được lưu cục bộ.

`multiplayer.html` được tạo cho máy chủ bằng `npm run build`. Hãy truy cập game qua địa chỉ máy chủ.

Game văn phòng 2.5D dành cho nhiều người chơi, kết hợp giải trí và học kế toán.

## Chơi

- Khi mở lần đầu, chọn một trong 12 ngoại hình. Tên nhân vật lấy từ tên hiển thị lúc đăng ký. Có thể đổi ngoại hình trong Cài đặt.
- WASD hoặc phím mũi tên đi theo trục ô bản đồ. W/S đi theo trục Y, A/D đi theo trục X. Trên màn hình, mỗi trục hiện theo đường chéo của sàn 2.5D. Nhấp vào sàn để tự đi đến điểm đã chọn. Có thể tắt trên thanh camera.
- Trên điện thoại, chạm vào sàn để di chuyển và dùng nút **Chat & thông tin** để mở bảng chat. Vuốt ngang thanh công cụ hoặc chỉ số để xem các mục còn lại.
- Khi đang tự đi từ bản đồ, nhấn **Dừng tự đi** hoặc một phím di chuyển để hủy đường đi.
- Mở Bản đồ bằng M hoặc nhấp sơ đồ tầng. Chọn khu vực để tự đi đến phòng.
- Đến gần đồng nghiệp hoặc bàn làm việc rồi nhấn E để nhận hoạt động.
- Q mở nhiệm vụ. Cửa hàng đổi Xu KPI lấy trang bị.
- Esc mở hoặc đóng chế độ bảng tính.
- Sổ học lưu giải thích của các lượt chơi. Cài đặt cho phép đổi nhân vật, bật đếm giờ, xem huy hiệu và xuất hoặc nhập bản lưu JSON.
- Mở **Luyện tập** để chọn loại câu và độ khó trong ngân hàng 1.000 câu. Game lưu các câu đã trả lời và hạn chế lặp cho đến khi hết nhóm đã chọn.
- Sai nhẹ có thể bị cảnh cáo. Sai vừa dẫn đến bài ôn công ích. Sai nặng có thể vào nhà tù KPI trong 5 phút. Nhiều lỗi liên tiếp làm tăng mức án.

## Nội dung

### Mặt bằng văn phòng

- Có thể chạy `python tools/capture_office_audit.py` để chụp các phòng, hành lang và sân bằng Chrome và Pillow. Ảnh kiểm tra được tạo trong `docs/office-audit`.
- Sau đợt kiểm tra, sân có lối đi chính và phụ, các cụm cây, ghế, đèn thấp, thùng rác và giá xe đạp. Mặt tiền có hai cửa kính trượt với mái che.
- Bàn làm việc và ghế được bố trí theo hướng sử dụng. Pantry có máy pha cà phê, tủ lạnh và bàn cờ riêng.

- Văn phòng mở rộng từ 44 × 32 lên 44 × 60 ô. Hai cánh phòng nối bằng hành lang trung tâm rộng 8 ô và các hành lang ngang rộng 3 ô.
- Lễ tân và phòng họp ở gần sân, các phòng kế toán nằm ở giữa. Kho, cửa hàng, phòng giám đốc và pantry nằm sâu hơn trong văn phòng.
- Cửa các phòng mở về hành lang. Bàn ghế ở các phòng phía trong được xoay về cửa. Hành lang trung tâm thông thoáng, ghế chờ đặt trong phòng lễ tân và nhân sự.
- Chỉnh vị trí phòng và nội thất trong `tools/create_office_layout.py`, sau đó chạy `python tools/create_office_layout.py`, `python tools/create_exterior_layout.py` và `npm run build` để cập nhật HTML.

### Khuôn viên và nhà tù KPI

- Công viên mở rộng có sân vui chơi và vườn dã ngoại. Đến gần cầu trượt, xích đu, bãi cát, mô hình leo núi, bập bênh hoặc mâm xoay rồi nhấn **E** để chơi. Có thể chọn từng đồ chơi trong **Bản đồ** để tự đi đến đó.
- Vườn dã ngoại có bàn và mái nghỉ cạnh sân vui chơi.
- Mỗi điểm trong công viên mở một trò chơi riêng. Cầu trượt đổi làn né vật cản và gom sao, xích đu nhớ chuỗi hướng, bãi cát xây lâu đài theo mẫu, khu leo núi tìm đường qua các mấu bám, bập bênh cân bằng khối lượng và khoảng cách, mâm xoay dừng kim trong vùng xanh. Đường trượt, chuỗi hướng, mẫu lâu đài và đường leo thay đổi giữa các lượt chơi. Mỗi ngày hoàn thành trò chơi được hồi tối đa 5 năng lượng, dùng chung cho cả sáu trò. Tham số và mẫu nằm trong `config/playground-games.json`.
- Cầu trượt, xích đu và bập bênh dùng model CC0 của tevy, được dựng thành sprite 2.5D nhúng trong HTML. Nguồn [cầu trượt](https://tevy.dev/models/playground-slide-tower), [xích đu](https://tevy.dev/models/playground-two-seat-swing) và [bập bênh](https://tevy.dev/models/playground-seesaw). Model và nguồn tải được lưu tại `assets/playground`.
- Bãi cát, mâm xoay, khung leo, bàn dã ngoại và mái nghỉ được tạo riêng. Ánh xạ sprite ở `config/playground-assets.json`. Muốn dựng lại sprite, cài Pillow, NumPy, trimesh, chạy `npm install --prefix tools/playground-build` rồi chạy `python tools/render_playground.py`.
- Công viên có hàng rào, hai lối vào, đường đi vòng, ghế nghỉ và đài phun nước. Các đoạn hàng rào gần nhân vật tự mờ để giữ tầm nhìn.
- Trang trí Tết gồm cổng chúc mừng năm mới, mai vàng, đào hồng, quất, đèn lồng và bàn bánh chưng. Có thể tắt tại **Cài đặt → Trang trí Tết tại công viên**.
- Bộ pixel art Tết và cảnh quan được vẽ riêng cho game bằng `tools/create_tet_assets.py`. Ảnh nằm trong `assets/tet`, ánh xạ nằm trong `config/tet-assets.json`. Bố cục được tạo bằng `tools/create_exterior_layout.py`.
- Tham khảo hình ảnh ngày Tết từ [Vietnam Tourism](https://www.vietnamtourism.org.vn/attractions/culture/vietnamese-arts/vietnamese-tet39%3Bs-flowers.html) và [VOV](https://english.vov.vn/en/culture/inside-vietnams-lunar-new-year-celebrations-post1151254.vov). Các sprite trong game là hình tự vẽ.
- Sân văn phòng và công viên nối với hành lang. Mở Bản đồ để tự đi đến khu vực hoặc dùng WASD để di chuyển.
- Đồng nghiệp có thể ra sân và công viên trong giờ nghỉ. Các điểm nghỉ nằm trong `config/leisure.json`.
- Án mức 3 chuyển nhân vật đến nhà tù riêng trong 5 phút. Những người chơi đang ở tù có thể nhìn thấy nhau và trò chuyện. Đồng hồ dùng thời gian thực và tiếp tục tính khi đóng game. Hết giờ, nhân vật trở lại vị trí trước khi bị chuyển đi.
- Thời lượng và bố cục nằm trong `config/exterior.json`. Sprite ngoài trời nằm trong `assets/outdoors`, với ánh xạ ở `config/outdoor-assets.json`.
- Sân vườn và đường phố dùng [Town Environments của PtDesigns](https://ptdesigns.itch.io/town-environments-pixel-art-tiles) theo CC0. Cây dùng [Isometric Forest của KipperFalcon](https://kipperfalcon.itch.io/2d-isometric-forest-pixel-art) theo điều khoản đi kèm. Giấy phép và hướng dẫn được lưu trong thư mục asset.

### Bản đồ Cozy Iso Office

- Sàn, tường, thảm và nội thất văn phòng sử dụng bản miễn phí [Cozy Iso Office](https://cansll.itch.io/cozy-iso-office-free) của Ternkiln Studio. Bản này có 21 đồ vật và 46 sprite. Bản đầy đủ 98 đồ vật được bán riêng.
- Cửa tự mở khi người chơi hoặc đồng nghiệp đến gần và tự đóng khi họ đi xa.
- Game giữ các đạo cụ riêng cho kho, cửa hàng và pantry. Một số bàn lớn được ghép từ nhiều sprite bàn.
- Chỉnh ánh xạ nội thất tại `config/cozy-style.json`. Dữ liệu kích thước và điểm đặt nằm ở `assets/cozy-iso-office/pack.json`.
- Điều khoản sử dụng nằm trong `assets/cozy-iso-office/LICENSE.txt`. Khi phát hành, hãy đóng gói sprite trong game và không phân phối chúng như một bộ asset độc lập.

- Nhân vật dùng Office Characters Basic của Meru Stack, gồm 12 mẫu, 8 hướng và các clip đứng, đi, vẫy, uống. Nguồn [Office Characters](https://merustack.itch.io/office-characters). Giấy phép đi kèm tại `assets/office-characters/MERU-LICENSE.txt`. Tệp giấy phép trong bản tải ghi là bản dự thảo, hãy kiểm tra lại trước khi phát hành.
- Ánh xạ nhân vật và frame nằm ở `config/office-sprites.json`. Các sprite PNG được nhúng vào HTML khi đóng gói cho máy chủ.
- Có thể nhập lại bản Basic bằng `python tools/import_meru_sprites.py <đường-dẫn-zip>` với Pillow đã cài. Sau đó chạy `npm run build`.

- Ngân hàng mới gồm 500 câu lý thuyết và bài tính, 500 câu tình huống. Một phần được tạo theo mẫu với dữ kiện và yêu cầu khác nhau. Xem [bản đọc đầy đủ](data/quiz/bo-1000-cau-hoi.md), [JSON](data/quiz/questions.json) và [nguồn tham khảo](data/quiz/sources.json).
- Nguồn IFRS và IESBA được dùng cho câu hỏi khái niệm. Các bài tính nêu giả định riêng. Quy định kế toán và thuế tại Việt Nam cần được đối chiếu theo văn bản áp dụng.

- 12 phòng văn phòng, sân ngoài trời, công viên và nhà tù tách riêng trên bản đồ 97 × 32 ô.
- 16 hóa đơn, 25 bài định khoản và 26 tình huống văn phòng từ dữ liệu cũ và nội dung bổ sung.
- XP, cấp bậc, 3 nhiệm vụ, 10 huy hiệu, 4 trang bị, chỉ số công ty và năng lượng.
- 3 mức án KPI, 8 câu ôn tập, sự kiện bất ngờ sau một số lượt chơi.
- Đồng nghiệp có lịch ghé pantry uống cà phê, chơi cờ, đọc sách hoặc trò chuyện rồi trở về bàn. Điều chỉnh tại `config/leisure.json`.
- Tương tác bàn giải trí trong pantry để chọn cờ ba ô, lật thẻ tìm đôi, xếp số, oẳn tù tì hoặc nhớ chuỗi. Hoàn thành một ván hồi tối đa 5 năng lượng mỗi ngày, dùng chung cho mọi trò.

Lịch mô phỏng dùng chung cho hồ sơ và văn phòng. Mỗi 3 nghiệp vụ chuyển sang một ngày làm việc mới, 20 ngày làm việc chuyển sang tháng mới và 12 tháng chuyển sang năm mới. Ca sáng và chiều thay đổi theo tiến độ trong ngày. Có thể chỉnh số nghiệp vụ và ngày làm việc tại `config/game.json`.

Các chỉ tiêu và hình phạt là cơ chế hư cấu. Dữ liệu hóa đơn cũ có thể sử dụng giả định lịch sử. Khi áp dụng nghiệp vụ thực tế, cần đối chiếu tài liệu và quy định hiện hành.

## Cấu trúc nguồn

```text
office-25d/
  multiplayer.html       Giao diện game được máy chủ phục vụ
  admin.html             Công cụ quản lý dữ liệu cục bộ
  config/                Cấu hình bản đồ, nhân vật và nội dung
  assets/                Hình ảnh và giấy phép
  data/                  Ngân hàng nghiệp vụ và câu hỏi
  src/                   Mã game, giao diện và ứng dụng nhiều người
    game-main.js         Điều khiển và giao diện game
    game.template.html   Mẫu HTML
    game.css             Giao diện game
    multiplayer-client.js Kết nối nhiều người chơi
  server/                Máy chủ và công cụ quản lý dữ liệu
  server-data/           Dữ liệu được tạo khi chạy
  tools/                 Công cụ dựng game và kiểm tra
  tests/                 Kiểm thử
  GOAL.md                Mục tiêu dự án
```

## Chỉnh sửa và đóng gói

Từ thư mục `office-25d`, sửa mã hoặc JSON rồi chạy

```powershell
npm run build
npm test
npm start
```

Để tạo lại ngân hàng câu hỏi, chạy `python tools/build_quiz.py` trước khi build. Các công cụ tạo bố cục và asset có thể ghi đè dữ liệu mẫu. Chỉ chạy khi muốn tái tạo các dữ liệu đó.

Bản gốc ở thư mục cha được giữ nguyên.
