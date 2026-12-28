# Nghiên cứu sản phẩm · 27-12-2026 UTC

[Vòng V3](DECISIONS.md) bổ sung nguồn về RUN, Test Suite, Openness, IEC 61131-3, kiểm thử theo scan, công cụ AI và giao thức MCP. [Đo thực nghiệm](benchmarks/validation/README.md) tập trung vào nguy cơ kết luận sai khi đánh giá thay đổi LAD. Nhu cầu trả tiền vẫn là giả thuyết.

- [Kiểm toán, lịch sử và 31 công cụ](docs/validation/audit.md)
- [Nhu cầu, cộng đồng, khảo sát doanh nghiệp, tin tuyển dụng và độ tin cậy](docs/validation/needs.md)
- [Tài liệu hãng, các giải pháp thay thế và chín ý tưởng](docs/validation/competition.md)
- [Quyết định 2, giả thuyết giá trị và cách thử nhu cầu 0 USD](docs/validation/decision.md)

Bằng chứng mạnh nhất là một lỗi có thể thoát kiểm tra thưa. Cách viết dày và so với bản chuẩn đã hiệu quả trên mẫu. Cải tiến nhắm vào việc mô tả khoảng cần giữ bằng ít bước hơn. Chưa có số liệu người dùng hay doanh thu. Thay đổi trọng số nghiêng mạnh về AI có thể đảo thứ hạng.

Sau [benchmark](benchmarks/scan/README.md), ca stale-permit cho thấy nơi ghi đầu ra và nơi phát sinh sai lệch có thể khác nhau. Cần báo vị trí ghi để tra cứu, tránh kết luận nguyên nhân. Ở a00d60a, server/index.js quảng bá toàn bộ profile và gợi ý kết nối TIA ngay cả khi chỉ cần đọc kết quả. server/tools.js gắn readOnlyHint cho tia_test_ladder_project nhưng handler còn nhận outHtmlPath và live. Nên tách một cách chạy chỉ đọc cho bài thực hành. Đây là nhận định kỹ thuật từ mã, chưa xác minh nhu cầu mua.

## So lại hướng sản phẩm ngày 28-12-2026 · giờ Việt Nam

Câu hỏi là kỹ sư có nhận ra một phép kiểm bị bỏ quên khi thay đổi XML và bài thử cùng lúc hay không. Các nguồn dưới đây giúp chọn phép thử. Chưa có quan sát người dùng trực tiếp.

|Nguồn đọc ngày 28-12|Bằng chứng và độ tin cậy|Ảnh hưởng đến lựa chọn|
|---|---|---|
|[CycleBench](https://arxiv.org/abs/2610.28675) và [PLCverif](https://arxiv.org/abs/2203.17253)|Đọc hai tóm tắt của tác giả. CycleBench báo cáo sai sót cập nhật đầu ra, tính toán và thời gian dù ST biên dịch được. PLCverif mô tả kiểm chứng mô hình tại CERN. Căn cứ vừa phải cho phương pháp, chưa tái lập.|Quan sát cả cửa sổ và trạng thái đã kiểm. Không suy rộng tỷ lệ lỗi ST sang LAD. Sáu chu kỳ mẫu không chứng minh mọi đường đi.|
|[Rungs](https://rungs.dev/) và [TcUnit](https://github.com/tcunit/TcUnit)|Trang nhà cung cấp mô tả chạy từng scan, chấm tự động và Relay. README của tác giả mô tả kiểm thử đơn vị cho TwinCAT. Tin vào phạm vi công bố, chưa chạy so sánh.|Không dựa vào khả năng bước từng scan hay chấm bài để khẳng định khác biệt. Thử giao bài từ XML cùng chứng cứ bước, giá trị và network ghi cuối.|
|[Czarnak/tia-portal-mcp](https://github.com/Czarnak/tia-portal-mcp)|README mô tả compile_check ở chế độ read-write và full. Nguồn trực tiếp về thiết kế, chưa kiểm độ tương thích.|Giữ luồng đọc ngoại tuyến cho bài tập. Muốn kết luận về biên dịch cần TIA.|
|[MCP Tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools) và [TypeScript SDK](https://github.com/modelcontextprotocol/typescript-sdk)|Đặc tả chính thức khuyến nghị thêm bản JSON dạng text khi trả structuredContent. README nhánh main của SDK v2 dẫn bản 2026-07-28. Tin cậy cao cho các phiên bản ghi rõ.|[Thử qua stdio](tests/output_evidence.js) so hai dạng kết quả. server/index.js thương lượng tối đa 2025-11-25. Chưa xác nhận các client mới hay đặc tả 2026.|
|[PIT](https://pitest.org/quickstart/basic_concepts/)|Tài liệu dự án phân biệt đột biến sống sót và mã thiếu kiểm tra. Chỉ dùng nguyên tắc đánh giá.|Tách đo lỗi cố ý trong mã, sai kỳ vọng và thiếu phép kiểm. Không dùng tỷ lệ phát hiện đột biến để suy ra độ an toàn.|

Lượt này các URL V20 về [Application Test](https://docs.tia.siemens.cloud/r/en-us/v20/tia-portal-test-suite/application-test/basic-instructions), [Openness](https://docs.tia.siemens.cloud/r/en-us/v20/tia-portal-openness-api-for-automation-of-engineering-workflows/export/import/importing/exporting-data-of-a-plc-device/blocks/exporting-blocks) và [Eigen](https://docs.tia.siemens.cloud/r/en-us/v2.3.0/eigen-engineering-agent/eigen-engineering-agent/key-capabilities-of-the-eigen-engineering-agent) chỉ trả khung trang. [PLCTalk](https://www.plctalk.net/forums/threads/curious-about-your-opinion-of-agentic-ai-programming-in-plcs.149979/) và [Siemens Forum](https://support.industry.siemens.com/forum/ww/en/) trả 403. [Reddit](https://www.reddit.com/r/PLC/search/?q=unit+test&restrict_sr=1) thiếu nội dung để kiểm. Giữ riêng [ghi nhận đợt trước](docs/validation/competition.md) và [quyết định](DECISIONS.md). Chưa xác nhận lại nguồn Siemens hoặc thêm tín hiệu thị trường từ các trang trên.

**Điều kiện giữ hướng.** Đối chứng rẻ nhất là người viết tự kiểm đủ trạng thái và duyệt suite trong Git. [Thử nghiệm](benchmarks/validation/README.md) cho cùng kết quả ở các ca đầy đủ. Lợi ích hiện thấy là chặn kết luận đạt khi xóa phép kiểm nhưng vẫn giữ yêu cầu. Nếu người thử phải tốn thêm công khai báo mà không giảm bỏ sót trong bài mù thì giữ tính năng tùy chọn và ưu tiên hướng dẫn. Chưa có cơ sở xây dịch vụ trả phí.
