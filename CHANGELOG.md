# Thay đổi trên nhánh nghiên cứu từ 1.4.0

## V3 · nhánh nghiên cứu chưa phát hành

- L, M, R sửa bộ nhớ cạnh và chặn FlgNet mơ hồ hoặc trống. N, O, U siết thời gian, mảng, giá trị đặt và lỗi truyền chân.
- P báo khoảng trống thực thi và chặn kế hoạch thiếu bằng chứng. Q thêm [bài đối chứng Windows](validation/windows/README.md). S bổ sung [benchmark](benchmarks/validation/README.md). T thêm phân trang ca lỗi cho MCP chỉ đọc.
- Lưu ý chuyển đổi ở [đặc tả](TECHNICAL-SPEC.md). Suite dùng khóa riêng, duration được làm tròn gần nhất, giả định đọc đầu ra cũ, network giữ chỗ hay giá trị mặc định ngầm có thể đổi kết quả. Giữ MIT và phiên bản package.

## V2

Chưa phát hành. Giữ nguyên giấy phép, phiên bản package và giao diện mặc định.

- 6262d78 đến 7466e25 · Kiểm toán, dữ liệu nhu cầu, chấm điểm, quyết định thu hẹp.
- 5d214e0 · Thêm expectEachScan cho suite strict offline. Sửa TONR, lấy mẫu PT, CTUD ở giới hạn trên. Cảnh báo motion xấp xỉ, ẩn waveform thiếu dữ liệu và sửa hiển thị scanMs. Các thay đổi thời gian có thể đổi kết quả suite cũ.
- a00d60a · Thêm 7 cặp ca kiểm tra, demo tạo XML, 5 ca dò mô hình trên hai profile và kết quả so 25247c5.
- H · Thêm lastWrite cho lỗi expectEachScan, theo dõi mỗi lần ghi trong scan hiện tại.
- I · Thêm --offline-review chỉ đọc một suite qua stdio. Profile đầy đủ vẫn nhận outHtmlPath nên đã sửa annotation để phản ánh khả năng ghi đè. Chạy không tham số hoặc với --stdio giữ profile đầy đủ. Cờ không nhận diện sẽ báo lỗi để tránh mở nhầm profile.
- J · Chốt hướng dẫn, hồ sơ chạy sạch và dữ liệu so sánh bản cuối. Mã chạy giữ nguyên từ a808020.
