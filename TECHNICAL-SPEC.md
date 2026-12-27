# Phạm vi và tiêu chí nghiệm thu

Giữ MIT, Node 24, stdio, CLI và hai profile hiện có. Không phụ thuộc model, không thêm thư viện. [Quyết định](docs/validation/decision.md) và [hợp đồng expectEachScan](docs/validation/scan-checks.md) mô tả kiểm tra Bool mỗi scan, giới hạn và cách xử lý lỗi. [Benchmark](benchmarks/scan/README.md) ghi cổng thử và đối chứng.

## Vòng phản biện sau F

1. Tại lần sai đầu tiên của mỗi biến, lưu lastWrite gồm block và network (từ 1) của lệnh ghi mô phỏng cuối cùng vào biến đó **trong cùng scan**. Nếu không quan sát lệnh ghi, trả null. Không dùng site của scan trước, set của suite, hay biến local cùng tên trong frame khác. Ghi đầu ra từ CALL vào biến caller phải chỉ đúng nơi gọi. Dữ liệu giới hạn trong một scan, không đòi trace. Hiển thị ở MCP summary, JSON, text, HTML và JUnit. Kiểm bằng bảng network viết tay của 7 lỗi × 2 profile, trường hợp giữ giá trị và CALL. Không suy luận căn nguyên từ vị trí ghi.
2. Chế độ MCP tùy chọn `node server/index.js --offline-review <suite.json>` chỉ công bố và thực thi tia_test_ladder_project, chỉ nhận format summary hoặc json, luôn chạy toàn bộ suite đã chỉ định khi khởi động. Không tải bridge, không đọc đường dẫn do model chọn hay ghi file. Bác tham số thừa, live, outHtmlPath, chọn file khác và tool khác. Thiếu file phải báo lỗi, không tự chuyển sang chế độ đầy đủ. Thử thật qua JSON-RPC stdio, giữ profile mặc định 31/29 công cụ. Suite và XML do người vận hành chọn phải đáng tin, đây không phải sandbox của hệ điều hành.

Mọi lần thử dùng file tổng hợp, thuật toán thủ công hoặc bridge giả. Không kết nối thiết bị. Điều kiện dừng là sai oracle, làm hỏng kiểm thử cũ hoặc biểu diễn kết quả không đúng mức bằng chứng.
