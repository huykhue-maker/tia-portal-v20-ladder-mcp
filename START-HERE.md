# Bắt đầu trên laptop

Nếu đang xem GitHub, chọn nhánh `research/mcp-product-validation-v2` rồi **Code → Download ZIP**. Cần Node.js 24. Giải nén mã, mở PowerShell trong thư mục chứa package.json. Không cần npm install, khóa API, TIA hay PLC. Dùng thư mục được phép ghi.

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

## Kết nối AI chỉ đọc

Dùng ứng dụng hỗ trợ MCP stdio đã có sẵn. Không cần model để chạy CLI. Nếu ứng dụng dùng dạng mcpServers, thêm mục tia-review vào cấu hình hiện có, giữ các mục khác. Ví dụ nếu đã giải nén vào C:/Ladder, chọn đúng thư mục demo vừa tạo thay cho return-demo-XXXXXX. Trên Linux thay cả hai đường dẫn bằng đường dẫn tuyệt đối tương ứng. Không đưa dữ liệu nhạy cảm vào AI bên ngoài.

```json
{
  "mcpServers": {
    "tia-review": {
      "command": "node",
      "args": [
        "--permission",
        "--allow-fs-read=*",
        "C:/Ladder/server/index.js",
        "--offline-review",
        "C:/Ladder/reports/return-demo-XXXXXX/bad.json"
      ]
    }
  }
}
```

Khởi động lại ứng dụng. Tên server trả về phải là tia-ladder-offline-review với duy nhất công cụ tia_test_ladder_project. Nếu chọn nhầm profile 31/29 công cụ, ngắt cấu hình đó trước khi thực hành. Lệnh chạy trực tiếp sẽ đợi JSON-RPC trên stdin. Dùng Ctrl+C để thoát. Sau khi sửa suite, khởi động lại server để đọc manifest mới. XML được đọc lại khi chạy.

Yêu cầu đề xuất cho AI:

> Chỉ dùng tia-review. Gọi tia_test_ladder_project với {}. Nếu ok là false, đọc failures, nêu bước, scan, thời điểm cuối scan, điều kiện cần giữ, giá trị thực tế và nơi ghi cuối. Gọi lại với {"format":"json"} khi cần timeline. Phân biệt điều đã quan sát với giả thuyết cần kiểm tra. Không sửa file, không kết nối PLC.

Trả lời đúng với demo phải có bước 2, scan 2, 100 ms, Rotate mong đợi false nhưng nhận true, FB_Return NW1. Phân biệt lỗi gọi MCP (isError) với ca không đạt (structuredContent.ok=false). Chế độ này không nhận manifestPath từ AI, chỉ cho đổi format. Hai cờ Node 24 chặn ghi và tạo tiến trình con trong thử nghiệm này, vẫn cho đọc file. Chỉ chọn suite tin cậy đã kiểm tra blockDir, baselineBlockDir và dữ liệu XML. Chế độ này không hạn chế công cụ khác của client hoặc thay thế cách ly hệ thống.

## Khi có TIA Portal hợp lệ

1. Trên Windows x64, chỉ dùng bản sao dự án đào tạo tách khỏi mạng sản xuất. Ghi phiên bản TIA, update, loại CPU, firmware dự kiến, cấu hình OB và bản sửa. Mở đúng profile V16 hoặc V20. Không nâng cấp bản gốc. Nếu chưa có license hoặc quyền, dừng ở demo.
2. Dùng [Openness tương ứng](docs/reference.vi.md) để xuất block LAD nhất quán khi PLC offline. Chuẩn bị thư mục chỉ có XML đã làm sạch, gồm entry, các đích CALL, DB, UDT và bảng tag cần dùng. Không đưa vào Git. Tạo suite riêng giống good.json, chọn đúng entry, tên biến và kiểu. Dùng strictSymbols, đổi tên thư mục trong blockDir, chạy CLI. Thiếu network, kiểu, giá trị ban đầu hoặc phụ thuộc thì xử lý trước khi đọc kết quả.
3. Nếu đã có Test Suite V20 và PLCSIM Advanced phù hợp, dùng dự án mô phỏng biệt lập S7-1500. Đối chiếu thủ công yêu cầu bằng Application Test, khởi tạo cùng trạng thái, chạy từng cycle rồi assert đầu ra từng lần. Không dùng thời gian chờ trên máy tính để suy ra số scan. Với timer cần ghi cả mốc thời gian thực của runtime. Không suy ra RUN 1 cycle bằng 50 ms. Đối chiếu lại TONR khi IN giữ 1 lúc nhả R, đổi PT, CTUD ở giới hạn. Không dùng verify_suite cho expectEachScan.
4. Lưu cục bộ bảng gồm phiên bản, số scan, thời gian thực/ảo, đầu vào, Q, ET, CV, giá trị kỳ vọng độc lập, kết quả và sai khác đầu. Nếu không có đồng bộ chu kỳ, ghi chưa xác minh. So khớp mô phỏng chưa cho phép SAT, nạp hoặc chạy máy. Tham khảo [phạm vi Siemens](docs/validation/competition.md).

Xem [kết quả](TEST-REPORT.md) và [bàn giao](HANDOVER.md).
