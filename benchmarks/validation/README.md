# Kiểm tra lại V3

Chạy ở gốc repository bằng Node 24. Dùng bản Git V2 tin cậy. Tham số thư mục có thể chạy mã của bản đó. Dùng Git Bash hoặc Bash.

```bash
old=$(mktemp -d)
git archive 2b4ab6c4223de867b768bfe733e88964fb40dfaf | tar -x -C "$old"
node benchmarks/validation/review.js
node benchmarks/validation/mutations.js
node benchmarks/validation/mcp.js "$old"
node benchmarks/scan/run.js --before "$old"
node benchmarks/lad/run.js reference
```

review.js dùng nhóm kịch bản viết riêng khi kiểm toán, không đọc kết quả mong đợi từ mã mô phỏng. Để xem các phép thử bị bác, chạy thêm các lệnh dưới đây. Từng lệnh phải trả mã khác 0 trên V2 và trả 0 nếu bỏ đối số thư mục để thử V3.

```bash
node benchmarks/validation/review.js "$old"
node tests/v3_model.js "$old"
node tests/v3_xml.js "$old"
node tests/v3_timing.js "$old"
node tests/v3_arrays.js "$old"
node tests/v3_execution.js "$old"
node tests/v3_presets.js "$old"
```

mutations.js tạo bản sao tạm, kiểm tra từng nhóm gốc trước khi thay đúng một vị trí mỗi lần. Chỉ đếm lỗi assertion, không tính lỗi cú pháp hay timeout là phát hiện. Khi đổi cấu trúc nguồn có thể phải cập nhật vị trí. Kết quả phản ánh 15 thay đổi chọn trước, không phải độ bao phủ tổng thể.

mcp.js chạy cùng XML V20 tổng hợp, đầu ra tự đảo mỗi scan, 12 ca × 500 scan, kỳ vọng giữ tắt. Cả 12 ca đều sai từ scan 1, mỗi ca 250 vi phạm. Đo byte UTF-8 của cả dòng phản hồi JSON-RPC thật, gồm dấu xuống dòng, structuredContent và text. Thời gian riêng cho handleTool trong cùng tiến trình, gồm đọc XML, chạy, tạo text. Xoay thứ tự, bỏ 3 vòng đầu rồi lấy trung vị 9 vòng. Không tính khởi động, truyền tin, công sức kỹ sư, token hoặc chi phí model.

Ở V3, next là trang thứ hai. Trường allFailurePagesBytes cộng hai dòng phản hồi, chưa gồm request. Hai trang có đủ 12 lỗi đầu theo ca, không chứa waveform. JSON đầy đủ có timeline. Từng trang chạy lại suite, không cộng các trung vị thành một thời gian thực đo.

[Số liệu lưu trong Git](results.json) lấy từ 2b4ab6c và bản sạch 3acd69b. Hai trường scan là hai lần chạy nội bộ từng phiên bản. Bảng ở mục T của TEST-REPORT.md là phép đo handler trước đó trên cùng kịch bản. Kích thước phản hồi giống nhau, thời gian khác giữa các lượt.
