# C · Đối chứng và lựa chọn

Đọc ngày 27-12-2026 UTC. Độ chắc cao về phạm vi tài liệu Siemens nêu, vừa với tự mô tả dự án, chưa thử trực tiếp các sản phẩm khác. Chỉ khẳng định chức năng nêu tại nguồn, không suy ra độc quyền từ chỗ tài liệu im lặng.

|Sản phẩm và công việc|Phạm vi có bằng chứng|Hàm ý cho người dùng|
|---|---|---|
|[Compare V20][cmp2]|So online/offline và offline/offline các block, DB, tag, kiểu, có so chi tiết LAD.|Dùng trước để tìm thay đổi. Hai cấu trúc khác nhau vẫn có thể cho cùng đầu ra trong ca thử.|
|[Trace V20][trace5]|Ví dụ S7-1500 chọn tín hiệu, điều kiện lấy mẫu và trigger, chuyển cấu hình tới thiết bị.|Dùng để đo khi được phép. Mô hình offline không quan sát máy.|
|[Openness V20][open561]|Kết nối TIA, mở dự án, PLC offline, export XML block nhất quán gồm LAD FB/FC/OB, Global DB.|Phụ thuộc bước lấy XML hợp lệ. Không thể đọc trực tiếp toàn bộ dự án từ file ap20 trên Linux.|
|[Application Test][ts16] và [PLCSIM Advanced][ts28] V20|S7-1500, cần Test Suite và Advanced, bật simulation. [RUN][ts19] theo cycle, thời gian hoặc điều kiện có giới hạn, ASSERT, [chạy hàng loạt qua Openness][ts75].|Đối thủ mạnh, thử được trên runtime Siemens. Có thể bắt xung bằng RUN từng cycle và assert. Lợi ích cần đo của Node là chuẩn bị test từ XML khi không có runtime.|
|[System Test V20][ts35]|OPC UA, hardware-in-loop S7-1200/1500 và software-in-loop với Advanced.|Không đồng nhất với Application Test hoặc PLCSIM tiêu chuẩn. Không thử phần cứng.|
|[Eigen Engineering Agent 2.3.0][eigen3]|Sinh, nhập LAD/SCL và tạo ca thử thực thi được. [Cài đặt][eigen19] nêu V19 Update 5+, V20 Update 4+, V21, V21.1.|Khó khác biệt chỉ bằng sinh mã. Chưa đối chiếu độ đúng hoặc chi phí.|
|[TcUnit](https://github.com/tcunit/TcUnit#readme), [PLCverif](https://arxiv.org/abs/2203.17253)|xUnit trên TwinCAT 3, còn CERN dùng model checking với hỗ trợ ngôn ngữ Siemens theo phạm vi của công cụ.|Người dùng đã có framework native hoặc cần chứng minh thuộc tính nên đánh giá các lựa chọn này. Replay hữu hạn không chứng minh mọi chuỗi.|
|[Czarnak](https://github.com/Czarnak/tia-portal-mcp#readme), [heilingbrunner](https://github.com/heilingbrunner/tiaportal-mcp#readme)|MCP đầu có compile_check, đọc/ghi PLC có ràng buộc. MCP sau mô tả export, PreviewImport, OverwritePlcProgram.|Tích hợp editor và thao tác dự án đã có nhiều lựa chọn. Không đo độ phủ từng server.|
|[1.4.0](audit.md), [CycleBench](https://arxiv.org/abs/2610.28675), [PLCWorld](https://arxiv.org/abs/2610.02982)|Đã có diff theo watch. Hai tiền ấn phẩm ST đánh giá theo scan hoặc vòng kín mô hình nhà máy.|Cần chứng minh phần tăng thêm trên LAD, đặc biệt khi thiếu bản chuẩn. Hành vi hệ cơ điện vòng kín ngoài phạm vi.|

## Điểm phán đoán, không phải thống kê thị trường

Cơ sở là [A](audit.md), [B](needs.md) và ma trận trên. Mỗi cột 1 yếu, 3 trung bình, 5 mạnh. R cao nghĩa là ít rủi ro và ít chi phí. Điểm = tổng tích chia 5. M thương mại chỉ là giả thuyết, chưa ai đặt mua. Đặt nặng hậu quả S, bằng chứng E và khả năng tự kiểm B vì không có ngân sách và chưa có dữ liệu hiện trường. D đo phần khác biệt còn lại. AI đo phần tăng thêm khi dùng model. F là phù hợp cơ điện tử, K là tích lũy qua nhiều phiên bản.

|Trọng số %|S|E|D|AI|B|F|K|M|R|
|---|---|---|---|---|---|---|---|---|---|
|Gốc|18|18|12|6|14|9|9|7|7|
|Thị trường|13|17|14|6|8|5|8|23|6|
|Thiên AI|10|10|10|30|10|7|8|10|5|
|Khả thi|12|12|7|3|24|14|8|5|15|

|Hướng|S E D AI B F K M R|Gốc|Thị trường|Thiên AI|Khả thi|Căn cứ và điểm yếu|
|---|---|---|---|---|---|---|
|Cấm xung trong khoảng|5 4 3 2 5 5 4 3 4|82|75.4|69.4|86.4|Sự cố van, CycleBench, dùng lại runner. Đã có RUN và baseline.|
|So bản theo scan|5 4 2 2 5 5 4 3 4|79.6|72.6|67.4|85|Đã có trong PR 3. Tốn công giữ bản chuẩn.|
|Ảnh hưởng khi sửa|4 4 2 3 4 4 4 3 3|71.2|67.4|67|72.6|Khó quản lý bản chạy. Đã có impact và Compare.|
|Phiếu FAT tự động|3 4 2 3 5 4 3 3 4|70|66|66.4|76.4|Có vị trí cần hồ sơ, đã có HTML. Không thay ký duyệt.|
|Chẩn đoán trace|5 3 3 4 2 4 4 4 2|69.2|70.8|72|63|Sự cố thật nhưng cần trace đồng bộ, thiếu dữ liệu có quyền.|
|Review mã AI tự động|5 3 2 4 3 4 4 3 2|68.2|65|70|65.4|Lỗi hành vi ST. Bộ chấm cùng model dễ lặp sai.|
|Đối chiếu thời gian PLCSIM|5 3 4 2 1 4 5 4 1|66.8|70|60.6|57|Tạo dữ liệu chuẩn nhưng cần runtime và đồng bộ chu kỳ.|
|Sinh ca từ yêu cầu|4 3 2 5 3 4 4 3 2|65.8|63.6|74|63.6|Thiếu ca âm. Eigen cạnh tranh, khó xác nhận kỳ vọng.|
|Kho ca lỗi có nguồn|3 2 3 4 4 4 5 2 3|64.4|59|68.6|68|Hữu ích để học, chưa có quyền dùng ca thực tế.|

Chạy `node docs/validation/rank.js`. Kiểm tra khoảng đứng đầu 3/4 kịch bản. Thiên AI chọn sinh ca. Chênh lệch gốc với diff chỉ 2,4 điểm, đúng bằng một bậc D. Nếu đánh giá D ngang nhau thì hòa. Giữ diff làm đối chứng bắt buộc, dừng mở rộng nếu kỹ sư luôn có bản chuẩn tốt.

[ts16]: https://docs.tia.siemens.cloud/r/en-us/v20/tia-portal-test-suite/application-test/introduction
[ts19]: https://docs.tia.siemens.cloud/r/en-us/v20/tia-portal-test-suite/application-test/basic-instructions
[ts28]: https://docs.tia.siemens.cloud/r/en-us/v20/tia-portal-test-suite/application-test/test-case-execution/introduction
[ts35]: https://docs.tia.siemens.cloud/r/en-us/v20/tia-portal-test-suite/system-test/introduction-to-system-test
[ts75]: https://docs.tia.siemens.cloud/r/en-us/v20/tia-portal-test-suite/openness-support/functions-for-application-test/execution-of-test-cases
[cmp2]: https://docs.tia.siemens.cloud/r/en-us/v20/comparing-plc-programs/basic-information-on-comparing-plc-programs/introduction-to-comparing-plc-programs
[trace1]: https://docs.tia.siemens.cloud/r/en-us/v20/trace-and-logic-analyzer-function/overview-of-functions
[open561]: https://docs.tia.siemens.cloud/r/en-us/v20/tia-portal-openness-api-for-automation-of-engineering-workflows/export/import/importing/exporting-data-of-a-plc-device/blocks/exporting-blocks
[eigen3]: https://docs.tia.siemens.cloud/r/en-us/v2.3.0/eigen-engineering-agent/eigen-engineering-agent/key-capabilities-of-the-eigen-engineering-agent
[eigen19]: https://docs.tia.siemens.cloud/r/en-us/v2.3.0/eigen-engineering-agent/prerequisites/system-requirements/required-tia-portal-installation
[lad25]: https://docs.tia.siemens.cloud/r/en-us/v20/lad-s7-1200-s7-1500/timer-operations-s7-1200-s7-1500/tonr-time-accumulator-s7-1200-s7-1500
[lad46]: https://docs.tia.siemens.cloud/r/en-us/v20/lad-s7-1200-s7-1500/counter-operations-s7-1200-s7-1500/ctud-count-up-and-down-s7-1200-s7-1500
[lad23]: https://docs.tia.siemens.cloud/r/en-us/v20/lad-s7-1200-s7-1500/timer-operations-s7-1200-s7-1500/ton-generate-on-delay-s7-1200-s7-1500
[lad19]: https://docs.tia.siemens.cloud/r/en-us/v20/lad-s7-1200-s7-1500/bit-logic-operations-s7-1200-s7-1500/r_trig-detect-positive-signal-edge-s7-1200-s7-1500
[trace5]: https://docs.tia.siemens.cloud/r/en-us/v20/trace-and-logic-analyzer-function/overview-of-functions/measured-value-recording-with-a-trace/how-a-trace-works
[trace2]: https://docs.tia.siemens.cloud/r/en-us/v20/trace-and-logic-analyzer-function/overview-of-functions/application-areas-for-trace-and-logic-analyzer-functions
[lad44]: https://docs.tia.siemens.cloud/r/en-us/v20/lad-s7-1200-s7-1500/counter-operations-s7-1200-s7-1500/ctu-count-up-s7-1200-s7-1500
[lad22]: https://docs.tia.siemens.cloud/r/en-us/v20/lad-s7-1200-s7-1500/timer-operations-s7-1200-s7-1500/tp-generate-pulse-s7-1200-s7-1500
[lad24]: https://docs.tia.siemens.cloud/r/en-us/v20/lad-s7-1200-s7-1500/timer-operations-s7-1200-s7-1500/tof-generate-off-delay-s7-1200-s7-1500
