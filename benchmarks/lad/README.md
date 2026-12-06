# Benchmark agent lập trình LAD

Bộ chuẩn có sáu đề tổng hợp dựa trên các bài LAD thường gặp. Mỗi đề có ba yêu cầu và một suite cố định. Yêu cầu kiểm tra cả giá trị biên, trạng thái sau khi nhả tín hiệu và thứ tự ưu tiên trong cùng scan.

| Đề | Trọng tâm |
|---|---|
| `motor-latch` | Chốt Start/Stop và ưu tiên Stop |
| `start-delay` | TON 200 ms, hủy khi đang đếm và khởi động lại |
| `batch-counter` | Cạnh lên, ngưỡng đếm và Reset ưu tiên |
| `hysteresis` | Biên 70/80 và giữ trạng thái trong vùng trễ |
| `diverter` | Chọn hai ngõ ra theo Permit và thứ tự ưu tiên |
| `quality-call` | FB gọi FC, truyền chân và kiểm tra hai biên |

## Xác minh bộ chuẩn

```powershell
node benchmarks/lad/run.js reference
```

Lệnh này tạo XML qua MCP ở chế độ offline, chạy các suite và thử một biến thể sai cho mỗi đề. Báo cáo `reference-replay` đo số lượt gọi MCP, byte phản hồi và thời gian tạo XML cộng với nghiệm thu. Thời gian đo bắt đầu sau khi server MCP đã khởi động. Token được ghi `null` vì chương trình tham chiếu đã có sẵn.

## Đo agent

1. Xuất đề bằng `node benchmarks/lad/run.js prompts`. Giữ `benchmarkSha256` và chỉ gửi phần `prompt` vào từng lượt làm bài. Khi so hai phiên bản, giữ cùng đề, model, cấu hình, quyền công cụ và ngân sách sửa.
2. Lưu XML mỗi lần agent nộp ở một thư mục riêng. Yêu cầu agent tạo XML offline với `importToTia: false`. Dùng cùng bộ nghiệm thu để trả lỗi cho agent giữa các lần nộp.
3. Ghi dữ liệu từng lần nộp vào `agent-run.json`. `wallMs` là thời gian thực của riêng lần đó, gồm phần sinh hoặc sửa và kiểm tra mà bạn đã đo. Với nhật ký `codex exec --json`, dùng `codexJsonl` để đọc token từ sự kiện hoàn tất và đếm các mã lượt gọi MCP. Giữ riêng một file log cho mỗi lần nộp. Bạn cũng có thể truyền trực tiếp số đo từ client qua `mcpCalls`, `inputTokens`, `outputTokens` và `cachedInputTokens`. [Định dạng JSONL của Codex](https://learn.chatgpt.com/docs/non-interactive-mode#make-output-machine-readable)

```json
{
  "benchmarkSha256": "<lấy từ lệnh prompts>",
  "tasks": {
    "motor-latch": [
      { "blockDir": "motor-latch/attempt-1/blocks", "wallMs": 5000, "codexJsonl": "motor-latch/attempt-1/events.jsonl" },
      { "blockDir": "motor-latch/attempt-2/blocks", "wallMs": 3000, "codexJsonl": "motor-latch/attempt-2/events.jsonl" }
    ]
  }
}
```

```powershell
node benchmarks/lad/run.js score agent-run.json
```

Thư mục XML và log tính theo vị trí file `agent-run.json`. Công cụ chấm bằng bộ suite đi kèm benchmark và kiểm tra SHA-256 trước khi chạy. Kết quả `agent-record` gồm tỷ lệ đạt lần đầu trên toàn bộ số đề, số vòng sửa, tổng lượt gọi/token và thời gian đến lần đạt đầu tiên. Đề chưa làm vẫn có trong mẫu số. Thời gian và token thiếu được ghi `null`. `verificationMs` đo riêng việc chấm lại XML, còn `timeToPassMs` cộng số đo `wallMs` đã nhập tới lần đầu đạt.

Mã thoát `0` khi tất cả đề đạt, `1` khi còn đề chưa đạt hoặc đối chứng sai lọt qua, và `2` khi dữ liệu benchmark hoặc tham số sai. Để giữ khả năng so sánh với các lần chạy cũ, lưu prompt, suite và báo cáo cùng mã SHA-256 tương ứng.
