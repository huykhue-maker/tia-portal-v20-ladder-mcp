# Nghiên cứu sản phẩm · 27-12-2026 UTC

[Vòng V3](DECISIONS.md) bổ sung nguồn về RUN, Test Suite, Openness, IEC 61131-3, kiểm thử theo scan, công cụ AI và giao thức MCP. [Đo thực nghiệm](benchmarks/validation/README.md) tập trung vào nguy cơ kết luận sai khi đánh giá thay đổi LAD. Nhu cầu trả tiền vẫn là giả thuyết.

- [Kiểm toán, lịch sử và 31 công cụ](docs/validation/audit.md)
- [Nhu cầu, cộng đồng, khảo sát doanh nghiệp, tin tuyển dụng và độ tin cậy](docs/validation/needs.md)
- [Tài liệu hãng, các giải pháp thay thế và chín ý tưởng](docs/validation/competition.md)
- [Quyết định 2, giả thuyết giá trị và cách thử nhu cầu 0 USD](docs/validation/decision.md)

Bằng chứng mạnh nhất là một lỗi có thể thoát kiểm tra thưa. Cách viết dày và so với bản chuẩn đã hiệu quả trên mẫu. Cải tiến nhắm vào việc mô tả khoảng cần giữ bằng ít bước hơn. Chưa có số liệu người dùng hay doanh thu. Thay đổi trọng số nghiêng mạnh về AI có thể đảo thứ hạng.

Sau [benchmark](benchmarks/scan/README.md), ca stale-permit cho thấy nơi ghi đầu ra và nơi phát sinh sai lệch có thể khác nhau. Cần báo vị trí ghi để tra cứu, tránh kết luận nguyên nhân. Ở a00d60a, server/index.js quảng bá toàn bộ profile và gợi ý kết nối TIA ngay cả khi chỉ cần đọc kết quả. server/tools.js gắn readOnlyHint cho tia_test_ladder_project nhưng handler còn nhận outHtmlPath và live. Nên tách một cách chạy chỉ đọc cho bài thực hành. Đây là nhận định kỹ thuật từ mã, chưa xác minh nhu cầu mua.
