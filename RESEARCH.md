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

## Đọc chéo XML · 28/12/2026 giờ Việt Nam

Câu hỏi thực hành là người có một thư mục xuất thử có thể biết **tất cả** vị trí cần rà soát trước khi lập suite hay không. Bộ chạy trước dừng khi gặp network không đọc được đầu tiên. [Bộ rà XML](server/check-xml.js) giữ danh sách theo tệp, số network, nguyên nhân và việc cần kiểm. Không nới điều kiện mô phỏng.

Đọc XML tĩnh công bố công khai dưới đây, không thực thi mã ngoài, không nhập vào TIA, không lưu bản sao trong kho. Dùng ElementTree để đếm CompileUnit và đọc ngôn ngữ riêng, rồi so với Node. Tập nhỏ chọn có chủ đích. Nguồn trực tiếp cho cấu trúc tệp, chưa có căn cứ về chính xác runtime hoặc tỷ lệ phổ biến ngoài tập.

|Mẫu và commit cố định|Nhãn|Tệp|Network|Đọc đủ|Thiếu FlgNet trong LAD|Mạch chưa đọc đủ|Ngôn ngữ khác|
|---|---|---:|---:|---:|---:|---:|---:|
|[Czarnak/simaticml-decoder](https://github.com/Czarnak/simaticml-decoder/tree/ba3766ae30813e6230470ca5b2caeaf5b1e47c92/tests/fixtures/SimaticML/PLC_1) · Inputs_FB, AlarmsContainer, StateMachine, MotorSoftstart, TIME_COUNTER_FB, Main, SimulationManagement, AnalogInput, deviceState|V21|9|47|27|9|8|3|
|[WM6116/templates](https://github.com/WM6116/tia-simaticml-plc-templates/tree/310a4ae57118f60e9ed908a800f3f37ea1867abb/templates) · Main_OB1.xml, mẫu 00 đến 05|V15|6|102|98|0|4|0|
|[tia-ladgen](https://github.com/pxp2006/tia-ladgen/blob/0a0fda2a2f248b004b84f9155f13de0b3f948636/examples/gen_main.xml) · gen_main|V21|1|53|27|0|26|0|
|Tổng| |16|202|152|9|38|3|

Trong 38 network chưa đọc đủ, nguyên nhân đầu tiên là 26 kết nối nối tiếp từ coil, 7 trường hợp chân vào do đầu ra hộp khác cấp, 4 đường tín hiệu hộp phức tạp và một Inc chưa hỗ trợ. Cả 26 cùng một tệp sinh tự động. Không suy ra thứ tự ghi hay tính hợp lệ chỉ từ sơ đồ đó. Số 152 chỉ nói bộ đọc tạo được biểu diễn đầy đủ theo tiêu chí nội bộ. Cả 16 tệp vẫn cần xem lại vì ngoài V16/V20. Trang [Openness V20](https://docs.tia.siemens.cloud/r/en-us/v20/tia-portal-openness-api-for-automation-of-engineering-workflows/export/import/importing/exporting-data-of-a-plc-device/blocks/exporting-blocks) chỉ hiện khung JavaScript. Chưa có đối chứng Siemens.

[ABB mô tả BOOL](https://help.plc.abb.com/AB270_en/_cds_datatype_bool.html) với hai giá trị. Đây là cơ sở chọn đối chứng kiểu số rời rạc, không phải tài liệu Siemens. [RFC 8259 §4](https://www.rfc-editor.org/rfc/rfc8259#section-4) ghi rõ hành vi không đồng nhất với tên trùng. Đã đọc hai tài liệu ngày 28/12. Xem [quyết định cho suite](TECHNICAL-SPEC.md).

## Lần theo dây nối · 28/12/2026 giờ Việt Nam

Kiểm độc lập bằng ElementTree, ghép theo tệp, vị trí CompileUnit và thứ tự Wire. Với từng dây so UId và dãy bộ ba (loại đầu nối, UId, Name) với JSON từ `check-xml.js --wiring --format json`. Không xác nhận tính đúng của thuật toán PLC hay dựa vào nhãn biến để ghép. Không thực thi mã bên ngoài, không nhập dự án, không đưa tệp nguồn ngoài vào kho.

* 16 tệp V15/V21 ở bảng trên có 190 network LAD với FlgNet, 2.284 dây và 4.791 đầu nối khớp. Trong riêng gen_main, 100 dây có đúng hai đầu nối giữa chân out và in của Coil, SCoil hoặc RCoil trên 26 network. Đều chặn mô phỏng. Có thể xem cầu nối tương tự trong [bài học tự tạo](examples/inspection/wiring.js).
* Thêm 8 [mẫu V16](https://github.com/hyacinth630/tia-v16-agent-workflow/tree/4a321e3c83fbb070e7a12c573c2faed3412ecae8/templates) gồm FB_LAD_Template và 7 mẫu OB1. Đọc từng tệp riêng vì các OB trùng tên. Có 21 network, 8 nguồn cuối trống, 13 FlgNet. Tại AE đọc đủ 10, còn hai RBitfield và một CTU.Q nối Coil ở OB1_PureLAD_Template NW3 chưa hỗ trợ. Một nguồn trống cuối tệp cũng có thể là logic đã bị mất. Không tự bỏ qua.
* Một [mẫu OB V20](https://github.com/MinJunKimsdaads/TiaExportBlocks/blob/236119e6fcff99174cc2d756b8a68d67a7ee8158/docs/sample_ob_ld_out.xml) chứa 1 network LAD dùng tiếp điểm và cuộn dây, đọc đủ. Tổng cộng 14 FlgNet ở 9 tệp bổ sung có 202 dây và 418 đầu nối khớp. Các phiên bản lấy từ Engineering trong tài liệu. Mẫu công khai và template chưa chứng minh đã biên dịch trên Siemens. Chỉ chọn mẫu có nhãn V16/V20, dạng Document, có FlgNet, từ hai nguồn này. Không tính các mảnh XML rời hay SCL vào mẫu LAD.

### Từ Wire tới bài kiểm bộ đếm

Ở **OB1_PureLAD_Template NW3, Wire 37** trong tập V16, chân Q của CTU cấp cho Coil.in. Tương tự ở mẫu [03-industrial-washer, NW5–8](https://github.com/WM6116/tia-simaticml-plc-templates/blob/310a4ae57118f60e9ed908a800f3f37ea1867abb/templates/03-industrial-washer/dist/Main_OB1.xml) nhãn V15. Năm network từ hai tác giả, chưa đánh giá tính độc lập của công cụ sinh. Không thấy mẫu CTD.Q trong hai tập này.

Đọc ngày 28/12/2026. [ABB](https://help.plc.abb.com/CTU.html) và [CODESYS CTU](https://content.helpme-codesys.com/en/libs/Standard/Current/Counter/CTU.html) mô tả đếm sườn lên và Q đúng từ khi CV đạt PV. [CODESYS CTD](https://content.helpme-codesys.com/en/libs/Standard/Current/Counter/CTD.html) mô tả nạp PV và Q đúng ở 0 cho WORD. Dùng làm đối chứng riêng với CV từ 0 tới 2. Kiểm CTD.Q trên mẫu tự tạo. Không suy rộng sang giá trị âm của bộ đếm có dấu. Giữ nguyên phép so CV ≤ 0 của bộ mô phỏng CTD. [Siemens CTU](https://docs.tia.siemens.cloud/r/en-us/v20/lad-s7-1200-s7-1500/counter-operations-s7-1200-s7-1500/ctu-count-up-s7-1200-s7-1500) và [CTD](https://docs.tia.siemens.cloud/r/en-us/v20/lad-s7-1200-s7-1500/counter-operations-s7-1200-s7-1500/ctd-count-down-s7-1200-s7-1500) chỉ trả khung JavaScript, chưa đối chứng trực tiếp.

Ở AF, 5 network CTU.Q nói trên đã đọc đủ. Tổng V16/V20 là 12/22, còn 8 nguồn trống và 2 RBitfield. V15/V21 là 156/202, còn 9 thiếu nguồn, 3 khác ngôn ngữ và 34 mạch chưa hỗ trợ. Không chạy chương trình từ các nguồn này. Chỉ chạy suite trên XML mô phỏng tự tạo.

## R5 · Nguồn cấp và đầu hở, 28/12/2026 giờ Việt Nam

Đọc lại [templates V16 tại 4a321e3](https://github.com/hyacinth630/tia-v16-agent-workflow/tree/4a321e3c83fbb070e7a12c573c2faed3412ecae8/templates) từ ZIP của GitHub. Chỉ phân tích cấu trúc XML bằng ElementTree, không chạy chương trình hay lưu mẫu vào kho. Trong tám tệp có FlgNet, đếm từng Wire trong 13 FlgNet. Có 13 dây chứa Powerrail, mỗi dây có đúng một nguồn và một tới năm NameCon mang tên in, pre hoặc en. Bảy dây chứa OpenCon đều có một đầu còn lại, năm ET và hai CV. Đếm NameCon theo Part.UId trong cùng FlgNet, Contact có 14 in, 14 operand và 14 out. Coil, SCoil, RCoil lần lượt có 6, 2, 2 cặp in và operand.

Vì vậy giữ khả năng chia nguồn ra nhiều chân vào. Không diễn giải nguồn đi chung với IdentCon hoặc chân ra là một phép OR ngầm. Đây là giới hạn bảo thủ của mô hình. Chưa xác minh quy tắc nhập Siemens hay tính đại diện của mẫu. Không loại bỏ out của cuộn nối tiếp chỉ vì không gặp trong tám tệp. Sau AL, bộ đọc vẫn đọc đủ 11/21 network, 8 thiếu nguồn, 2 RBitfield ngoài phạm vi.
