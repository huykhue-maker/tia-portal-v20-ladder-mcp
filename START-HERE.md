# Bắt đầu trên laptop

Cần Node.js 24. Giải nén mã, mở PowerShell trong thư mục chứa package.json. Không cần npm install, khóa API, TIA hay PLC. Dùng thư mục được phép ghi.

```powershell
node -v
npm.cmd run test:offline
$d = node benchmarks/scan/run.js --demo
node server/test-project.js "$d/good.json"
node server/test-project.js "$d/bad.json"
node server/test-project.js "$d/bad.json" --format html --out "$d/diagnosis.html"
```

Trên Linux/macOS dùng `npm` và `d=$(node benchmarks/scan/run.js --demo)`, giữ nguyên các lệnh node tiếp theo. Thư mục mới nằm trong reports. Mở diagnosis.html cục bộ. Hai lệnh kiểm bản bad trả mã 1 có chủ đích, bản good trả 0. Lỗi đọc file hoặc tham số CLI trả 2.

**Bài thực hành.** Khi cơ cấu quay về, cảm biến đi qua vị trí cũ. Yêu cầu là không kích lại van. Sau một scan chuẩn bị, giữ cảm biến cao 5 scan. Bản lỗi thiếu điều kiện chặn. Rotate lên trong scan 2 rồi tự tắt. Tín hiệu trên đồ thị bắt đầu ở 50 ms, kiểm tra cuối scan ở 100 ms. Đọc hai XML trong good và bad để so tiếp điểm. Thử trên bản sao bad.json, đổi expectEachScan thành expect. Lần này cuối bước đúng dù có xung. Đây là ví dụ tổng hợp, không phải chương trình điều khiển để triển khai.

**Tra cứu.** Khi chạy bài bad, tìm `last write FB_Return NW1`. Đó là lệnh ghi cuối được quan sát trong scan sai. Nếu không có lệnh ghi trực tiếp, hãy kiểm tra trạng thái giữ lại, cách khởi tạo và biến nội bộ. Đừng sửa ngay network này nếu chưa lần ngược tín hiệu vào.
