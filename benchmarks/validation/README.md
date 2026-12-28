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

## W và X · Thử lỗi lọt qua phép kiểm

Chạy ở thư mục gốc trên Linux x64, Node 24.22.3, 28-12-2026. Chỉ dùng mã Git tin cậy.

```sh
old=$(mktemp -d)
git archive b8cfbc062e6f7deda033c106bb93397aeeb3ed5b | tar -x -C "$old"
node tests/v3_text.js "$old"    # expected exit 1, old runner
node tests/v3_text.js
node benchmarks/validation/outputs.js "$old"
node tests/output_evidence.js
```

[Chuỗi](../../tests/v3_text.js) kiểm cùng 9 cặp mã trên XML tự sinh V16/V20. Kiểm bằng so khớp ký tự đã định trước, ví dụ 001 khác 1. Trên V, 14/18 ca đúng bị bác, 16/24 ca cố tình sai vẫn qua. Bản W còn 0 và 0. Xem [giới hạn chuỗi](../../TECHNICAL-SPEC.md).

[Đầu ra](outputs.js) đặt trước 5 bảng trạng thái. Đảo chiều loại cả hai lệnh nếu đồng thời, đèn ưu tiên lỗi rồi vàng, bơm giữ trạng thái đến đầy hoặc ngắt, xi lanh dừng khi hết hạn hoặc tới cuối hành trình, băng tải không chuyển hướng khi kẹt. Timeout là tín hiệu vào mẫu. Mỗi hàng là một lần quét. Mỗi bảng chạy trên hai profile XML nội bộ. Cùng mã LAD, kích thích, watch và phép kiểm cho hai phương pháp. Chỉ bổ sung danh sách đầu ra và hai trạng thái bắt buộc cho từng ca ở X.

|Kết quả trên 40 ca|V không khai báo|X có requireOutputs|
|---|---:|---:|
|Đủ phép kiểm, đạt|10/10|10/10|
|Đảo giá trị kỳ vọng đầu tiên, phát hiện|10/10|10/10|
|Chỉ kiểm đầu vào hoặc thiếu kiểm mức cao, vẫn được tính đạt|20/20|0/20|
|Thiếu phép kiểm được ghi unverified|0/20|20/20|
|Trung vị ms cho 40 ca, một lần đo|9,11|10,95|

Đo runProject không trace, không tính phát sinh XML, 3 vòng làm nóng, 9 vòng luân phiên thứ tự. Bỏ đối số thư mục để đo chi phí bật và tắt trên cùng bản. Phép thử có chủ đích, các lỗi lặp lại giữa hai profile, không phải 20 lỗi chương trình. Viết đủ expect trước đây cũng kiểm được trạng thái đúng. Cải tiến giúp thấy khi người sửa xoá nhầm phép kiểm. Xoá luôn điều kiện requireOutputs vẫn làm mất ràng buộc. Nên duyệt riêng suite trong Git. Chưa đo trên TIA hoặc với người dùng.
