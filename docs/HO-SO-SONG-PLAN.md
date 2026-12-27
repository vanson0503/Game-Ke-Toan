# Kế hoạch triển khai Hồ sơ sống

## Trạng thái bản demo local

Đã có 6 hồ sơ có thể chơi, gồm hóa đơn thất lạc, chi trùng, đổi tài khoản nhà cung cấp, tạm ứng công tác, chênh lệch nhập kho và hoàn tiền trùng. Người chơi tìm manh mối qua NPC hoặc đồ vật, xem gợi ý địa điểm, nhận phản hồi khi chọn sai và nhận thưởng khi kết luận đúng. Máy chủ lưu tiến độ chung và thưởng cho các tài khoản đã tham gia. Sự kiện chuyển sang hồ sơ tiếp theo sau khi hoàn thành hoặc sau 30 phút, đồng thời giữ manh mối của hồ sơ chưa xong để tiếp tục khi quay lại. Đã kiểm tra desktop, mobile và hai tài khoản cùng xử lý.

Phần nội dung quy mô lớn với 50 tình huống, 30 kiểu hành động, 10 loại sự kiện cùng bộ hoạt ảnh mới vẫn thuộc các giai đoạn mở rộng bên dưới.

## Mục tiêu

Người chơi khám phá một tình huống kế toán bằng cách gặp NPC, kiểm tra đồ vật, thu thập chứng cứ và đưa ra quyết định. NPC phản ứng với diễn biến và lịch sinh hoạt. Nhiều người chơi có thể cùng xử lý một hồ sơ. Phần giải thích sau khi hoàn thành chỉ rõ dữ kiện, quyết định và bài học.

## Điểm xuất phát trong dự án

- `src/game-main.js` đang chọn đối tượng gần nhất và mở hộp thoại. Đây là điểm nối cho menu tương tác mới.
- `src/challenges.js` đang xử lý nghiệp vụ hóa đơn, định khoản và tình huống. Dùng lại phần đánh giá và thưởng khi phù hợp.
- `src/office-meetings.js`, `src/leisure.js` và `config/npc-stories.json` đang điều khiển lịch họp, nghỉ và chuyện riêng. Sự kiện mới phải có mức ưu tiên rõ ràng để NPC không xuất hiện ở hai nơi cùng lúc.
- `server/game-server.js` lưu tiến độ tài khoản và phát sự kiện qua WebSocket. Hồ sơ chung cần được xử lý và lưu trên máy chủ, còn lựa chọn riêng lưu theo tài khoản.
- `src/chill-renderer.js` có hành động ngồi, uống, gõ máy, tưới hoa. Mở rộng bằng các hoạt ảnh và vị trí tương tác cần thiết sau khi luồng chơi đã ổn định.

## Quy tắc thiết kế

1. Mỗi tình huống có mã, địa điểm, NPC liên quan, chứng cứ, các bước, nhánh quyết định, điều kiện hoàn thành và bài học.
2. Mỗi hành động hiển thị mục đích và phản hồi cụ thể. Dữ kiện đã tìm được nằm trong một bảng hồ sơ nhỏ, không buộc người chơi nhớ lời thoại.
3. Bước dễ có gợi ý. Bước khó yêu cầu đối chiếu nhiều nguồn. Chọn sai thông thường dẫn đến bước sửa hoặc giải thích. Chỉ các quyết định gian lận nghiêm trọng đã được báo rõ mới dùng hình phạt hiện có.
4. Máy chủ kiểm tra điều kiện, thứ tự bước, quyền tham gia và phần thưởng. Trình duyệt chỉ đề xuất hành động và hiển thị kết quả.
5. Một sự kiện chung không được tự động thay đổi tiến độ riêng của tất cả người đang online. Người tham gia mới nhận kết quả và thưởng tương ứng đóng góp.
6. Tương tác bàn phím bằng E và chạm trên mobile phải cùng một luồng. Không chặn điều khiển di chuyển lâu hơn cần thiết.

## Giai đoạn 1 — Một hồ sơ hoàn chỉnh

Triển khai tình huống “Hóa đơn biến mất” từ lúc xuất hiện đến lúc kết thúc.

- Tạo `config/case-scenarios.json` với các bước có điều kiện, lời thoại, vị trí và giải thích.
- Tạo `src/case-manager.js` để tính trạng thái, mở khóa bước tiếp theo và trả về hành động hợp lệ.
- Tạo thông điệp WebSocket `case-action` và phản hồi `case-updated`. Máy chủ kiểm tra hành động, ghi tiến độ hồ sơ vào tài khoản và gửi trạng thái mới. Luồng lưu hồ sơ chung hiện có không được ghi đè các trường này.
- Thêm menu ngữ cảnh khi tương tác NPC, máy quét, tủ hồ sơ và máy tính.
- Thêm bảng hồ sơ thu gọn hiển thị mục tiêu, manh mối, người cần gặp và tiến độ.
- Gắn quyết định cuối với màn hình giải thích và hiệu ứng thưởng đang có.

**Hoàn thành khi** một người chơi có thể tìm manh mối theo nhiều thứ tự, đưa ra kết luận, xem lý do đúng sai, tải lại trang và tiếp tục đúng bước. Máy chủ từ chối hành động ở quá xa hoặc chưa mở khóa và giao diện giải thích lý do.

## Giai đoạn 2 — NPC phản ứng theo ngữ cảnh

- Tạo `config/npc-personalities.json` cho vai trò, cách nói, phản ứng và sở thích của từng NPC.
- Tạo `src/npc-reactions.js` để chọn lời thoại theo hồ sơ, công việc, họp, nghỉ và mức thân thiết.
- Mỗi NPC có một nhiệm vụ ưu tiên tại một thời điểm. Thứ tự ưu tiên đề xuất là sự kiện đang tham gia, họp, nghỉ, làm việc.
- Thêm hành động đến điểm tương tác, quay mặt đúng hướng, nói chuyện, kiểm tra máy và cầm chứng từ. Tận dụng hoạt ảnh đang có trước khi thêm hoạt ảnh mới.
- Mở một số đoạn chuyện riêng dựa trên mức thân thiết, đồng thời giữ tiến độ `npcStories` cũ.

**Hoàn thành khi** NPC đi và phản ứng đúng tình huống, không bị kẹt, không ngồi họp trong lúc đang đi xử lý hồ sơ và trở về lịch bình thường sau sự kiện.

## Giai đoạn 3 — Tiến độ và quan hệ theo tài khoản

- Hoàn thiện cấu trúc `caseProgress`, thêm `npcRelations` vào hồ sơ người chơi với giới hạn dữ liệu và phiên bản lưu.
- Máy chủ kiểm tra thao tác để tránh nhận thưởng nhiều lần, gửi lại thao tác cũ hoặc tăng điểm quan hệ tùy ý từ trình duyệt.
- Quan hệ tăng qua giúp đỡ, giữ lời hẹn, trò chuyện và kết quả nghiệp vụ. Có phản hồi cụ thể khi đạt một mốc.
- Bổ sung cách khôi phục dữ liệu cũ để tài khoản hiện tại tiếp tục chơi bình thường.

**Hoàn thành khi** đăng xuất, đăng nhập lại và chơi trên thiết bị khác vẫn giữ đúng manh mối, phần thưởng và mức quan hệ. Hai lần gửi cùng một hành động chỉ ghi nhận một lần.

## Giai đoạn 4 — Sự kiện chung và hợp tác nhiều người

- Tạo `config/office-events.json` và `server/office-events.js` cho lịch xuất hiện, thời hạn và trạng thái chung.
- Máy chủ chọn tình huống, phát thay đổi qua WebSocket, lưu sự kiện đang diễn ra và khôi phục sau khi khởi động lại.
- Mỗi hồ sơ có các vai trò tự nguyện như tìm chứng từ, đối chiếu sổ, liên hệ khách. Một người vẫn có thể hoàn thành với NPC hỗ trợ.
- Hiển thị người đang tham gia, phần việc đã xong và người vừa cập nhật. Xử lý trường hợp hai người hoàn thành cùng một bước bằng cập nhật nguyên tử.
- Khi NPC tham gia một sự kiện chung, mọi người thấy cùng địa điểm và trạng thái chính của NPC. Chuyển quyền điều khiển lịch sự kiện NPC sang máy chủ hoặc phát lịch cố định từ máy chủ để tránh mỗi trình duyệt hiển thị một kiểu.

**Hoàn thành khi** hai người chơi thấy cùng tiến độ gần như tức thì, làm việc song song không ghi đè, người vào muộn nhận đủ trạng thái và người mất kết nối không chặn hồ sơ.

## Giai đoạn 5 — Mở rộng nội dung

- Mở rộng theo từng nhóm gồm hóa đơn, định khoản, chứng từ, khách hàng và kiểm soát nội bộ.
- Đặt mốc 50 tình huống được biên tập, 30 kiểu hành động và 10 loại sự kiện. Đếm theo nội dung thật có diễn biến và kết quả khác nhau.
- Dùng bộ kiểm tra cấu hình để phát hiện mã trùng, nhánh không đến được, thiếu lời giải thích hoặc vị trí không thể đi tới.
- Cho NPC có các phản ứng hài hước phù hợp với tính cách và mức độ sai sót.

**Hoàn thành khi** mỗi tình huống có thể chơi từ đầu đến cuối, có ít nhất một cách sửa sai và không lặp lại quá thường xuyên trong cùng một phiên.

## Giao diện dự kiến

- Khi đến gần đối tượng, hiện tên và 1–4 hành động phù hợp với tình huống hiện tại. Chỉ hành động đang dùng được mới bật.
- Bảng hồ sơ nhỏ có thể thu gọn để không che map. Mobile dùng một nút tương tác lớn và bảng dạng ngăn kéo.
- Thông báo sự kiện xuất hiện ở một góc màn hình, có nút chỉ đường. Người chơi có thể bỏ qua.
- Sau quyết định, trình bày dữ kiện đã dùng, kết quả, bài học, phần thưởng cụ thể và phản ứng của NPC.

## Kiểm thử và phát hành

1. Kiểm tra nhánh và dữ liệu từng hồ sơ, thưởng một lần, lưu và khôi phục tiến độ.
2. Kiểm tra đường đi NPC với đồ đạc và map do admin chỉnh sửa.
3. Kiểm tra hai trình duyệt cùng tham gia, một trình duyệt tải lại hoặc ngắt mạng giữa chừng.
4. Kiểm tra bàn phím và chạm trên mobile, tốc độ khung hình khi có sự kiện, NPC và chat cùng hoạt động.
5. Đưa bản demo một hồ sơ lên local để duyệt trải nghiệm trước khi mở rộng nội dung và đẩy GitHub.

## Thứ tự triển khai

Ưu tiên giai đoạn 1 để có vòng chơi hoàn chỉnh. Sau đó làm phản ứng NPC và lưu tiến độ. Chỉ mở sự kiện chung khi các thao tác đơn lẻ, thưởng và khôi phục đã ổn định. Mở rộng nội dung cuối cùng để không phải sửa hàng loạt tình huống sau khi đổi cấu trúc.
