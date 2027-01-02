# Bắt đầu trên laptop

## R6 · Chọn chu kỳ để bắt lỗi TON

Dùng Node 24 từ gốc kho chạy `node examples/timer/explore.js ton.html` với tên tệp mới. Mở HTML bằng trình duyệt có JavaScript. Chọn **Kiểm lựa chọn**. Ba lượt 1, 8, 14 đều bỏ sót lỗi thiếu tiếp điểm Cancel. Thêm lượt 6 rồi kiểm lại. Đổi thời gian quét thành 80 ms và thử tắt xung Cancel. Khi hai mạch cho cùng đầu ra ở mọi lượt, hãy đổi đầu vào trước khi thêm điểm kiểm.

## R6 · Tại sao một mạng kiểm đúng đèn vẫn có thể sai?

Tại gốc kho, dùng Node 24 chạy `node tests/call_pins.js`. Trong bài này Start bật rồi tắt, khối CopyBit sao chép Sense sang Ready và ghi Lamp. Hãy dự đoán việc thêm chân Readyy lên cùng dây mà không bỏ Ready có làm đèn đổi trạng thái không. Bản AN vẫn báo đạt vì chỉ đọc các tham số đã khai báo. R6 chặn ngay lúc đọc. Khi gặp “unsupported CALL pin”, so NameCon với các Parameter của đúng CallInfo theo UId. Tránh xóa dây chỉ để bài kiểm chạy được.

Chạy `node tests/call_generation.js`. Thử đọc `CALL("A", Q=#Left, Q=#Right)`. Trước AP, chỉ còn Q=#Right sau khi phân tích. Hãy xác nhận biến đích với người thiết kế. Nếu cần hai biến, biểu diễn bước sao chép rõ ràng và kiểm riêng cả hai đầu ra.

## Tự dự đoán tám chu kỳ CTU

Từ gốc kho với Node 24, chạy `node examples/counter/practice.js counter.html` với tên mới. Mở tệp bằng trình duyệt hỗ trợ JavaScript. Nhập Value và Done cuối mỗi chu kỳ, chọn Kiểm bài rồi thử Đề tiếp. Nếu đếm thừa lúc Tick giữ mức 1, so hai hàng kề nhau trước khi mở gợi ý. Dùng `node tests/counter_practice.js` để kiểm đáp án. Không cần bridge hoặc kết nối PLC.

## Bài R5 · Đèn có tắt cùng Start không?

Tại gốc kho dùng Node 24 chạy `node examples/inspection/rail.js rail.html` với tên tệp mới. Mở HTML, so Wire #27 và #29 ở ba bảng rồi mở lời giải. Chạy `node tests/rail_sources.js` để kiểm lại 18 đối chứng và 60 thay đổi. Mẫu hoàn toàn tự tạo, chỉ dùng ngoại tuyến.

## Tìm đầu dây bị mất

Chạy `node server/check-xml.js examples/counter/blocks/FB_Batch.xml --wiring`. Wire #37 nối CTU#24.CV với #Value. Sao chép tệp thành `exercise.xml` ngoài thư mục blocks. Chỉ trong bản sao, xóa dòng `<IdentCon UId="28" />` rồi chạy `node server/check-xml.js exercise.xml --wiring`. Lệnh trả mã 1. Tìm `incomplete Wire 37` ở NW1 và đối chiếu phần còn lại của dây. Chạy `node tests/timer_pins.js` để xem số ca bị chặn kể cả khi suite chỉ quan sát một network khác.

Nếu đang xem GitHub, chọn nhánh `research/mcp-autonomous-rd-v3` rồi **Code → Download ZIP**. Cần Node.js 24. Giải nén mã, mở PowerShell trong thư mục chứa package.json. Không cần npm install, khóa API, TIA hay PLC. Dùng thư mục được phép ghi.

## Đếm hai sản phẩm

Với bộ đếm CTU có ngưỡng 2, dự đoán chu kỳ đầu tiên bật Done. Tick lên ở chu kỳ 2, giữ nguyên ở chu kỳ 3, tắt ở 4 và lên lại ở 5. Clear bật ở chu kỳ 1 và 6. Dùng tên báo cáo mới và giữ XML mẫu ngoại tuyến.

```powershell
node server/check-xml.js examples/counter/blocks --wiring
node server/test-project.js examples/counter/suite.json --format html --out counter.html
```

Mở counter.html. Value lần lượt là 0, 1, 1, 1, 2, 0. Done chỉ bật ở chu kỳ 5. Giữ Tick không tạo thêm sườn lên. So Wire #38 với tín hiệu #Batch.Q. Đây là ví dụ V16 tự tạo để kiểm đầu ra Q, chưa kiểm trên TIA. [Phạm vi mô hình](TECHNICAL-SPEC.md).

## Lần theo dây nối

```powershell
node examples/inspection/wiring.js wires.html
node server/check-xml.js examples/inspection/blocks --wiring --format html --out connections.html
```

Mở wires.html, tìm #Ready và #Lamp rồi kiểm xem hai chân in có chung một dây hay không. Nhấn **Xem lời giải** để đối chiếu. Trong connections.html, mở từng network để xem số dây và các đầu nối. Cùng một UId có thể chỉ hai đối tượng khác nhau ở hai network. Muốn xem dây trên bản xuất đào tạo, thay thư mục mẫu trong lệnh thứ hai. Giữ riêng báo cáo vì có thể có tên biến.

Bộ rà hiển thị Wire theo thứ tự XML trong nguồn FlgNet đơn của LAD, kể cả khi mô phỏng bị chặn. Nó chỉ thêm nhãn cho đường dẫn ký hiệu đơn giản, giữ IdentCon khi có chỉ số, địa chỉ tuyệt đối hoặc hằng số. Đầu nối chưa rõ có dấu hỏi. Không suy ra chiều dòng điện, trạng thái tiếp điểm, thứ tự thực thi hay an toàn của mạch từ thứ tự hiển thị.

## Trước khi dùng XML của bạn

Từ thư mục gốc, dùng bản sao XML đào tạo đã được phép đọc. Không cần kết nối Windows bridge. Chạy thử trên thư mục mẫu trước.

```powershell
node server/check-xml.js examples/inspection/blocks
node server/check-xml.js examples/inspection/blocks --format html --out intake.html
node examples/inspection/xml-review.js exercise.html
```

Mở intake.html để xem 4 network đọc đủ. Mở exercise.html để phân biệt ba lỗi được tạo có chủ đích. Có thể thay đường dẫn mẫu ở hai lệnh đầu bằng một tệp .xml hoặc thư mục XML. Tùy chọn `--format json` xuất phân loại từng network. Chọn tên báo cáo mới, để ngoài kho và giữ riêng vì có tên tệp, tên khối và chẩn đoán.

- Mã 0 khi đọc đủ các network LAD, có ít nhất một network và không có tệp cần xem lại. Mã 1 nếu cần kiểm tra thêm, kể cả khi chỉ có tệp dữ liệu. Mã 2 khi sai lệnh, thiếu thư mục hoặc không thể tạo báo cáo.
- Kiểm tra khối thiếu FlgNet trong TIA. Có thể là một network trống. Đối chiếu các kết nối không hỗ trợ với bản gốc. Không xóa network để buộc kết quả đạt.
- Bước này chỉ kiểm khả năng đọc. Các tệp DB, UDT và bảng tag được nhận diện nhưng chưa kiểm nội dung. Xem [số liệu và giới hạn](TEST-REPORT.md). Dùng suite bên dưới để kiểm tiếp CALL, kiểu dữ liệu và hành vi.

## Khi nào Ready bật?

```powershell
node -v
node examples/inspection/lesson.js lesson.html
node server/test-project.js examples/inspection/outputs.json
```

Mở **lesson.html** vừa tạo trên trình duyệt có JavaScript. Có thể chép riêng tệp này sang máy khác. Nếu tệp đã tồn tại, đặt tên mới với đuôi .html. Chương trình giữ nguyên tệp cũ. Không mở tệp template.

1. Xem chu kỳ 4, 5 và 6. Chu kỳ thứ nhất bắt đầu ở 0 ms. Bộ định thời nhận đủ 200 ms vào đầu chu kỳ 5.
2. Chọn **Thiếu phép kiểm**. Tín hiệu vẫn bật ở chu kỳ 5. Dấu ? chỉ phép kiểm bị bỏ. [Ca thử gốc](examples/inspection/outputs.json) yêu cầu kiểm cả hai trạng thái sau khi Ladder đã ghi.
3. Chọn **Timer trễ**. Bản sao trong bộ nhớ dùng 250 ms. Đầu ra sai ở chu kỳ 5, rồi đúng ở chu kỳ 6 khi sản phẩm rời trạm. Chỉ xem cuối bài sẽ bỏ sót sai lệch.

HTML lưu sẵn ba lần chạy mô phỏng từ cùng mẫu XML. Lệnh cuối chỉ kiểm bản gốc. Để xuất báo cáo riêng cho bản gốc, chạy `node server/test-project.js examples/inspection/outputs.json --format html --out inspection-report.html` trong thư mục mới giải nén.

## Tự kiểm tra cài đặt

```powershell
node -v
npm.cmd run test:offline
$d = node benchmarks/scan/run.js --demo
node server/test-project.js "$d/good.json"
node server/test-project.js "$d/bad.json"
node server/test-project.js "$d/bad.json" --format html --out "$d/diagnosis.html"
```

Trên Linux/macOS dùng `npm` và `d=$(node benchmarks/scan/run.js --demo)`, giữ nguyên các lệnh node tiếp theo. Thư mục mới nằm trong reports. Mở diagnosis.html cục bộ. Hai lệnh kiểm bản bad trả mã 1 có chủ đích, bản good trả 0. Lỗi đọc file hoặc tham số CLI trả 2.

## Bài thực hành với van hồi

Khi cơ cấu quay về, cảm biến đi qua vị trí cũ. Yêu cầu là không kích lại van. Sau một scan chuẩn bị, giữ cảm biến cao 5 scan. Bản lỗi thiếu điều kiện chặn. Rotate lên trong scan 2 rồi tự tắt. Tín hiệu trên đồ thị bắt đầu ở 50 ms, kiểm tra cuối scan ở 100 ms. Đọc hai XML trong good và bad để so tiếp điểm. Thử trên bản sao bad.json, đổi expectEachScan thành expect. Lần này cuối bước đúng dù có xung. Ví dụ này chỉ dùng với dữ liệu tổng hợp trong phòng thử.

Khi chạy bài bad, tìm `last write FB_Return NW1`. Đó là lệnh ghi cuối được quan sát trong scan sai. Nếu không có lệnh ghi trực tiếp, hãy kiểm tra trạng thái giữ lại, cách khởi tạo và biến nội bộ. Đừng sửa ngay network này nếu chưa lần ngược tín hiệu vào.

## Đọc kết quả V3

Chạy `node tests/v3_presets.js` và `node benchmarks/validation/review.js` để kiểm tra cài đặt. Mốc U giữ đúng 16 mẫu hợp lệ và chặn cả 36 mẫu có giá trị đặt sai hoặc chưa hỗ trợ. Bộ rà soát có 45/45 phép thử đạt. Dùng `npm.cmd run test:offline` khi ở Windows. Tránh lệnh npm test vì có nhóm gọi Siemens.

Trong suite riêng, bật strictSymbols, khai báo chỉ số mảng và PT/PV rõ ràng. Đặt run bằng số chu kỳ hoặc thời lượng tối thiểu. Với scanMs bằng 50, run bằng "51ms" dùng 2 scan. Sau set, until cần ít nhất một lần thực thi trong hạn. Dùng JSON để xem execution.unexecutedBlocks, blocksWithoutSubsequentCheck và casesWithoutPostScanCheck. Khi danh sách còn phần tử, xem lại nhánh gọi, kích thích và phép kiểm. Xem [những thay đổi tương thích](TECHNICAL-SPEC.md).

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

Có thể dùng lời nhắc sau cho AI.

> Chỉ dùng tia-review. Gọi tia_test_ladder_project với {}. Nếu ok là false, đọc failures, nêu bước, scan, thời điểm cuối scan, điều kiện cần giữ, giá trị thực tế và nơi ghi cuối. Gọi lại với {"format":"json"} khi cần timeline. Phân biệt điều đã quan sát với giả thuyết cần kiểm tra. Không sửa file, không kết nối PLC.

Trả lời đúng với demo phải có bước 2, scan 2, 100 ms, Rotate mong đợi false nhưng nhận true, FB_Return NW1. Phân biệt lỗi gọi MCP (isError) với ca không đạt (structuredContent.ok=false). Chế độ này chỉ nhận format và failureCursor. Nếu có nextFailureCursor, gọi tiếp với {"failureCursor":"giá trị vừa nhận"}. Mỗi trang có tối đa 10 ca lỗi và chạy lại suite từ XML. Khi có báo thay đổi, bắt đầu lại với {}. Nếu thay manifest, khởi động lại server. Hai cờ Node 24 chặn ghi và tạo tiến trình con trong thử nghiệm này, vẫn cho đọc file. Chỉ chọn suite tin cậy đã kiểm tra blockDir, baselineBlockDir và dữ liệu XML. Chế độ này không hạn chế công cụ khác của client hoặc thay thế cách ly hệ thống.

## Khi có TIA Portal hợp lệ

Mở [bộ đối chứng Windows](validation/windows/README.md). Sau khi giải nén gói riêng, mở PowerShell cạnh Lab.cmd. Tạo bảng trống bằng `.\Lab.cmd init "$env:TEMP\lad-observed.csv"`. Khi chưa đo, lệnh check phải trả 2. Đoạn steps chỉ để rà soát trong Test Suite. Gói không truy cập thiết bị.

1. Trên Windows x64, chỉ dùng bản sao dự án đào tạo tách khỏi mạng sản xuất. Ghi phiên bản TIA, update, loại CPU, firmware dự kiến, cấu hình OB và bản sửa. Mở đúng profile V16 hoặc V20. Không nâng cấp bản gốc. Nếu chưa có license hoặc quyền, dừng ở demo.
2. Dùng [Openness tương ứng](docs/reference.vi.md) để xuất block LAD nhất quán khi PLC offline. Chuẩn bị thư mục chỉ có XML đã làm sạch, gồm entry, các đích CALL, DB, UDT và bảng tag cần dùng. Không đưa vào Git. Tạo suite riêng giống good.json, chọn đúng entry, tên biến và kiểu. Dùng strictSymbols, đổi tên thư mục trong blockDir, chạy CLI. Thiếu network, kiểu, giá trị ban đầu hoặc phụ thuộc thì xử lý trước khi đọc kết quả.
3. Nếu đã có Test Suite V20 và PLCSIM Advanced phù hợp, dùng dự án mô phỏng biệt lập S7-1500. Đối chiếu thủ công yêu cầu bằng Application Test, khởi tạo cùng trạng thái, chạy từng cycle rồi assert đầu ra từng lần. Không dùng thời gian chờ trên máy tính để suy ra số scan. Với timer cần ghi cả mốc thời gian thực của runtime. Không suy ra RUN 1 cycle bằng 50 ms. Đối chiếu lại TONR khi IN giữ 1 lúc nhả R, đổi PT, CTUD ở giới hạn. Không dùng verify_suite cho expectEachScan.
4. Lưu cục bộ bảng gồm phiên bản, số scan, thời gian thực/ảo, đầu vào, Q, ET, CV, giá trị kỳ vọng độc lập, kết quả và sai khác đầu. Nếu không có đồng bộ chu kỳ, ghi chưa xác minh. So khớp mô phỏng chưa cho phép SAT, nạp hoặc chạy máy. Tham khảo [phạm vi Siemens](docs/validation/competition.md).

Xem [kết quả](TEST-REPORT.md) và [bàn giao](HANDOVER.md).
