# A · Kiểm toán 1.4.0 tại 25247c5

Ngày 27-12-2026 UTC, Linux x64 Node 24.22.3, MIT (giữ thông báo bản quyền và giấy phép khi phân phối). Dựa vào mã công khai, không dùng dữ liệu nhà máy. Kiểm tra tĩnh theo luồng và chạy thử có chọn lọc, không phải xác minh từng dòng hay chứng nhận an toàn.

- [PR 1](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/pull/1) tách CI, preview và rollback. [PR 2](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/pull/2) thêm suite nhiều block và sửa deadline. 9308bae, 304ab76, f787b1c bổ sung rào chắn tải, cô lập cache, FIFO, Temp và kiểu. [PR 3](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/pull/3) so từng scan, kiểm tra kiểu và V16. ee76ce0 mở rộng V16, 6e56183 và 3529fa8 thêm benchmark, PLCSIM, motion, HTML. [PR 4](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/pull/4) kiểm tra xung Cancel. API [issues mọi trạng thái](https://api.github.com/repos/huykhue-maker/tia-portal-v20-ladder-mcp/issues?state=all) trả 4 PR đã đóng, không thấy issue độc lập. Đây là bằng chứng phát triển nội bộ.
- Chạy lại thành công `node server/tia_profile.js --check-readme`, `npm run test:offline` (39 đạt, 1 bỏ qua codec C# do thiếu exe, 0 lỗi), `node benchmarks/lad/run.js reference` (6 lời giải đạt, phát hiện 6 biến thể lỗi cố ý, 44.886 byte XML và 1.745 byte DSL định dạng). Các bài latch, trễ, đếm, hysteresis, chọn nhánh, CALL dùng chung trình sinh và mô hình. Chưa đo năng lực AI.
- [Lượt CI TIA tại mốc này](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/actions/runs/50671933624) skipped. Log [f787b1c](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/commit/f787b1c) ghi nhận 1/1 headless isolation TIA ở bản cũ. Đây là báo cáo lịch sử về cô lập dự án, không đủ suy rộng cho từng API hoặc phiên bản mới. Không có lần chạy Siemens, PLCSIM hay PLC vật lý trong kiểm toán này. Không có bằng chứng PLC thật trong tài liệu đã rà.

## Đường dữ liệu

index.js nhận JSON-RPC stdio → tools.js và tia_profile.js lọc schema → handlers.js điều phối FIFO. Lệnh chờ hủy được, lệnh ghi hết giờ có thể đã tác động. bridge_client.js gọi tiến trình .NET x64 và tách cache dự án/PLC. TiaBridge.cs điều phối Openness, snapshot với ExclusiveAccess, compile và xác nhận tải. Ba partial class xử lý HW/Net, Watch/SCL và PLCSIM/reflection. CLI gọi trực tiếp ladder/project.js, không cần bridge.

xml.js và block.js tách CompileUnit, reader.js dựng dòng logic từ Part, Access và Wire. dsl.js, ast.js, catalog.js, gen.js làm chiều ngược. analyzer.js thu truy cập và đồ thị CALL. project_symbols.js kiểm tra kiểu tùy chọn. project.js bác network giải mã thiếu, đệ quy, sai pin và thiếu đích. simulator.js dùng thời gian ảo bước cố định, thực thi flow theo thứ tự, nhớ trạng thái FB, xóa Temp mỗi lần gọi, đọc sườn bằng trạng thái trước, bộ đếm theo sườn, timer dựa thời điểm đầu scan. Không bao phủ ngắt, jitter, bus, khởi động lại có lưu nhớ hay động học trục thật. project_compare.js so mẫu theo watch và assertion, chỉ trả khác biệt đầu tiên. verify_suite dùng đồng hồ thực theo checkpoint, không đồng bộ từng scan.

## 31 công cụ (bỏ tiền tố tia_)

O = đã chạy phần offline, M = kiểm tra giao thức hoặc giả lập bridge, H = liên quan bài isolation lịch sử, U = chỉ thấy mã hoặc schema. Mọi đường Siemens hiện tại và thiết bị thật đều chưa xác minh. Tên nhóm thử đối chiếu tests/run_all.js và các module tests cùng tên. V16 ẩn cross_reference và plcsim_runtime.

|Chức năng|Giá trị|Hoạt động trong mã|Bằng chứng|Giới hạn|Rủi ro|
|---|---|---|---|---|---|
|status|Chẩn đoán|Build và hàng đợi|M FIFO|Chưa DLL|Nhầm trạng thái|
|connect|Phiên TIA|Attach/headless|H isolation|Windows|Sai phiên|
|open_project|Chọn dự án|Mở theo profile|U|Phiên bản|Sai bản|
|save_project|Lưu|Gọi Save|U|Đĩa|Ghi đè|
|close_project|Giải phóng|Đóng, ngắt|H isolation|Phiên chung|Mất sửa|
|project_blueprint|Khảo sát|Lọc nhóm, học kiểu|M modular|Giới hạn số block|Thiếu phụ thuộc|
|list_blocks|Kiểm kê|Liệt kê từ PLC|U|Theo scope|Bỏ sót nhóm|
|read_tags|Tra tag|Đọc bảng|M cache|Khác đọc giá trị|Nhầm địa chỉ|
|upsert_tags|Bảo trì|Thêm, sửa, xóa|U|Cần TIA|Gãy tham chiếu|
|read_db_udt|Hiểu cấu trúc|Export và đọc|O typed XML|Dữ liệu ban đầu|Nhầm với online|
|edit_db_udt|Sửa kiểu|Sinh XML, import/xóa|O DB/UDT, M backup|Chưa import thật|Ảnh hưởng instance|
|read_ladder|Review|DSL, ASCII|O roundtrip|Tập con|Mất metadata|
|patch_ladder_network|Sửa hẹp|Preview và thay network|O surgical, H|Network đọc đủ|Đổi thứ tự|
|edit_block_interface|Sửa chân|Cập nhật member|O nested Struct|Chưa compile|Sai CALL|
|create_ladder_block|Tạo nhanh|Sinh OB/FB/FC|O MCP timed, H|Profile XML|TIA từ chối|
|analyze_ladder|Khoanh vùng|XREF, double coil, impact|O impact, static|Tĩnh|Báo sai|
|rollback_block|Khôi phục|Đối chiếu bản sao|O backup, M delete, H|Không hoàn nguyên cả dự án|Sai scope|
|export_raw|Xem XML|Xuất tài liệu|U|Cần quyền|Lộ IP|
|test_ladder_project|Regression|Suite, diff, coverage, HTML/JUnit|O project, compare, HTML|Chỉ tín hiệu chọn|Bỏ xung giữa expect|
|dry_run_ladder|Thử nhanh|Chạy RAM, báo incomplete|O dry-run|Trace giới hạn|Hiểu nhầm PASS|
|compile|Kiểm tra build|Compiler Siemens|H isolation|Không kiểm hành vi|Tin quá mức|
|sim_prepare|Chuẩn bị thử|Launch và CSV|U|Phụ thuộc cài đặt|Sai mapping|
|download_and_online|Quản lý triển khai|Snapshot, prepare, xác nhận|M bridge_workflow|Không chạy thật|Dừng máy|
|watch_table|Quan sát|CRUD bảng|U|Cần TIA|Sửa bảng chung|
|show_in_editor|Điều hướng|Mở đối tượng|U|Cần UI|Nhầm PLC|
|scl_source|Trao đổi nguồn|Export, import|U|Không mô phỏng SCL|Ghi đè|
|cross_reference|Lần dấu|Truy vấn TIA|U|V20|Nhầm với XREF offline|
|hardware_config|Cấu hình|CPU, module, TO|H thêm PLC|Catalog|Sai phần cứng|
|network_config|Cấu hình mạng|IP, IO system|U|Topology|Mất kết nối|
|plcsim_runtime|Đối chứng ảo|run_sequence, verify_suite|M plcsim_suite|Advanced, checkpoint|Bỏ xung ngắn|
|escape_hatch|API nâng cao|Reflection set/invoke|U|Quyền tiến trình|Ghi ngoài dự kiến|

## Phát hiện cần giải quyết

1. Với FB_StartDelay thay network bằng `NO(#Request) => TONR(#Delay, PT=T#200ms, R=NO(#Cancel)) => COIL(#Ready)`. Giữ Request, 5 scan × 50 ms, Cancel một scan rồi nhả. Tại scan 7 (đầu 300 ms), Ready lên lại ngay, không cảnh báo. Nhánh reset xóa acc nhưng giữ inp và start cũ. Cần đối chứng đặc tả trước sửa.
2. expect chỉ xét cuối bước. until tìm lần đạt, không chứng minh giữ liên tục. Đã có baseline theo scan, có thể tách từng bước và viết expect dày. Muốn chứng minh khoảng cấm xung khi chưa có bản chuẩn phải có yêu cầu độc lập.
3. Không dùng số tool làm thước đo. Thiếu giải mã thì project từ chối nhưng dry-run có thể trả incomplete. Mô hình motion đơn giản, phép toán JS và giá trị mặc định 0 cần thẩm tra. Kiểm tra strictSymbols và kết quả phân tích trước khi diễn giải trace.
