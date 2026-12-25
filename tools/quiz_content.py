"""Original Vietnamese learning material. Source keys refer to SOURCES below."""

SOURCES = {
    "cf": ("Khung khái niệm IFRS", "https://www.ifrs.org/issued-standards/list-of-standards/conceptual-framework/"),
    "inv": ("IAS 2 – Hàng tồn kho", "https://www.ifrs.org/issued-standards/list-of-standards/ias-2-inventories/"),
    "cash": ("IAS 7 – Lưu chuyển tiền tệ", "https://www.ifrs.org/issued-standards/list-of-standards/ias-7-statement-of-cash-flows/"),
    "ppe": ("IAS 16 – Tài sản cố định hữu hình", "https://www.ifrs.org/issued-standards/list-of-standards/ias-16-property-plant-and-equipment/"),
    "prov": ("IAS 37 – Dự phòng và nghĩa vụ tiềm tàng", "https://www.ifrs.org/issued-standards/list-of-standards/ias-37-provisions-contingent-liabilities-and-contingent-assets/"),
    "rev": ("IFRS 15 – Doanh thu hợp đồng khách hàng", "https://www.ifrs.org/issued-standards/list-of-standards/ifrs-15-revenue-from-contracts-with-customers/"),
    "events": ("IAS 10 – Sự kiện sau kỳ báo cáo", "https://www.ifrs.org/issued-standards/list-of-standards/ias-10-events-after-the-reporting-period/"),
    "policy": ("IAS 8 – Chính sách, ước tính và sai sót", "https://www.ifrs.org/issued-standards/list-of-standards/ias-8-basis-of-preparation-of-financial-statements/"),
    "imp": ("IAS 36 – Suy giảm giá trị tài sản", "https://www.ifrs.org/issued-standards/list-of-standards/ias-36-impairment-of-assets/"),
    "int": ("IAS 38 – Tài sản vô hình", "https://www.ifrs.org/issued-standards/list-of-standards/ias-38-intangible-assets/"),
    "fx": ("IAS 21 – Tỷ giá", "https://www.ifrs.org/issued-standards/list-of-standards/ias-21-the-effects-of-changes-in-foreign-exchange-rates/"),
    "lease": ("IFRS 16 – Thuê tài sản", "https://www.ifrs.org/issued-standards/list-of-standards/ifrs-16-leases/"),
    "tax": ("IAS 12 – Thuế thu nhập", "https://www.ifrs.org/issued-standards/list-of-standards/ias-12-income-taxes/"),
    "eps": ("IAS 33 – Lãi trên cổ phiếu", "https://www.ifrs.org/issued-standards/list-of-standards/ias-33-earnings-per-share/"),
    "eth": ("Bộ quy tắc đạo đức IESBA", "https://www.ethicsboard.org/iesba-code"),
    "vn": ("Luật Kế toán 88/2015/QH13", "https://vanban.chinhphu.vn/?docid=183198&lang=vi&pageid=27160"),
    "mof": ("Bộ Tài chính giới thiệu Thông tư 99/2025/TT-BTC", "https://www.mof.gov.vn/tin-tuc-tai-chinh/tin-chinh-sach-tai-chinh/quy-dinh-moi-ve-che-do-ke-toan-doanh-nghiep"),
    "math": ("Phép tính theo giả định nêu trong đề", ""),
}

# Each row contains a question, correct answer, three distractors, and feedback.
CONCEPTS = {
"cf": """Tài sản trong khung khái niệm là gì?|Nguồn lực kinh tế hiện tại do đơn vị kiểm soát từ sự kiện quá khứ|Mọi vật có giá bán cao|Chỉ tiền và hàng tồn kho|Mọi khoản chi đã phát sinh|Khả năng kiểm soát nguồn lực là điểm cốt lõi.
Nợ phải trả phản ánh điều gì?|Nghĩa vụ hiện tại chuyển giao nguồn lực kinh tế do sự kiện quá khứ|Mọi dự định mua hàng|Toàn bộ vốn góp|Doanh thu chưa thu tiền|Nghĩa vụ hiện tại là cơ sở phân biệt với kế hoạch tương lai.
Vốn chủ sở hữu được xác định ra sao?|Phần còn lại của tài sản sau khi trừ nợ phải trả|Tổng tài sản cộng nợ|Tổng doanh thu trừ tiền mặt|Tổng vốn vay|Đây là phần lợi ích còn lại trong tài sản thuần.
Mua hàng trả tiền ngay thường làm gì với tổng tài sản nếu chưa có chi phí khác?|Đổi tiền lấy hàng, tổng tài sản không đổi|Tăng bằng giá mua|Giảm bằng giá mua|Tăng nợ phải trả|Hai loại tài sản thay đổi ngược chiều.
Vì sao lợi nhuận có thể khác dòng tiền?|Doanh thu và chi phí có thể được ghi nhận khác thời điểm thu chi|Lợi nhuận luôn bằng số dư ngân hàng|Mọi khoản vay đều là doanh thu|Khấu hao luôn là tiền chi trong kỳ|Cơ sở dồn tích tách thời điểm ghi nhận và thanh toán.""",
"inv": """Giá gốc hàng tồn kho thường bao gồm khoản nào?|Chi phí đưa hàng đến địa điểm và trạng thái hiện tại|Chi phí quảng cáo bán hàng|Lãng phí nguyên liệu bất thường|Chi phí lưu kho không cần thiết cho sản xuất|Giá gốc gồm chi phí mua, chế biến và chi phí thích hợp khác.
Theo IAS 2, hàng tồn kho được đo theo mức nào?|Mức thấp hơn giữa giá gốc và giá trị thuần có thể thực hiện|Luôn theo giá bán|Mức cao hơn giữa giá gốc và giá bán|Luôn theo giá mua cuối cùng|So sánh giúp tránh ghi cao hơn số dự kiến thu hồi.
Giá trị thuần có thể thực hiện của hàng tồn kho là gì?|Giá bán ước tính trừ chi phí hoàn thành và chi phí cần thiết để bán|Giá bán cộng chi phí bán|Giá gốc trừ tiền đã thu|Giá mua cộng lợi nhuận mục tiêu|Đây là số tiền thuần ước tính từ việc bán trong hoạt động thông thường.
Phương pháp FIFO giả định điều gì về luồng chi phí?|Chi phí của hàng nhập trước được tính ra trước|Hàng giá cao luôn xuất trước|Hàng nhập sau luôn xuất trước|Mọi lô có cùng đơn giá|FIFO là giả định luồng chi phí.
Hàng chế tạo bị hao hụt bất thường theo IAS 2 thường được xử lý thế nào?|Ghi chi phí trong kỳ|Luôn cộng toàn bộ vào giá hàng tốt|Ghi tăng vốn góp|Ghi tăng doanh thu|Chi phí bất thường không được tính vào giá gốc hàng tồn kho.""",
"cash": """Báo cáo lưu chuyển tiền tệ phân loại dòng tiền theo nhóm nào?|Kinh doanh, đầu tư và tài chính|Tài sản, nợ và vốn|Doanh thu, giá vốn và thuế|Ngắn hạn, trung hạn và dài hạn|IAS 7 sử dụng ba nhóm hoạt động.
Tiền thu từ bán hàng thông thường thuộc nhóm nào?|Hoạt động kinh doanh|Hoạt động đầu tư|Hoạt động tài chính|Giao dịch phi tiền tệ|Đây là dòng tiền từ hoạt động tạo doanh thu chủ yếu.
Mua máy phục vụ sản xuất bằng tiền thường là dòng tiền gì?|Hoạt động đầu tư|Hoạt động tài chính|Hoạt động kinh doanh bán hàng|Không phải dòng tiền|Mua tài sản dài hạn thường thuộc hoạt động đầu tư.
Nhận tiền vay ngân hàng thường là dòng tiền gì?|Hoạt động tài chính|Doanh thu bán hàng|Hoạt động đầu tư mua máy|Dòng tiền không phát sinh|Khoản vay làm thay đổi nguồn tài trợ.
Trong phương pháp gián tiếp, khấu hao thường được điều chỉnh thế nào?|Cộng lại nếu đã trừ khi tính lợi nhuận xuất phát|Trừ thêm lần nữa|Ghi là tiền thu từ khách|Bỏ qua mọi điều chỉnh phi tiền tệ|Khấu hao là chi phí không trực tiếp chi tiền.""",
"ppe": """Khấu hao là gì?|Phân bổ có hệ thống giá trị phải khấu hao trong thời gian sử dụng hữu ích|Định giá lại theo giá bán mỗi ngày|Khoản tiền trả ngân hàng|Lợi nhuận từ bán máy|Khấu hao phản ánh việc tiêu dùng lợi ích của tài sản.
Giá trị phải khấu hao theo cách tính đường thẳng đơn giản là gì?|Nguyên giá trừ giá trị thanh lý ước tính|Nguyên giá cộng giá trị thanh lý|Doanh thu trừ giá vốn|Giá thị trường hiện tại|Giá trị thanh lý được trừ khỏi cơ sở khấu hao.
Khi nào bắt đầu khấu hao theo IAS 16?|Khi tài sản sẵn sàng sử dụng theo dự định|Luôn khi ký hợp đồng|Chỉ khi trả hết tiền|Chỉ khi tạo doanh thu đầu tiên|Tài sản phải ở trạng thái sẵn sàng sử dụng.
Chi phí bảo dưỡng thường xuyên máy đang vận hành thường được xử lý thế nào?|Ghi chi phí khi phát sinh|Luôn tăng nguyên giá máy|Ghi tăng vốn chủ sở hữu|Ghi là doanh thu|Bảo dưỡng thường xuyên duy trì hoạt động hiện tại.
Một bộ phận quan trọng có thời gian sử dụng khác phần còn lại nên được xem xét thế nào?|Khấu hao riêng theo thời gian hữu ích của bộ phận|Luôn bỏ qua khác biệt|Khấu hao toàn bộ trong một tháng|Chuyển thành hàng tồn kho|IAS 16 yêu cầu khấu hao riêng các bộ phận trọng yếu.""",
"prov": """Dự phòng theo IAS 37 có đặc điểm gì?|Là nợ phải trả chưa chắc chắn về thời điểm hoặc số tiền|Là vốn góp chưa nhận|Là mọi khoản dự toán chi|Là doanh thu chưa thu|Sự không chắc chắn là đặc điểm của dự phòng.
Điều kiện cốt lõi để ghi nhận dự phòng là gì?|Có nghĩa vụ hiện tại, khả năng chi nguồn lực cao và ước tính đáng tin cậy|Chỉ cần giám đốc muốn trích|Chỉ cần dự kiến lỗ năm sau|Chỉ cần có ngân sách|Cần đánh giá nghĩa vụ, xác suất và khả năng ước tính.
Lỗ hoạt động tương lai chưa có nghĩa vụ hiện tại có được lập dự phòng IAS 37 không?|Không|Luôn có|Chỉ cần có kế hoạch lỗ|Có nếu chưa thu tiền|Dự kiến lỗ hoạt động tự nó không tạo nghĩa vụ hiện tại.
Nợ tiềm tàng thường được xử lý thế nào theo IAS 37?|Thuyết minh nếu cần, trừ khi khả năng chi là rất thấp|Luôn ghi đủ vào nợ|Luôn ghi doanh thu|Luôn bỏ qua dù trọng yếu|Nghĩa vụ có thể phát sinh cần được đánh giá và thuyết minh phù hợp.
Ước tính dự phòng bảo hành cần dựa vào gì?|Ước tính tốt nhất chi phí thanh toán nghĩa vụ|Số tiền tùy ý để đạt KPI|Doanh thu tháng trước bằng mọi giá|Mức cao nhất có thể tưởng tượng|Ước tính phải phản ánh bằng chứng và rủi ro phù hợp.""",
"rev": """Theo IFRS 15, doanh thu gắn với thời điểm nào?|Khi hoặc trong khi nghĩa vụ thực hiện được đáp ứng|Luôn ngay khi nhận tiền|Luôn khi gửi báo giá|Luôn khi ký hợp đồng|Việc chuyển giao hàng hóa hoặc dịch vụ là cơ sở ghi nhận.
Khách trả trước nhưng doanh nghiệp chưa giao hàng. Theo IFRS 15, khoản nhận trước thường là gì?|Nợ phải trả hợp đồng|Doanh thu đã thực hiện ngay|Vốn góp|Chi phí bán hàng|Doanh nghiệp còn nghĩa vụ chuyển giao hàng hóa.
Một hợp đồng có hai nghĩa vụ thực hiện riêng biệt. Giá giao dịch thường được phân bổ theo gì?|Giá bán độc lập tương đối|Chia đều trong mọi trường hợp|Số tiền đã thu từng ngày|Số lượng hóa đơn|Giá bán độc lập tương đối là cơ sở phân bổ thông thường.
Giá giao dịch biến đổi có thể phát sinh do đâu?|Chiết khấu và khoản thưởng theo kết quả|Chỉ do số tài khoản ngân hàng|Chỉ do vốn góp|Chỉ do khấu hao|Các khoản biến đổi cần được ước tính và xét giới hạn ghi nhận.
Hợp đồng đã ký nhưng chưa đáp ứng nghĩa vụ có tự tạo doanh thu không?|Không tự động tạo doanh thu|Luôn ghi toàn bộ doanh thu|Luôn ghi lợi nhuận|Chỉ cần có báo giá|Cần xét việc đáp ứng nghĩa vụ thực hiện.""",
"events": """Sự kiện điều chỉnh sau kỳ báo cáo là gì?|Sự kiện cung cấp bằng chứng về điều kiện đã tồn tại cuối kỳ|Mọi sự kiện xảy ra năm sau|Mọi khoản thu sau kỳ|Chỉ sự kiện có lợi|Bằng chứng mới có thể làm thay đổi số liệu cuối kỳ.
Cháy kho do sự kiện mới sau ngày kết thúc kỳ thường thuộc loại nào?|Không điều chỉnh số liệu cuối kỳ, xem xét thuyết minh nếu trọng yếu|Luôn điều chỉnh giảm hàng cuối kỳ|Luôn tăng doanh thu kỳ trước|Không cần xem xét gì|Điều kiện phát sinh sau kỳ thường là sự kiện không điều chỉnh.
Khách phá sản sau kỳ xác nhận khó khăn tài chính đã có cuối kỳ. Cần làm gì?|Xem xét điều chỉnh giá trị khoản phải thu|Luôn giữ nguyên số liệu|Tăng doanh thu|Ghi tăng vốn|Thông tin có thể xác nhận khoản tổn thất đã tồn tại cuối kỳ.
Sự kiện sau kỳ báo cáo theo IAS 10 được xét đến thời điểm nào?|Ngày báo cáo tài chính được phép phát hành|Ngày thu tiền cuối cùng|Ngày hết năm sau|Ngày ký hợp đồng đầu tiên|Khoảng xem xét kết thúc khi báo cáo được phép phát hành.
Cổ tức công bố sau kỳ có tự tạo nợ cuối kỳ không?|Không, nếu nghĩa vụ chưa tồn tại cuối kỳ|Luôn là nợ cuối kỳ|Luôn là chi phí lương|Luôn là doanh thu|Cần xét nghĩa vụ tại ngày kết thúc kỳ.""",
"policy": """Thay đổi ước tính kế toán do thông tin mới thường được xử lý thế nào?|Áp dụng cho hiện tại và tương lai bị ảnh hưởng|Luôn sửa lại mọi kỳ trước|Luôn ghi vào vốn góp|Không bao giờ ghi nhận|Thay đổi ước tính khác với sửa sai sót.
Sai sót trọng yếu kỳ trước theo IAS 8 thường được sửa thế nào?|Điều chỉnh hồi tố số so sánh nếu khả thi|Chỉ ghi vào doanh thu kỳ này|Xóa toàn bộ chứng từ cũ|Không cần sửa|Hồi tố giúp số so sánh phản ánh thông tin đúng.
Chính sách kế toán là gì?|Nguyên tắc và phương pháp dùng khi lập báo cáo|Một mức thưởng KPI|Dự báo doanh số tháng sau|Số dư tiền mặt|Chính sách định hướng cách ghi nhận và trình bày.
Kéo dài thời gian sử dụng máy do thông tin kỹ thuật mới là gì?|Thay đổi ước tính kế toán|Luôn là gian lận|Luôn là thay đổi vốn|Luôn là sửa sai kỳ trước|Thông tin mới có thể làm thay đổi ước tính thời gian hữu ích.
Bỏ sót hóa đơn đã có đủ thông tin khi lập báo cáo là gì?|Có thể là sai sót kỳ trước|Luôn là ước tính mới|Luôn là doanh thu chưa thực hiện|Không liên quan kế toán|Việc bỏ qua thông tin sẵn có có thể là sai sót.""",
"imp": """Giá trị có thể thu hồi theo IAS 36 là mức nào?|Mức cao hơn giữa giá trị sử dụng và giá trị hợp lý trừ chi phí thanh lý|Mức thấp hơn của hai giá trị|Luôn bằng nguyên giá|Luôn bằng giá bán niêm yết|Giá trị có thể thu hồi phản ánh khả năng thu hồi qua sử dụng hoặc bán.
Khi nào tài sản bị suy giảm giá trị theo IAS 36?|Khi giá trị ghi sổ lớn hơn giá trị có thể thu hồi|Khi giá trị ghi sổ nhỏ hơn giá trị có thể thu hồi|Khi tài sản mới mua|Khi trả hết nợ|Phần vượt quá giá trị có thể thu hồi là tổn thất suy giảm.
Giá trị sử dụng dựa trên cơ sở nào?|Giá trị hiện tại của dòng tiền tương lai dự kiến|Tổng doanh thu lịch sử|Giá mua ban đầu không chiết khấu|Số lượng nhân viên|Chiết khấu phản ánh giá trị thời gian của tiền và rủi ro phù hợp.
Nếu tài sản không tạo dòng tiền độc lập, có thể cần kiểm tra ở cấp nào?|Đơn vị tạo tiền phù hợp|Từng hóa đơn bán hàng|Toàn bộ nhân viên|Chỉ tài khoản ngân hàng|Đơn vị tạo tiền là nhóm nhỏ nhất tạo dòng tiền độc lập tương đối.
Lợi thế thương mại mua trong hợp nhất theo IAS 36 được kiểm tra suy giảm khi nào?|Ít nhất hằng năm và khi có dấu hiệu|Chỉ lúc mua|Chỉ sau 10 năm|Không bao giờ|Lợi thế thương mại được phân bổ cho đơn vị tạo tiền để kiểm tra.""",
"int": """Tài sản vô hình theo IAS 38 có đặc điểm nào?|Tài sản phi tiền tệ có thể xác định và không có hình thái vật chất|Mọi khoản tiền gửi|Mọi hàng hóa trong kho|Mọi khoản vay|Khả năng xác định là một tiêu chí quan trọng.
Chi phí nghiên cứu theo IAS 38 thường được ghi nhận thế nào?|Chi phí khi phát sinh|Luôn là tài sản vô hình|Luôn là vốn góp|Luôn là hàng tồn kho|Chi phí nghiên cứu không đáp ứng điều kiện ghi nhận tài sản phát triển.
Chi phí phát triển có được vốn hóa không?|Có thể, khi đáp ứng đầy đủ điều kiện của IAS 38|Luôn luôn|Không bao giờ|Chỉ khi đã thu tiền|Cần chứng minh tính khả thi, lợi ích và các điều kiện liên quan.
Nhãn hiệu tự tạo trong nội bộ theo IAS 38 được xử lý thế nào?|Không ghi nhận là tài sản vô hình|Luôn ghi theo giá quảng cáo|Ghi tăng vốn góp|Ghi là tiền mặt|Chi phí tạo nhãn hiệu nội bộ khó tách biệt khỏi phát triển hoạt động chung.
Tài sản vô hình có thời gian hữu ích xác định thường được phân bổ thế nào?|Khấu hao theo thời gian hữu ích|Luôn giữ nguyên giá trị|Ghi hết vào doanh thu|Chỉ ghi khi bán|Giá trị phải khấu hao được phân bổ có hệ thống.""",
"eth": """Nguyên tắc khách quan trong đạo đức nghề nghiệp yêu cầu gì?|Không để thiên kiến hoặc xung đột lợi ích chi phối xét đoán|Luôn đồng ý với cấp trên|Chỉ bảo vệ lợi ích cá nhân|Công khai mọi dữ liệu khách hàng|Khách quan đòi hỏi đánh giá không bị ảnh hưởng không phù hợp.
Kế toán nhận quà lớn từ nhà cung cấp đang được lựa chọn. Rủi ro nào nổi bật?|Tư lợi đe dọa tính khách quan|Chỉ sai phép tính|Chỉ thiếu kỹ năng máy tính|Chỉ thay đổi chính sách|Quà tặng có thể tạo lợi ích cá nhân ảnh hưởng xét đoán.
Nguyên tắc bảo mật yêu cầu điều gì?|Bảo vệ thông tin và chỉ tiết lộ khi được phép hoặc có nghĩa vụ phù hợp|Gửi bảng lương vào nhóm công khai|Chia sẻ mật khẩu để làm nhanh|Giữ bí mật cả khi có nghĩa vụ pháp lý phải cung cấp|Bảo mật có ngoại lệ khi có quyền hoặc nghĩa vụ phù hợp.
Tự rà soát bút toán do chính mình lập có thể gây đe dọa gì?|Tự kiểm tra|Chỉ đe dọa tỷ giá|Chỉ rủi ro thanh khoản|Chỉ thiếu vốn|Người đánh giá có thể dựa vào công việc trước của chính mình.
Khi thiếu chuyên môn cho một nghiệp vụ phức tạp, nên làm gì?|Bổ sung năng lực hoặc tìm hỗ trợ phù hợp trước khi kết luận|Đoán đáp án cho kịp hạn|Sao chép bút toán bất kỳ|Bỏ qua hồ sơ|Năng lực và sự thận trọng nghề nghiệp yêu cầu làm việc có đủ cơ sở.""",
}


def concept_rows():
    # Remove near-duplicate introductory questions when assembling the bank.
    omit = ("Mua hàng trả tiền ngay", "Chi phí bảo dưỡng thường xuyên",
            "Hợp đồng đã ký nhưng chưa", "Chính sách kế toán là gì",
            "Tài sản vô hình có thời gian hữu ích xác định")
    for source, block in CONCEPTS.items():
        for line in block.splitlines():
            q, right, a, b, c, why = line.strip().split("|")
            if q.startswith(omit):
                continue
            yield {"question": q, "options": [right, a, b, c], "answer": 0,
                   "explanation": why, "source": source, "type": "theory",
                   "level": "easy" if source in ("cf", "cash", "eth") else
                            "hard" if source in ("imp", "policy", "prov") else "medium"}
