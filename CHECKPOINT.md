# V3 · Nhật ký theo thứ tự thời gian

Đầu nhánh [GitHub](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/commits/research/mcp-autonomous-rd-v3). Xác nhận SHA bằng git ls-remote origin refs/heads/research/mcp-autonomous-rd-v3, xem git log --oneline -- CHECKPOINT.md. Xem HANDOVER.md trước khi tiếp tục.

- K · Kiểm tra lại V2 từ git archive 2b4ab6c trên Linux Node 24.22.3. 43/1/0 theo thứ tự đạt/bỏ qua/lỗi. Tiếp theo thử độc lập các lỗi P0. Không có TIA, PLCSIM hay Windows trong máy này.
- L · Đã xác nhận K 284b5cd trên GitHub. Sửa sườn, kiểm tra 1024 giá trị. Tiếp theo parser, timing và mảng. Chưa có trace Siemens.
- M · L f98a374 xác nhận từ xa, offline 44/1/0. Chặn XML có lỗi cấu trúc trước khi nạp vào suite. Tiếp theo kiểm timing, mảng và độ phủ.
- N · M 725a987 xác nhận trên GitHub, 45/1/0. Đã tái lập và sửa thời gian, kiểm tra địa chỉ PLCSIM bằng bridge giả. Tiếp theo mảng, bằng chứng thực thi, gói Windows. Ngày tiếp tục 28-12-2026 UTC.
- O · N 299e581 đã xác nhận, 46/1/0. Hoàn tất kiểm chỉ số khi chạy strict và từ chối truyền cả mảng. Kế tiếp chặn nghiệm thu thiếu thực thi và nhầm khóa manifest.
- P · O 8b4d79e đã xác nhận, 47/1/0. Đã kiểm tra 6 trường hợp thiếu bằng chứng bằng bridge giả cùng đối chứng đủ điều kiện. Bước sau đóng gói đối chứng Windows và thử đột biến.
- Q · P a9d57e1 xác nhận trên GitHub, 48/1/0. Đã thêm validation/windows và kiểm tra Node trên Linux. Chờ Windows có license để đo thật. Tiếp theo thử phá hồi quy, đo chi phí MCP và đóng gói.
- R · Q c67ae5b xác nhận, 49/1/0. Phát hiện 16 mẫu XML hỏng bổ sung và sửa. Kiểm lại cả 84. Tiếp theo chạy kiểm thử đột biến tái lập và đo byte phản hồi.
- S · R ad9cebe trên GitHub, 49/1/0. Thêm ba phép đo tái lập, 15/15 đột biến bị phát hiện. Tiếp theo giải quyết hai lỗi bị khuất trong mẫu MCP 12 ca, rồi kiểm bản sạch.
- T · S af39640 xác nhận, 49/1/0. Hoàn tất phân trang giới hạn cho lỗi từng ca trong MCP chỉ đọc, kiểm tiếp nối cũ và đo 10.322 byte trên mẫu. Tiếp theo kiểm bản phân phối sạch, cập nhật hướng dẫn.
- U · T aacb147 đã xác minh, 50/1/0. Phát hiện mẫu PT/PV sai được chấm đạt, thêm đối chứng và chặn. Tiếp theo tổng hợp hồ sơ và xác minh bản đóng gói.
- V · U 3acd69b xác nhận, 51/1/0 từ thư mục sạch. Hoàn tất hồ sơ, kiểm demo, benchmark và gói Windows ở mức Node. Không có thay đổi main, merge, PR hoặc release. Bước sau cần đối chứng được cấp phép trên Windows. Lấy SHA của chính bản bàn giao từ đầu nhánh liên kết ở trên.

## Các mốc mã đã đồng bộ

[K 284b5cd](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/commit/284b5cd1d61a8baa118c526c6004c2e3fd6ae0f7) · [L f98a374](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/commit/f98a3742018b73664a859071452ddfbd107013a1) · [M 725a987](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/commit/725a987aadeeff0f1de3659e5d0f928f2fa221e2) · [N 299e581](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/commit/299e581f3a6a915a9492aab10abedc83fc30e878) · [O 8b4d79e](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/commit/8b4d79e75c3ef258fc344877edd0f27aa7e8e2ae) · [P a9d57e1](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/commit/a9d57e1dc78c9ca0ff8d5fe65d86d643407c2e56) · [Q c67ae5b](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/commit/c67ae5b99034e13511a799a4e5ff533b1a099e6b) · [R ad9cebe](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/commit/ad9cebe8bf9d7d632f74d93885869002816f3bb3) · [S af39640](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/commit/af39640923dd10d9a5de1307eb6e43c3ceab414f) · [T aacb147](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/commit/aacb147aabbd488f303ccdf6d5cc830f1e7566dc) · [U 3acd69b](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/commit/3acd69b2b2b4b2c127f58c13121b8ac5cb84211a)

## W · Mã sản phẩm dạng chuỗi, 28-12-2026 08:45 ICT

Đã xác minh V `b8cfbc062e6f7deda033c106bb93397aeeb3ed5b` trên GitHub (51 đạt, 1 bỏ qua, 0 lỗi). `node tests/v3_text.js` so bảng 9 cặp × hai profile XML tạo nội bộ. Trên V, 14/18 ca đúng bị từ chối, 12/18 sai kiểu hoặc nội dung sao chép, 16/24 phép kiểm sai lại đạt. Sau sửa cả ba số bằng 0. Cùng logic lặp theo profile. Truyền đường dẫn bản giải nén V cho script để tái hiện thất bại. Chạy `npm run test:offline` trên Linux Node 24.22.3 đạt 52, bỏ qua 1 do thiếu TiaBridge.exe, không lỗi. 15/15 đột biến cũ bị bắt. Tiếp theo kiểm bằng chứng đầu ra. Chưa thử Siemens.

## X · Kiểm tra đúng đầu ra, 28-12-2026 08:48 ICT

W ce58eede3e910c7454a263cdcd6376d054ff9673 đã khớp remote. Thêm requireOutputs tùy chọn cho suite strict, liên kết trạng thái đã kiểm với network ghi cuối. [Bài thực hành](examples/inspection/outputs.json) và [đối chứng](benchmarks/validation/README.md). 54 nhóm đạt, 1 bỏ qua codec C#, 0 lỗi. 15/15 đột biến cũ bị phát hiện. Chromium khi ngắt mạng đã nạp HTML sinh ra từ outputs và suite ở 320/390/768/1280 px. Sửa tràn trang 516 px ở chiều rộng 390 px bằng cuộn riêng bảng và đồ thị. Đã kiểm nội dung PDF in thử. Bước tiếp theo kiểm bản Git sạch, so phương án và bàn giao. Chưa xác minh phần mềm Siemens.

## Y · Bài tập ngoại tuyến, 28-12-2026 08:56 ICT

X `36d5eafe537fd9230dfa60a07e5b6c751ff34893` đã khớp GitHub và [CI Windows ngoại tuyến](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/actions/runs/52204780649/job/161434645695) thành công. [Ba tình huống](START-HERE.md) sinh trực tiếp từ kết quả mô phỏng mẫu. Tín hiệu đổi và kỳ vọng cùng lấy từ runner. Đối chiếu với sáu cột đặt trước. 55 nhóm đạt, 0 lỗi, 1 bỏ qua codec thiếu TiaBridge.exe trên Linux. Kiểm bằng Chromium 156, tắt mạng, nạp nội dung HTML tại 320, 390 và 1280 px. Đã bấm chọn từng tình huống, chọn chu kỳ, thử hai đầu dãy, kiểm tràn trang và xác nhận không có yêu cầu mạng. Chưa thử trên điện thoại thật. Không cần thêm công cụ MCP. Tiếp theo chạy từ bản lưu Git và cập nhật bàn giao.

## Z · Bàn giao 28-12-2026 08:58 ICT

Y `4a2fba8f477aab3b62467c149ef4e777edc14b58` khớp remote. [CI Windows offline](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/actions/runs/52205835880/job/161438011714) thành công. Bản sạch trên Linux có 55 đạt, 0 lỗi, 1 bỏ qua. [Kết quả](TEST-REPORT.md) · [nguồn và phản chứng](RESEARCH.md) · [bàn giao](HANDOVER.md). PR #5 giữ nháp. Chưa có trace trên Siemens.

## AA · 28/12/2026 09:09 giờ Việt Nam

Đã đối chiếu Z `ff3b93931dfeee84769f7a8d914b09c613318e75` và PR #5. Tại Z, dung sai 1 hoặc 10 để so số có thể che xung BOOL kéo dài một chu kỳ. 6 vị trí xung × 2 dung sai × 2 profile XML sinh trong kho. 24/24 bị bỏ lọt, nay 0/24, giữ 8/8 đối chứng số. Tệp có tên khóa JSON trùng ghi đè dữ liệu trong 8/8 mẫu đối nghịch, nay cả 8 trả mã 2. Chạy `node tests/typed_comparison.js` và `node tests/suite_keys.js`, thêm đường dẫn tới bản Z đã giải nén để tái hiện thất bại. `npm run test:offline` Linux Node 24.22.3 đạt 57, bỏ qua 1 do thiếu TiaBridge.exe, 0 lỗi. 15/15 đột biến cũ bị bắt. Chưa thử Siemens. Tiếp theo kiểm toàn bộ network từ XML khác nguồn và chuẩn bị báo cáo cho người có dự án đào tạo hợp lệ.

## AB · Rà XML, 28/12/2026 14:05 giờ Việt Nam

Đã xác minh AA `28e2dc9fc2729f3446559a59b09ff4a164405170`. [Công cụ](server/check-xml.js) rà theo tệp, báo đủ các network đọc được và vị trí cần kiểm, không ghi đè. Tránh coi FlgNet ghi ngôn ngữ FBD là LAD. Sửa thông báo thiếu nguồn và kết nối sau coil. [Đối chiếu 202 network](RESEARCH.md). [Cách thử và ví dụ tự tạo](START-HERE.md). 58 đạt, 1 bỏ qua, 0 lỗi. Rà soát 45/45, đột biến 15/15, tham chiếu và đối chứng âm 6/6 mỗi nhóm. Máy Cloud Linux, Node 24.22.3, chưa có TIA hoặc PLCSIM. Tiếp theo kiểm archive và bàn giao.

## AC · Bàn giao, 28/12/2026 14:07 giờ Việt Nam

AB `67749a5d2854a0c8ae2d90f740d624730f6a9b9f` đã khớp remote và [CI ngoại tuyến Windows](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/actions/runs/52244903223/job/161562606571). Trên git archive tạo lại báo cáo ví dụ trùng từng byte, kiểm công cụ đọc đủ 4/4 network mẫu nội bộ, báo cần rà soát cả 16 tệp công khai ngoài hai phiên bản mục tiêu. [Hồ sơ](HANDOVER.md) · [Kiểm thử](TEST-REPORT.md). Chưa có bằng chứng Siemens.

## AD · 28/12/2026 · Toàn vẹn chân lệnh

Từ [AC](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/commit/844c766cf94b744168eb06a401a2bd7f3dba1fb9), chạy `node tests/pin_coverage.js` với đối số là thư mục mã AC đã giải nén để thấy 62 mẫu bị bỏ lọt. Chạy lại không đối số trên AD để kiểm 62 ca bị chặn, 12 đối chứng hợp lệ. Bộ đọc nay kiểm chân đánh số, số Card khai báo và đường đến từng lệnh từ gốc. Không tự suy ra đích bị xóa nếu Card cũng mất. Tiếp theo, giúp người học tìm dây nối ngay trên bản xuất mà bộ mô phỏng chưa hỗ trợ.

## AE · 28/12/2026 · Đọc dây nối

Từ AD, `node tests/wiring.js` kiểm V16/V20, hai cấu trúc song song và nối tiếp, tên không rõ, đầu vào khác ngôn ngữ và CLI. Không có thay đổi quyền hoặc khả năng chạy PLC. 60 nhóm ngoại tuyến đạt, 1 bỏ qua do thiếu TiaBridge.exe. Thử Chromium 156 ngắt mạng ở 320/390/1280 px, mở lời giải, đủ 11 dây trong hai mẫu. Có thêm [đối chứng XML](RESEARCH.md). Tiếp theo kiểm CTU.Q trong mẫu V16.

## AF · 28/12/2026 · Bộ đếm một đầu ra

Từ AE, `node tests/counter_q.js` so hai profile XML, bộ đếm lên và xuống, loại nối trực tiếp và qua cuộn. Đạt 8 đối chứng, 8 biến thể Q, chặn 26 biến thể sai hoặc mơ hồ. Không cấp quyền sửa cho kiểu nối Q. Tạo [bài học sáu chu kỳ](START-HERE.md) với dữ liệu tổng hợp. Đã kiểm 61 nhóm ngoại tuyến, 1 bỏ qua, 0 lỗi. [Bằng chứng và phạm vi](RESEARCH.md).
- AH · 28/12/2026. Từ AG fc8ad56, node tests/timer_pins.js tái hiện 18/18 ca sai tên chân Q, ET hoặc R lọt qua suite chỉ kiểm network còn tốt. Chặn đủ 18, giữ 16 đối chứng, kiểm lại counter_q. Dùng XML tự tạo V16/V20, chưa xác nhận sản phẩm Siemens.
- AI · 28/12/2026. AH 84ca325 xác nhận trên GitHub. Chặn thêm dây thiếu đầu nối hoặc có OpenCon mơ hồ. Đối chứng 50/50, chặn 74/74, hồi quy 62/1/0. Không tự suy nguồn hay đổi mô hình thời gian. Xem TEST-REPORT.md.

## BM · R29 · 29/12/2026

Từ BL 14ff9a3 đã xác minh trên GitHub, `node tests/shift_count.js` tái hiện 204 ca đạt nhầm. Đã sửa và kiểm 240 ca lỗi, 144 đối chứng và 93 nhóm ngoại tuyến đạt, một nhóm bỏ qua. Xem [bàn giao](HANDOVER.md) và [phạm vi](TECHNICAL-SPEC.md) trước khi tiếp tục.

## BN · R30 · 29/12/2026

Từ BM e0961f4 đã xác minh trên GitHub, `node tests/shift_input.js` tái hiện 240 ca đạt nhầm. BN chặn 288 ca sai và giữ 192 đối chứng, đạt 94 nhóm ngoại tuyến, bỏ qua một nhóm. Xem [bàn giao](HANDOVER.md) và [phạm vi](TECHNICAL-SPEC.md).

## BO · R31 · 29/12/2026

Từ BN dfcbc3e đã xác minh trên GitHub, `node tests/logic_input.js` tái hiện 368 ca đạt nhầm. BO chặn 482 ca sai và giữ 288 đối chứng. Đạt 95 nhóm ngoại tuyến, bỏ qua một nhóm. Xem [bàn giao](HANDOVER.md) và [phạm vi](TECHNICAL-SPEC.md).

## BP · R32 · 29/12/2026

Từ BO 5424fee đã xác minh trên GitHub, `node tests/math_input.js` tái hiện 250 ca đạt nhầm và hai ca chia LWord sai. BP chặn 288 ca sai và giữ 172 đối chứng. Đạt 96 nhóm ngoại tuyến, bỏ qua một nhóm. Xem [bàn giao](HANDOVER.md) và [phạm vi](TECHNICAL-SPEC.md).

## BQ · R33 · 29/12/2026

Từ BP c984245 đã xác minh trên GitHub, `node tests/abs_limit_input.js` tái hiện 204 ca đạt nhầm. BQ chặn 222 ca sai và giữ đúng 104 đối chứng. Đạt 97 nhóm ngoại tuyến, bỏ qua một nhóm. Xem [bàn giao](HANDOVER.md) và [phạm vi](TECHNICAL-SPEC.md).

## BR · R34 · 29/12/2026

Từ BQ ff0d7a7 đã xác minh trên GitHub, `node tests/arithmetic_spelling.js` tái hiện 150 ca đạt nhầm và 20 đối chứng sai. BR chặn đủ 150 ca và giữ đúng 46 đối chứng. Đạt 98 nhóm ngoại tuyến, bỏ qua một nhóm. Xem [bàn giao](HANDOVER.md) và [phạm vi](TECHNICAL-SPEC.md).

## BS · R35 · 29/12/2026

Từ BR 45f93b8 đã xác minh trên GitHub, `node tests/bit_spelling.js` tái hiện 240 ca hợp lệ bị từ chối. BS giữ đúng 240 ca và chặn 480 ca sai. Đạt 99 nhóm ngoại tuyến, bỏ qua một nhóm. Xem [bàn giao](HANDOVER.md) và [phạm vi](TECHNICAL-SPEC.md).

## BT · R36 · 29/12/2026

Từ BS e9720bf đã xác minh trên GitHub, `node tests/conversion_spelling.js` tái hiện 504 ca sai trong 960 ca. BT đạt 960/960. Đạt 100 nhóm ngoại tuyến, bỏ qua một nhóm. Xem [bàn giao](HANDOVER.md) và [phạm vi](TECHNICAL-SPEC.md).

## BU · R37 · 29/12/2026

Từ BT 55e3761 đã xác minh trên GitHub, `node tests/conversion_input.js` tái hiện 576 ca đầu vào sai vẫn báo đạt. BU chặn đủ 576 ca và giữ đúng 240 đối chứng. Đạt 101 nhóm ngoại tuyến, bỏ qua một nhóm. Xem [bàn giao](HANDOVER.md) và [phạm vi](TECHNICAL-SPEC.md).

## BV · R38 · 29/12/2026

Từ BU b9cd975 đã xác minh trên GitHub, `node tests/scale_bounds.js` tái hiện 432 ca SCALE_X nhận cận sai và 12 ca LInt lệch một đơn vị. BV đạt 600/600. Đạt 102 nhóm ngoại tuyến, bỏ qua một nhóm. Xem [bàn giao](HANDOVER.md) và [phạm vi](TECHNICAL-SPEC.md).

## BW · R39 · 30/12/2026

Từ BV c3c59b8 đã xác minh trên GitHub, `node tests/conversion_input.js` tái hiện 360 ca SCALE_X nhận VALUE sai kiểu nguồn. BW đạt 1.416/1.416 ca kiểm nguồn và 600/600 ca kiểm cận. Đạt 102 nhóm ngoại tuyến, bỏ qua một nhóm. Xem [bàn giao](HANDOVER.md) và [phạm vi](TECHNICAL-SPEC.md).

## BX · R40 · 30/12/2026

Từ BW 2155666 đã xác minh trên GitHub, `node tests/conversion_input.js` tái hiện 1.152 ca nhận sai đầu vào ở bốn phép làm tròn. BX đạt 3.192/3.192 ca kiểm nguồn. Đạt 102 nhóm ngoại tuyến, bỏ qua một nhóm. Xem [bàn giao](HANDOVER.md) và [phạm vi](TECHNICAL-SPEC.md).

## BY · R41 · 30/12/2026

Từ BX ec162b2 đã xác minh trên GitHub, `node tests/unary_input.js` phát hiện SQRT nhận đầu vào sai kiểu nguyên. BY đạt 3.414/3.414 ca, kiểm riêng căn bậc hai đạt 5.040/5.040 ca. Đạt 103 nhóm ngoại tuyến, bỏ qua một nhóm. Xem [bàn giao](HANDOVER.md) và [phạm vi](TECHNICAL-SPEC.md).

## BZ · R42 · 30/12/2026

Từ BY 0f2d554 đã xác minh trên GitHub, `node tests/comparison_input.js` tái hiện 3.024 ca nhận sai đầu vào nguyên. BZ đạt 3.852/3.852 ca và 5.250/5.250 ca đối chiếu BigInt. Đạt 104 nhóm ngoại tuyến, bỏ qua một nhóm. Xem [bàn giao](HANDOVER.md) và [phạm vi](TECHNICAL-SPEC.md).

## CA · R43 · 30/12/2026

Từ BZ 79f073e đã xác minh trên GitHub, `node tests/selection_input.js` tái hiện 576 ca SEL nhận sai giá trị nguyên. CA đạt 816/816 ca và 5.400/5.400 ca kiểm độc lập. Đạt 105 nhóm ngoại tuyến, bỏ qua một nhóm. Xem [bàn giao](HANDOVER.md) và [phạm vi](TECHNICAL-SPEC.md).

## CB · R44 · 30/12/2026

Từ CA c8508a4 đã xác minh trên GitHub, `node tests/selection_gate.js` tái hiện 40 ca nhận sai chân G của SEL. CB đạt 72/72 ca, 106 nhóm ngoại tuyến đạt, bỏ qua một nhóm. Xem [bàn giao](HANDOVER.md) và [phạm vi](TECHNICAL-SPEC.md).

## CC · R45 · 30/12/2026

Từ CB 6bcdc04 đã xác minh trên GitHub, `node tests/selection_contacts.js` tái hiện 82 ca nhận sai trong biểu thức cấp cho G của SEL. CC đạt 136/136 ca, 107 nhóm ngoại tuyến đạt, bỏ qua một nhóm. Xem [bàn giao](HANDOVER.md) và [phạm vi](TECHNICAL-SPEC.md).

## CD · R46 · 30/12/2026

Từ CC fd13170 đã xác minh trên GitHub, `node tests/latch_secondary.js` tái hiện 156 ca nhận sai chân phụ SR hoặc RS. CD đạt 212/212 ca, 108 nhóm ngoại tuyến đạt, bỏ qua một nhóm. Xem [bàn giao](HANDOVER.md) và [phạm vi](TECHNICAL-SPEC.md).

## CE · R47 · 30/12/2026

Từ CD 8be228b đã xác minh trên GitHub, `node tests/latch_memory.js` tái hiện 148 ca nhận sai bit nhớ SR hoặc RS. CE đạt 176/176 ca, 109 nhóm ngoại tuyến đạt, bỏ qua một nhóm. Xem [bàn giao](HANDOVER.md) và [phạm vi](TECHNICAL-SPEC.md).

## CF · R48 · 30/12/2026

Từ CE cc002b7 đã xác minh trên GitHub, `node tests/latch_output.js` tái hiện 112 ca nhận sai đích Q của SR hoặc RS. CF đạt 192/192 ca, 110 nhóm ngoại tuyến đạt, bỏ qua một nhóm. Xem [bàn giao](HANDOVER.md) và [phạm vi](TECHNICAL-SPEC.md).

## CG · R49 · 30/12/2026

Từ CF 2a8803d đã xác minh trên GitHub, `node tests/coil_destination.js` tái hiện 448 ca nhận sai đích cuộn dây. CG đạt 776/776 ca, 111 nhóm ngoại tuyến đạt, bỏ qua một nhóm. Xem [bàn giao](HANDOVER.md) và [phạm vi](TECHNICAL-SPEC.md).

## CH · R50 · 30/12/2026

Từ CG c1647e5 đã xác minh trên GitHub, `node tests/contact_input.js` tái hiện 88 ca nhận sai toán hạng NO hoặc NC. CH đạt 192/192 ca, 112 nhóm ngoại tuyến đạt, bỏ qua một nhóm. Xem [bàn giao](HANDOVER.md) và [phạm vi](TECHNICAL-SPEC.md).

## CI · R51 · 30/12/2026

Từ CH 1b0fe97 đã xác minh trên GitHub, `node tests/edge_contact_input.js` tái hiện 52 ca nhận sai tín hiệu PCONTACT hoặc NCONTACT. CI đạt 120/120 ca, 113 nhóm ngoại tuyến đạt, bỏ qua một nhóm. Xem [bàn giao](HANDOVER.md) và [phạm vi](TECHNICAL-SPEC.md).

## CJ · R52 · 30/12/2026

Từ CI e0add92 đã xác minh trên GitHub, `node tests/edge_memory.js` tái hiện 96 ca nhận sai bit nhớ sườn. CJ đạt 168/168 ca, 114 nhóm ngoại tuyến đạt, bỏ qua một nhóm. Xem [bàn giao](HANDOVER.md) và [phạm vi](TECHNICAL-SPEC.md).

## CK · R53 · 30/12/2026

Từ CJ 7cc676c đã xác minh trên GitHub, `node tests/tonr_reset.js` tái hiện 44 ca nhận sai đầu vào R của TONR. CK đạt 90/90 ca, 115 nhóm ngoại tuyến đạt, bỏ qua một nhóm. Xem [bàn giao](HANDOVER.md) và [phạm vi](TECHNICAL-SPEC.md).

## CL · R54 · 31/12/2026

Từ CK 7abe296 đã xác minh trên GitHub, `node tests/counter_controls.js` tái hiện 190 ca nhận sai chân điều khiển của bộ đếm. CL đạt 420/420 ca, 116 nhóm ngoại tuyến đạt, bỏ qua một nhóm. Xem [bàn giao](HANDOVER.md) và [phạm vi](TECHNICAL-SPEC.md).

## CM · R55 · 31/12/2026

Từ CL b550143 đã xác minh trên GitHub, `node tests/counter_presets.js` tái hiện 108 ca nhận sai PV. CM đạt 228/228 ca, 117 nhóm ngoại tuyến đạt, bỏ qua một nhóm. Xem [bàn giao](HANDOVER.md) và [phạm vi](TECHNICAL-SPEC.md).

## CN · R56 · 31/12/2026

Từ CM 259d8d2 đã xác minh trên GitHub, `node tests/timer_presets.js` tái hiện 88 ca nhận sai PT. CN đạt 168/168 ca, 118 nhóm ngoại tuyến đạt, bỏ qua một nhóm. Xem [bàn giao](HANDOVER.md) và [phạm vi](TECHNICAL-SPEC.md).

## CO · R57 · 31/12/2026

Từ CN c64fdce đã xác minh trên GitHub, `node tests/timer_elapsed.js` tái hiện 80 ca nhận sai ET. CO đạt 152/152 ca, 119 nhóm ngoại tuyến đạt, bỏ qua một nhóm. Xem [bàn giao](HANDOVER.md) và [phạm vi](TECHNICAL-SPEC.md).

## CP · R58 · 31/12/2026

Từ CO 09b504f đã xác minh trên GitHub, `node tests/counter_values.js` tái hiện 136 ca nhận sai CV. CP đạt 204/204 ca, 120 nhóm ngoại tuyến đạt, bỏ qua một nhóm. Xem [bàn giao](HANDOVER.md) và [phạm vi](TECHNICAL-SPEC.md).

## CQ · R59 · 31/12/2026

Từ CP a4f9f0a đã xác minh trên GitHub, `node tests/box_bit_outputs.js` tái hiện 240 ca nhận sai đích QU, QD và Q. CQ đạt 384/384 ca, 121 nhóm ngoại tuyến đạt, bỏ qua một nhóm. Xem [bàn giao](HANDOVER.md) và [phạm vi](TECHNICAL-SPEC.md).

## CR · R60 · 31/12/2026

Từ CQ 0a4fc59 đã xác minh trên GitHub, `node tests/selection_bool.js` tái hiện 120 ca nhận sai nguồn hoặc đích SEL kiểu Bool. CR đạt 224/224 ca, 122 nhóm ngoại tuyến đạt, bỏ qua một nhóm. Xem [bàn giao](HANDOVER.md) và [phạm vi](TECHNICAL-SPEC.md).

## CS · R61 · 31/12/2026

Từ CR a623ca8 đã xác minh trên GitHub, `node tests/selection_destination.js` tái hiện 148 ca nhận sai đích SEL nguyên hoặc chuỗi bit. CS đạt 248/248 ca, 123 nhóm ngoại tuyến đạt, bỏ qua một nhóm. Xem [bàn giao](HANDOVER.md) và [phạm vi](TECHNICAL-SPEC.md).

## CT · R62 · 31/12/2026

Từ CS f181271 đã xác minh trên GitHub, `node tests/selection_real.js` tái hiện 224 ca nhận sai đích hoặc nguồn SEL Real và LReal. CT đạt 416/416 ca, 124 nhóm ngoại tuyến đạt, bỏ qua một nhóm. Xem [bàn giao](HANDOVER.md) và [phạm vi](TECHNICAL-SPEC.md).

## CU · R63 · 31/12/2026

Từ CT 8d50d2b đã xác minh trên GitHub, `node tests/selection_text.js` tái hiện 384 ca nhận sai đích hoặc nguồn SEL String, Char và WChar. CU đạt 660/660 ca, 125 nhóm ngoại tuyến đạt, bỏ qua một nhóm. Xem [bàn giao](HANDOVER.md) và [phạm vi](TECHNICAL-SPEC.md).

## CV · R64 · 31/12/2026

Từ CU 2b5a26c đã xác minh trên GitHub, `node tests/selection_duration.js` tái hiện 292 ca nhận sai đích hoặc nguồn SEL Time và LTime. CV đạt 592/592 ca, 126 nhóm ngoại tuyến đạt, bỏ qua một nhóm. Xem [bàn giao](HANDOVER.md) và [phạm vi](TECHNICAL-SPEC.md).

## CW · R65 · 31/12/2026

Từ CV ab46d13 đã xác minh trên GitHub, `node tests/selection_s5time.js` tái hiện 1.578 ca nhận sai đích hoặc nguồn SEL S5Time. CW đạt 2.132/2.132 ca, 127 nhóm ngoại tuyến đạt, bỏ qua một nhóm. Xem [bàn giao](HANDOVER.md) và [phạm vi](TECHNICAL-SPEC.md).

## CX · R66 · 31/12/2026

Từ CW b5e3366 đã xác minh trên GitHub, `node tests/move_bool.js` tái hiện 114 ca MOVE nguồn Bool bị bỏ sót. CX đạt 158/158 ca, 128 nhóm ngoại tuyến đạt, bỏ qua một nhóm. Xem [bàn giao](HANDOVER.md) và [phạm vi](TECHNICAL-SPEC.md).

## CY · R67 · 31/12/2026

Từ CX 46b4a29 đã xác minh trên GitHub, `node tests/move_int.js` tái hiện 242 ca MOVE nguồn Int bị bỏ sót và hai ca hằng INT#-1 sai giá trị. CY đạt 336/336 ca, 129 nhóm ngoại tuyến đạt, bỏ qua một nhóm. Xem [bàn giao](HANDOVER.md) và [phạm vi](TECHNICAL-SPEC.md).

## CZ · R68 · 31/12/2026

Từ CY 1679c95 đã xác minh trên GitHub, `node tests/move_real.js` tái hiện 628 ca MOVE nguồn Real hoặc LReal bị bỏ sót và tám ca hằng sai giá trị. CZ đạt 940/940 ca, 130 nhóm ngoại tuyến đạt, bỏ qua một nhóm. Xem [bàn giao](HANDOVER.md) và [phạm vi](TECHNICAL-SPEC.md).

## DA · R69 · 31/12/2026

Từ CZ 95a8d48 đã xác minh trên GitHub, `node tests/move_duration.js` tái hiện 480 ca MOVE nguồn Time hoặc LTime bị bỏ sót. DA đạt 810/810 ca, 131 nhóm ngoại tuyến đạt, bỏ qua một nhóm. Xem [bàn giao](HANDOVER.md) và [phạm vi](TECHNICAL-SPEC.md).

## DB · R70 · 31/12/2026

Từ DA 9a07fc3 đã xác minh trên GitHub, `node tests/move_duration.js` tái hiện 394 trường hợp MOVE nguồn S5Time bị bỏ sót. DB đạt 1448/1448 ca trong bộ thời lượng, 131 nhóm ngoại tuyến đạt, bỏ qua một nhóm. Xem [bàn giao](HANDOVER.md) và [phạm vi](TECHNICAL-SPEC.md).

## DC · R71 · 01/01/2027 giờ Việt Nam

Từ DB e1bce87 đã xác minh trên GitHub, tái hiện 608 chuỗi MOVE bị bỏ sót trong ma trận số nguyên và chuỗi bit. DC đạt 1390/1390 ca trong `node tests/move_int.js`, 131 nhóm ngoại tuyến đạt, bỏ qua một nhóm. Xem [bàn giao](HANDOVER.md) và [phạm vi](TECHNICAL-SPEC.md).

## DD · R72 · 01/01/2027 giờ Việt Nam

Từ DC 3d46927 đã xác minh trên GitHub, tái hiện 690 ca MOVE văn bản bị bỏ sót. DD đạt 974/974 ca trong `node tests/move_text.js`, 132 nhóm ngoại tuyến đạt, bỏ qua một nhóm. Xem [bàn giao](HANDOVER.md) và [phạm vi](TECHNICAL-SPEC.md).

## DE · R73 · 01/01/2027 giờ Việt Nam

Từ DD d0628f8 đã xác minh trên GitHub, tái hiện 40 ca MOVE vượt giới hạn String[n] bị bỏ sót. DE đạt 70/70 ca trong `node tests/move_capacity.js`, kiểm thêm bộ nhớ sau lỗi. Đạt 133 nhóm ngoại tuyến, bỏ qua một nhóm. Xem [bàn giao](HANDOVER.md) và [phạm vi](TECHNICAL-SPEC.md).

## DF · R74 · 01/01/2027 giờ Việt Nam

Từ DE 1294fbd đã xác minh trên GitHub, tái hiện 112 ca SEL vượt giới hạn đích String[n]. DF đạt 440/440 ca trong `node tests/selection_capacity.js`. Đạt 134 nhóm ngoại tuyến, bỏ qua một nhóm. Xem [bàn giao](HANDOVER.md) và [phạm vi](TECHNICAL-SPEC.md).

## DG · R75 · 01/01/2027 giờ Việt Nam

Từ DF fe024b5 đã xác minh trên GitHub, tái hiện 140 ca SEL và 56 ca MOVE vượt sức chứa nguồn String[n]. DG đạt 660/660 ca trong `node tests/text_source_capacity.js`. Đạt 135 nhóm ngoại tuyến, bỏ qua một nhóm. Xem [bàn giao](HANDOVER.md) và [phạm vi](TECHNICAL-SPEC.md).

## DH · R76 · 01/01/2027 giờ Việt Nam

Từ DG 7d4de67 đã xác minh trên GitHub, tái hiện 448 ca EQ và NE cho qua chuỗi vượt sức chứa. DH đạt 1764/1764 ca trong `node tests/comparison_capacity.js`. Đạt 136 nhóm ngoại tuyến, bỏ qua một nhóm. Xem [bàn giao](HANDOVER.md) và [phạm vi](TECHNICAL-SPEC.md).

## DI · R77 · 01/01/2027 giờ Việt Nam

Từ DH 742491b đã xác minh trên GitHub, tái hiện 336 ca thiếu kiểm tra sức chứa của chuỗi mong đợi. DI đạt 1028/1028 ca trong `node tests/expectation_capacity.js`. Đạt 137 nhóm ngoại tuyến, bỏ qua một nhóm. Xem [bàn giao](HANDOVER.md) và [phạm vi](TECHNICAL-SPEC.md).

## DJ · R78 · 01/01/2027 giờ Việt Nam

Từ DI add1786 đã xác minh trên GitHub, tái hiện 224 ca báo đạt sai và 224 ca chỉ báo sai khác khi mẫu thực tế quá dài. DJ đạt 1.728/1.728 ca trong `node tests/sample_capacity.js`. Đạt 138 nhóm ngoại tuyến, bỏ qua một nhóm. Xem [bàn giao](HANDOVER.md) và [phạm vi](TECHNICAL-SPEC.md).

## DK · R79 · 01/01/2027 giờ Việt Nam

Từ DJ 9550d75 đã xác minh trên GitHub, tái hiện 672 mẫu watch vượt sức chứa. DK đạt 2.320/2.320 ca và bốn ca bổ sung trong `node tests/watch_capacity.js`. Đạt 139 nhóm ngoại tuyến, bỏ qua một nhóm. Xem [bàn giao](HANDOVER.md) và [phạm vi](TECHNICAL-SPEC.md).

## DL · R80 · 01/01/2027 giờ Việt Nam

Từ DK e504499 đã xác minh trên GitHub, tái hiện 896 lần truyền chuỗi vượt sức chứa qua đầu vào CALL. DL đạt 5.184/5.184 ca trong `node tests/call_input_capacity.js`. Đạt 140 nhóm ngoại tuyến, bỏ qua một nhóm. Xem [bàn giao](HANDOVER.md) và [phạm vi](TECHNICAL-SPEC.md).

## DM · R81 · 01/01/2027 giờ Việt Nam

Từ DL 46786e6 đã xác minh trên GitHub, tái hiện 896 lần ghi trả chuỗi vượt sức chứa qua CALL. DM đạt 5.760/5.760 ca và tám ca kiểm giá trị sau lỗi trong `node tests/call_output_capacity.js`. Đạt 141 nhóm ngoại tuyến, bỏ qua một nhóm. Xem [bàn giao](HANDOVER.md) và [phạm vi](TECHNICAL-SPEC.md).

## DN · R82 · 01/01/2027 giờ Việt Nam

Từ DM 9a0b36b đã xác minh trên GitHub, tái hiện 1.728 lần CALL ghi chuỗi sai kiểu đích. DN đạt 4.864/4.864 ca và 32 ca kiểm giá trị sau lỗi trong `node tests/call_output_type.js`. Đạt 142 nhóm ngoại tuyến, bỏ qua một nhóm. Xem [bàn giao](HANDOVER.md) và [phạm vi](TECHNICAL-SPEC.md).

## DO · R83 · 01/01/2027 giờ Việt Nam

Từ DN c3ac752 đã xác minh trên GitHub, tái hiện 1.296 lần CALL bỏ lọt lỗi kiểu văn bản ở Input hoặc InOut. DO đạt 4.864/4.864 ca và 32 ca kiểm trạng thái sau lỗi trong `node tests/call_input_type.js`. Đạt 143 nhóm ngoại tuyến, bỏ qua một nhóm. Xem [bàn giao](HANDOVER.md) và [phạm vi](TECHNICAL-SPEC.md).

## DP · R84 · 01/01/2027 giờ Việt Nam

Từ DO 3a52913 đã xác minh trên GitHub, tái hiện 800 lần CALL cho phép chân Output không phải văn bản ghi vào biến văn bản. DP đạt 4.128/4.128 ca và 48 ca kiểm trạng thái sau lỗi trong `node tests/call_text_destination.js`. Đạt 144 nhóm ngoại tuyến, bỏ qua một nhóm cần TiaBridge.exe. Xem [bàn giao](HANDOVER.md) và [phạm vi](TECHNICAL-SPEC.md).

## DQ · R85 · 01/01/2027 giờ Việt Nam

Từ DP c570ec8 đã đối chiếu với PR nháp #5, tái hiện 288 lần CALL ghi số nguyên vượt miền SInt. DQ đạt 1.168/1.168 ca và 16 ca kiểm trạng thái sau lỗi trong `node tests/call_integer_destination.js`. Đạt 145 nhóm ngoại tuyến, bỏ qua một nhóm cần TiaBridge.exe. Xem [bàn giao](HANDOVER.md) và [phạm vi](TECHNICAL-SPEC.md).

## DR · R86 · 01/01/2027 giờ Việt Nam

Từ DQ de48217 đã đối chiếu với PR nháp #5, tái hiện 288 lần CALL nhận số nguyên vượt miền SInt. DR đạt 1.168/1.168 ca chính, 24 lần kiểm trạng thái và 9 ca kiểm toán hạng trong `node tests/call_integer_input.js`. Đạt 146 nhóm ngoại tuyến, bỏ qua một nhóm cần TiaBridge.exe. Xem [bàn giao](HANDOVER.md) và [phạm vi](TECHNICAL-SPEC.md).

## DS · R87 · 02/01/2027 giờ Việt Nam

Từ DR 6a148d2 đã đối chiếu với PR nháp #5, tái hiện 336 lần CALL nhận Int ở chân Bool. DS đạt 752/752 ca chính, 40 lần kiểm trạng thái và 10 ca kiểm toán hạng trong `node tests/call_bool_input.js`. Đạt 147 nhóm ngoại tuyến, bỏ qua một nhóm cần TiaBridge.exe. Xem [bàn giao](HANDOVER.md) và [phạm vi](TECHNICAL-SPEC.md).

## DT · R88 · 02/01/2027 giờ Việt Nam

Từ DS 55ce8ce đã đối chiếu với PR nháp #5, tái hiện 168 lần CALL ghi Bool vào đích Int. DT đạt 392/392 ca chính, 16 lần kiểm trạng thái và 12 ca ghi vào hằng trong `node tests/call_bool_destination.js`. Đạt 148 nhóm ngoại tuyến, bỏ qua một nhóm cần TiaBridge.exe. Xem [bàn giao](HANDOVER.md) và [phạm vi](TECHNICAL-SPEC.md).

## DU · R89 · 02/01/2027 giờ Việt Nam

Từ DT e885679 đã đối chiếu với PR nháp #5, tái hiện 336 lần CALL ghi số thực vào đích Int. DU đạt 880/880 ca chính, 24 lần kiểm trạng thái, 16 ca InOut và 16 ca ghi vào hằng trong `node tests/call_real_destination.js`. Đạt 149 nhóm ngoại tuyến, bỏ qua một nhóm cần TiaBridge.exe. Xem [bàn giao](HANDOVER.md) và [phạm vi](TECHNICAL-SPEC.md).
