# Ba việc ưu tiên sau V3

|Ưu tiên|Câu hỏi còn mở|Điều kiện chuyển bước|
|---|---|---|
|1 · Đối chiếu runtime|Sườn đầu, giữ trạng thái và timer có khớp Siemens không?|Dùng [bài 8 scan](validation/windows/README.md) với S7-1500 ảo, lưu vết từng scan. Sau đó đo TONR khi nhả reset, đổi PT, CTUD đồng thời ở cận. Cần XML và trace có phiên bản, đồng hồ, trạng thái đầu, không có scan ngoài kịch bản. Giữ cả sai khác.|
|2 · Kiểm tra khả năng đọc XML thực|Bộ đọc chặn quá mức hay bỏ lọt kết nối nào trong export V16 và V20?|Dùng bản sao dự án đào tạo được phép xuất, có CALL, UDT, DB, mảng và timer. So network và operand với TIA. Tạo ví dụ tự viết tối giản cho mỗi sai khác trước khi sửa. Chạy lại codec bridge trên Windows với bản build hợp lệ.|
|3 · Đo giá trị với kỹ sư|So với viết test dày hoặc so XML chuẩn, có giúp tìm lỗi nhanh hơn mà vẫn đúng không?|Thử mù hai bài tương đương theo [phương pháp 0 USD](docs/validation/decision.md). Đảo thứ tự, tính cả chuẩn bị XML, công viết kiểm tra, tỷ lệ bỏ sót, báo sai và thời gian tìm đúng nguyên nhân. Chỉ đánh giá thương mại khi có dữ liệu. Chưa liên hệ ai.|

## Giới hạn đã biết

- Không coi mô phỏng như nghiệm thu FAT/SAT. Chưa có ngắt, jitter, khởi động giữ nhớ, bus, I/O thực, động lực học trục hoặc đánh giá an toàn. Kết quả kiểm tài liệu V20 không tự áp dụng cho V16.
- Đọc FlgNet theo tập con. XML hỏng ngoài mẫu có thể lọt. Network giữ chỗ, DTD, chân tổng hợp hoặc biểu thức cận mảng có thể bị từ chối. Không mô phỏng alias tổng quát giữa địa chỉ tuyệt đối và tag. Mảng phải có chỉ số nguyên được gán trước khi đọc. Counter 64 bit không có mô hình strict.
- Biết block đã chạy trước phép kiểm vẫn chưa đủ để kết luận phép kiểm quan sát đúng đầu ra. Còn cần xem chất lượng assertion, nhánh, trạng thái ban đầu, logic nằm ngoài snapshot và các khối không phải LAD. Ghi cuối chưa chỉ ra nguyên nhân.
- Phân trang chỉ áp dụng cho các ca lỗi của kết quả đang kiểm tra trong MCP chỉ đọc. Mỗi trang đọc lại XML. Cần JSON đầy đủ để xem tất cả so sánh baseline, cảnh báo và timeline. Chưa đo token hoặc thời gian lao động.
