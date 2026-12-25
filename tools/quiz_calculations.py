"""Parameterized accounting exercises. Amounts are in million VND unless stated."""

# question | formula | common error | second common error | explanation
# Formulas are fixed, locally authored expressions, never supplied by players.
BLOCKS = [
("cf", "easy", """Tài sản {a} triệu, nợ phải trả {b} triệu. Vốn chủ sở hữu là bao nhiêu?|a-b|a+b|b|Vốn chủ sở hữu bằng tài sản trừ nợ phải trả.
Đầu kỳ có {a} triệu tiền, thu {b} triệu và chi {c} triệu. Cuối kỳ còn bao nhiêu?|a+b-c|a+b+c|a-b-c|Số cuối kỳ bằng đầu kỳ cộng thu trừ chi.
Doanh thu {a} triệu, chi phí {b} triệu. Lợi nhuận trước thuế là bao nhiêu nếu không có khoản khác?|a-b|a+b|b|Lợi nhuận bằng doanh thu trừ chi phí.
Tổng tài sản {a} triệu, vốn chủ sở hữu {b} triệu. Nợ phải trả là bao nhiêu?|a-b|a+b|b|Từ tài sản bằng nợ cộng vốn, suy ra nợ bằng tài sản trừ vốn.
Vốn đầu kỳ {a} triệu, chủ góp thêm {b} triệu, rút {c} triệu. Không có lãi lỗ. Vốn cuối kỳ là bao nhiêu?|a+b-c|a+b+c|a-b-c|Vốn tăng do góp và giảm do rút vốn.
Mua {d} máy, mỗi máy {b} triệu, không có chi phí khác. Tổng giá mua là bao nhiêu?|d*b|d+b|b|Tổng giá mua bằng số lượng nhân đơn giá.
Một lô {a} sản phẩm có {c}% bị lỗi. Số sản phẩm lỗi là bao nhiêu theo tỷ lệ ước tính?|a*c/100|a*c|a-a*c/100|Nhân số lượng với tỷ lệ phần trăm.
Doanh thu {a} triệu, giá vốn {b} triệu. Lợi nhuận gộp là bao nhiêu?|a-b|a+b|b|Lợi nhuận gộp bằng doanh thu thuần trừ giá vốn.
Doanh thu thuần {a} triệu, lợi nhuận gộp {b} triệu. Tỷ suất lợi nhuận gộp trên doanh thu là bao nhiêu phần trăm?|b/a*100|b/a|a/b*100|Chia lợi nhuận gộp cho doanh thu rồi nhân 100.
Tổng chi phí {a} triệu chia đều cho {d} bộ phận. Mỗi bộ phận nhận bao nhiêu?|a/d|a*d|a-d|Phân bổ đều bằng tổng chi phí chia số bộ phận.
Kho có {a} đơn vị đầu kỳ, nhập {b}, xuất {c}. Cuối kỳ còn bao nhiêu đơn vị?|a+b-c|a+b+c|a-b-c|Tồn cuối bằng tồn đầu cộng nhập trừ xuất.
Tổng phải thu {a} triệu, khách đã trả {b} triệu. Còn phải thu bao nhiêu nếu không có phát sinh khác?|a-b|a+b|b|Khoản thu làm giảm số phải thu.
Quỹ đầu kỳ {a} triệu, vay thêm {b} triệu và chưa dùng. Số tiền hiện có là bao nhiêu?|a+b|a-b|b|Nhận khoản vay làm tăng tiền và tăng nợ.
Giá bán một sản phẩm {b} triệu, bán {d} sản phẩm. Doanh thu chưa thuế là bao nhiêu?|b*d|b+d|b/d|Doanh thu bằng đơn giá nhân số lượng.
Chi phí cố định {a} triệu, chi phí biến đổi {b} triệu. Tổng chi phí là bao nhiêu?|a+b|a-b|a*b|Tổng chi phí bằng chi phí cố định cộng biến đổi."""),
("inv", "medium", """Hàng có giá gốc {a} triệu, giá bán ước tính {a}+{b} triệu, chi phí bán {c} triệu, không cần hoàn thành. Giá trị thuần có thể thực hiện là bao nhiêu?|a+b-c|a+b+c|a-c|Lấy giá bán trừ chi phí cần thiết để bán.
Hàng có giá gốc {a} triệu và giá trị thuần có thể thực hiện {b} triệu. Theo IAS 2, giá trị ghi nhận là bao nhiêu?|min(a,b)|max(a,b)|a+b|Chọn mức thấp hơn giữa giá gốc và giá trị thuần có thể thực hiện.
Lô hàng mua {d} đơn vị giá {b} triệu một đơn vị, vận chuyển trực tiếp {c} triệu. Không có chi phí khác. Giá gốc lô hàng là bao nhiêu?|d*b+c|d*b-c|b+c|Chi phí vận chuyển trực tiếp thích hợp được cộng vào giá mua.
Có {a} đơn vị giá {b} triệu và {c} đơn vị giá {d} triệu. Giá bình quân gia quyền một đơn vị là bao nhiêu?|(a*b+c*d)/(a+c)|(b+d)/2|a*b+c*d|Chia tổng giá gốc cho tổng số đơn vị.
Lô đầu {a} đơn vị giá {b} triệu, lô sau {c} đơn vị giá {d} triệu. Theo FIFO xuất {a} đơn vị. Giá vốn là bao nhiêu?|a*b|(a+c)*b|a*d|Theo giả định FIFO, xuất hết lô đầu trước.
Hàng có giá gốc {a} triệu, giá trị thuần có thể thực hiện {b} triệu. Mức giảm giá cần ghi nếu chưa từng giảm là bao nhiêu?|max(0,a-b)|a+b|b|Khoản giảm bằng phần giá gốc vượt giá trị thuần.
Máy có nguyên giá {a} triệu, giá trị thanh lý {b} triệu, sử dụng {d} năm. Khấu hao đường thẳng mỗi năm là bao nhiêu?|(a-b)/d|a/d|(a+b)/d|Phân bổ nguyên giá trừ giá trị thanh lý cho số năm.
Máy có nguyên giá {a} triệu, khấu hao lũy kế {b} triệu, không có suy giảm. Giá trị còn lại là bao nhiêu?|a-b|a+b|b|Giá trị còn lại bằng nguyên giá trừ khấu hao lũy kế.
Một tài sản có nguyên giá {a} triệu, thanh lý {b} triệu, dùng {d} năm. Khấu hao đường thẳng 3 tháng đủ là bao nhiêu?|(a-b)/d*3/12|(a-b)/d*3|a/d|Tính khấu hao năm rồi nhân 3/12.
Hàng bán {a} triệu, giá vốn {b} triệu. Tỷ suất lãi trên giá vốn là bao nhiêu phần trăm?|((a-b)/b)*100|(a-b)/a*100|a/b*100|Tỷ suất trên giá vốn dùng giá vốn làm mẫu số.
Mua hàng {a} triệu, chi phí mua trực tiếp {b} triệu, giảm giá mua {c} triệu. Giá gốc là bao nhiêu?|a+b-c|a+b+c|a-c|Giảm giá mua làm giảm giá gốc.
Sản xuất dùng nguyên liệu {a} triệu, nhân công trực tiếp {b} triệu và chi phí chung phân bổ {c} triệu. Giá thành theo giả định là bao nhiêu?|a+b+c|a+b-c|a+b|Cộng các chi phí sản xuất được phân bổ hợp lý.
Kho đầu {a} đơn vị, nhập {b}, xuất {c}. Tỷ lệ tồn cuối so với tổng có thể bán là bao nhiêu phần trăm?|(a+b-c)/(a+b)*100|(a+b-c)/a*100|c/(a+b)*100|Lấy tồn cuối chia tổng tồn đầu và nhập.
Máy bán được {a} triệu, giá trị còn lại {b} triệu, chi phí thanh lý {c} triệu. Lãi thanh lý là bao nhiêu nếu không có thuế?|a-b-c|a+b-c|a-b+c|Lãi bằng tiền thu trừ giá trị còn lại và chi phí thanh lý.
Một tài sản ghi sổ {a} triệu, giá trị sử dụng {b} triệu, giá trị hợp lý trừ chi phí thanh lý {b}+{c} triệu. Giá trị có thể thu hồi là bao nhiêu?|max(b,b+c)|min(b,b+c)|a|IAS 36 chọn mức cao hơn của hai giá trị thu hồi."""),
("cf", "hard", """Tài sản đầu kỳ {a} triệu, tăng {b} do mua chịu và giảm {c} do khấu hao. Không có biến động khác. Tài sản cuối kỳ là bao nhiêu?|a+b-c|a+b+c|a-b-c|Cộng tài sản mua chịu và trừ khấu hao.
Lợi nhuận {a} triệu đã trừ khấu hao {b} triệu, phải thu tăng {c} triệu. Không có điều chỉnh khác. Dòng tiền kinh doanh gián tiếp là bao nhiêu?|a+b-c|a-b+c|a+b+c|Cộng lại chi phí phi tiền và trừ phần phải thu tăng.
Lợi nhuận {a} triệu đã trừ khấu hao {b} triệu, tồn kho giảm {c} triệu, phải trả giảm {d} triệu. Dòng tiền kinh doanh là bao nhiêu nếu không có điều chỉnh khác?|a+b+c-d|a-b-c+d|a+b-c+d|Giảm tồn kho làm tăng tiền, giảm phải trả làm giảm tiền.
Giá giao dịch {a} triệu gồm hai nghĩa vụ có giá bán độc lập {b} và {c} triệu. Phần phân bổ cho nghĩa vụ thứ nhất theo tỷ lệ là bao nhiêu?|a*b/(b+c)|a/2|a*c/(b+c)|Phân bổ theo giá bán độc lập tương đối.
Giá giao dịch {a} triệu, giá bán độc lập của nghĩa vụ A {b} triệu và B {c} triệu. Phần cho B là bao nhiêu?|a*c/(b+c)|a*b/(b+c)|a/2|Tỷ trọng B bằng giá bán độc lập B chia tổng.
Giá trị ghi sổ {a} triệu, giá trị sử dụng {b} triệu, giá trị hợp lý trừ chi phí thanh lý {b}+{c} triệu. Tổn thất suy giảm theo IAS 36 là bao nhiêu?|max(0,a-max(b,b+c))|max(0,a-b)|a+b|So sánh giá trị ghi sổ với mức thu hồi cao hơn.
Khoản phải thu ngoại tệ {a} USD, tỷ giá ghi nhận {b} nghìn đồng/USD và cuối kỳ {b}+{c} nghìn đồng/USD. Chênh lệch tăng giá trị quy đổi là bao nhiêu triệu đồng?|a*c/1000|a*(b+c)/1000|a*b/1000|Lấy số USD nhân chênh lệch tỷ giá rồi đổi nghìn sang triệu.
Khoản phải trả {a} USD, tỷ giá ban đầu {b}+{c} nghìn đồng/USD, cuối kỳ {b} nghìn đồng/USD. Mức giảm giá trị quy đổi là bao nhiêu triệu đồng?|a*c/1000|a*b/1000|a*(b+c)/1000|Chênh lệch tỷ giá là c nghìn đồng mỗi USD.
Tài sản tạo dòng tiền {b} triệu cuối mỗi năm trong {d} năm, lãi suất chiết khấu {c}%. Giá trị hiện tại là bao nhiêu triệu? (Làm tròn 2 số lẻ.)|sum(b/(1+c/100)**t for t in range(1,d+1))|b*d|b/(1+c/100)|Chiết khấu từng dòng tiền rồi cộng lại.
Chi phí cố định {a} triệu, giá bán {b} triệu và biến phí {d} triệu mỗi đơn vị. Điểm hòa vốn lý thuyết là bao nhiêu đơn vị (chưa làm tròn)?|a/(b-d)|a/b|a/(b+d)|Chia định phí cho số dư đảm phí một đơn vị.
Doanh thu {a} triệu, biến phí {b} triệu, định phí {c} triệu. Số dư đảm phí là bao nhiêu?|a-b|a-b-c|a+b|Số dư đảm phí bằng doanh thu trừ biến phí.
Lợi nhuận chịu thuế giả định {a} triệu, thuế suất giả định {c}%. Thuế hiện hành trước các điều chỉnh khác là bao nhiêu?|a*c/100|a+c|a*(100-c)/100|Nhân thu nhập chịu thuế với thuế suất giả định.
Chênh lệch tạm thời chịu thuế {a} triệu, thuế suất giả định {c}%. Không có ngoại lệ ghi nhận. Thuế hoãn lại phải trả là bao nhiêu?|a*c/100|a/c|a+c|Nợ thuế hoãn lại bằng chênh lệch chịu thuế nhân thuế suất áp dụng.
Lợi nhuận thuộc cổ đông phổ thông {a} triệu, số cổ phiếu bình quân {b} nghìn. EPS cơ bản là bao nhiêu đồng/cổ phiếu?|a/b*1000|a/b|b/a*1000|Chia lợi nhuận cho số cổ phiếu bình quân và đổi đơn vị.
Ngân sách chi phí {a} triệu, thực tế {a}+{b} triệu. Mức vượt ngân sách là bao nhiêu?|b|a+b|a-b|Chênh lệch bất lợi bằng thực tế trừ ngân sách."""),
]

def calculation_rows():
    for source, level, block in BLOCKS:
        for line in block.splitlines():
            question, formula, wrong1, wrong2, why = line.split("|")
            for i in range(10):
                values = dict(a=100+20*i, b=30+3*i, c=5+i, d=2+i%4, e=10+2*i)
                if question.startswith(("Hàng có giá gốc",)) and i%2:
                    values["b"] = values["a"]+10+3*i
                if question.startswith("Hàng có giá gốc {a} triệu, giá trị thuần") and i%2:
                    values["b"] = values["a"]+10+3*i
                def evaluate(expr):
                    return round(eval(expr, {"__builtins__": {}, "min": min, "max": max,
                                            "sum": sum, "range": range, **values}), 2)
                right = evaluate(formula)
                choices = [right]
                for n in [evaluate(wrong1), evaluate(wrong2), round(right*1.1+1, 2),
                          round(right*.9-2, 2), round(right+7, 2)]:
                    if n not in choices:
                        choices.append(n)
                    if len(choices) == 4:
                        break
                def fmt(n):
                    return f"{n:,.2f}".rstrip("0").rstrip(".").replace(",", "_").replace(".", ",").replace("_", ".")
                ref = source
                if question.startswith(("Máy có", "Một tài sản có nguyên giá", "Máy bán")):
                    ref = "ppe"
                elif question.startswith(("Giá giao dịch",)):
                    ref = "rev"
                elif question.startswith(("Giá trị ghi sổ", "Một tài sản ghi sổ")):
                    ref = "imp"
                elif question.startswith(("Khoản phải thu ngoại tệ", "Khoản phải trả")):
                    ref = "fx"
                elif question.startswith("Chênh lệch tạm thời"):
                    ref = "tax"
                elif question.startswith("Lợi nhuận thuộc cổ đông"):
                    ref = "eps"
                elif question.startswith(("Chi phí cố định", "Doanh thu {a} triệu, biến phí", "Ngân sách chi phí")):
                    ref = "math"
                yield {"question": question.format(**values), "options": [fmt(n) for n in choices],
                       "answer": 0, "explanation": why + " Kết quả: " + fmt(right) + ".",
                       "source": ref, "type": "theory", "level": level}
