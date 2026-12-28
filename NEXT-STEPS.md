# Bàn giao theo giai đoạn

Sau V3 ưu tiên [đối chứng Windows, XML thật và thử mù với người dùng](BACKLOG.md). Phần dưới ghi lại các bước trước đó của V2.

- Sau A · Đối chiếu TONR và nhu cầu kiểm tra giữa hai mốc.
- Sau B · Đối chiếu công cụ Siemens và các hướng đầu tư.
- Sau C · Chốt giao diện và điều kiện dừng trước khi sửa mã.
- Sau D · Triển khai expectEachScan và regression theo đặc tả.
- Sau E · So sánh 25247c5 bằng bảng giá trị viết trước.
- Sau F · Bàn giao bài thực hành, đối chiếu runtime và thử người dùng khi đủ điều kiện.
- Sau G · Thực hiện hai tiêu chí bổ sung trong TECHNICAL-SPEC.md.
- Sau H · Thử profile chỉ đọc với JSON-RPC rồi đóng gói.
- Sau I · Xác minh bản đóng gói và các commit trên GitHub.

## Sau bàn giao

1. Ưu tiên kiểm tra độc lập 5 phép dò mô hình theo START-HERE.md. Ghi phiên bản, trạng thái khởi tạo và sai số thời gian. Nếu khác, giữ trace cục bộ và công bố riêng ca tổng hợp được phép dùng.
2. Kiểm tra XML do Siemens xuất và phát lại bộ thử trên Windows trước khi đề xuất hợp nhất. Cần có sẵn license hợp lệ. Không suy từ kiểm tra XML tự sinh sang khả năng nhập, compile hoặc vận hành PLC.
3. Thử mù cách viết dày so với khoảng trên hai bài có độ khó tương đương, tính cả thời gian lấy XML. [Ngưỡng dừng và phép thử chi phí 0](docs/validation/decision.md). Chưa tiếp cận khách hàng hoặc triển khai dịch vụ.
- Sau J · Chưa xác minh Siemens, cần đối chiếu trước khi cân nhắc hợp nhất. Xem các bước trên.
