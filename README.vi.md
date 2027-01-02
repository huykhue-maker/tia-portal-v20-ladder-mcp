# Kiểm thử Ladder và kết nối MCP với Siemens TIA Portal

Tạo bài [lần theo dây nối](START-HERE.md) bằng `node examples/inspection/wiring.js wires.html`. Thêm `--wiring` khi rà bản xuất đào tạo để xem từng dây, kể cả khi chưa thể mô phỏng. Báo cáo có thể chứa tên biến.

Chạy `node server/check-xml.js examples/inspection/blocks --format html --out intake.html` để rà toàn bộ network trước khi mô phỏng. [Cách đọc báo cáo](START-HERE.md).

[Thực hành sáu chu kỳ](START-HERE.md) bằng `node examples/inspection/lesson.js lesson.html`. Mở tệp HTML vừa tạo và xem lúc nào thiếu phép kiểm, lúc nào đầu ra sai.

[Bắt đầu V3](START-HERE.md) · [Kết quả kiểm thử](TEST-REPORT.md) · [Đối chứng trên Windows](validation/windows/README.md). Nhánh nghiên cứu phục vụ kiểm tra ngoại tuyến. Chưa kiểm chứng vận hành Siemens hoặc PLC vật lý.

[English](README.md) · [Tài liệu kỹ thuật](docs/reference.vi.md) · [Bộ bài kiểm thử](benchmarks/lad/README.md) · [Đóng góp](CONTRIBUTING.md)

Đọc chương trình Ladder từ XML SimaticML, kiểm tra thay đổi và theo dõi tín hiệu theo từng chu kỳ quét PLC. Phần mô phỏng chạy bằng Node.js. Nếu cần làm việc với dự án TIA Portal trên Windows, máy chủ MCP có thể gọi cầu nối C# qua Siemens Openness.

## Nếu bỏ sót tín hiệu hủy, đầu ra sẽ bật lúc nào?

Giả sử một trạm chỉ được báo `Ready` sau khi nhận yêu cầu liên tục trong 200 ms. Nếu có lệnh `Cancel` dù chỉ trong một chu kỳ quét, bộ định thời phải đếm lại từ đầu. Biểu thức Ladder của ví dụ như sau.

```text
NO(#Request) & NC(#Cancel) => TON(#Delay, PT=T#200ms) => COIL(#Ready)
```

![Xung Cancel kéo dài từ 100 đến 150 ms. Ready bật tại 350 ms ở bản đúng và 200 ms ở bản thiếu tiếp điểm Cancel.](examples/timer/trace.svg)

Xung hủy kết thúc ở mốc 150 ms. Bộ định thời đếm lại và bật `Ready` tại 350 ms. Nếu bỏ tiếp điểm thường đóng `NC(#Cancel)`, đầu ra bật **sớm 150 ms**. Đến cuối phép thử, cả hai bản đều tắt đầu ra. Chỉ kiểm tra trạng thái cuối sẽ bỏ sót lỗi này.

### Tự chạy ví dụ

Cần Node.js 24. Có thể chạy trên máy chưa cài TIA Portal, không cần tải gói npm, dùng khóa API hay nối PLC.

Trên GitHub, chọn **Code → Download ZIP** ở nhánh đang đọc rồi giải nén, hoặc dùng Git để lấy đúng nhánh đó. Mở terminal tại thư mục gốc của dự án.

```sh
node examples/timer/compare.js
```

Chương trình in hai dòng cho XML V16 và V20. Mỗi dòng cần có `reference PASS` và `missing Cancel detected`. [Kịch bản](examples/timer/suite.json) kiểm tra đầu ra trước, tại và sau ngưỡng. Đồ thị ghi mốc đầu chu kỳ. Chương trình đối chiếu kết quả ở cuối chu kỳ 50 ms đó.

## Kiểm thử dự án ngoại tuyến

```sh
node server/test-project.js examples/inspection/suite.json
node server/test-project.js examples/inspection/suite.json --format html --out reports/inspection.html
node server/test-project.js examples/typed-inspection/suite.json --format json
npm run test:offline
```

Mở `reports/inspection.html` để xem đồ thị. Hai bộ inspection và typed-inspection có ba ca kiểm thử mỗi bộ. Để thử chương trình của mình, hãy sao chép thư mục mẫu, thay XML bằng dữ liệu đã loại bỏ thông tin nhạy cảm rồi chỉnh đầu vào, kết quả mong đợi và chu kỳ quét trong `suite.json`. Giữ đủ các khối được gọi từ khối chính.

| Việc cần làm | Ví dụ hoặc hướng dẫn |
| --- | --- |
| Theo dõi lệnh gọi giữa các khối | [Khối FB, FC và bộ định thời](examples/inspection/suite.json) |
| Kiểm tra kiểu và giá trị ban đầu | [DB, UDT và bảng tag](examples/typed-inspection/suite.json) |
| So sánh hai phiên bản | [Tìm chu kỳ đầu tiên có sai khác](docs/reference.vi.md#offline-tests) |
| Đánh giá thay đổi do AI tạo ra | [Sáu bài mẫu và sáu biến thể sai](benchmarks/lad/README.md) |

Bộ bài mẫu chạy lại lời giải đã biết. Phép đo kích thước so sánh số byte UTF-8 của XML và văn bản. Muốn đo token, cần nhật ký sử dụng của mô hình. Nếu kiểm thử cầu nối bị bỏ qua, phần tích hợp đó vẫn chưa được xác minh.

Dùng [expectEachScan](docs/validation/scan-checks.md) trong suite ngoại tuyến với `strictSymbols: true` để kiểm tra Bool sau từng chu kỳ. Ví dụ `{"run":5,"expectEachScan":{"#Rotate":false}}` sẽ báo nếu van có lệnh bật trong bất kỳ chu kỳ nào trong năm chu kỳ, kể cả khi cuối bước đã tắt.

## Dùng với ứng dụng hỗ trợ MCP

Để AI chỉ chạy một suite đã chọn, xem [bài thực hành và cấu hình chỉ đọc](START-HERE.md). Cấu hình dưới đây mở profile đầy đủ, bao gồm các công cụ có thể ghi.

Máy chủ dùng JSON-RPC qua stdio. Với ứng dụng hỗ trợ dạng cấu hình `mcpServers`, thay đường dẫn dưới đây bằng đường dẫn tuyệt đối trên máy.

```json
{
  "mcpServers": {
    "tia-ladder": {
      "command": "node",
      "args": ["/duong-dan/tia-portal-v20-ladder-mcp/server/index.js"]
    }
  }
}
```

Thử `tia_test_ladder_project` với `manifestPath` trỏ đến đường dẫn tuyệt đối của bộ kiểm thử inspection. Khi tạo khối để xem trước, đặt `importToTia: false`. Máy chủ cũng có thể ghi tệp và sửa dự án kỹ thuật. Chỉ cấp quyền cần thiết cho tác vụ đang làm.

### Phiên bản TIA Portal

<!-- tia-profile:start -->
| Danh mục MCP | V16 | V20 |
|---|---|---|
| Số công cụ công bố | 29 | 31 |
| Công cụ ngoài cấu hình | `tia_cross_reference`, `tia_plcsim_runtime` | — |
<!-- tia-profile:end -->

Mặc định là V20. Để mở dự án trên Windows, xem [hướng dẫn cài cầu nối](docs/reference.vi.md#windows-setup). Dùng bản sao dự án riêng khi thử tích hợp. PLCSIM Advanced cần môi trường chạy tương ứng. Kết quả mô phỏng chưa xác nhận được thời gian đáp ứng của thiết bị hay điều kiện nghiệm thu tại hiện trường.

## Phát triển

- [Kiến trúc, danh sách công cụ và cú pháp Ladder](docs/reference.vi.md)
- [Hướng dẫn đóng góp ca kiểm thử](CONTRIBUTING.md)
- [Quy trình cho trợ lý lập trình](skill/SKILL.md)

## Người duy trì và đóng góp

[Nguyễn Huy Khuê](https://github.com/huykhue-maker) duy trì dự án này. Liên hệ <huykhue.professional@gmail.com> để trao đổi về kỹ thuật và tích hợp. Với lỗi có thể tái hiện, hãy mở [GitHub Issue](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/issues). Nếu phát hiện vấn đề bảo mật, hãy [báo riêng](SECURITY.md).

[nguyenthanhlongxtlctybg-del](https://github.com/nguyenthanhlongxtlctybg-del) đã đóng góp [chức năng xem trước và khôi phục XML ngoại tuyến](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/pull/1), [kiểm thử dự án qua CLI và MCP](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/pull/2), [kiểm thử hồi quy với dữ liệu có kiểu và cấu hình V16 ban đầu](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/pull/3).

Dự án độc lập theo [giấy phép MIT](LICENSE). Siemens không tài trợ hoặc bảo trợ dự án này. Phần mềm Siemens cần giấy phép riêng.
