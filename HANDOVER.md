# Tiếp quản nhánh nghiên cứu

## MCP TIA Portal · ASTRA 2 R89 · DU

Kế thừa [DT](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/commit/e885679b84da1c1fe4c29d3d08471e5c996a13ca) đã đối chiếu với research/mcp-autonomous-rd-v3 và PR nháp #5. Khi bật strictSymbols, CALL kiểm kết quả và đích của chân Real hoặc LReal trước khi ghi trả các đầu ra. Chạy `node tests/call_real_destination.js`, `node tests/call_bool_destination.js`, `node tests/call_indexed.js`, `node tests/call_inout.js`, `node server/tia_profile.js --check-readme` và `npm --offline run test:offline`. Xem [kết quả](TEST-REPORT.md) và [phạm vi](TECHNICAL-SPEC.md).

Tiếp theo kiểm đầu ra Time của CALL. Trên XML V16 và V20, khai báo FB Line có Input A kiểu Time, Output Dest kiểu Int và Q kiểu Bool. Gọi `CALL("FC_Copy", A=#A, B=#Dest, Q=#Q)`. Trong FC_Copy, khai báo Input A và Output B cùng kiểu Time, Output Q kiểu Bool. Chạy `TRUE => MOVE(#A, #B)` rồi `TRUE => COIL(#Q)`. Bật strictSymbols, đặt A bằng 15, gán Dest từ −10 đến −2 và từ 2 đến 10 trước khi chạy một vòng mỗi ca. Chỉ kiểm Q bật. DU cho qua 36 ca sai kiểu. Đổi Dest sang Time, khởi tạo bằng 0 rồi 25 trong hai ca riêng và kiểm cả Dest bằng 15 lẫn Q bật, đủ 4 đối chứng đạt. Khi sửa cần giữ nguyên nhánh tắt và kiểm không ghi trả một phần.

## MCP TIA Portal · ASTRA 2 R88 · DT

Kế thừa [DS](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/commit/55ce8ce0f6dd9dcdefe95a3d7dbf4db7a85241cd) đã đối chiếu với research/mcp-autonomous-rd-v3 và PR nháp #5. Khi bật strictSymbols, CALL kiểm giá trị trả về và đích ghi của chân Bool trước khi ghi bất kỳ đầu ra nào về khối gọi. Chạy `node tests/call_bool_destination.js`, `node tests/call_bool_input.js`, `node tests/call_indexed.js`, `node tests/call_inout.js`, `node server/tia_profile.js --check-readme` và `npm --offline run test:offline`. Xem [kết quả](TEST-REPORT.md) và [phạm vi](TECHNICAL-SPEC.md).

Tiếp theo kiểm đầu ra Real của CALL. Trên XML V16 và V20, khai báo FB Line có Input A kiểu Real, Output Dest kiểu Int và Q kiểu Bool. Gọi `CALL("FC_Copy", A=#A, B=#Dest, Q=#Q)`. Trong FC_Copy, khai báo Input A và Output B cùng kiểu Real, Output Q kiểu Bool. Chạy `TRUE => MOVE(#A, #B)` rồi `TRUE => COIL(#Q)`. Bật strictSymbols, đặt A bằng 1.5, gán Dest từ −10 đến −2 và từ 2 đến 10 trước khi chạy một vòng mỗi ca. Chỉ kiểm Q bật. DT cho qua 36 ca sai kiểu. Đổi Dest sang Real, khởi tạo bằng 0 rồi 2.75 trong hai ca riêng và kiểm cả Dest bằng 1.5 lẫn Q bật, đủ 4 đối chứng đạt. Khi sửa cần giữ nguyên nhánh tắt và kiểm không ghi trả một phần.

## MCP TIA Portal · ASTRA 2 R87 · DS

Kế thừa [DR](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/commit/6a148d2b5dffcf1a1b917ee7e77b368d670c02f0) đã đối chiếu với research/mcp-autonomous-rd-v3 và PR nháp #5. Khi bật strictSymbols, CALL kiểm kiểu và giá trị của chân Bool ở Input và InOut trước khi tạo hay cập nhật vùng nhớ khối con. Chạy `node tests/call_bool_input.js`, `node tests/call_integer_input.js`, `node tests/call_input_type.js`, `node tests/call_inout.js`, `node tests/call_indexed.js`, `node server/tia_profile.js --check-readme` và `npm --offline run test:offline`. Xem [kết quả](TEST-REPORT.md) và [phạm vi](TECHNICAL-SPEC.md).

Tiếp theo kiểm chân Output kiểu Bool khi CALL ghi trả. Trên XML V16 và V20, khai báo FB Line có Output Dest kiểu Int và Q kiểu Bool. Gọi `CALL("FC_Copy", B=#Dest, Q=#Q)`. Trong FC_Copy, khai báo hai Output B và Q cùng kiểu Bool, chạy `TRUE => COIL(#B)` rồi `TRUE => COIL(#Q)`. Bật strictSymbols, gán Dest từ −10 đến −2 và từ 2 đến 10 trước khi chạy một vòng mỗi ca. Chỉ kiểm Q bật. DS cho qua 36 ca sai kiểu. Đổi Dest sang Bool, khởi tạo bằng false rồi true trong hai ca riêng và kiểm cả Dest lẫn Q cùng bật, đủ 4 đối chứng đạt. Khi sửa cần giữ nguyên nhánh tắt và kiểm không ghi trả một phần.

## MCP TIA Portal · ASTRA 2 R86 · DR

Kế thừa [DQ](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/commit/de482174360d4237d391d3d778ea2a86f15a0e43) đã đối chiếu với research/mcp-autonomous-rd-v3 và PR nháp #5. Với strictSymbols, CALL kiểm miền số nguyên ở Input và InOut trước khi tạo hoặc cập nhật vùng nhớ khối con. Chạy `node tests/call_integer_input.js`, `node tests/call_integer_destination.js`, `node tests/call_indexed.js`, `node server/tia_profile.js --check-readme` và `npm run test:offline`. Xem [kết quả](TEST-REPORT.md) và [phạm vi](TECHNICAL-SPEC.md).

Tiếp theo kiểm chân Bool khi truyền vào CALL. Trên XML V16 và V20, khai báo FB Line có Input A kiểu Int và Output Q kiểu Bool. Gọi `CALL("FC_Copy", A=#A, Q=#Q)`. Trong FC_Copy, khai báo Input A và Output Q cùng kiểu Bool, chỉ chạy `TRUE => COIL(#Q)`. Bật strictSymbols và kiểm Q bật sau một vòng mỗi ca. Gán A từ −10 đến −2 và từ 2 đến 10. DR cho qua 36 ca sai kiểu. Đổi A của Line sang Bool, thử false và true, đủ 4 đối chứng đạt. Khi sửa cần kiểm cả InOut và giữ nguyên nhánh tắt.

## MCP TIA Portal · ASTRA 2 R85 · DQ

Kế thừa [DP](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/commit/c570ec83b864d42644b02e82c523725e9e310311) đã đối chiếu với research/mcp-autonomous-rd-v3 và PR nháp #5. Khi bật strictSymbols, CALL kiểm miền số nguyên của biến nhận trước khi ghi trả bất kỳ chân Output hoặc InOut nào. Chạy `node tests/call_integer_destination.js`, `node tests/call_indexed.js`, `node tests/call_output_capacity.js`, `node server/tia_profile.js --check-readme` và `npm run test:offline`. Xem [kết quả](TEST-REPORT.md) và [phạm vi](TECHNICAL-SPEC.md).

Tiếp theo kiểm miền số nguyên khi truyền vào CALL. Trên XML V16 và V20, khai báo FB Line có Input A kiểu Int và Output Q kiểu Bool. Gọi `CALL("FC_Copy", A=#A, Q=#Q)`. Trong FC_Copy, khai báo Input A kiểu SInt và Output Q kiểu Bool. Chỉ chạy `TRUE => COIL(#Q)`. Bật strictSymbols và kiểm Q bật sau một vòng mỗi ca. Gán A từ −137 đến −129 và từ 128 đến 136. DQ cho qua cả 36 ca vượt miền SInt. Gán A từ −128 đến −120 và từ 119 đến 127 thì đủ 36 đối chứng đạt. Khi sửa cần kiểm cả InOut và giữ nguyên nhánh tắt.

## MCP TIA Portal · ASTRA 2 R84 · DP

Kế thừa [DO](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/commit/3a5291368a45d87be715bc9b1b83dfe0b00f622d) đã đối chiếu với research/mcp-autonomous-rd-v3 và PR nháp #5. Khi bật strictSymbols, CALL chặn chân Output không phải văn bản ghi vào biến văn bản trước khi chạy FC hoặc FB. Chạy `node tests/call_text_destination.js`, `node tests/call_input_type.js`, `node tests/call_output_type.js`, `node server/tia_profile.js --check-readme` và `npm run test:offline`. Xem [kết quả](TEST-REPORT.md) và [phạm vi](TECHNICAL-SPEC.md).

Tiếp theo kiểm miền giá trị khi CALL ghi trả số nguyên. Trên XML V16 và V20, khai báo FB Line có Input A kiểu Int, Output Dest kiểu SInt và Q kiểu Bool. Gọi `CALL("FC_Copy", A=#A, B=#Dest, Q=#Q)`. Trong FC_Copy, đặt Input A và Output B kiểu Int, Output Q kiểu Bool, chạy `TRUE => MOVE(#A, #B)` rồi `TRUE => COIL(#Q)`. Bật strictSymbols và chạy một vòng mỗi ca. Gán A từ −137 đến −129 và từ 128 đến 136, chỉ kiểm Q bật. DP cho qua 36 ca vượt miền SInt. Thay CALL bằng `TRUE => MOVE(#A, #Dest)` rồi `TRUE => COIL(#Q)` thì mô phỏng chặn cả 36. Với A từ −128 đến −120 và từ 119 đến 127, kiểm cả Dest bằng A và Q bật, mỗi cách đều đạt 36 ca. Khi sửa cần giữ nguyên nhánh tắt và tránh ghi một phần nếu có chân vượt miền.

## MCP TIA Portal · ASTRA 2 R83 · DO

Kế thừa [DN](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/commit/c3ac7523224b6a5e47095509bf9261a265e41d31) đã đối chiếu với research/mcp-autonomous-rd-v3 và PR nháp #5. Khi bật strictSymbols, CALL kiểm kiểu văn bản ở chân Input và InOut trước khi vào FC hoặc FB. Chạy `node tests/call_input_type.js`, `node tests/call_output_type.js`, `node tests/call_input_capacity.js`, `node server/tia_profile.js --check-readme` và `npm run test:offline`. Xem [kết quả](TEST-REPORT.md) và [phạm vi](TECHNICAL-SPEC.md).

Tiếp theo kiểm CALL ghi trả giá trị Bool, Int hoặc Time vào biến String[8]. Trên XML V16 và V20, dùng FB Line có Input A, Output Dest kiểu String[8] và Q kiểu Bool. Gọi `CALL("FC_Copy", A=#A, B=#Dest, Q=#Q)`. Trong FC_Copy, đặt Input A và Output B cùng kiểu với A của Line, Output Q kiểu Bool. Chạy `TRUE => MOVE(#A, #B)` rồi `TRUE => COIL(#Q)`. Bật strictSymbols, chạy một vòng và chỉ kiểm Q bật. Thử cả hai giá trị Bool, rồi các số từ 0 đến 8 cho Int và Time (ms). DO cho qua 40 ca ghi sai kiểu. Đổi A và B thành String[8], gán từ 0 đến 8 chữ A và kiểm cả Dest bằng A lẫn Q bật, đủ 18 ca đạt. Cần giữ nguyên nhánh tắt CALL.

## MCP TIA Portal · ASTRA 2 R82 · DN

Kế thừa [DM](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/commit/9a0b36b040c2977b753251dcd012741aafba96b8) đã đối chiếu với research/mcp-autonomous-rd-v3 và PR nháp #5. Khi bật strictSymbols, CALL kiểm kiểu biến nhận cho chân Output và InOut kiểu văn bản ở lần gọi đầu tiên có EN bật. Chạy `node tests/call_output_type.js`, `node tests/call_output_capacity.js`, `node tests/call_input_capacity.js`, `node server/tia_profile.js --check-readme` và `npm run test:offline`. Xem [kết quả](TEST-REPORT.md) và [phạm vi](TECHNICAL-SPEC.md).

Tiếp theo kiểm kiểu khi truyền chuỗi vào chân Input của CALL. Trên XML V16 và V20, khai báo FB Line có A kiểu String[8], Q kiểu Bool và `CALL("FC_Read", A=#A, Q=#Q)`. Trong FC_Read, đặt Input A lần lượt là Bool, Int và Time, Output Q là Bool. Chỉ chạy `TRUE => COIL(#Q)`. Bật strictSymbols, gán A từ 0 đến 8 chữ A, chạy một vòng và kiểm Q bật. DN cho qua 54 ca sai kiểu đầu vào. Đổi A của FC_Read thành String[8] thì cả 18 đối chứng đạt. Cần giữ nguyên nhánh tắt CALL.

## MCP TIA Portal · ASTRA 2 R81 · DM

Kế thừa [DL](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/commit/46786e6da52639af2027f5f98e1ae4e5ba42c585) đã đối chiếu với research/mcp-autonomous-rd-v3 và PR nháp #5. Khi bật strictSymbols, CALL kiểm sức chứa String[n] của các chân Output và InOut trước khi ghi trả cho khối gọi. Chạy `node tests/call_output_capacity.js`, `node tests/call_input_capacity.js`, `node tests/call_inout.js`, `node tests/call_indexed.js`, `node server/tia_profile.js --check-readme` và `npm run test:offline`. Xem [kết quả](TEST-REPORT.md) và [phạm vi](TECHNICAL-SPEC.md).

Tiếp theo kiểm kiểu đích khi CALL ghi trả chuỗi. Dùng lại FC_Copy và FB Line ở bàn giao DL trên XML V16 và V20. Đổi Dest lần lượt thành Bool, Int và Time. Bật strictSymbols, gán A từ 0 đến 8 chữ A, chạy một vòng và chỉ kiểm Q bật. DM cho qua 54 ca sai kiểu đích. Đổi Dest thành String[8] rồi kiểm cả Dest bằng A và Q bật, đủ 18 ca đạt. Cần giữ nguyên nhánh tắt CALL.

## MCP TIA Portal · ASTRA 2 R80 · DL

Kế thừa [DK](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/commit/e504499c06fc7acf5a228bd1246c5d22860c70c8) đã đối chiếu với research/mcp-autonomous-rd-v3 và PR nháp #5. Khi bật strictSymbols, CALL kiểm sức chứa String[n] của cả biến nguồn và chân Input hoặc InOut lúc truyền vào FC hoặc FB. Chạy `node tests/call_input_capacity.js`, `node tests/call_inout.js`, `node tests/call_indexed.js`, `node server/tia_profile.js --check-readme` và `npm run test:offline`. Xem [kết quả](TEST-REPORT.md) và [phạm vi](TECHNICAL-SPEC.md).

Tiếp theo kiểm chiều ghi trả của CALL. Trên XML V16 và V20, dùng FB Line có A kiểu String[8], Dest kiểu String[n] với n từ 1 đến 8, Q kiểu Bool và `CALL("FC_Copy", A=#A, B=#Dest, Q=#Q)`. Trong FC_Copy, dùng đầu vào A và đầu ra B cùng kiểu String[8], đầu ra Q kiểu Bool, chạy `TRUE => MOVE(#A, #B)` rồi `TRUE => COIL(#Q)`. Bật strictSymbols, gán A từ 0 đến 8 chữ A, chạy một vòng và chỉ kiểm Q bật. DL cho qua 56 lần ghi chuỗi quá dài vào Dest và 88 ca hợp lệ. Cần giữ nguyên nhánh tắt CALL.

## MCP TIA Portal · ASTRA 2 R79 · DK

Kế thừa [DJ](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/commit/9550d75d0b5e521c032926cb4036378807d7e821) đã đối chiếu với research/mcp-autonomous-rd-v3 và PR nháp #5. Khi bật strictSymbols, mô phỏng kiểm sức chứa String[n] của biến được chỉ định trong `watch`. Chạy `node tests/watch_capacity.js`, `node tests/sample_capacity.js`, `node tests/v3_arrays.js`, `node tests/db_watch.js`, `node server/tia_profile.js --check-readme` và `npm run test:offline`. Xem [kết quả](TEST-REPORT.md) và [phạm vi](TECHNICAL-SPEC.md).

Tiếp theo kiểm sức chứa khi CALL truyền đầu vào cho FC. Trên XML V16 và V20, dùng FB Line có A kiểu String[8], Q kiểu Bool và `CALL("FC_Read", A=#A, Q=#Q)`. Trong FC_Read, khai báo A kiểu String[n], n từ 1 đến 8, Q kiểu Bool và `TRUE => COIL(#Q)`. Với strictSymbols, gán A từ 0 đến 8 chữ A, chạy một vòng và kiểm Q bật. DK cho qua 56 trường hợp chuỗi vượt sức chứa đầu vào FC và 88 trường hợp hợp lệ. Cần giữ nguyên nhánh không thực hiện CALL.

## MCP TIA Portal · ASTRA 2 R78 · DJ

Kế thừa [DI](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/commit/add17869df6487510e23a4345b6593578bcaec80) đã đối chiếu với research/mcp-autonomous-rd-v3 và PR nháp #5. Khi bật strictSymbols, `expect` và `until` kiểm cả mẫu chuỗi thực tế theo sức chứa String[n]. Chạy `node tests/sample_capacity.js`, `node tests/expectation_capacity.js`, `node tests/v3_text.js`, `node server/tia_profile.js --check-readme` và `npm run test:offline`. Xem [kết quả](TEST-REPORT.md) và [phạm vi](TECHNICAL-SPEC.md).

Tiếp theo kiểm biến được chỉ định trong `watch`. Trên XML V16 và V20, dùng `NO(#En) => COIL(#Active)`, thêm đầu vào A kiểu String[n], n từ 1 đến 8. Với strictSymbols và watch gồm #A, bật En và gán A từ 0 đến 8 chữ A trong vòng đầu. Gán A bằng Z trong vòng sau. Chỉ kiểm Active bật sau mỗi vòng. DJ cho qua 56 mẫu đầu quá dài và 88 mẫu hợp lệ với mỗi chế độ trace bật hoặc tắt. Cần phân biệt watch do người dùng chỉ định với biến chưa dùng chỉ xuất hiện trong báo cáo tự động.

## MCP TIA Portal · ASTRA 2 R77 · DI

Kế thừa [DH](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/commit/742491bd3c14837f01826fcda45c37fff0e2285d) đã đối chiếu với research/mcp-autonomous-rd-v3 và PR nháp #5. Khi bật strictSymbols, `expect` và `until` kiểm sức chứa String[n] của chuỗi mong đợi. Chạy `node tests/expectation_capacity.js`, `node tests/comparison_capacity.js`, `node tests/v3_text.js`, `node server/tia_profile.js --check-readme` và `npm run test:offline`. Xem [kết quả](TEST-REPORT.md) và [phạm vi](TECHNICAL-SPEC.md).

Tiếp theo kiểm chuỗi thực tế mà `until` đọc trước khi chờ. Trên XML V16 và V20, dùng hai mạng theo thứ tự `NO(#Active) => MOVE(#A, #Dest)` rồi `NO(#En) => COIL(#Active)`. Đặt A kiểu String[1], Dest kiểu String[n], n từ 1 đến 8, En và Active kiểu Bool. Bật strictSymbols, đặt scanMs bằng 10, En bật, Active tắt, A bằng Z, Dest từ 0 đến 8 chữ A. Chạy một vòng và kiểm Active bật. Ở bước sau chờ Dest bằng Z với timeout 10 ms. Vòng sau ghi đè Dest nên DI cho qua 56 ca mẫu đầu vượt sức chứa và 88 ca vừa chỗ. Phân biệt mẫu thực sự đọc với biến chưa dùng khi EN tắt.

## MCP TIA Portal · ASTRA 2 R76 · DH

Kế thừa [DG](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/commit/7d4de67f2387e33a7a1dac30f999a4a5abe1ba0d) đã đối chiếu với research/mcp-autonomous-rd-v3 và PR nháp #5. Khi bật strictSymbols, EQ và NE kiểm sức chứa riêng của từng toán hạng String[n] nếu có dòng logic đi vào. Chạy `node tests/comparison_capacity.js`, `node tests/comparison_input.js`, `node tests/text_source_capacity.js`, `node tests/selection_capacity.js`, `node tests/move_capacity.js`, `node tests/v3_text.js`, `node server/tia_profile.js --check-readme` và `npm run test:offline`. Xem [kết quả](TEST-REPORT.md) và [phạm vi](TECHNICAL-SPEC.md).

Tiếp theo kiểm sức chứa giá trị mong đợi của `expect` và `until`. Trên XML V16 và V20 dùng `NO(#En) => COIL(#Active)`, thêm biến vào A kiểu String[n], n từ 1 đến 8. Với strictSymbols, bật En, gán A từ 0 đến 8 chữ A rồi chạy một vòng và kiểm Active bật. Bước sau kiểm A bằng đúng chuỗi vừa gán với `expect` khi chạy một vòng hoặc `until` với timeout bằng 0. DH cho qua 112 ca mong đợi chuỗi vượt sức chứa và giữ đúng 176 ca vừa chỗ. Khi sửa cần phân biệt giá trị mong đợi với đầu vào chưa được dùng trên nhánh tắt.

## MCP TIA Portal · ASTRA 2 R75 · DG

Kế thừa [DF](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/commit/fe024b59cb73f46ebbef4cc4c8057198fd56b3e7) đã đối chiếu với research/mcp-autonomous-rd-v3 và PR nháp #5. Khi bật strictSymbols và EN, SEL và MOVE kiểm sức chứa của biến nguồn String[n] trước khi ghi. Chạy `node tests/text_source_capacity.js`, `node tests/selection_capacity.js`, `node tests/move_capacity.js`, `node tests/selection_text.js`, `node tests/move_text.js`, `node tests/v3_text.js`, `node server/tia_profile.js --check-readme` và `npm run test:offline`. Xem [kết quả](TEST-REPORT.md) và [phạm vi](TECHNICAL-SPEC.md).

Tiếp theo kiểm sức chứa của hai toán hạng văn bản khi so sánh. Trên XML V16 và V20, dùng riêng `EQ(#A, #B) => COIL(#Match)` và `NE(#A, #B) => COIL(#Match)`. Đặt một nguồn kiểu String[n] với n từ 1 đến 8 và nguồn kia kiểu String[8], thử cả hai thứ tự. Trong một vòng bật strictSymbols, gán hai nguồn cùng chuỗi từ 0 đến 8 chữ A. DG cho qua 224 ca vượt sức chứa và giữ đúng 352 ca vừa chỗ. Khi sửa, kiểm thêm trường hợp chuỗi khác nhau và tiếp điểm trước phép so sánh tắt.

## MCP TIA Portal · ASTRA 2 R74 · DF

Kế thừa [DE](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/commit/1294fbd4a288ddae9cc43e67003dd21ae28a1e59) đã đối chiếu với research/mcp-autonomous-rd-v3 và PR nháp #5. Khi bật strictSymbols và EN, SEL kiểm sức chứa của đích String[n] theo giá trị được chọn. Chạy `node tests/selection_capacity.js`, `node tests/selection_text.js`, `node tests/move_capacity.js`, `node tests/move_text.js`, `node tests/v3_text.js`, `node server/tia_profile.js --check-readme` và `npm run test:offline`. Xem [kết quả](TEST-REPORT.md) và [phạm vi](TECHNICAL-SPEC.md).

Tiếp theo kiểm sức chứa của biến nguồn được chọn. Trên XML V16 và V20, dùng `NO(#En) => SEL(#G, #A, #B, #Dest, String)` với A và B cùng kiểu String[n], n từ 1 đến 8, Dest kiểu String[8]. Với mỗi trạng thái G, gán biến được chọn lần lượt 0 đến 8 điểm mã đầu của `Á😀e\u0301 010` (thay `\u0301` bằng dấu sắc tổ hợp U+0301), biến còn lại để chuỗi rỗng. Bật En một vòng rồi tắt En và đổi cả hai nguồn thành Z. DF cho qua 112 ca vượt sức chứa nguồn và giữ đúng 176 ca vừa chỗ. Khi sửa cần giữ nguyên cách bỏ qua nguồn không được chọn và kiểm lại MOVE vì hai lệnh dùng chung hàm đọc văn bản.

## MCP TIA Portal · ASTRA 2 R73 · DE

Kế thừa [DD](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/commit/d0628f8d2b9968deb44230a20240bf227c359662) đã đối chiếu với research/mcp-autonomous-rd-v3 và PR nháp #5. DE kiểm sức chứa của từng đích MOVE kiểu String[n] theo số điểm mã Unicode. Chạy `node tests/move_capacity.js`, `node tests/move_text.js`, `node tests/selection_text.js`, `node tests/v3_text.js`, `node server/tia_profile.js --check-readme` và `npm run test:offline`. Xem [kết quả](TEST-REPORT.md) và [phạm vi](TECHNICAL-SPEC.md).

Tiếp theo kiểm đích SEL kiểu String[n] với strictSymbols. Trên XML V16 và V20 dùng `NO(#En) => SEL(#G, #X, #B, #Dest, String)`, X và B kiểu String[8], Dest từ String[1] đến String[8]. Cho X và B cùng chứa 0 đến 8 chữ A khi G tắt hoặc 0 đến 8 ký tự 😀 khi G bật. Bật En một vòng rồi tắt En và đổi X, B. SEL cho qua 112 ca vượt sức chứa, 176 đối chứng đủ chỗ giữ đúng giá trị. Khi sửa cần kiểm thêm trường hợp chỉ nhánh không được chọn quá dài.

## MCP TIA Portal · ASTRA 2 R72 · DD

Kế thừa [DC](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/commit/3d46927342b651d12cce35ae225ae6314144346f) đã đối chiếu với research/mcp-autonomous-rd-v3 và PR nháp #5. DD kiểm biến nguồn và mọi đích MOVE cho String, Char, WChar khi strictSymbols và EN cùng bật. Chạy `node tests/move_text.js`, `node tests/selection_text.js`, `node tests/v3_text.js`, `node server/tia_profile.js --check-readme` và `npm run test:offline`. Xem [kết quả](TEST-REPORT.md) và [phạm vi](TECHNICAL-SPEC.md).

Tiếp theo kiểm độ dài đích String[n]. Trên V16 và V20 dùng FB với `MOVE(#X, #Echo, #Dest)`, X và Echo kiểu String[8], Dest lần lượt String[1], String[2], String[3]. Cho X nhận từ 0 đến 8 chữ A, mỗi ca chạy một vòng. Kiểm Echo luôn bằng X và kiểm Dest khi đủ chỗ. strictSymbols cho qua 36 ca vượt dung lượng, 18 đối chứng đủ chỗ sao chép đúng. Xác định quy ước mô phỏng trước khi sửa, chưa thử trên Siemens.

## MCP TIA Portal · ASTRA 2 R71 · DC

Kế thừa [DB](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/commit/e1bce87658ced2023d9ad3aa1f2063783b1498dc) đã đối chiếu với research/mcp-autonomous-rd-v3 và PR nháp #5. DC kiểm MOVE với DInt và các kiểu cùng dùng bảng miền nguyên khi strictSymbols và EN cùng bật. Chạy `node tests/move_int.js`, `node tests/wide_literals.js`, `node tests/slice_frame.js`, `node tests/slice_array.js`, `node tests/slice_signed.js`, `node server/tia_profile.js --check-readme` và `npm run test:offline`. Xem [kết quả](TEST-REPORT.md) và [miền giá trị](TECHNICAL-SPEC.md).

Tiếp theo kiểm MOVE nguồn String, Char và WChar. Dùng FB trên V16 và V20 với En, Healthy kiểu Bool và hai mạng `NO(#En) => MOVE(#X, #Dest)`, `NO(#En) => COIL(#Healthy)`. Thử 36 cặp có thứ tự từ các chuỗi `0`, `1`, `A`, `B`, `C`, `D`. Sau mỗi vòng bật, tắt En và đặt X bằng `E`. Khi chỉ kiểm Healthy theo En, strictSymbols cho qua 648 chuỗi sai với Dest kiểu Bool, Int hoặc Time. Với Dest cùng kiểu X, 216 đối chứng sao chép đúng và giữ đích khi En tắt. Chưa thử trên Siemens.

## MCP TIA Portal · ASTRA 2 R70 · DB

Kế thừa [DA](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/commit/9a07fc3b1a0d24c578e53a7a59e1e46c2a569f73) đã đối chiếu với research/mcp-autonomous-rd-v3 và PR nháp #5. DB kiểm nguồn S5Time và mọi đích MOVE khi strictSymbols và EN cùng bật. Chạy `node tests/move_duration.js`, `node tests/selection_s5time.js`, `node tests/selection_duration.js`, `node tests/timer_presets.js`, `node server/tia_profile.js --check-readme` và `npm run test:offline`. Xem [kết quả](TEST-REPORT.md) và [miền giá trị](TECHNICAL-SPEC.md).

Tiếp theo kiểm MOVE nguồn DInt. Tạo FB trên V16 và V20 với En, Healthy kiểu Bool, X kiểu DInt và hai mạng `NO(#En) => MOVE(#X, #Dest)` và `NO(#En) => COIL(#Healthy)`. Thử 36 cặp có thứ tự từ −2147483648, −1, 0, 1, 32768 và 2147483647. Mỗi giá trị được bật En một vòng rồi tắt một vòng và đổi X thành 90. Khi chỉ kiểm Healthy theo En, strictSymbols vẫn cho qua 216 chuỗi sai với Dest kiểu Bool, Real hoặc Time. Với Dest kiểu DInt, 72 đối chứng sao chép đúng và giữ đích khi En tắt. Chưa thử trên Siemens.

## MCP TIA Portal · ASTRA 2 R69 · DA

Kế thừa [CZ](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/commit/95a8d48991d7fe4a9e63aca58df349350f80c531) đã đối chiếu với research/mcp-autonomous-rd-v3 và PR nháp #5. DA kiểm nguồn Time hoặc LTime và mọi đích MOVE khi strictSymbols và EN cùng bật. Chạy `node tests/move_duration.js`, `node tests/selection_duration.js`, `node tests/selection_s5time.js`, `node tests/timer_presets.js`, `node server/tia_profile.js --check-readme` và `npm run test:offline`.

Tiếp theo kiểm MOVE nguồn S5Time. Trên V16 và V20 dùng hai mạng `NO(#En) => MOVE(#X, #Dest)` và `NO(#En) => COIL(#Healthy)` với En và Healthy kiểu Bool. Thử 36 cặp có thứ tự từ 0, 10, 100, 250, 9990 và 10000 mili giây. Bật En một vòng cho từng giá trị rồi tắt một vòng và đổi X thành 90. Nếu chỉ kiểm Healthy theo En, strictSymbols cho qua 216 chuỗi có Dest kiểu Bool, Real hoặc Int. Với Dest là S5Time, 72 đối chứng sao chép đúng và giữ đích khi En tắt. Chưa thử trên Siemens.

## MCP TIA Portal · ASTRA 2 R68 · CZ

Kế thừa [CY](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/commit/1679c95a2049338941d9d73cdcbe0904d85bd57d) đã đối chiếu với research/mcp-autonomous-rd-v3 và PR nháp #5. CZ kiểm nguồn Real hoặc LReal và mọi đích MOVE khi strictSymbols và EN cùng bật. Chạy `node tests/move_real.js`, `node tests/move_int.js`, `node tests/move_bool.js`, `node tests/selection_real.js`, `node tests/slice_signed.js`, `node tests/v3_text.js`, `node server/tia_profile.js --check-readme` và `npm run test:offline`.

Tiếp theo kiểm MOVE nguồn Time và LTime. Trên V16 và V20 dùng hai mạng `NO(#En) => MOVE(#X, #Dest)` và `NO(#En) => COIL(#Healthy)` với En và Healthy kiểu Bool. Với mỗi kiểu nguồn X, thử 36 cặp có thứ tự từ 0, 1, 100, 250, 1000 và 65535 mili giây. Bật En một vòng cho từng giá trị rồi tắt một vòng và đổi X thành 99. Nếu chỉ kiểm Healthy theo En, strictSymbols cho qua 432 chuỗi với Dest kiểu Bool, Real hoặc Int. Với Dest là Time hoặc LTime, 288 đối chứng sao chép đúng và giữ đích khi En tắt. Chưa thử trên Siemens.

## MCP TIA Portal · ASTRA 2 R67 · CY

Kế thừa [CX](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/commit/46b4a29a92fb84955b9372e6ec04c9cd9434c958) đã đối chiếu với research/mcp-autonomous-rd-v3 và PR nháp #5. CY kiểm nguồn Int và mọi đích MOVE khi strictSymbols và EN cùng bật. Chạy `node tests/move_int.js`, `node tests/move_bool.js`, `node tests/selection_destination.js`, `node tests/slice_signed.js`, `node tests/v3_arrays.js`, `node server/tia_profile.js --check-readme` và `npm run test:offline`.

Tiếp theo kiểm MOVE nguồn Real và LReal. Trên V16 và V20 dùng hai mạng `NO(#En) => MOVE(#X, #Dest)` và `NO(#En) => COIL(#Healthy)` với En, Healthy kiểu Bool. Thử riêng từng kiểu nguồn X, mỗi kiểu dùng 36 cặp có thứ tự từ −1,5, −1, 0, 0,25, 1 và 1024,5. Với mỗi giá trị, bật En một vòng rồi tắt một vòng và đổi X thành 99. Khi chỉ kiểm Healthy theo En, strictSymbols cho qua 576 chuỗi dù Dest là Bool, String, Time hoặc Int. Với Dest là Real hoặc LReal, 288 đối chứng sao chép đúng và giữ giá trị khi En tắt. Chưa thử trên Siemens.

## MCP TIA Portal · ASTRA 2 R66 · CX

Kế thừa [CW](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/commit/b5e3366d1937af270fefa6d8d8c1426c9c4e7bae) đã đối chiếu với research/mcp-autonomous-rd-v3 và PR nháp #5. CX kiểm nguồn Bool và mọi đích MOVE khi strictSymbols và EN cùng bật. Chạy `node tests/move_bool.js`, `node tests/selection_bool.js`, `node tests/slice_signed.js`, `node tests/v3_text.js`, `node server/tia_profile.js --check-readme` và `npm run test:offline`.

Tiếp theo kiểm đích MOVE khi nguồn Int. Trên V16 và V20 dùng hai mạng `NO(#En) => MOVE(#X, #Dest)` và `NO(#En) => COIL(#Healthy)` với En, Healthy kiểu Bool và X kiểu Int. Thử 36 cặp có thứ tự từ −32768, −1, 0, 1, 2 và 32767. Với mỗi giá trị, bật En một vòng rồi tắt một vòng. Khi chỉ kiểm Healthy theo En, strictSymbols cho qua 216 chuỗi dù Dest là Bool, Time hoặc String. Với Dest kiểu Int, 72 đối chứng sao chép đúng và giữ đích khi tắt En dù X đổi thành 99. Chưa thử trên Siemens.

## MCP TIA Portal · ASTRA 2 R65 · CW

Kế thừa [CV](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/commit/ab46d138b9065327a6c9526135c0a32f34b18dfc) đã đối chiếu với research/mcp-autonomous-rd-v3 và PR nháp #5. CW kiểm nguồn được chọn, miền biểu diễn và đích của SEL S5Time trong strictSymbols. Chạy `node tests/selection_s5time.js`, `node tests/selection_duration.js`, `node tests/timer_presets.js`, `node tests/timer_elapsed.js`, `node tests/timer_pins.js`, `node server/tia_profile.js --check-readme` và `npm run test:offline`.

Tiếp theo kiểm đích MOVE khi nguồn là Bool. Trên V16 và V20 dùng hai mạng `NO(#En) => MOVE(#X, #Dest)` và `NO(#En) => COIL(#Healthy)` với En, X, Healthy kiểu Bool. Thử đủ 16 tổ hợp X cho bốn vòng bật En. Sau mỗi vòng, tắt En và đảo X trong một vòng. Nếu chỉ kiểm Healthy theo En, strictSymbols cho qua 96 chuỗi với Dest kiểu Int, Real hoặc Time. Với Dest kiểu Bool, 32 đối chứng sao chép X và giữ khi tắt En. Chưa đối chiếu với Siemens.

## MCP TIA Portal · ASTRA 2 R64 · CV

Kế thừa [CU](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/commit/2b5a26c9e9ed1a0ce5239603067fb22255da0a18) đã đối chiếu với research/mcp-autonomous-rd-v3 và PR nháp #5. CV kiểm đích và đầu vào được chọn của SEL Time và LTime trong strictSymbols. Chạy `node tests/selection_duration.js`, `node tests/timer_presets.js`, `node tests/timer_elapsed.js`, `node tests/timer_pins.js`, `node server/tia_profile.js --check-readme` và `npm run test:offline`.

Tiếp theo kiểm SEL S5Time trên V16 và V20 với hai mạng `NO(#En) => SEL(#G, #A, #B, #Dest, S5Time)` và `NO(#En) => COIL(#Healthy)`. Dùng En, G, Healthy kiểu Bool và A, B kiểu S5Time. Cho mỗi đầu vào nhận 0, 100, 200 hoặc 250 mili giây. Thử đủ 16 tổ hợp G cho bốn vòng bật EN. Sau mỗi vòng, tắt EN và đảo G trong một vòng. Nếu chỉ kiểm Healthy theo En, strictSymbols cho qua 1.536 chuỗi khi Dest là Bool, Int hoặc Real. Với Dest là S5Time, 512 đối chứng sao chép đúng giá trị được chọn và giữ khi tắt EN. Chưa xác nhận cách mã hóa S5Time trên Siemens.

## MCP TIA Portal · ASTRA 2 R63 · CU

Kế thừa [CT](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/commit/8d50d2bce29c0b4f5c5396aba1c72f337bad06b5) đã đối chiếu với research/mcp-autonomous-rd-v3 và PR nháp #5. CU kiểm đích và đầu vào được chọn của SEL văn bản trong strictSymbols. Chạy `node tests/selection_text.js`, `node tests/v3_text.js`, `node tests/selection_input.js`, `node server/tia_profile.js --check-readme` và `npm run test:offline`.

Tiếp theo kiểm SEL Time và LTime trên V16 và V20 với hai mạng `NO(#En) => SEL(#G, #A, #B, #Dest, Time)` và `NO(#En) => COIL(#Healthy)`. Dùng En, G, Healthy kiểu Bool và A, B cùng kiểu với SEL. Thử lại với LTime. Bật En, chạy một vòng cho mỗi tổ hợp G bật hoặc tắt, A bằng 0 hoặc 100, B bằng 1 hoặc 250 mili giây. Khi chỉ kiểm Healthy bật, strictSymbols cho qua cả 96 ca Dest kiểu Bool, Int hoặc Real. Đối chứng 32 ca Dest cùng kiểu SEL kiểm thêm Dest bằng B khi G bật và bằng A khi G tắt. Chưa thử trên Siemens.

## MCP TIA Portal · ASTRA 2 R62 · CT

Kế thừa [CS](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/commit/f181271ea90125e420f462d6e8224a24bd6dfaab) đã đối chiếu với research/mcp-autonomous-rd-v3 và PR nháp #5. CT kiểm đích và đầu vào được chọn của SEL Real và LReal trong strictSymbols. Chạy `node tests/selection_real.js`, `node tests/selection_input.js`, `node tests/selection_destination.js`, `node tests/selection_bool.js`, `node server/tia_profile.js --check-readme` và `npm run test:offline`.

Tiếp theo kiểm SEL String và Char trên V16 và V20 với hai mạng `NO(#En) => SEL(#G, #A, #B, #Dest, String)` và `NO(#En) => COIL(#Healthy)`. Dùng En, G, Healthy kiểu Bool và A, B cùng kiểu với SEL. Thử lại với Char. Bật En, chạy một vòng cho mỗi tổ hợp G bật hoặc tắt, A bằng “0” hoặc “A”, B bằng “1” hoặc “B”. Khi chỉ kiểm Healthy bật, strictSymbols cho qua cả 96 ca Dest kiểu Bool, Int hoặc Time. Đối chứng 32 ca Dest cùng kiểu SEL kiểm thêm Dest bằng B khi G bật và bằng A khi G tắt. Chưa thử trên Siemens.

## MCP TIA Portal · ASTRA 2 R61 · CS

Kế thừa [CR](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/commit/a623ca8cc006a28012563e09e242e7b62db7fc4d) đã đối chiếu với research/mcp-autonomous-rd-v3 và PR nháp #5. CS kiểm kiểu và miền lưu của đích SEL nguyên trong strictSymbols. Chạy `node tests/selection_destination.js`, `node tests/selection_input.js`, `node tests/counter_values.js`, `node server/tia_profile.js --check-readme` và `npm run test:offline`.

Tiếp theo kiểm đích SEL Real trên V16 và V20 với hai mạng `NO(#En) => SEL(#G, #A, #B, #Dest, Real)` và `NO(#En) => COIL(#Healthy)`. Dùng En, G, Healthy kiểu Bool và A, B kiểu Real. Bật En, chạy một vòng cho mỗi tổ hợp G bật hoặc tắt, A bằng −1,5 hoặc 0,5, B bằng 2,5 hoặc 9,5. Khi chỉ kiểm Healthy bật, strictSymbols cho qua cả 48 ca Dest kiểu Bool, Int hoặc Time. Đối chứng 16 ca Dest kiểu Real kiểm thêm Dest bằng B khi G bật và bằng A khi G tắt. Chưa thử trên Siemens.

## MCP TIA Portal · ASTRA 2 R60 · CR

Kế thừa [CQ](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/commit/0a4fc598dc14c45ce2687757b17704250850e351) đã đối chiếu với research/mcp-autonomous-rd-v3 và PR nháp #5. CR kiểm đầu vào được chọn và đích SEL kiểu Bool trong strictSymbols. Chạy `node tests/selection_bool.js`, `node tests/selection_input.js`, `node tests/selection_gate.js`, `node tests/selection_contacts.js`, `node server/tia_profile.js --check-readme` và `npm run test:offline`.

Tiếp theo kiểm đích SEL kiểu Int trên V16 và V20. Tạo hai mạng `NO(#En) => SEL(#G, #A, #B, #Dest, Int)` và `NO(#En) => COIL(#Healthy)`. Dùng En, G, Healthy kiểu Bool và A, B kiểu Int. Bật En, chạy một vòng cho mỗi tổ hợp G bật hoặc tắt, A bằng −3 hoặc 7, B bằng 2 hoặc 9. Khi chỉ kiểm Healthy bật, strictSymbols cho qua cả 48 ca Dest kiểu Bool, Time hoặc Real. Đối chứng 16 ca Dest kiểu Int kiểm thêm Dest bằng B khi G bật và bằng A khi G tắt. Chưa thử trên Siemens.

## MCP TIA Portal · ASTRA 2 R59 · CQ

Kế thừa [CP](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/commit/a4f9f0a082150c0d47b4c5d35d4f28423dd4052a) đã đối chiếu với research/mcp-autonomous-rd-v3 và PR nháp #5. CQ kiểm đích QU, QD của bộ đếm và Q của bộ định thời trong strictSymbols. Chạy `node tests/box_bit_outputs.js`, `node tests/counter_q.js`, `node tests/counter_values.js`, `node tests/timer_elapsed.js`, `node tests/timer_pins.js`, `node server/tia_profile.js --check-readme` và `npm run test:offline`.

Tiếp theo kiểm đích SEL kiểu Bool trên V16 và V20. Tạo hai mạng `NO(#En) => SEL(#G, #A, #B, #Dest, Bool)` và `NO(#En) => COIL(#Healthy)`. Dùng En, G, A, B, Healthy kiểu Bool. Mỗi ca chạy một vòng với En bật, thử đủ tám tổ hợp G, A, B. Chỉ kiểm Healthy bật thì cả 48 ca Dest kiểu Int, Time hoặc Real đều qua strictSymbols. Đối chứng 16 ca Dest kiểu Bool có kiểm thêm Dest bằng B khi G bật và bằng A khi G tắt. Chưa thử trên Siemens.

## MCP TIA Portal · ASTRA 2 R58 · CP

Kế thừa [CO](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/commit/09b504f04b787e23abe766d3595be3e755939ad3) đã đối chiếu với research/mcp-autonomous-rd-v3 và PR nháp #5. CP kiểm đích CV mỗi lần ghi trong strictSymbols. Chạy `node tests/counter_values.js`, `node tests/counter_presets.js`, `node tests/counter_controls.js`, `node tests/counter_q.js`, `node server/tia_profile.js --check-readme` và `npm run test:offline`.

Tiếp theo kiểm đích QU và QD trên V16 và V20. Dùng `NO(#En) => CTU(#C, PV=1, CV=#Value, QU=#Done)`, thử thêm CTD với QD và LD=TRUE, CTUD với từng chân QU hoặc QD riêng. Mỗi ca dùng PV bằng 1 hoặc 2, chạy một vòng với En tắt hoặc bật. Chỉ kiểm Value kiểu Int bằng PV với CTD, bằng 0 hoặc 1 theo En với CTU và CTUD. Cả 96 ca Done kiểu Real, Int hoặc Time đều qua strictSymbols. Đối chứng 32 ca Done kiểu Bool có kiểm thêm QU bật khi Value ≥ PV và QD bật khi Value ≤ 0. Chưa thử trên Siemens.

## MCP TIA Portal · ASTRA 2 R57 · CO

Kế thừa [CN](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/commit/c64fdce778edae94a45aceb7541c388aff6b5021) đã đối chiếu với research/mcp-autonomous-rd-v3 và PR nháp #5. CO kiểm kiểu và miền của đích ET mỗi lần ghi trong strictSymbols. Chạy `node tests/timer_elapsed.js`, `node tests/timer_presets.js`, `node tests/timer_pins.js`, `node tests/v3_presets.js`, `node server/tia_profile.js --check-readme` và `npm run test:offline`.

Tiếp theo kiểm đích CV của bộ đếm Int trên V16 và V20. Dùng `NO(#En) => CTU(#C, PV=1, CV=#Value) => COIL(#Q)`, thay CTU bằng CTUD và CTD. Chỉ thêm LD=TRUE cho CTD. Thử PV bằng 1 hoặc 2, mỗi ca chạy một vòng với En tắt hoặc bật. CTD cho Value bằng PV và Q tắt. Hai loại còn lại cho Value bằng 0 hoặc 1 theo En, Q chỉ bật khi En bật và PV bằng 1. Cả 72 ca đích Real, LReal hoặc Time đều qua strictSymbols như 24 đối chứng Int. Chưa thử trên Siemens.

## MCP TIA Portal · ASTRA 2 R56 · CN

Kế thừa [CM](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/commit/259d8d27654a1137116f2d9dd5e8bf109b293fe5) đã đối chiếu với research/mcp-autonomous-rd-v3 và PR nháp #5. CN kiểm kiểu nguồn và miền PT khi lấy mẫu trong strictSymbols. Chạy `node tests/timer_presets.js`, `node tests/v3_presets.js`, `node tests/timer_pins.js`, `node server/tia_profile.js --check-readme` và `npm run test:offline`.

Tiếp theo kiểm đích ET trên V16 và V20. Dùng `NO(#En) => TON(#T, PT=T#100ms, ET=#Value) => COIL(#Q)`, thử thêm TONR, TP và TOF. Đặt PT bằng 50 hoặc 100 ms, chu kỳ 50 ms. Vòng đầu bật En, kiểm Value bằng 0 và Q chỉ bật với TP và TOF. Chạy tiếp PT/50 vòng, giữ En bật trừ TOF. Cuối bước, Q chỉ tắt với TP. Value bằng PT, riêng TOF bằng PT trừ 50 ms. Cả 48 ca đích Real, LReal hoặc Int đều qua strictSymbols như 16 đối chứng Time. Chưa thử trên Siemens.

## MCP TIA Portal · ASTRA 2 R55 · CM

Kế thừa [CL](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/commit/b550143ba0d336baa24ca05176a7b101ab4554d8) đã đối chiếu với research/mcp-autonomous-rd-v3 và PR nháp #5. CM kiểm nguồn của PV trong strictSymbols. Chạy `node tests/counter_presets.js`, `node tests/v3_presets.js`, `node server/tia_profile.js --check-readme` và `npm run test:offline`.

Tiếp theo kiểm PT trên V16 và V20. Dùng `NO(#En) => TON(#T, PT=#X) => COIL(#Q)`, thay TON lần lượt bằng TONR, TP, TOF. Mỗi ca dùng chu kỳ 50 ms và X bằng 50 hoặc 100. Vòng đầu bật En, kiểm Q bật với TP và TOF, tắt với TON và TONR. Chạy tiếp X/50 vòng, giữ En bật trừ TOF, kiểm Q tắt với TP và bật với ba loại còn lại. Cả 48 ca khai báo X là Real, LReal hoặc Int đều qua strictSymbols như 16 đối chứng Time. Khi sửa cần giữ thời điểm lấy mẫu PT. Chưa thử trên Siemens.

## MCP TIA Portal · ASTRA 2 R54 · CL

Kế thừa [CK](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/commit/7abe296188fa5e8049a8d67954389f0866b2cb55) đã đối chiếu với research/mcp-autonomous-rd-v3 và PR nháp #5. CL kiểm các chân điều khiển R, LD và CD của bộ đếm trong mô phỏng strictSymbols. Chạy `node tests/counter_controls.js`, `node benchmarks/lad/run.js reference`, `node server/tia_profile.js --check-readme` và `npm run test:offline`. Bộ thử LAD có mã mới do khai báo mức Reset đầu tiên.

Tiếp theo kiểm PV của bộ đếm Int. Trên V16 và V20 dùng `NO(#En) => CTU(#C, PV=#X, CV=#Value) => COIL(#Q)`, thử thêm CTUD và CTD. Chỉ thêm LD=TRUE cho CTD. Ở vòng đầu thử cả hai mức En với X bằng 1 hoặc 2. CTD cho Value bằng X và Q tắt. Các bộ đếm còn lại cho Value bằng 0 hoặc 1 theo En và Q chỉ bật khi En bật và X bằng 1. Cả 48 ca khai báo X là Real hoặc LReal vẫn qua strictSymbols cùng 24 đối chứng Int. Chưa thử trên Siemens.

## MCP TIA Portal · ASTRA 2 R53 · CK

Kế thừa [CJ](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/commit/7cc676cc46eddc34cd616c3283a14e0472290088) đã đối chiếu với research/mcp-autonomous-rd-v3 và PR nháp #5. CK kiểm chân R của TONR trong mô phỏng strictSymbols. Chạy `node tests/tonr_reset.js`, `node tests/timer_pins.js`, `node server/tia_profile.js --check-readme` và `npm run test:offline`.

Tiếp theo kiểm chân R của CTU. Dùng `NO(#En) => CTU(#C, PV=1, R=#X) => COIL(#Q)` trên V16 và V20. Vòng đầu cho En bật, X bằng 0 và kiểm Q bật. Vòng hai thử bốn cặp mức En và X, kiểm Q bằng phủ định của X. Cả 24 ca với X kiểu Int, Real hoặc String nhận 0 và 1 hoặc chuỗi tương ứng đều qua strictSymbols. Tám đối chứng X kiểu Bool cũng đạt. Chưa thử trên Siemens.

## MCP TIA Portal · ASTRA 2 R52 · CJ

Kế thừa [CI](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/commit/e0add92f71009171e891af83b1e69ea6224d61d0) đã đối chiếu với research/mcp-autonomous-rd-v3 và PR nháp #5. CJ kiểm bit nhớ PCONTACT, NCONTACT, RTRIG và FTRIG khi bật strictSymbols. Chạy `node tests/edge_memory.js`, `node tests/selection_contacts.js`, `node benchmarks/validation/mutations.js`, `node server/tia_profile.js --check-readme` và `npm run test:offline`.

Tiếp theo kiểm chân R của TONR. Thử `NO(#En) => TONR(#T, PT=T#100ms, R=#X) => COIL(#Q)` trên V16 và V20, chu kỳ 50 ms. En bật, X bằng 0 trong ba vòng để Q bật. Vòng thứ tư, thử bốn cặp mức En và X, kiểm Q bằng phủ định của X. Với X kiểu Int hoặc Real nhận 0 và 1, hoặc String nhận chuỗi tương ứng, cả 24 ca sai kiểu đều qua strictSymbols. Tám đối chứng X kiểu Bool đạt. Chưa thử trên Siemens.

## MCP TIA Portal · ASTRA 2 R51 · CI

Kế thừa [CH](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/commit/1b0fe9784851f179c525bd13a40c58c732cc7a78) đã đối chiếu với research/mcp-autonomous-rd-v3 và PR nháp #5. CI kiểm kiểu tín hiệu của PCONTACT và NCONTACT trong mô phỏng strictSymbols. Chạy `node tests/edge_contact_input.js`, `node tests/selection_contacts.js`, `node server/tia_profile.js --check-readme` và `npm run test:offline`.

Tiếp theo kiểm toán hạng nhớ của tiếp điểm sườn ngoài SEL. Thử `PCONTACT(#En, #M) => COIL(#Q)` và NCONTACT trên V16 và V20. Cho En kiểu Bool ở cả hai mức, M kiểu Int, Real hoặc String khởi tạo bằng mức ngược lại dạng số hoặc chuỗi. Giữ En hai vòng, chỉ kiểm Q. Cả 24 ca sai kiểu đều qua strictSymbols, tám đối chứng M kiểu Bool cũng đạt. Thử thêm PCONTACT(TRUE, FALSE) và NCONTACT(FALSE, TRUE). Với hằng thay cho bit nhớ, Q sai khi vẫn bật ở vòng thứ hai trong cả bốn ca. Chưa thử trên Siemens.

## MCP TIA Portal · ASTRA 2 R50 · CH

Kế thừa [CG](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/commit/c1647e5316af1a497e5f162274e25308db32c68c) đã đối chiếu với research/mcp-autonomous-rd-v3 và PR nháp #5. CH kiểm tra toán hạng của NO và NC trong mô phỏng strictSymbols. Chạy `node tests/contact_input.js`, `node tests/selection_contacts.js`, `node server/tia_profile.js --check-readme` và `npm run test:offline`.

Tiếp theo kiểm tín hiệu của tiếp điểm sườn ngoài SEL. Thử `PCONTACT(#En, #M) => COIL(#Q)` và NCONTACT trên XML V16 và V20. Dùng M và Q kiểu Bool. Cho En kiểu Int hoặc Real nhận 0 và 1, hoặc kiểu String nhận chuỗi tương ứng. Khởi tạo M ngược mức En, chạy hai vòng cùng mức. Kiểm M theo mức En, Q chỉ lên ở vòng đầu khi đúng chiều sườn. Cả 24 ca sai kiểu vẫn qua strictSymbols. Tám đối chứng En kiểu Bool đạt. Chưa thử trên Siemens.

## MCP TIA Portal · ASTRA 2 R49 · CG

Kế thừa [CF](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/commit/2a8803de90111b02e4c79130e09d6e32aac79744) đã đối chiếu với research/mcp-autonomous-rd-v3 và PR nháp #5. CG kiểm kiểu đích của COIL, NCOIL, SET và RESET trong mô phỏng strictSymbols. Chạy `node tests/coil_destination.js`, `node tests/latch_output.js`, `node server/tia_profile.js --check-readme` và `npm run test:offline`.

Tiếp theo kiểm tiếp điểm đầu mạng. Thử `NO(#En) => COIL(#Q)` trên XML V16 và V20, thay NO bằng NC và COIL bằng NCOIL để có bốn tổ hợp. Dùng Q kiểu Bool. Với En kiểu Int hoặc Real nhận 0 và 1, hoặc kiểu String nhận chuỗi tương ứng, strictSymbols vẫn cho qua cả 48 ca khi kiểm Q theo giá trị chuyển sang Bool. Cả 16 đối chứng En kiểu Bool đạt. Chưa thử trên Siemens.

## MCP TIA Portal · ASTRA 2 R48 · CF

Kế thừa [CE](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/commit/cc002b788535befe05eb64142c017ed5dfd28b84) đã đối chiếu với research/mcp-autonomous-rd-v3 và PR nháp #5. CF kiểm đích Q nối riêng vào chốt SR và RS trong mô phỏng strictSymbols. Chạy `node tests/latch_output.js`, `node tests/latch_memory.js`, `node server/tia_profile.js --check-readme` và `npm run test:offline`.

Tiếp theo kiểm đích của cuộn dây. Thử `NO(#En) => SR(#Bit, R1=#X) => COIL(#Q)` và RS với S1 trên XML V16, V20. Bit kiểu Bool ban đầu tắt. Lần lượt thử bốn cặp Bool cho En và X, chỉ kiểm Bit và theo dõi Q qua watch. Với Q kiểu Int, Real hoặc String, CF vẫn cho qua cả 48 ca vì đích thuộc COIL. Cả 16 đối chứng Bool có kiểm Q đều đạt. Chưa thử trên Siemens.

## MCP TIA Portal · ASTRA 2 R47 · CE

Kế thừa [CD](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/commit/8be228b2e05aec63287bbb0a3e965e012d51576a) đã đối chiếu với research/mcp-autonomous-rd-v3 và PR nháp #5. CE kiểm bit nhớ của SR và RS trong mô phỏng strictSymbols. Chạy `node tests/latch_memory.js`, `node tests/latch_secondary.js` và `npm run test:offline`.

Tiếp theo kiểm kiểu đích Q của chốt. Thử `NO(#En) => SR(#Bit, R1=#X, Q=#Q)` và RS với S1 trên XML V16, V20. Dùng Bit kiểu Bool ban đầu tắt, En và X lần lượt nhận cả bốn cặp Bool. Khai báo Q là Real, Int hoặc String. Khi chỉ kiểm Bit và theo dõi Q qua watch, strictSymbols vẫn cho qua cả 48 ca. Dùng Q kiểu Bool làm đối chứng và giữ đường nối tiếp khi không có Q riêng. Chưa thử trên Siemens.

## MCP TIA Portal · ASTRA 2 R46 · CD

Kế thừa [CC](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/commit/fd131708785b141e34b223d6861707e6208547d4) đã đối chiếu với research/mcp-autonomous-rd-v3 và PR nháp #5. CD kiểm chân phụ R1 của SR và S1 của RS khi bật strictSymbols, kể cả khi chân chính tắt. Chạy `node tests/latch_secondary.js`, `node tests/selection_contacts.js`, `node benchmarks/validation/mutations.js` và `npm run test:offline`.

Tiếp theo kiểm chính bit nhớ của chốt. Với `NO(#En) => SR(#Bit, R1=#X, Q=#Q)` hoặc RS với S1, đặt X kiểu Bool bằng false. Nếu Bit kiểu Real khởi tạo 1,5, Int bằng 2 hoặc String bằng "1", mô phỏng strictSymbols vẫn báo Q bật khi En tắt và cho phép ghi khi En bật. Đã tái hiện 24 ca trên XML V16 và V20. Giữ đối chứng với Bool, bit X trong Word và trạng thái giữa các vòng quét. Chưa thử trên Siemens.

## MCP TIA Portal · ASTRA 2 R45 · CC

Kế thừa [CB](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/commit/6bcdc0442ebe8ba1853bc80b484b7ddd3cd904f9) đã đối chiếu với research/mcp-autonomous-rd-v3 và PR nháp #5. CC kiểm tiếp điểm và bộ nhớ sườn trong biểu thức cấp cho G của SEL khi bật strictSymbols và EN. Chạy `node tests/selection_contacts.js`, `node tests/selection_gate.js`, `node benchmarks/validation/mutations.js` và `npm run test:offline`.

Tiếp theo kiểm chân phụ R1 của SR và S1 của RS. Khi bật strictSymbols, với En bật và Bit ban đầu tắt, `NO(#En) => SR(#Bit, R1=#X, Q=#Q)` vẫn ghi false còn `NO(#En) => RS(#Bit, S1=#X, Q=#Q)` ghi true nếu X kiểu Real nhận 1,5, −1 hoặc 2. Đã tái hiện 24 ca trên XML V16 và V20, gồm cả dạng thay #X bằng NO(#X). Giữ thứ tự ưu tiên của hai chốt và kiểm chân phụ khi chân chính tắt. Chưa thử trên Siemens.

## MCP TIA Portal · ASTRA 2 R44 · CB

Kế thừa [CA](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/commit/c8508a42a86ace5fbcba8aeed5cf91c312995717) đã đối chiếu với research/mcp-autonomous-rd-v3 và PR nháp #5. CB kiểm tra toán hạng nối trực tiếp vào chân G của SEL khi bật strictSymbols và EN. Chạy `node tests/selection_gate.js`, `node tests/selection_input.js` và `npm run test:offline`.

Tiếp theo kiểm kiểu tiếp điểm trong biểu thức cấp cho G. Với XML V16 và V20, X kiểu Real nhận 1,5, −1 hoặc 2 vẫn làm `SEL(NO(#X), 10, 20, #Q, Int)` ghi 20 vào Q. Đã tái hiện sáu ca khi EN bật và strictSymbols bật. Giữ đối chứng tiếp điểm Bool, bit trong Word, kết quả so sánh và EN tắt. Chưa thử trên Siemens.

## MCP TIA Portal · ASTRA 2 R43 · CA

Kế thừa [BZ](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/commit/79f073e541cee06c14210ef880c5c4eb907e5716) đã đối chiếu với research/mcp-autonomous-rd-v3 và PR nháp #5. CA kiểm đầu vào nguyên được chọn của SEL. Chạy `node tests/selection_input.js`, `node tests/v3_text.js` và `npm run test:offline`. Tiếp theo kiểm chân G của SEL trong dự án strictSymbols. Với XML V16 và V20, `SEL(#G, 10, 20, #Q, Int)` vẫn cho Q bằng 20 khi G kiểu Real nhận 1,5, −1 hoặc 2. Đã tái hiện sáu ca. Cần giữ đối chứng G kiểu Bool, hằng 0 và 1, điều kiện logic và EN tắt. Chưa thử trên Siemens.

## MCP TIA Portal · ASTRA 2 R42 · BZ

Kế thừa [BY](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/commit/0f2d554d21145366a6ed938e3d233ef4c83f4b07) đã đối chiếu với research/mcp-autonomous-rd-v3 và PR nháp #5. BZ kiểm nguồn nguyên của phép so sánh và kiểm khoảng. Chạy `node tests/comparison_input.js`, `node tests/v3_text.js` và `npm run test:offline`. Tiếp theo kiểm kiểu của dữ liệu được chọn trong SEL. Trên XML V16 và V20, với X và Q kiểu Real, `SEL(#G, #X, 0, #Q, Int)` khi G tắt và `SEL(#G, 0, #X, #Q, Int)` khi G bật vẫn chép X bằng 1,5 hoặc 32768 sang Q dù value_type là Int. Đã tái hiện cả tám ca. Giữ đối chứng khi EN tắt, khi đổi G và khi chọn chuỗi hoặc số thực. Chưa thử trên Siemens.

## MCP TIA Portal · ASTRA 2 R41 · BY

Kế thừa [BX](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/commit/ec162b2168e51b9096e528270445c04bd945db00) đã đối chiếu với research/mcp-autonomous-rd-v3 và PR nháp #5. BY kiểm nguồn nguyên của chín phép toán một đầu vào, sửa SQRT sát số chính phương lớn. Chạy `node tests/unary_input.js`, `node tests/arithmetic_spelling.js` và `npm run test:offline`. Tiếp theo kiểm nguồn nguyên của phép so sánh và kiểm khoảng. Trên XML V16 và V20, X kiểu Real bằng 1,5 vẫn làm `GT(#X, 1, Int)`, `IN_RANGE(1, #X, 2, Int)` và `OUT_RANGE(0, #X, 1, Int)` trả true dù SrcType là Int. Giữ đối chứng so sánh chuỗi và số thực. Chưa đối chiếu với Siemens.

## MCP TIA Portal · ASTRA 2 R40 · BX

Kế thừa [BW](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/commit/21556663e93f1f2630a7986e437e94118841e043) đã đối chiếu với research/mcp-autonomous-rd-v3 và PR nháp #5. BX kiểm kiểu nguồn của TRUNC, ROUND, CEIL và FLOOR trước khi làm tròn. Chạy `node tests/conversion_input.js`, `node tests/conversion_spelling.js` và `npm run test:offline`. Tiếp theo kiểm tính nhất quán của SQRT. Trên XML V16 và V20, `SQRT(#X, #Q, Int)` với X và Q kiểu Real, X bằng 2,25 cho Q bằng 1 khi SrcType ghi Int nhưng cho 1,5 khi ghi INT hoặc int. Chưa đối chiếu với Siemens.

## MCP TIA Portal · ASTRA 2 R39 · BW

Kế thừa [BV](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/commit/c3c59b8a64566719e85369c78ddc6db13f328393) đã đối chiếu với research/mcp-autonomous-rd-v3 và PR nháp #5. BW kiểm VALUE của SCALE_X theo SrcType. Chạy `node tests/conversion_input.js`, `node tests/scale_bounds.js` và `npm run test:offline`. Tiếp theo kiểm SrcType của TRUNC, ROUND, CEIL và FLOOR. Trên XML V16 và V20, với X kiểu Real bằng 1,5, `TRUNC(#X, #Q, Int, DInt)` và FLOOR vẫn báo đạt với Q bằng 1, ROUND và CEIL với Q bằng 2. Chưa đối chiếu với Siemens.

## MCP TIA Portal · ASTRA 2 R38 · BV

Kế thừa [BU](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/commit/b9cd9755c415fb2dd4a6c93be0c5a022a1a55bcd) đã đối chiếu với research/mcp-autonomous-rd-v3 và PR nháp #5. BV kiểm cả hai cận nguyên của SCALE_X và sửa sai số khi hiệu hai cận LInt quá lớn. Chạy `node tests/scale_bounds.js`, `node tests/conversion_spelling.js` và `npm run test:offline`. Tiếp theo kiểm chân VALUE theo SrcType. Với XML V20, `SCALE_X(0, #X, 4, #Q, Int, Int)` vẫn báo đạt khi biến Real X bằng 0,5 và kỳ vọng Q bằng 2. Cần giữ tỷ lệ lẻ khi SrcType là Real hoặc LReal. Chưa đối chiếu với Siemens.

## MCP TIA Portal · ASTRA 2 R37 · BU

Kế thừa [BT](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/commit/55e3761bd0517289344d499cb8394b046e51ebce) đã đối chiếu với research/mcp-autonomous-rd-v3 và PR nháp #5. BU kiểm kiểu nguồn của CONV và NORM_X. Chạy `node tests/conversion_input.js`, `node tests/conversion_spelling.js` và `npm run test:offline`. Tiếp theo kiểm hai cận SCALE_X theo kiểu đích. Với XML V20, `SCALE_X(0, 0.0, #X, #Q, Real, Int)` vẫn báo đạt khi cận trên X bằng 32768 và kỳ vọng Q bằng 0. Chưa đối chiếu với Siemens.

## MCP TIA Portal · ASTRA 2 R36 · BT

Kế thừa [BS](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/commit/e9720bfcc504fb661855f39b0df5a0e6507e26f4) đã đối chiếu với research/mcp-autonomous-rd-v3 và PR nháp #5. BT chuẩn hóa kiểu đích của nhóm chuyển đổi và kiểm kết quả nguyên 64 bit. Chạy `node tests/conversion_spelling.js`, `node tests/arithmetic_spelling.js` và `npm run test:offline`. Tiếp theo kiểm kiểu nguồn. Với XML V20 ghi SrcType Int, biến Real có giá trị 1,5 vẫn được CONV sang Real nhận và NORM_X từ 0 đến 3 trả 0,5. Chưa đối chiếu với Siemens.

## MCP TIA Portal · ASTRA 2 R35 · BS

Kế thừa [BR](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/commit/45f93b8880c4fe51b48389574d4cda9d85e5b9e5) đã đối chiếu với research/mcp-autonomous-rd-v3 và PR nháp #5. BS nhận tên kiểu XML viết hoa hoặc thường cho W_AND, W_OR, W_XOR, SHL và SHR. Chạy `node tests/bit_spelling.js`, `node tests/logic_input.js`, `node tests/shift_input.js` và `npm run test:offline`. Tiếp theo kiểm kiểu đích của nhóm chuyển đổi. Với XML V20 dùng DestType INT thay cho Int, CONV và SCALE_X từ 0 đến 1 vẫn ghi 0,6 thay vì 1 khi đầu vào Real là 0,6. Chưa kiểm trên Siemens.

## MCP TIA Portal · ASTRA 2 R34 · BR

Kế thừa [BQ](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/commit/ff0d7a7f3923ab955799057bbe5b60fd98cafed7) đã đối chiếu với research/mcp-autonomous-rd-v3 và PR nháp #5. BR thống nhất cách đọc tên kiểu số học trong XML và kiểm đầu vào cùng kết quả SQR nguyên. Chạy `node tests/arithmetic_spelling.js`, `node tests/math_input.js` và `npm run test:offline`. Tiếp theo kiểm nhóm logic và dịch bit. Với XML V20 ghi WORD thay cho Word, W_AND và SHL vẫn từ chối đầu vào 1 hợp lệ. Chưa đối chiếu với Siemens.

## MCP TIA Portal · ASTRA 2 R33 · BQ

Kế thừa [BP](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/commit/c9842453302c7370ab1a9328f4f74f1c9e7821e3) đã đối chiếu với research/mcp-autonomous-rd-v3 và PR nháp #5. BQ kiểm đầu vào số nguyên ở ABS và cả ba chân LIMIT, kể cả khi tên kiểu viết hoa hoặc viết thường trong XML. Chạy `node tests/abs_limit_input.js`, `node tests/math_input.js` và `npm run test:offline`. Tiếp theo kiểm kiểu XML viết hoa ở ADD, SUB và MUL, cùng trường hợp SQR nhận biến có phần lẻ. Chưa đối chiếu với Siemens.

## MCP TIA Portal · ASTRA 2 R32 · BP

Kế thừa [BO](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/commit/5424fee06b3b7f1c569411ff68724fffdf621d19) đã đối chiếu với research/mcp-autonomous-rd-v3 và PR nháp #5. BP kiểm các đầu vào số nguyên trong bảy phép tính và sửa phép chia LWord. Chạy `node tests/math_input.js`, `node tests/wide_math.js`, `node benchmarks/validation/mutations.js` và `npm run test:offline`. Tiếp theo kiểm ABS và LIMIT kiểu số nguyên khi đầu vào có phần lẻ hoặc ngoài miền. Chưa đối chiếu với Siemens.

## MCP TIA Portal · ASTRA 2 R31 · BO

Kế thừa [BN](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/commit/dfcbc3e21c62006360114b578e34bca3113793bf) đã đối chiếu với research/mcp-autonomous-rd-v3 và PR nháp #5. W_AND, W_OR và W_XOR kiểm từng đầu vào và giữ dấu kết quả. Chạy `node tests/logic_input.js`, `node tests/wide_logic.js`, `node tests/shift_input.js` và `npm run test:offline`. Tiếp theo kiểm đầu vào của ADD, SUB và MUL khi biến có phần lẻ nhưng kiểu lệnh là số nguyên. Chưa đối chiếu với Siemens.

## MCP TIA Portal · ASTRA 2 R30 · BN

Kế thừa [BM](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/commit/e0961f41d6b5fccd997dbb748fb57c9d86a01843) đã đối chiếu với research/mcp-autonomous-rd-v3 và PR nháp #5. SHL và SHR kiểm IN trước khi thu hẹp dữ liệu, kể cả khi N bằng 0. Chạy `node tests/shift_input.js`, `node tests/shift_count.js`, `node tests/wide_shift.js` và `npm run test:offline`. Tiếp theo kiểm việc ép đầu vào không hợp lệ ở W_AND, W_OR và W_XOR loại 8, 16 và 32 bit. Chưa có đối chứng Siemens.

## MCP TIA Portal · ASTRA 2 R29 · BM

Kế thừa [BL](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/commit/14ff9a3651701acc39f60bdd47f1edaf16d0314b) đã đối chiếu với research/mcp-autonomous-rd-v3 và PR nháp #5. Mô phỏng kiểm miền UInt của N khi chạy SHL và SHR, kể cả khi N thay đổi giữa các scan. Chạy `node tests/shift_count.js`, `node tests/wide_shift.js` và `npm run test:offline`. Tiếp theo kiểm dữ liệu đầu vào IN có phần lẻ hoặc ngoài miền kiểu đích trước khi dịch. Chưa kiểm trên Siemens.

## MCP TIA Portal · ASTRA 2 R26 · BL

Kế thừa [BK](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/commit/898ba2c7ab596f9bbc99000155e14401af0d6fe3) đã đối chiếu với research/mcp-autonomous-rd-v3 và PR nháp #5. BL sửa dịch số nguyên có dấu 8, 16 và 32 bit. Chạy `node tests/wide_shift.js` và `npm run test:offline`. Tiếp theo kiểm số vị trí dịch âm và không nguyên. Chưa kiểm trên Siemens.

## MCP TIA Portal · ASTRA 2 R24 · BK

Kế thừa [BJ](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/commit/ad75ece19c5fe35fde236862f9c7eaf061ef8f10) đã đối chiếu với research/mcp-autonomous-rd-v3 và PR nháp #5. BK mô phỏng dịch LInt với dấu và bề rộng 64 bit. Chạy `node tests/wide_shift.js` và `npm run test:offline`. Tiếp theo kiểm dịch phải các kiểu có dấu 8, 16 và 32 bit. Chưa kiểm trên Siemens.

## MCP TIA Portal · ASTRA 2 R23 · BJ

Kế thừa [BI](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/commit/fe0cd1bdf77b482b98a6d213a319347b7b430d6b) đã đối chiếu với research/mcp-autonomous-rd-v3 và PR nháp #5. BJ giữ bit cao khi mô phỏng W_AND, W_OR và W_XOR trên LWord và ULInt. Chạy `node tests/wide_logic.js` và `npm run test:offline`. Tiếp theo kiểm phép dịch số nguyên có dấu LInt. Chưa kiểm trên Siemens.

## MCP TIA Portal · ASTRA 2 R22 · BI

Kế thừa [BH](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/commit/f50b1653ae2f800374680c0376cfa90d005552ea) đã đối chiếu với research/mcp-autonomous-rd-v3 và PR nháp #5. BI giữ bit cao khi dịch LWord và ULInt. Chạy `node tests/wide_shift.js` và `npm run test:offline`. Tiếp theo kiểm phép logic W_AND, W_OR và W_XOR trên LWord. Chưa kiểm trên Siemens.

## MCP TIA Portal · ASTRA 2 R21 · BH

Kế thừa [BG](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/commit/c871d60d6ad9f131665c1896442ecde995ada64b) đã đối chiếu với research/mcp-autonomous-rd-v3 và PR nháp #5. BH kiểm phép tính LInt và ULInt khi mô phỏng. Chạy `node tests/wide_math.js` và `npm run test:offline`. Tiếp theo kiểm phép dịch LWord có thể mất 32 bit cao. Chưa kiểm trên Siemens.

## MCP TIA Portal · ASTRA 2 R20 · BG

Kế thừa [BF](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/commit/a983d28dcc2b4e4d55610f076ca6514f4f5ee4ec) đã đối chiếu với research/mcp-autonomous-rd-v3 và PR nháp #5. BG chặn hằng 64 bit ngoài miền số nguyên an toàn khi đọc toán hạng trong mô phỏng. Chạy `node tests/wide_literals.js` và `npm run test:offline`. Tiếp theo kiểm kết quả phép tính vượt miền an toàn. Chưa kiểm trên Siemens.

## MCP TIA Portal · ASTRA 2 R19 · BF

Kế thừa [BE](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/commit/430d42a0d47ccaa6050ad9b6a80b78e1dee33619) đã đối chiếu với research/mcp-autonomous-rd-v3 và PR nháp #5. BF chặn StartValue 64 bit ngoài miền số nguyên an toàn. Chạy `node tests/int_start.js` và `npm run test:offline`. Tiếp theo kiểm các hằng trong mạng LAD có nguy cơ bị làm tròn tương tự. Chưa kiểm trên Siemens.

## MCP TIA Portal · ASTRA 2 R18 · BE

Kế thừa [BD](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/commit/11bd8ee7be01bf10ae85a1adc14da05b8c49d595) đã đối chiếu với research/mcp-autonomous-rd-v3 và PR nháp #5. BE kiểm miền và tiền tố của Byte, Word và DWord khi nạp dự án. Chạy `node tests/int_start.js` và `npm run test:offline`. Tiếp theo kiểm độ chính xác của hằng 64 bit vượt miền an toàn JavaScript. Chưa kiểm trên Siemens.

## MCP TIA Portal · ASTRA 2 R17 · BD

Kế thừa [BC](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/commit/f455608b6341f3108a440f9161848e2302361e28) đã đối chiếu với research/mcp-autonomous-rd-v3 và PR nháp #5. BD kiểm miền và tiền tố của sáu kiểu số nguyên khi nạp dự án. Chạy `node tests/int_start.js` và `npm run test:offline`. Tiếp theo kiểm Byte, Word và DWord. Chưa kiểm trên Siemens.

## MCP TIA Portal · ASTRA 2 R16 · BC

Kế thừa [BB](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/commit/9427947da1d2b1395cef71188b78c9a22380d299) đã đối chiếu với research/mcp-autonomous-rd-v3 và [PR nháp #5](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/pull/5). BC kiểm StartValue trùng khi nạp dự án và đọc được BOOL#TRUE. Chạy `node tests/bool_start.js`, `node tests/udt_start.js` và `npm run test:offline`. [Kết quả](TEST-REPORT.md) 87 nhóm đạt, một nhóm bỏ qua, không lỗi.

Tiếp theo kiểm hằng khởi tạo số nguyên vượt miền hoặc có tiền tố kiểu không khớp. Chưa kiểm với Siemens.

## MCP TIA Portal · ASTRA 2 R15 · BB

Kế thừa [BA](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/commit/48c618070d054bc8b82b590b74de0c7d2e468ddc) đã đối chiếu với research/mcp-autonomous-rd-v3 và [PR nháp #5](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/pull/5). Với strictSymbols, BB dừng khi truy cập mảng có StartValue trong XML mà mô hình chưa hỗ trợ. Chạy `node tests/db_array_start.js`, `node tests/db_watch.js` và `npm run test:offline`. [Kết quả](TEST-REPORT.md) 85 nhóm đạt, một nhóm bỏ qua, không lỗi.

Tiếp theo kiểm trường hợp StartValue lặp trên cùng biến và dữ liệu khởi tạo của UDT. Cần XML đào tạo có quyền dùng để đối chiếu cách khai báo phần tử trước khi mô phỏng trực tiếp. Chưa xác minh trên Siemens.

## MCP TIA Portal · ASTRA 2 R14 · BA

Kế thừa [AZ](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/commit/efd377e2f5a88c91f173b203ef771fd376f391ec), đã đối chiếu research/mcp-autonomous-rd-v3 và [PR nháp #5](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/pull/5). BA từ chối chỉ số lấy từ biến chưa gán trong strictSymbols và giữ lát cắt trong cú pháp chỉ số. Chạy `node tests/index_slice.js`, `node tests/call_db_index.js` và `npm run test:offline`. [Kết quả](TEST-REPORT.md) 83 nhóm đạt, một nhóm bỏ qua, không lỗi.

Tiếp theo kiểm khởi tạo từng phần tử trong DB có giá trị mặc định, đối chiếu kết quả khi có và không có watch. Chưa kiểm bằng Siemens.

## MCP TIA Portal · ASTRA 2 R13 · AZ

Kế thừa [AY](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/commit/6f6a6c7ef0c00d8888e01c713c0464d09983bd05), đã đối chiếu research/mcp-autonomous-rd-v3 và [PR nháp #5](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/pull/5). AZ giữ cách viết chỉ số DInt như 16#A khi sinh lại XML và giảm chi phí CALL với mảng. Chạy `node tests/index_roundtrip.js`, `node tests/index_range.js`, `node benchmarks/scan/indexed.js` và `npm run test:offline`. [Kết quả](TEST-REPORT.md) 81 nhóm đạt, một nhóm bỏ qua, không lỗi.

Tiếp theo kiểm chỉ số lồng và biến DB toàn cục trong CALL khi đổi chữ hoa thường. Chưa xác nhận trên Siemens.

## MCP TIA Portal · ASTRA 2 R12 · AY

Kế thừa [AX](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/commit/b7e0a6fde7e5c77d31c3504affcd330a5ce01137) đã đối chiếu với nhánh research/mcp-autonomous-rd-v3 và [PR nháp #5](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/pull/5). AY giảm chi phí tra chân CALL qua nhiều chu kỳ, kiểm miền kiểu của chỉ số mảng. Chạy `node benchmarks/scan/call.js`, `node tests/index_range.js`, `node tests/call_indexed.js` và `npm run test:offline`. [Kết quả](TEST-REPORT.md) 80 nhóm đạt, một nhóm bỏ qua, không lỗi.

Tiếp theo kiểm XML qua DSL rồi sinh lại với hằng chỉ số khác cơ số 10 và đo CALL với nhiều chỉ số động. Chưa xác nhận Siemens.

## MCP TIA Portal · ASTRA 2 R11 · AX

Kế thừa [AW](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/commit/e9a4e4790fcaf8f8ae53769f6e57bd249927856a), đã đối chiếu research/mcp-autonomous-rd-v3 với [PR nháp #5](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/pull/5). AX kiểm toàn bộ hằng chỉ số mảng khi nạp dự án strictSymbols. Chạy `node tests/index_literals.js`, `node tests/slice_array.js` và `npm run test:offline`. [Kết quả](TEST-REPORT.md) 79 nhóm đạt, một nhóm bỏ qua, không lỗi.

Tiếp theo đối chiếu giới hạn kiểu của hằng chỉ số với khai báo SInt và UInt. Kiểm đường đi từ XML qua DSL rồi sinh lại với cơ số khác 10. Chưa có xác nhận Siemens.

## MCP TIA Portal · ASTRA 2 R10 · AW

Kế thừa [AV](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/commit/525ad6f8b5bc5ed63f67add34f854c4d39f121b0), đã xác minh R8 rồi R9 trên research/mcp-autonomous-rd-v3 và [PR nháp #5](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/pull/5). AW giữ dấu của SInt, Int và DInt sau khi ghi lát cắt trong dự án strictSymbols. Chạy `node tests/slice_signed.js`, `node tests/slice_frame.js` và `npm run test:offline`. [Kết quả](TEST-REPORT.md) 77 nhóm đạt, một nhóm bỏ qua, không lỗi.

Tiếp theo kiểm số có dấu trong mảng với chỉ số thay đổi từng scan, so sánh khi đọc toàn biến và khi đọc từng byte. Cần dữ liệu đối chứng Siemens trước khi kết luận về thiết bị.

## MCP TIA Portal · ASTRA 2 R9 · AV

Kế thừa AU cục bộ bc66f96. Nhánh astra-r9. Mô phỏng dừng trước khi đọc hoặc ghi lát cắt vượt 32 bit. Bộ đọc XML từ chối chỉ định lát cắt sai, đặt sai thành phần hoặc gắn trên instance. Chạy `node tests/slice_width.js`, `node tests/slice_xml.js` và `npm run test:offline`. [Kết quả](TEST-REPORT.md) 75 nhóm đạt, một nhóm bỏ qua, không lỗi.

Tiếp theo kiểm cờ dấu khi ghi bit cao lên Int và DInt, đồng thời đối chiếu tag với địa chỉ tuyệt đối khi có dữ liệu hợp lệ. Chưa thử Siemens.

## MCP TIA Portal · ASTRA 2 R8 · AU

Kế thừa [AT](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/commit/58e4886d08a296f12b61b1f1bc35204c41514b4a). Sau push R7 đã đối chiếu nhánh research/mcp-autonomous-rd-v3 với [PR nháp #5](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/pull/5). AU ở nhánh cục bộ astra-r8.

Nếu hai đầu ra cùng đích, tách biến nhận rồi quyết định rõ ở mạng sau. Kiểm bằng `node tests/call_alias.js`, `node tests/call_indexed.js`, `node tests/call_regions.js`, `node tests/call_generation.js` và `npm run test:offline`. [Kết quả](TEST-REPORT.md) 73 nhóm đạt, 1 bỏ qua, 0 lỗi.

Tiếp theo kiểm ánh xạ tag tới địa chỉ tuyệt đối, giới hạn phép ghi slice trên 32 bit và trường hợp khối con thay đổi chỉ số toàn cục. Cần mẫu XML được phép dùng và đối chứng Siemens trước khi suy rộng quy tắc mô phỏng.

## MCP TIA Portal · ASTRA 2 R7 · AT

Kế thừa AR ở f7ae5e7, đã đối chiếu với nhánh research/mcp-autonomous-rd-v3 và PR nháp #5 trước khi sửa. Khi nạp dự án, kiểm hướng chân CALL với giao diện khối đích. Khi đọc mạng, dừng nếu CallInfo có nhiều Instance. Chạy `node tests/call_direction.js`, `node tests/call_instance.js` và `npm run test:offline`. [Kết quả](TEST-REPORT.md) 70 nhóm đạt, 1 bỏ qua vì thiếu bridge biên dịch, 0 lỗi.

Đã kiểm InOut hai lần ghi trong một scan ở AT. Tiếp theo kiểm việc hai chân cùng nối một biến và thứ tự ghi trả. Cần XML đào tạo có quyền dùng để đối chiếu EN, ENO, inst và các chân bị lược bỏ. Giữ tám chu kỳ tham chiếu cho Windows có giấy phép Siemens. Chưa xác minh trên thiết bị.

## MCP TIA Portal · ASTRA 2 R6 · AR · 07:20 ngày 29/12/2026 giờ Việt Nam

[Mã AR đã kiểm tra](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/commit/09d3252a8fc045fb2ebec749f07b4adee055d9ca) trên nhánh và PR nháp ở AQ. Giữ các quy tắc CALL của AQ, thêm [bài TON](START-HERE.md). Từ gốc kho chạy `node examples/timer/explore.js ton.html`, mở tệp mới, thử thêm lượt 6 rồi bỏ xung Cancel. Trình tạo chỉ xuất bài khi mô hình và đáp án khớp. Chạy `node tests/ton_explore.js` và `npm run test:offline`. [Kết quả](TEST-REPORT.md) 67 nhóm đạt, 0 lỗi, 1 nhóm bỏ qua vì thiếu TiaBridge.exe. Chưa xác nhận trên Siemens. Tiếp tục ba việc và prompt ở AQ. Không dùng hai phiên bản XML làm hai nguồn xác nhận độc lập.

## MCP TIA Portal · ASTRA 2 R6 · AQ · 07:19 ngày 29/12/2026 giờ Việt Nam

[Nhánh research/mcp-autonomous-rd-v3](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/tree/research/mcp-autonomous-rd-v3) · [PR nháp #5](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/pull/5) · [Mã AP đã đối chiếu](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/commit/272eebd4843f8252575d91ef85e4dd1332d0d56e). Đối chiếu HEAD chứa bàn giao bằng git ls-remote trước khi sửa. Chưa hợp nhất.

Mục tiêu là giữ nguyên ý nghĩa chân CALL khi đọc, chạy và sinh XML. [Bộ đọc](server/ladder/reader.js) và [trình sinh](server/ladder/gen.js) dùng chung callPins trong catalog. Trình phân tích DSL kiểm tên trùng trước khi gán. Không tự sửa mạng mơ hồ. [Bài thực hành](START-HERE.md) dùng Node 24 từ gốc kho, không cài thêm gói. Chạy `node tests/call_pins.js`, `node tests/call_generation.js` và `npm run test:offline`. [Kết quả AP](TEST-REPORT.md) 66 nhóm đạt, 1 nhóm codec bỏ qua vì thiếu bridge, 0 lỗi. Chưa kiểm bằng Siemens.

Ba việc tiếp theo · (1) Kiểm nhiều Instance trong một CallInfo và tham số có cùng tên nhưng khác hướng so với block đích. (2) Đối chiếu quy tắc bảo thủ EN, ENO, inst với XML đào tạo có quyền dùng. (3) Chạy tám chu kỳ tham chiếu khi có Windows và giấy phép. Không lặp khảo sát V16 hoặc suy diễn từ mẫu tự tạo.

Prompt tiếp tục · Đọc HANDOVER.md và TECHNICAL-SPEC.md. Đối chiếu SHA trên nhánh và PR. Chọn một trường hợp CALL chưa biểu diễn được, giữ đối chứng hợp lệ, kiểm ngoại tuyến rồi ghi rõ giới hạn.

## MCP TIA Portal · ASTRA 2 R5 · AN · 23:08 ngày 28/12/2026 giờ Việt Nam

[Mã AN đã đối chiếu](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/commit/e91348a72d6125971f441106b33d783e4046137d) trên cùng nhánh và PR nháp bên dưới. Mục tiêu bổ sung là tự dự đoán Value và Done khi cảm biến giữ mức cao. Chạy `node examples/counter/practice.js counter.html` rồi mở HTML mới. [Hướng dẫn](START-HERE.md) · [Kết quả](TEST-REPORT.md). Trình tạo dùng runProject trên XML ngoại tuyến và dừng khi đáp án lệch. 42 đề, 336 chu kỳ. `npm run test:offline` đạt 64 nhóm, bỏ qua một codec, không lỗi. Giữ ba việc kế tiếp ở AM. Chỉ mở rộng bài đếm sang reset đồng thời với cạnh lên khi có đối chứng độc lập.

## MCP TIA Portal · ASTRA 2 R5 · AM · 23:07 ngày 28/12/2026 giờ Việt Nam

[Kho và nhánh research/mcp-autonomous-rd-v3](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/tree/research/mcp-autonomous-rd-v3) · [PR nháp #5](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/pull/5) · [Bản đọc AL đã xác minh](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/commit/c857fb32244ebd0c5f945be041219dcc3e8a8207).

Mục tiêu là tránh báo đạt khi bộ đọc làm mất thông tin trên dây LAD. [reader.js](server/ladder/reader.js) chặn Powerrail mơ hồ và chân lạ trên tiếp điểm, cuộn thường, set và reset. Giữ nguyên XML phục vụ rà soát bằng wiring.js. [Bài đèn](START-HERE.md) dùng Node 24, không cần cài gói. Chạy `node examples/inspection/rail.js rail.html`, mở tệp mới, rồi chạy `node tests/rail_sources.js` và `npm run test:offline`.

[Đã kiểm](TEST-REPORT.md) 60 thay đổi bị chặn, 18 đối chứng đạt. 63 nhóm đạt, bỏ qua một codec thiếu TiaBridge.exe, không lỗi. [Đọc lại 13 dây nguồn và 7 dây hở](RESEARCH.md) trên mẫu V16. Chưa có xác nhận Siemens. Không tự loại bỏ dây thừa, không dùng kết quả mô hình để quyết định vận hành.

Việc tiếp · (1) Đối chiếu thêm nhánh dùng chung nguồn trên XML đào tạo được phép. (2) Kiểm chân của khối gọi có tham số cùng tên chân điều khiển. (3) So tám chu kỳ tham chiếu khi có Windows và giấy phép. Không lặp khảo sát V16 cũ. Prompt tiếp tục · Đọc HANDOVER.md và kiểm SHA nhánh, PR #5. Chọn một sai khác nhỏ có đối chứng, chỉ dùng mẫu ngoại tuyến.

## MCP TIA Portal · AJ · 14:52 ngày 28/12/2026 giờ Việt Nam

[Kho](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp) · [research/mcp-autonomous-rd-v3](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/tree/research/mcp-autonomous-rd-v3) · [PR nháp #5](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/pull/5) · [Mã AI đã xác minh trên GitHub](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/commit/08358ad7e461cfc44ecf8a3acb38472ee98b7a33). Đối chiếu cả bản bàn giao bằng lệnh ở AG.

**Mục tiêu** · Giúp người học nhận ra khi suite báo đạt vì chỉ kiểm một network còn nguyên. [Bộ đọc](server/ladder/reader.js) chặn tên chân timer lạ và dây mơ hồ trước khi chạy hoặc cho phép sửa. Giữ cách xem nguồn bằng check-xml --wiring, không tự nối dây hoặc suy tên chân. Kiến trúc và cách chạy ở AG vẫn áp dụng. Không có tác vụ nền.

**Tự thử** · Node 24, không cần npm install. Tại gốc chạy `node tests/timer_pins.js`, sau đó [thử làm mất một đầu dây](START-HERE.md). `npm run test:offline` đạt 62 nhóm, bỏ qua codec vì thiếu TiaBridge.exe, 0 lỗi. [Đối chứng](TEST-REPORT.md) trên XML tự tạo, chưa xác minh bằng TIA hay PLCSIM. [Nguồn công khai](RESEARCH.md) ở AG chưa đo lại sau khi siết điều kiện đọc.

**Việc tiếp** · (1) Kiểm hình dạng OpenCon trên XML đào tạo được phép xuất. (2) Đối chiếu CTD.Q và RBitfield bằng nguồn độc lập trước khi mở rộng. (3) Chạy [tám chu kỳ tham chiếu](validation/windows/README.md) khi có Windows và giấy phép. Không lặp khảo sát rộng.

**Prompt** · Đọc HANDOVER.md tại research/mcp-autonomous-rd-v3. So SHA với GitHub và PR #5, chạy test:offline. Tìm một sai khác nhỏ nhất có đối chứng, giữ PR nháp và chỉ dùng mẫu ngoại tuyến.

## MCP TIA Portal · AG · 14:43 ngày 28/12/2026 giờ Việt Nam

[Kho](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp) · [research/mcp-autonomous-rd-v3](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/tree/research/mcp-autonomous-rd-v3) · [PR nháp #5](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/pull/5) · [Mốc mã AF đã xác minh](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/commit/580281748f44996bbc3b89acece4671a9dfa4cb3) `580281748f44996bbc3b89acece4671a9dfa4cb3`. Lấy SHA cả bàn giao bằng `git rev-parse HEAD` và so với `git ls-remote origin refs/heads/research/mcp-autonomous-rd-v3`. Chưa hợp nhất.

**Mục tiêu** · Kiểm thử thay đổi LAD và giúp sinh viên tự đọc lại chứng cứ trên XML. [Bắt đầu](START-HERE.md) với Node 24 trong thư mục gốc, không cần npm install. `node examples/inspection/wiring.js wires.html` để xem hai kiểu nối. `node server/test-project.js examples/counter/suite.json` để kiểm sáu chu kỳ đếm. CLI đi qua reader, project và simulator. Bộ rà lấy thêm dây trực tiếp từ XML qua wiring.js. Bridge không tham gia. [Giới hạn](TECHNICAL-SPEC.md).

**Đã kiểm** · Mã AF từ git archive. `node server/tia_profile.js --check-readme` và `npm run test:offline` đạt 61, bỏ qua 1 vì thiếu TiaBridge.exe, 0 lỗi. [CI Windows ngoại tuyến](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/actions/runs/52249880757/job/161578428458) đạt. [Số đo](TEST-REPORT.md) và [25 tệp công khai, phạm vi từng nguồn](RESEARCH.md). Chưa xác nhận bằng phần mềm Siemens. Không dùng kết quả đọc Q để chọn tên chân khi sinh XML, không tự xử lý network thiếu nguồn.

**Việc tiếp** · (1) Khi có máy Windows và giấy phép, dùng dự án đào tạo kiểm đầu ra CTU, CTD và [tám chu kỳ tham chiếu](validation/windows/README.md). (2) Kiểm RBitfield, tìm ca tối thiểu có đối chứng độc lập trước khi mở rộng. (3) Đo sai sót và thời gian tìm dây ở bài mù. Không lặp khảo sát rộng. Chưa có bằng chứng phục vụ người mua.

**Prompt** · Đọc HANDOVER.md ở research/mcp-autonomous-rd-v3, xác minh GitHub, chạy test:offline và bài counter. Ưu tiên một sai khác tái hiện được. Giữ PR nháp và không đụng thiết bị hoặc dự án sản xuất.

## MCP TIA Portal · AF · 14:40 ngày 28/12/2026 giờ Việt Nam

[AE đã đối chiếu](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/commit/b8cc422d648fed2ab901b2f1c4425d9139ee2860) · Nhánh và PR #5 bên dưới. `node server/test-project.js examples/counter/suite.json` kiểm sáu scan. Với mô hình CTU/CTD, đọc Q như đầu ra duy nhất và không cho đánh dấu có thể sửa. 8 biến thể Q chạy đạt, 26 ca sai bị chặn. 61 nhóm đạt, 1 bỏ qua vì thiếu TiaBridge.exe. Chưa xác nhận Siemens. Đối chiếu CTD.Q bằng XML thật khi có, giữ chặn RBitfield và nguồn thiếu. Xem [hướng dẫn](START-HERE.md) và [phạm vi](TECHNICAL-SPEC.md).

## MCP TIA Portal · AE · 14:38 ngày 28/12/2026 giờ Việt Nam

[AD đã đối chiếu GitHub](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/commit/1e8a1b030053e6ebe3f45efaa72441d42479eaf5) · Vẫn nhánh nghiên cứu và PR nháp #5. Chạy `node examples/inspection/wiring.js wires.html` rồi mở tệp. Đọc [cách dùng --wiring](START-HERE.md). Bộ rà dùng server/ladder/wiring.js để xem Wire ngay trên nguồn. Kết quả 60 đạt, bỏ qua codec Bridge, 0 lỗi. [Đối chiếu](RESEARCH.md) có thêm mẫu V16 và V20. Tiếp theo kiểm riêng CTU.Q, giữ nguyên chặn khi nguồn trống, đối chiếu Windows khi có giấy phép.

## MCP TIA Portal · AD · 14:32 ngày 28/12/2026 giờ Việt Nam

[AC đã đối chiếu](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/commit/844c766cf94b744168eb06a401a2bd7f3dba1fb9) · Nhánh và PR #5 giữ nguyên. Đã sửa bỏ lọt đích MOVE, chân số học, vòng ENO tách khỏi gốc. [Cách đo trên mẫu tự tạo](CHECKPOINT.md). `node tests/pin_coverage.js` và `npm run test:offline` kiểm lại bộ đọc. Chưa chạy Siemens. Tiếp tục bằng ví dụ thu nhỏ về cuộn nối tiếp, giữ chặn mô phỏng.

## MCP TIA Portal · mốc AC · 14:07 ngày 28/12/2026 giờ Việt Nam

[Kho](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp) · [research/mcp-autonomous-rd-v3](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/tree/research/mcp-autonomous-rd-v3) · [PR nháp #5](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/pull/5) · [Mốc mã AB đã đối chiếu GitHub và CI](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/commit/67749a5d2854a0c8ae2d90f740d624730f6a9b9f) `67749a5d2854a0c8ae2d90f740d624730f6a9b9f`. So `git rev-parse HEAD` và `git ls-remote origin refs/heads/research/mcp-autonomous-rd-v3` để lấy lần ghi tài liệu mới nhất. Chưa hợp nhất.

**Mục tiêu** · Phát hiện sai thay đổi Ladder trước khi chuyển sang thử với phần mềm Siemens. Từ Z đã chặn khóa JSON trùng và sai lệch BOOL bị che bởi dung sai số khi bật strictSymbols. [Bộ rà XML](server/check-xml.js) dùng bộ đọc FlgNet hiện có trước bước chạy suite. CLI độc lập, không kết nối bridge hoặc thêm công cụ MCP. [Kiến trúc](TECHNICAL-SPEC.md) và hướng dẫn cũ bên dưới vẫn áp dụng.

**Chạy** · Giải nén đúng nhánh, dùng Node 24 ở thư mục có package.json, không cần npm install. Chạy `node server/check-xml.js examples/inspection/blocks`. Tạo bài tập bằng `node examples/inspection/xml-review.js exercise.html`, mở HTML mới và nhận diện ba bản bị sửa. [Các bước kiểm](START-HERE.md).

**Bằng chứng** · `npm run test:offline` đạt 58, bỏ qua 1 vì thiếu TiaBridge.exe, 0 lỗi. [CI Windows offline](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/actions/runs/52244903223/job/161562606571) đạt. [Kết quả](TEST-REPORT.md) · [Nguồn và hạn chế](RESEARCH.md). Chỉ đọc đủ 152/202 network ở 16 tệp ngoài V16/V20. Việc mô phỏng không được phép bỏ qua network chưa đọc đủ. Không ánh xạ các cuộn nối tiếp thành nhánh song song khi chưa có bằng chứng về thứ tự ghi. Chưa kiểm TIA, PLCSIM hoặc thiết bị.

**Ba việc tiếp** · (1) Dùng bộ rà với XML dự án đào tạo V16/V20 được phép xuất. Thu nhỏ một ca CALL hoặc coil nối tiếp mà không đưa XML riêng vào Git. (2) Khi có Windows và giấy phép, thu [trace tám chu kỳ](validation/windows/README.md), kiểm cả sai khác. (3) So mù với rà thủ công về thời gian tìm đúng network và mức bỏ sót. Không chạy lại khảo sát rộng hay tăng số công cụ chỉ để mở rộng phạm vi.

**Prompt** · Đọc HANDOVER.md ở research/mcp-autonomous-rd-v3, kiểm HEAD và test:offline. Ưu tiên một sai khác nhỏ nhất được xác nhận độc lập, giữ PR nháp, không kết nối PLC hay sửa dự án sản xuất.

## Lịch sử đến Z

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
