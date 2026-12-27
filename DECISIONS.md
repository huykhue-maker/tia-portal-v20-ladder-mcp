# V3 · Quyết định và tiêu chí trước triển khai

Tiếp nối [V2](DECISION-LOG.md) tại 2b4ab6c. Ưu tiên theo mức thiệt hại của kết luận sai, bằng chứng, chi phí, khả năng kiểm chứng và phần khác biệt khi chưa có TIA. Giữ MIT, Node 24, không dùng API tính phí. Không thay quyền điều khiển.

|Thứ tự|Lý do chọn|Tiêu chí bằng dữ liệu độc lập|
|---|---|---|
|P0 đọc XML|Network bị giải mã thiếu có thể được chấm đạt. Chi phí cục bộ, kiểm bằng đột biến.|Giữ nguyên XML đúng V16/V20. Mẫu thiếu dây, chân sai, trùng hoặc đảo không hỗ trợ phải bị bác hoặc đánh dấu incomplete. Không treo khi XML cụt.|
|P0 timing|Một bước chạy thiếu scan hoặc kiểm giá trị cũ ngay sau đổi đầu vào có thể PASS nhầm.|Thời lượng dương lấy số scan nhỏ nhất bao phủ yêu cầu. Deadline không vượt giới hạn. Suite strict phải thực thi sau thay đổi trước khi kết luận until. Giữ khả năng đọc trạng thái ban đầu có chủ ý ở dry-run.|
|P0 dữ liệu|Sườn dùng sai bộ nhớ trải qua DB, UDT, bit hoặc CALL. Chỉ số động vượt mảng có thể trả 0 ngầm.|Dùng bảng cạnh liên tiếp và seed cố định. Kiểm giá trị đầu, ghi nhớ qua scan, bit lân cận, frame độc lập và lỗi vượt biên có vị trí, không báo PASS.|
|P0 bằng chứng nghiệm thu|Nạp XML vào bộ nhớ chưa chứng minh block đã được gọi.|Tách khối đã đọc với đã chạy. Không cho kiểm tra chỉ tại khởi tạo hoặc thiếu block thực thi trở thành căn cứ chuẩn bị tải. Chỉ kiểm bằng bridge giả.|
|P1 đối chứng|Khó đối chiếu trên Windows khi thiếu bộ mẫu và bảng kỳ vọng.|Gói offline riêng chạy không cần npm install. Phân biệt chưa đo, thiếu dữ liệu, lệch giá trị, kết quả tự khai. Không truy cập thiết bị.|
|Để sau|Sinh mã tự động hoặc thêm nhiều API online tăng chi phí và rủi ro, khó xác nhận chính xác.|Tái đánh giá sau khi có trace độc lập và dữ liệu sử dụng thực.|

## Tài liệu tra cứu 27-12-2026 UTC

- [IEC 61131-3:2025](https://webstore.iec.ch/en/publication/68533) trang giới thiệu công khai xác nhận phạm vi LD. Không truy cập nội dung trả phí hoặc khẳng định tuân thủ toàn bộ tiêu chuẩn.
- Siemens V20 [RUN và ASSERT](https://docs.tia.siemens.cloud/r/en-us/v20/tia-portal-test-suite/application-test/basic-instructions) ghi rõ thời gian tối thiểu. [Application Test](https://docs.tia.siemens.cloud/r/en-us/v20/tia-portal-test-suite/application-test/test-case-execution/introduction) yêu cầu Test Suite và PLCSIM Advanced. [Openness export](https://docs.tia.siemens.cloud/r/en-us/v20/tia-portal-openness-api-for-automation-of-engineering-workflows/export/import/importing/exporting-data-of-a-plc-device/blocks/exporting-blocks) yêu cầu project mở, PLC offline, block nhất quán. Không lấy khả năng đọc XML tự sinh làm bằng chứng import.
- [MCP tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools) yêu cầu coi annotation từ server chưa tin cậy là dữ liệu chưa tin cậy, khuyến nghị giữ cả JSON dạng text và structuredContent. Giữ phân quyền ở dispatcher, đo byte thật thay vì quy đổi token.
- [TcUnit #262](https://github.com/tcunit/TcUnit/issues/262) và [PLC Talk](https://www.plctalk.net/forums/threads/switch-initiates-solenoid-twice.150391/) là ví dụ thực về quản lý chu kỳ và kích lặp. [CycleBench](https://arxiv.org/abs/2610.28675) đối chiếu ST theo scan. [Eigen 2.3](https://docs.tia.siemens.cloud/r/en-us/v2.3.0/eigen-engineering-agent/eigen-engineering-agent/key-capabilities-of-the-eigen-engineering-agent) đã mô tả sinh test LAD/SCL. Ưu tiên chuẩn độc lập và thông báo thiếu bằng chứng. Xem [đối chứng V2](docs/validation/competition.md).

- L · Dùng cùng đường đọc/ghi toán hạng như contact sườn. [P_TRIG](https://docs.tia.siemens.cloud/r/en-us/v20/lad-s7-1200-s7-1500/bit-logic-operations-s7-1200-s7-1500/p_trig-scan-rlo-for-positive-signal-edge-s7-1200-s7-1500) và [N_TRIG](https://docs.tia.siemens.cloud/r/en-us/v20/lad-s7-1200-s7-1500/bit-logic-operations-s7-1200-s7-1500/n_trig-scan-rlo-for-negative-signal-edge-s7-1200-s7-1500), Siemens V20, truy cập 27-12-2026. Mốc đầu theo XML của từng ca. [TcUnit FB_TestSuite](https://github.com/tcunit/TcUnit/blob/425c62939bb81810879a244270d47d1b610a3bd3/TcUnit/TcUnit/POUs/FB_TestSuite.TcPOU) có phép so BOOL và TIME. Trên LAD kiểm cả kết quả và trạng thái, không chỉ xung.
