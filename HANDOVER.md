# Tiếp quản nhánh nghiên cứu

## MCP TIA Portal · kiểm thử Ladder · 08:58 ngày 28/12/2026 giờ Việt Nam

[Repository](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp) · [research/mcp-autonomous-rd-v3](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/tree/research/mcp-autonomous-rd-v3) · [PR nháp #5](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/pull/5). Mốc mã đã đối chiếu trước khi ghi bàn giao là [4a2fba8f477aab3b62467c149ef4e777edc14b58](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/commit/4a2fba8f477aab3b62467c149ef4e777edc14b58). So `git rev-parse HEAD` với `git ls-remote origin refs/heads/research/mcp-autonomous-rd-v3` để lấy cả cập nhật tài liệu. Chưa hợp nhất.

- **Mục tiêu và hiện trạng** · Giúp người học và kỹ sư đọc XML, phát hiện sai khác theo chu kỳ, kiểm lại đề xuất sửa trước khi thử với Siemens. Bản ngoại tuyến chạy độc lập. W giữ đúng mã như 001, X ghi bằng chứng kiểm đầu ra, Y cho xem lại ba tình huống. Chưa có tác vụ chạy nền.
- **Kiến trúc** · [CLI](server/test-project.js) và [MCP stdio](server/index.js) dùng [runner](server/ladder/project.js) để đọc SimaticML, mô phỏng và xuất kết quả. [Bài học](examples/inspection/lesson.js) đóng gói các lần chạy mẫu. Dùng `--offline-review` giới hạn một công cụ và một suite. Bridge C# tách biệt. [Đặc tả](TECHNICAL-SPEC.md) · [kiểm toán](docs/validation/audit.md).
- **Cài và chạy** · Dùng Node 24, giải nén đúng nhánh, không cần gói npm. Tại gốc chạy `node examples/inspection/lesson.js lesson.html` rồi mở tệp mới. Chạy `node server/test-project.js examples/inspection/outputs.json` để xem nơi ghi. [Hướng dẫn và cấu hình](START-HERE.md).
- **Kiểm chứng** · `npm run test:offline` trên Linux đạt 55, bỏ qua 1 do thiếu TiaBridge.exe, 0 lỗi. Windows CI offline đạt. Chạy `node benchmarks/validation/outputs.js` để so bật/tắt. [Báo cáo và giới hạn](TEST-REPORT.md) · [mốc đã thực hiện](CHECKPOINT.md).
- **Quyết định** · Giữ requireOutputs tùy chọn cho BOOL cục bộ ở chế độ strict, chưa mở cho live. Kiểm đầy đủ bằng tay cũng bắt được lỗi mẫu. Tránh thêm MCP tool và tránh suy kết quả từ trạng thái cuối vì cùng mức 0 có thể che lệch ở scan 5. Chưa có căn cứ đầu tư trình biên tập hay dịch vụ trả phí. [Nghiên cứu](RESEARCH.md) · [so sánh](docs/validation/competition.md).
- **Còn mở** · XML và kiểu dữ liệu chỉ hỗ trợ một phần. Nơi ghi cuối có thể chỉ là chỗ chép kết quả. Không tự phát hiện yêu cầu bị xóa khỏi chính suite. Chưa có số đo với người dùng, trace Siemens hoặc bằng chứng từ thiết bị. Không dùng cho nghiệm thu.
- **Ba việc tiếp theo** · (1) [Đối chứng 8 chu kỳ](validation/windows/README.md) trên Windows có TIA và PLCSIM Advanced hợp lệ, kiểm codec khi có bridge. (2) Thử XML đào tạo V16/V20 được phép dùng, ưu tiên CALL và chuỗi. (3) So mù với kiểm dày thủ công, tính cả thời gian viết suite. [Điều kiện đánh giá](BACKLOG.md).
- **Tránh làm lại** · Dùng lại bảng thử, bộ đột biến và mốc V. Không lặp khảo sát rộng hoặc sửa mô hình thời gian chỉ vì một ví dụ tự sinh. Không dùng dự án vận hành, PLC thật hoặc dữ liệu nhạy cảm.

**Prompt tiếp tục** · Đọc HANDOVER.md và CHECKPOINT.md trên research/mcp-autonomous-rd-v3, kiểm SHA và chạy test:offline. Xem có dữ liệu đối chứng hợp lệ mới chưa. Ưu tiên tái hiện sai khác nhỏ nhất, so trước sau và giữ PR nháp. Không kết nối thiết bị.

## Lịch sử đến U

**Tiếp tục sau U.** Đọc [checkpoint V3](CHECKPOINT.md), [quyết định kỹ thuật](DECISIONS.md), [ba việc ưu tiên](BACKLOG.md) và [số liệu](benchmarks/validation/results.json). Nhánh kế thừa research/mcp-product-validation-v2 ở 2b4ab6c. Dùng [các lệnh kiểm tra chéo](benchmarks/validation/README.md) để so đúng hai phiên bản. V3 chạy độc lập trên Node 24. Không có phiên bridge hay runtime nào cần giữ.

Chỉ lập phép thử Siemens với giấy phép và môi trường phù hợp. Các thư mục tạm của người thử và file CSV đo phải nằm ngoài Git. Cần bằng chứng từ runtime trước khi thay đổi mô hình vì khác biệt giữa phần mềm Siemens và mô phỏng. Khi sửa thuật toán nhớ chạy lại mutations.js. Nếu mã nguồn đổi vị trí, cập nhật đột biến và kiểm tra bản gốc trước. Các mốc bên dưới A–I thuộc V2.

Điểm vào là [trạng thái](PROJECT-STATE.md), [việc tiếp](NEXT-STEPS.md) và [nhật ký](DECISION-LOG.md). Xem [nghiên cứu](RESEARCH.md), [đặc tả](TECHNICAL-SPEC.md), [thay đổi](CHANGELOG.md), [thử nghiệm](TEST-REPORT.md) và [thực hành](START-HERE.md). Không cần hồ sơ ngoài Git để chạy mẫu.

Trong checkout hiện có, chạy git status -sb, git log -8 --oneline và git ls-remote origin refs/heads/research/mcp-autonomous-rd-v3. Đối chiếu HEAD với [đầu nhánh GitHub](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/commits/research/mcp-autonomous-rd-v3). Nếu khác, kiểm tra lịch sử và thay đổi cục bộ trước khi tiếp tục. Không reset, force push, merge hay release. Mốc gốc là 25247c59782df098099d710059ec26d202a322b2. Các SHA trong nhật ký trỏ tới mốc đã xác minh trước lần cập nhật tài liệu. Dùng liên kết đầu nhánh để lấy chính commit chứa bản bàn giao.

Node 24, không cài package. Chạy node server/tia_profile.js --check-readme, npm run test:offline, node benchmarks/lad/run.js reference và [cách so bản cũ](benchmarks/scan/README.md). Không dùng npm test cho kiểm thử ngoại tuyến vì nó gọi cả nhóm TIA. Không đưa XML thực, log riêng, khóa, bản sao lưu, địa chỉ thiết bị hoặc tài liệu có bản quyền vào Git. Không truy cập mạng sản xuất, thao tác thiết bị hoặc sử dụng dịch vụ trả phí.

## Mốc đã xác minh trên GitHub

- A · Kiểm toán [6262d78](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/commit/6262d784d80bcd14cf7dde9e559ed7e64c50dc4f)
- B · Nhu cầu [f13ab73](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/commit/f13ab7387401055751f9e2d77b32a1966f13f855)
- C · Đối chứng [f0761c5](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/commit/f0761c56fc7c6dd9f1041c640f9e552e4c552ccb)
- D · Quyết định [7466e25](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/commit/7466e2597fa51a7954c8fde1e76c1d08537a0464)
- E · Runner [5d214e0](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/commit/5d214e09c816f9759898f937eac2d2ee3a089a87)
- F · Benchmark [a00d60a](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/commit/a00d60a6353cc6f31eb5af83e08dbaffb4c20a77)
- G · Hồ sơ [b412075](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/commit/b412075bd5d05eed9d7b0b9c135e8d68c2b16620)
- H · Truy vết [0c681ac](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/commit/0c681ac209dbbcc3e2d87a3d3bc7ca2e0dfe2711)
- I · MCP chỉ đọc [a808020](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/commit/a8080206166ed0cac04cab3578d0fe2519421c2c)

## Điểm bảo trì

- server/index.js chọn dispatcher. server/offline_review.js không nhập handlers.js. Không đưa tùy chọn ghi, đường dẫn do model chọn hay kết nối vào dispatcher này. tests/offline_review.js kiểm tra trên stdio có giới hạn quyền Node.
- server/ladder/project.js xác thực suite. simulator.js lấy mẫu trong advance sau scan, giữ vị trí ghi của một vòng. project_compare.js xử lý nhiều lỗi song song. report_html.js bỏ waveform thiếu dữ liệu. tests/scan_checks.js và benchmarks/scan kiểm tra hai profile.
- Mọi thử nghiệm ngoài máy ảo phải được cấp quyền riêng. Nếu phát hiện khác biệt, thêm ca tái hiện với kỳ vọng độc lập, lưu phiên bản và phạm vi, kiểm tra lại trước khi đổi mô hình. Không dùng báo cáo làm lệnh điều khiển.
