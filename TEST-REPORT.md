# Kết quả thực nghiệm

## R89 · DU · Đích Real và LReal khi CALL ghi trả

Trên XML V16 và V20 tự tạo theo [bàn giao DT](HANDOVER.md), FC_Copy trả B bằng 1.5 và bật Q. DT cho qua 36 ca ghi Real vào biến Int. DU chặn đủ 36. Cả hai phiên bản đạt 4 đối chứng khi Dest kiểu Real.

Chạy `node tests/call_real_destination.js`. [Bộ thử](tests/call_real_destination.js) kết hợp hai phiên bản XML, FC và FB, chân Real và LReal, biến đơn và phần tử mảng. Với 21 giá trị Int từ −10 đến 10, DT bỏ lọt 336 ca và DU chặn đủ 336. Cả hai đạt 544 đối chứng gồm 96 ca ghi số thực khi EN bật, 432 ca tắt EN và 16 ca tắt strictSymbols.

DU kiểm thêm 16 ca InOut và từ chối 16 lần ghi vào hằng. Trong 24 phép kiểm bộ nhớ khối gọi, Q đứng trước B. Cả Q và Dest giữ nguyên khi B trả giá trị 1 về biến Int hoặc chưa có giá trị trả về.

Trên Linux với Node 24.22.3, `node server/tia_profile.js --check-readme` đạt. Chạy `npm --offline run test:offline` đạt 149 nhóm, bỏ qua một nhóm cần TiaBridge.exe, không lỗi. Đạt 3/3 ca với `node server/test-project.js examples/inspection/suite.json --format json`, 6/6 với `node benchmarks/lad/run.js reference` và phát hiện 15/15 đột biến với `node benchmarks/validation/mutations.js`. Chưa thử trên Siemens.

## R88 · DT · Đích Bool khi CALL ghi trả

Trên XML V16 và V20 tự tạo theo [bàn giao DS](HANDOVER.md), FC_Copy bật B và Q. DS bỏ lọt 36 ca nối B kiểu Bool với Dest kiểu Int. DT chặn đủ 36. Cả hai phiên bản đạt 4 ca đối chứng khi Dest kiểu Bool.

Chạy `node tests/call_bool_destination.js`. [Bộ thử](tests/call_bool_destination.js) kết hợp hai phiên bản XML, FC và FB, biến đơn và phần tử mảng. Với 21 giá trị Int từ −10 đến 10, DS bỏ lọt 168 ca và DT chặn đủ 168. Cả hai đạt 224 đối chứng gồm 24 ca ghi Bool khi EN bật, 192 ca tắt EN và 8 ca tắt strictSymbols.

DT còn từ chối 12 lần ghi vào hằng. Trong 16 phép kiểm trực tiếp bộ nhớ khối gọi, Q đứng trước B. Q giữ nguyên nếu B nối sai kiểu, chưa nhận giá trị hoặc ghi vào bit của phần tử mảng chưa khởi tạo. Khởi tạo từ nền của phần tử đó rồi chạy lại thì Q bật và chỉ bit đã chọn thay đổi.

Trên Linux với Node 24.22.3, `node server/tia_profile.js --check-readme` đạt. Chạy `npm --offline run test:offline` đạt 148 nhóm, bỏ qua một nhóm cần TiaBridge.exe, không lỗi. Đạt 3/3 ca với `node server/test-project.js examples/inspection/suite.json --format json`, 6/6 với `node benchmarks/lad/run.js reference` và phát hiện 15/15 đột biến với `node benchmarks/validation/mutations.js`. Chưa thử trên Siemens.

## R87 · DS · Kiểu Bool ở đầu vào CALL

Trên XML V16 và V20 tự tạo theo [bàn giao DR](HANDOVER.md), FC_Copy chỉ bật Q và không đọc A. DR bỏ lọt 36 ca truyền Int vào chân Bool. DS chặn đủ 36. Cả hai phiên bản đạt 4 ca đối chứng với false và true.

Chạy `node tests/call_bool_input.js`. [Bộ thử](tests/call_bool_input.js) kết hợp hai phiên bản XML, FC và FB, Input và InOut, biến đơn và phần tử mảng. Với 21 giá trị Int từ −10 đến 10, DR bỏ lọt 336 ca, DS chặn đủ 336. Cả hai đạt 416 đối chứng gồm 32 ca truyền Bool khi EN bật, 368 ca tắt EN và 16 ca tắt strictSymbols.

DS còn đạt 32 lần kiểm trạng thái khi bật lại EN với Int hoặc Bool chưa khởi tạo, 8 lần kiểm vùng nhớ FB sau một lần gọi hợp lệ và 10 ca toán hạng gồm hằng, biến, bit trong từ nhớ và tiếp điểm. Lần chạy đầu phát hiện mẫu kiểm tra sản phẩm bỏ trống Enabled trong ca vô hiệu hóa. Đã đặt Enabled bằng 0 trong [mẫu](examples/inspection/suite.json) và khởi tạo cả Present lẫn Enabled bằng false ở [phép kiểm nơi ghi](tests/scan_checks.js).

Trên Linux với Node 24.22.3, `node server/tia_profile.js --check-readme` đạt. Chạy `npm --offline run test:offline` đạt 147 nhóm, bỏ qua một nhóm cần TiaBridge.exe, không lỗi. Đạt 3/3 ca với `node server/test-project.js examples/inspection/suite.json --format json`, 6/6 với `node benchmarks/lad/run.js reference` và phát hiện 15/15 đột biến với `node benchmarks/validation/mutations.js`. Chưa thử trên Siemens.

## R86 · DR · Miền số nguyên ở đầu vào CALL

Trên XML V16 và V20 tự tạo theo [bàn giao DQ](HANDOVER.md), FC_Copy chỉ bật Q và không đọc A. Khi truyền Int vào chân SInt, DQ bỏ lọt 36 ca ngoài miền và DR chặn đủ 36. Cả hai bản đều đạt 36 đối chứng trong miền.

Chạy `node tests/call_integer_input.js`. [Bộ thử](tests/call_integer_input.js) kết hợp FC và FB, Input và InOut, biến đơn và phần tử mảng. Sau lần gọi hợp lệ, đổi giá trị và chuyển chỉ số mảng từ 0 sang 1. DQ bỏ lọt 288 ca, DR chặn đủ 288. Cả hai đạt 880 đối chứng gồm 288 ca trong miền, 576 lần tắt EN và 16 lần tắt strictSymbols.

DR còn đạt 16 lần kiểm khi chuyển EN từ tắt sang bật, 8 lần kiểm vùng nhớ FB sau một lần gọi hợp lệ và 9 ca với hằng số, dữ liệu thiếu, sai kiểu hoặc một phần của từ nhớ. Trong [bộ thử ghi trả](tests/call_integer_destination.js), đã khởi tạo Dest[0] vì InOut đọc phần tử này ở vòng đầu. Chạy lại đạt 1.168 ca và 16 lần kiểm trạng thái sau lỗi.

Trên Linux với Node 24.22.3, `node server/tia_profile.js --check-readme` đạt. Chạy `npm --offline run test:offline` đạt 146 nhóm, bỏ qua một nhóm cần TiaBridge.exe, không lỗi. Đạt 3/3 ca với `node server/test-project.js examples/inspection/suite.json --format json`, 6/6 với `node benchmarks/lad/run.js reference` và phát hiện 15/15 đột biến với `node benchmarks/validation/mutations.js`. Chưa thử trên Siemens.

## R85 · DQ · Miền số nguyên của đích khi CALL ghi trả

Trên XML V16 và V20 tự tạo theo [bàn giao DP](HANDOVER.md), DP cho qua 36 lần FC_Copy ghi giá trị Int vượt miền SInt khi chỉ kiểm Q bật. DQ và MOVE trực tiếp đều chặn đủ 36 ca. Với 36 giá trị trong miền, cả hai phiên bản đều sao chép đúng Dest và bật Q ở cả hai cách thử.

Chạy `node tests/call_integer_destination.js`. [Bộ thử](tests/call_integer_destination.js) kết hợp FC và FB, Output và InOut, biến đơn và phần tử mảng. Sau một vòng ghi thành công, đổi giá trị và chuyển chỉ số mảng từ 0 sang 1. DP bỏ lọt 288 lần ghi vượt miền, DQ chặn đủ 288. Cả hai bản đạt 880 đối chứng gồm 288 lần ghi hợp lệ, 576 lần tắt EN và 16 lần tắt strictSymbols. Kiểm riêng 16 lần chuyển từ 127 sang 128 trên DQ. Sau lỗi, Q vẫn tắt và Dest vẫn bằng 127 dù Q đứng trước B.

Trên Linux với Node 24.22.3, đã kiểm README bằng `node server/tia_profile.js --check-readme`. Chạy `npm run test:offline` đạt 145 nhóm, bỏ qua một nhóm cần TiaBridge.exe, không lỗi. Đạt 3/3 ca với `node server/test-project.js examples/inspection/suite.json --format json`, 6/6 với `node benchmarks/lad/run.js reference` và phát hiện 15/15 đột biến với `node benchmarks/validation/mutations.js`. Chưa thử trên Siemens.

## R84 · DP · Đích văn bản khi CALL ghi trả

Trên XML V16 và V20 tự tạo theo ví dụ FC_Copy ở [bàn giao DO](HANDOVER.md), DO cho qua 40 ca ghi Bool, Int hoặc Time vào String[8] khi chỉ kiểm Q bật. DP chặn cả 40. Với A và B cùng kiểu String[8], cả hai bản đều đạt 18 ca kiểm đồng thời Dest bằng A và Q bật.

Chạy `node tests/call_text_destination.js`. [Bộ thử](tests/call_text_destination.js) kết hợp FC và FB, chân Output và InOut, đích đơn hoặc phần tử mảng, EN bật và tắt. Thử cả hai giá trị Bool và từ 0 đến 8 cho Int và Time (ms). Mỗi kiểu có một đích cùng kiểu và năm đích văn bản gồm String[8], String, WString, Char và WChar. Thử thêm một giá trị cho mỗi cấu hình khi tắt strictSymbols.

Trong 4.128 ca, DO đã chặn 800 ca InOut nhưng bỏ lọt 800 ca Output. DP chặn đủ 1.600 ca sai kiểu và giữ đúng 2.528 đối chứng. Kiểm riêng 48 lần chuyển EN từ tắt sang bật với đích String[8]. Khi báo lỗi, Q và Dest giữ nguyên, chưa tạo vùng nhớ FB và chưa ghi nhận khối con đã chạy.

Trên Linux, Node 24.22.3, đã kiểm README bằng `node server/tia_profile.js --check-readme`. Chạy `npm run test:offline` đạt 144 nhóm, bỏ qua một nhóm cần TiaBridge.exe, không lỗi. Đạt 3/3 ca với `node server/test-project.js examples/inspection/suite.json --format json`, 6/6 với `node benchmarks/lad/run.js reference` và phát hiện 15/15 đột biến với `node benchmarks/validation/mutations.js`. Chưa thử trên Siemens.

## R83 · DO · Kiểu văn bản khi truyền vào CALL

Dùng XML V16 và V20 tự tạo theo ví dụ FC_Read ở [bàn giao DN](HANDOVER.md). DN cho qua 54 lần truyền String[8] vào chân Input kiểu Bool, Int hoặc Time. DO chặn cả 54 khi bật strictSymbols. Cả hai bản đều đạt 18 ca đối chứng với Input kiểu String[8].

Chạy `node tests/call_input_type.js`. [Bộ thử](tests/call_input_type.js) dùng FC và FB, chân Input và InOut, nguồn đơn hoặc phần tử mảng kiểu String hoặc String[8]. Với nhánh bật và tắt, truyền từ 0 đến 8 chữ A vào từng kiểu Bool, Int, Time, Char, WChar, WString, String và String[8]. Khối con chỉ bật Q, không đọc A. Khi tắt strictSymbols, thử thêm ABC cho mỗi cấu hình.

Trong 4.864 ca, DN đã chặn 432 ca nhờ kiểm đích InOut nhưng bỏ lọt 1.296 ca. DO chặn đủ 1.728 ca sai kiểu và giữ đúng 3.136 đối chứng. Kiểm riêng 32 lần chuyển từ nhánh tắt sang bật với chân Int. Sau lỗi, A và Q giữ nguyên, chưa tạo vùng nhớ FB hay ghi nhận khối con đã chạy. Thử thêm FC_Read với mọi cặp trong năm kiểu String[8], WString, Char, WChar, Bool và thêm nguồn `NO(#A)` cho từng kiểu chân. Trên hai phiên bản XML, đủ 12 ca cùng kiểu đạt và 48 ca khác kiểu bị chặn.

Trên Linux, Node 24.22.3, đã kiểm README. Chạy `npm run test:offline` đạt 143 nhóm, bỏ qua một nhóm cần TiaBridge.exe, không lỗi. Đạt 3/3 ca với `node server/test-project.js examples/inspection/suite.json --format json`, 6/6 với `node benchmarks/lad/run.js reference` và phát hiện 15/15 đột biến với `node benchmarks/validation/mutations.js`. Chưa thử trên Siemens.

## R82 · DN · Kiểu đích khi CALL ghi trả chuỗi

Trên XML V16 và V20 tự tạo, chạy lại ví dụ FC_Copy ở bàn giao DM. Khi chỉ kiểm Q bật, DM cho qua 54 lần ghi String[8] vào Bool, Int hoặc Time. DN chặn đủ 54. Với đích String[8], cả hai phiên bản đều đạt 18 ca kiểm đồng thời Dest bằng A và Q bật.

Chạy `node tests/call_output_type.js`. [Bộ thử](tests/call_output_type.js) dùng FC và FB, chân Output và InOut kiểu String hoặc String[8], đích đơn hoặc phần tử mảng. Bật strictSymbols, truyền từ 0 đến 8 chữ A vào nhánh bật và nhánh tắt. Đích sai kiểu gồm Bool, Int, Time, Char, WChar và WString. Khi nhánh bật và sai kiểu, chỉ kiểm Q để tránh lỗi do so sánh Dest. Với nhánh tắt, kiểm cả Dest giữ nguyên. Khi tắt strictSymbols, thử thêm ABC với từng đích.

Trong 4.864 ca, DM bỏ lọt 1.728 lần ghi sai kiểu. DN chặn đủ 1.728 và giữ đúng 3.136 đối chứng. Kiểm trực tiếp thêm 32 lần quét có đích Int, Q và Dest đều giữ giá trị trước khi gọi dù Q đứng trước B trong danh sách tham số. Kiểm riêng FC_Copy trên V16 và V20 với từng cặp trong bốn kiểu String, WString, Char và WChar, truyền một chữ R. Cả 8 cặp cùng kiểu đạt và 24 cặp khác kiểu bị chặn.

Trên Linux, Node 24.22.3, đã kiểm README, call_output_capacity, call_input_capacity, call_direction, call_inout, call_alias, call_indexed, call_db_index và v3_text. Đạt 3/3 ca với `node server/test-project.js examples/inspection/suite.json --format json`, 6/6 với `node benchmarks/lad/run.js reference` và phát hiện 15/15 đột biến với `node benchmarks/validation/mutations.js`. Chạy `npm run test:offline` đạt 142 nhóm, bỏ qua một nhóm cần TiaBridge.exe, không lỗi. Chưa thử trên Siemens.

## R81 · DM · Chuỗi ghi trả qua CALL

Trên XML V16 và V20 tự tạo, chạy lại ví dụ FC_Copy ở bàn giao DL. Khi chỉ kiểm Q bật, DL cho qua 56 lần ghi quá dài vào Dest. DM chặn đủ 56 và giữ nguyên 88 ca hợp lệ.

Chạy `node tests/call_output_capacity.js`. [Bộ thử](tests/call_output_capacity.js) chạy hai vòng cho mỗi ca với FC hoặc FB, chân Output hoặc InOut. Vòng đầu truyền Z. Vòng sau thử 0 đến 8 chữ A hoặc đoạn đầu tương ứng của chuỗi gồm 😀, Á, e, dấu sắc tổ hợp U+0301, khoảng trắng và 010. Với đích mảng, đổi chỉ số từ 0 sang 1. Ở ca quá dài chỉ kiểm Q để lỗi phải xuất phát từ CALL. Ở ca đối chứng kiểm cả giá trị đích.

Trong 5.760 ca, DL bỏ lọt 896 lần ghi quá dài. DM chặn đủ 896 và giữ đúng 4.864 đối chứng gồm chuỗi vừa chỗ, nhánh tắt, String không ghi giới hạn và strictSymbols tắt. Kiểm trực tiếp thêm tám lần quét bị lỗi, cả Q và Dest đều giữ giá trị trước khi gọi.

Trên Linux, Node 24.22.3, đã kiểm README, call_input_capacity, call_direction, call_inout, call_alias, call_indexed, call_db_index và v3_text. Đạt 3/3 ca với `node server/test-project.js examples/inspection/suite.json --format json`, 6/6 với `node benchmarks/lad/run.js reference` và phát hiện 15/15 đột biến với `node benchmarks/validation/mutations.js`. Chạy `npm run test:offline` đạt 141 nhóm, bỏ qua một nhóm cần TiaBridge.exe, không lỗi. Chưa thử trên Siemens.

## R80 · DL · Chuỗi truyền vào CALL

Tái hiện 56 ca quá dài và 88 ca hợp lệ của bàn giao DK. Chạy `node tests/call_input_capacity.js` để kiểm thêm cả FC và FB, chân Input và InOut trên XML V16 và V20. Mỗi ca chạy ba vòng quét, lần lượt truyền Z, thử dữ liệu với nhánh bật hoặc tắt rồi truyền chuỗi rỗng. Dữ liệu gồm 0 đến 8 chữ A hoặc đoạn đầu tương ứng của chuỗi gồm 😀, Á, e, dấu sắc tổ hợp U+0301, khoảng trắng và 010.

Trong [5.184 ca](tests/call_input_capacity.js), DK cho qua 896 lần truyền vượt sức chứa. DL chặn đủ 896 và giữ nguyên 4.288 đối chứng, gồm chuỗi vừa chỗ, nhánh tắt, String không ghi giới hạn và strictSymbols tắt.

Trên Linux, Node 24.22.3, đã kiểm README, call_direction, call_inout, call_indexed, call_db_index và v3_text. Đạt 3/3 ca với `node server/test-project.js examples/inspection/suite.json --format json` và 6/6 với `node benchmarks/lad/run.js reference`. Chạy `npm run test:offline` đạt 140 nhóm, bỏ qua một nhóm cần TiaBridge.exe, không lỗi. Chưa thử trên Siemens.

## R79 · DK · Mẫu String[n] trong watch

Chạy `node tests/watch_capacity.js`. Trên XML V16 và V20, [bộ thử](tests/watch_capacity.js) dùng 0 đến 8 chữ A hoặc đoạn đầu tương ứng của chuỗi gồm 😀, Á, e, dấu sắc tổ hợp U+0301, khoảng trắng và 010. Thử mẫu đầu bị ghi đè, mẫu vòng sau và mẫu cuối sau khi gán với run bằng 0. Thử cả hai chế độ trace.

DJ cho qua 672 trường hợp quá dài trong ma trận 2.320 ca. DK chặn đủ 672 và giữ nguyên 1.648 đối chứng, gồm String[n] vừa chỗ, String không ghi giới hạn, strictSymbols tắt, biến tự động đưa vào báo cáo và giá trị ban đầu đã thay trước khi lấy mẫu. Kiểm riêng bốn ca trên XML V20 khi bảng sự kiện đầy và khi so sánh giá trị ban đầu với bản đối chứng.

Trên Linux, Node 24.22.3, đã kiểm README, sample_capacity, v3_arrays và db_watch. Đạt 3/3 ca với `node server/test-project.js examples/inspection/suite.json --format json` và 6/6 với `node benchmarks/lad/run.js reference`. Chạy `npm run test:offline` đạt 139 nhóm, bỏ qua một nhóm cần TiaBridge.exe, không lỗi. Chưa thử trên Siemens.

## R78 · DJ · Mẫu chuỗi thực tế trong expect và until

Chạy `node tests/sample_capacity.js`. Trên XML V16 và V20, [bộ thử](tests/sample_capacity.js) ghi Z vào Dest kiểu String[n] từ vòng thứ hai. Với n từ 1 đến 8, khởi tạo Dest bằng 0 đến 8 chữ A hoặc từng đoạn đầu tương ứng của chuỗi gồm 😀, Á, e, dấu sắc tổ hợp U+0301, khoảng trắng và 010.

DI cho qua 224 mẫu quá dài khi until chờ đến vòng thứ hai, gồm cả lúc bắt đầu chờ ngay từ đầu kịch bản. DI chỉ báo sai khác cho 224 mẫu quá dài trong expect hoặc until có thời gian chờ bằng 0. DJ chặn đúng cả 448 mẫu và giữ nguyên 1.280 đối chứng, đạt 1.728/1.728. Đối chứng gồm giá trị vừa chỗ, giá trị cũ được bỏ qua khi vừa gán đầu vào, String không ghi giới hạn và strictSymbols tắt.

Trên Linux, Node 24.22.3, đã kiểm README, các bộ thử expectation_capacity, comparison_capacity và v3_text. Đạt 3/3 ca với `node server/test-project.js examples/inspection/suite.json --format json` và 6/6 với `node benchmarks/lad/run.js reference`. Chạy `npm run test:offline` đạt 138 nhóm, bỏ qua một nhóm cần TiaBridge.exe, không lỗi. Chưa thử trên Siemens.

## R77 · DI · Chuỗi mong đợi trong expect và until

Chạy `node tests/expectation_capacity.js`. Trên XML V16 và V20, [bộ thử](tests/expectation_capacity.js) đặt biến A kiểu String[n], n từ 1 đến 8. Sau một vòng bật cuộn dây độc lập, kiểm A bằng expect sau một vòng nữa hoặc until với thời gian chờ bằng 0. Thử từ 0 đến 8 chữ A và từ 0 đến 8 điểm mã đầu của chuỗi gồm 😀, Á, e, dấu sắc tổ hợp U+0301, khoảng trắng và 010.

Khi hai chuỗi trùng nhau, DH cho qua 112 ca chữ A và 112 ca hỗn hợp vượt giới hạn. Khi giá trị thực là Z, DH coi 112 đích quá dài là sai khác thông thường. DI báo lỗi đúng cả 336 ca, giữ 692 đối chứng, tổng cộng 1028/1028. Đối chứng gồm chuỗi vừa chỗ, sai khác hợp lệ, String không ghi giới hạn, tắt strictSymbols và biến chưa dùng trên nhánh tắt.

Trên Linux, Node 24.22.3, đã kiểm README, các bộ thử EQ/NE, SEL, MOVE và v3_text. Đạt 3/3 ca với `node server/test-project.js examples/inspection/suite.json --format json` và 6/6 với `node benchmarks/lad/run.js reference`. Chạy `npm run test:offline` đạt 137 nhóm, bỏ qua một nhóm cần TiaBridge.exe, không lỗi. Chưa thử trên Siemens.

## R76 · DH · Hai toán hạng String[n] trong EQ và NE

Chạy `node tests/comparison_capacity.js`. Trên XML V16 và V20, [bộ thử](tests/comparison_capacity.js) đặt nguồn String[n] lần lượt ở bên trái và bên phải, n từ 1 đến 8. Với hai chuỗi bằng nhau từ 0 đến 8 chữ A và nguồn còn lại String[8], DG cho qua 224 ca vượt giới hạn. Với chuỗi hỗn hợp gồm Á, 😀, e, dấu sắc tổ hợp U+0301, khoảng trắng và 010 so với chữ Z ở nguồn String không ghi giới hạn, DG bỏ sót thêm 224 ca. DH chặn đủ 448 ca và giữ 1316 đối chứng, kể cả khi tiếp điểm trước phép so sánh tắt hoặc strictSymbols tắt. Tổng cộng đạt 1764/1764.

Kiểm độc lập với A kiểu String[n], B kiểu String[9−n] trên hai phiên bản. A chứa 0 đến 8 ký tự 😀, B chứa 0 đến 8 chữ đ. Với cả EQ và NE, chặn đúng 1792 ca vượt giới hạn và trả đúng kết quả cho 800 ca còn lại.

Trên Linux, Node 24.22.3, đã kiểm README và chạy lại các bộ thử so sánh số nguyên, sức chứa SEL và MOVE cùng v3_text. Chạy `npm run test:offline` đạt 136 nhóm, bỏ qua một nhóm cần TiaBridge.exe, không lỗi. Chưa thử trên Siemens.

## R75 · DG · Nguồn SEL và MOVE kiểu String[n]

Chạy `node tests/text_source_capacity.js`. Trên XML V16 và V20, [bộ thử](tests/text_source_capacity.js) lấy từ 0 đến 8 điểm mã đầu của chuỗi gồm Á, 😀, e, dấu sắc tổ hợp U+0301, khoảng trắng và 010. Đích String[8] đủ chỗ, nguồn từ String[1] đến String[8]. DF cho qua 112 ca SEL vượt giới hạn khi hai nguồn cùng kiểu, 28 ca khi ghép String[1] với String[8] theo cả hai thứ tự và 56 ca MOVE. DG chặn đủ 196 ca, giữ 464 đối chứng, tổng cộng đạt 660/660. Đối chứng có nguồn không được chọn quá dài, EN tắt, nguồn không ghi giới hạn và strictSymbols tắt.

Kiểm độc lập trên hai phiên bản với nguồn A kiểu String[n], B kiểu String[9−n], n từ 1 đến 8. A chứa 0 đến 8 ký tự 😀, B chứa 0 đến 8 chữ đ. Với cả hai trạng thái G, chặn đúng 1008 ca và sao chép đúng 1584 ca còn lại.

Trên Linux, Node 24.22.3, đã kiểm README và chạy lại các bộ thử sức chứa đích, kiểu văn bản của SEL và MOVE cùng v3_text. Chạy `npm run test:offline` đạt 135 nhóm, bỏ qua một nhóm cần TiaBridge.exe, không lỗi. Chưa thử trên Siemens.

## R74 · DF · Đích SEL kiểu String[n]

Chạy `node tests/selection_capacity.js`. Trên XML V16 và V20, [bộ thử](tests/selection_capacity.js) dùng A và B kiểu String[8], Dest từ String[1] đến String[8], cả hai đầu vào cùng chứa từ 0 đến 8 chữ A khi G tắt hoặc ký tự 😀 khi G bật. DE cho qua 112 ca vượt sức chứa. DF chặn đủ 112 ca và giữ 176 ca vừa chỗ. Thêm 152 đối chứng cho trường hợp nhánh còn lại quá dài, số 0, khoảng trắng, đích không ghi độ dài và strictSymbols tắt. Mỗi đối chứng chạy thêm một vòng tắt EN và đổi nguồn. Tổng cộng đạt 440/440 ca.

Kiểm độc lập 2592 ca với hai phiên bản, cả hai trạng thái G, tám giới hạn đích, chín độ dài mỗi đầu vào. Dùng tiền tố chuỗi hỗn hợp gồm chữ có dấu, ký tự ngoài BMP, dấu tổ hợp, khoảng trắng và chữ số cho nhánh được chọn. Nhánh còn lại chứa chữ B. Đạt 1584 ca sao chép và giữ nguyên đích khi tắt EN, chặn 1008 ca vượt giới hạn.

Trên Linux, Node 24.22.3, đã kiểm README và chạy lại các bộ SEL văn bản, MOVE sức chứa, MOVE văn bản và v3_text. Chạy `npm run test:offline` đạt 134 nhóm, bỏ qua một nhóm cần TiaBridge.exe, không lỗi. Chưa thử trên Siemens.

## R73 · DE · Đích MOVE kiểu String[n]

Chạy `node tests/move_capacity.js`. Trên XML V16 và V20, [bộ thử](tests/move_capacity.js) dùng `MOVE(#X, #Echo, #Dest)` với X và Echo kiểu String[8], Dest từ String[1] đến String[3], X chứa 0 đến 8 chữ A. DD cho qua 36 ca vượt sức chứa và sao chép đúng 18 ca đủ chỗ. Đảo thứ tự đích và thử thêm số 0 đầu, khoảng trắng, Unicode, đích String không ghi độ dài, EN tắt và strictSymbols tắt. Trong cả bộ, DD bỏ sót 40 ca. DE chặn đủ 40 và giữ 30 đối chứng. Khi đích thứ hai quá ngắn, kiểm trực tiếp bộ nhớ mô phỏng sau lỗi cho thấy cả hai đích giữ giá trị cũ.

Kiểm độc lập trên hai phiên bản với 64 cặp giới hạn của Echo và Dest từ 1 đến 8, X chứa 0 đến 8 chữ A hoặc 0 đến 8 ký tự 😀. Bật EN một vòng, sau đó tắt EN và đổi X thành E. Đạt 1072 ca sao chép và giữ nguyên cả hai đích, chặn 1232 ca vượt ít nhất một giới hạn.

Trên Linux, Node 24.22.3, kiểm README và chạy lại các bộ MOVE văn bản, SEL văn bản và v3_text. Chạy `npm run test:offline` đạt 133 nhóm, bỏ qua một nhóm cần TiaBridge.exe, không lỗi. Chưa đối chiếu thiết bị Siemens.

## R72 · DD · MOVE nguồn văn bản

Chạy `node tests/move_text.js`. Trên cả XML V16 và V20, [bộ thử](tests/move_text.js) dùng ba kiểu nguồn String, Char, WChar và 36 cặp có thứ tự từ các ký tự 0, 1, A, B, C, D. Bật En một vòng cho từng giá trị rồi tắt một vòng và đổi X thành E. Khi chỉ kiểm Healthy ở mạng thứ hai, DC bỏ sót 648 ca sai kiểu đích Bool, Int hoặc Time. Thêm các ca hai đích, lát cắt, hằng, nguồn chưa khởi tạo và đối chứng. DC bỏ sót tổng cộng 690 ca. DD chặn đủ 690 và giữ 284 đối chứng.

Kiểm riêng `NO(#En) => MOVE(#X, #Echo, #Dest)`. Trên hai phiên bản, thử cả 27 tổ hợp ba kiểu văn bản của X, Echo và Dest với từng ký tự ASCII từ 32 đến 126. Bật En một vòng, sau đó tắt En và đổi X thành dấu thăng. Đạt 570 ca sao chép và giữ cả hai đích cùng loại với nguồn. Chặn 4560 ca sai kiểu ở ít nhất một đích.

Chạy lại trên Linux, Node 24.22.3 đạt 132 nhóm ngoại tuyến, bỏ qua một nhóm cần TiaBridge.exe, không lỗi. Đã kiểm README, hai ví dụ inspection và typed-inspection, sáu bài benchmark reference và sáu đối chứng âm. Chưa thử trên Siemens.

## R71 · DC · MOVE nguồn DInt và các kiểu nguyên cùng cơ chế

Chạy `node tests/move_int.js`. Trên XML V16 và V20, [bộ thử](tests/move_int.js) dùng 36 cặp có thứ tự từ −2147483648, −1, 0, 1, 32768 và 2147483647 cho DInt. Bật En một vòng cho từng giá trị rồi tắt một vòng và đặt X bằng 90. Khi chỉ kiểm Healthy ở mạng thứ hai, DB cho qua 216 chuỗi sai với đích Bool, Real hoặc Time. Thêm đích String và các kiểu nguồn còn lại, riêng ma trận ghép cặp có 608 chuỗi sai lọt qua DB. DC chặn đủ 608. Toàn bộ tệp kiểm cả hằng, biến và lát cắt đạt 1034 ca chặn đúng và 356 đối chứng.

Kiểm riêng 12 × 12 cặp kiểu trên hai phiên bản, dùng `MOVE(#X, #Echo, #Dest)` với Echo cùng kiểu X. Lấy các giá trị biên nguồn, 0, 1, hai biên đích và hai số liền ngoài biên đích. Bỏ số trùng và số ngoài miền nguồn. Đạt 896 ca sao chép và giữ cả hai đích sau khi tắt En, chặn 392 ca vượt miền đích thứ hai.

Lượt hồi quy đầu phát hiện [mẫu FC và FB](tests/slice_frame.js) ghi Byte vào lát cắt của UInt chưa khởi tạo. Giữ mẫu này để kiểm lỗi, rồi đặt giá trị nền khối cha bằng 0 và kiểm lại kết quả 32768 ở khối cha, −32768 ở đầu ra khối con. Chạy lại trên Linux, Node 24.22.3 đạt 131 nhóm ngoại tuyến, bỏ qua một nhóm cần TiaBridge.exe, không lỗi. Đã kiểm README, hai ví dụ inspection và typed-inspection, sáu bài benchmark reference và sáu đối chứng âm. Chưa thử trên Siemens.

## R70 · DB · MOVE nguồn S5Time

Chạy `node tests/move_duration.js`. [Bộ thử](tests/move_duration.js) dùng XML V16 và V20. Với S5Time, thử 36 cặp từ 0, 10, 100, 250, 9990 và 10000 mili giây. Bật En một vòng cho từng giá trị rồi tắt một vòng và đổi X thành 90. Khi chỉ kiểm Healthy ở mạng thứ hai, DA cho qua 216 chuỗi có đích Bool, Real hoặc Int, 144 chuỗi có đích Time hoặc LTime và 34 ca khác có nguồn hoặc đích sai.

DB chặn 1028 ca sai, giữ 420 đối chứng trong bộ chung Time, LTime và S5Time. Trên DA cùng bộ này chặn 634, bỏ sót 394 và đạt 420 đối chứng. Kiểm riêng `MOVE(#X, #Dest, #Echo)` với hai đích S5Time. Ở từng phiên bản, lấy 0 đến 999 nhân lần lượt với 10, 100, 1000 và 10000 mili giây. Cả 8000 lượt sao chép đều chính xác và giữ hai đích sau khi tắt En rồi tăng X một mili giây. Khi bật En với X tăng một mili giây, cả 8000 lượt đều báo lỗi đầu vào.

Linux, Node 24.22.3. Đạt 131 nhóm ngoại tuyến, bỏ qua một nhóm cần TiaBridge.exe, không lỗi. Đã kiểm README, hai ví dụ inspection và typed-inspection, sáu bài benchmark reference và sáu đối chứng âm. Chưa thử trên Siemens.

## R69 · DA · MOVE nguồn Time và LTime

[Bộ thử](tests/move_duration.js) tạo XML V16 và V20. Với mỗi kiểu nguồn, thử 36 cặp từ 0, 1, 100, 250, 1000 và 65535 mili giây. Mỗi giá trị được giữ thêm một vòng tắt En dù X đổi thành 99. CZ cho qua 432 chuỗi có đích Bool, Real hoặc Int khi chỉ kiểm Healthy và 48 ca sai khác về nguồn hoặc đích. Tám ca hằng sai đã báo lỗi chung.

DA chặn cả 488 ca sai với chẩn đoán MOVE và giữ 322 đối chứng. Kiểm riêng `MOVE(#X, #Dest, #Echo)` với hai đích Time và LTime trên cả hai phiên bản và cả hai kiểu nguồn. Thử các số nguyên từ −2048 đến 2047 mili giây, tắt En một vòng sau mỗi 128 giá trị và đổi X thành −4096. Đạt 16.384 lượt sao chép và 128 lượt giữ.

Linux, Node 24.22.3, đạt 131 nhóm ngoại tuyến, bỏ qua một nhóm cần TiaBridge.exe, không lỗi. Kiểm README, hai ví dụ inspection và typed-inspection cùng sáu bài benchmark reference đều đạt. Chưa thử trên Siemens.

## R68 · CZ · MOVE nguồn Real và LReal

[Bộ thử](tests/move_real.js) tạo XML V16 và V20. Với mỗi kiểu nguồn, thử 36 cặp từ −1,5, −1, 0, 0,25, 1 và 1024,5. Mỗi giá trị được giữ thêm một vòng tắt En dù X đổi thành 99. CY cho qua 576 chuỗi có đích Bool, String, Time hoặc Int khi chỉ kiểm Healthy. CY còn bỏ sót 52 ca về đích thứ hai, lát cắt, hằng hoặc nguồn chưa khởi tạo. Tám ca hằng REAL# và LREAL# lưu chuỗi thay vì số −1024,5.

CZ chặn cả 628 ca sai, sửa tám ca sao chép hằng và giữ 304 đối chứng. Kiểm riêng `MOVE(#X, #Dest, #Echo)` với hai đích Real và LReal trên cả hai phiên bản và cả hai kiểu nguồn. Lấy các số nguyên từ −2048 đến 2047 chia cho 16, tắt En một vòng sau mỗi 128 giá trị và đổi X thành −129. Đạt 16.384 lượt sao chép và 128 lượt giữ.

Linux, Node 24.22.3, đạt 130 nhóm ngoại tuyến, bỏ qua một nhóm cần TiaBridge.exe, không lỗi. Kiểm README, hai ví dụ inspection và typed-inspection cùng sáu bài benchmark reference đều đạt. Chưa thử trên Siemens.

## R67 · CY · MOVE nguồn Int

[Bộ thử](tests/move_int.js) tạo XML V16 và V20. Trên CX, với En bật và X kiểu Int, 216 chuỗi hai giá trị qua đích Bool, Time hoặc String vẫn đạt khi chỉ kiểm Healthy. Thử 36 cặp từ −32768, −1, 0, 1, 2 và 32767 trên từng đích và từng phiên bản. Mỗi giá trị được giữ thêm một vòng tắt En với X đổi thành 99. CX còn bỏ sót 26 ca về nguồn, đích thứ hai, đích là hằng, miền đích hoặc lát cắt. Hai ca XML thiếu kiểu của hằng INT#-1 lưu chuỗi thay vì số −1.

CY chặn cả 242 ca sai, sửa hai ca hằng có tiền tố và giữ 92 đối chứng. Kiểm riêng bằng `MOVE(#X, #Dest, #Echo)` qua toàn miền Int với hai đích Int và DInt. Chia thành nhóm 256 số liên tiếp, sau mỗi nhóm tắt En một vòng và đảo mọi bit của X. Đạt 131.072 lượt sao chép và 512 lượt giữ trên hai phiên bản.

Linux, Node 24.22.3, đạt 129 nhóm ngoại tuyến, bỏ qua một nhóm cần TiaBridge.exe, không lỗi. Kiểm README, hai ví dụ inspection và typed-inspection cùng sáu bài benchmark reference đều đạt. Chưa thử trên Siemens.

## R66 · CX · MOVE nguồn Bool

[Bộ thử](tests/move_bool.js) tạo XML V16 và V20. Ví dụ `NO(#En) => MOVE(#X, #Dest)` với En và X bằng TRUE, Dest kiểu Int và mạng thứ hai sao chép En vào Healthy. CW cho qua ngay vòng đầu khi chỉ kiểm Healthy. CX trả lỗi đích. Với Dest kiểu Bool, vòng đầu ghi TRUE và vòng tiếp theo giữ TRUE khi cả En và X chuyển thành FALSE.

CW cho qua 114 ca sai, gồm 96 chuỗi bốn lần bật và bốn lần tắt EN khi đích là Int, Real hoặc Time. Các ca còn lại kiểm nguồn chưa khởi tạo, hằng sai, đích thứ hai sai và bit thiếu giá trị nền. CX chặn cả 114 ca và giữ 44 đối chứng. Kiểm riêng từng bit i của 256 giá trị Byte qua hai đích, một Bool và bit 7−i của Byte ban đầu bằng 16#55 hoặc 16#AA. Giữ cả hai đích khi đảo byte nguồn và tắt EN ở vòng sau. Đạt 8.192/8.192 ca trên hai phiên bản.

Linux, Node 24.22.3, đạt 128 nhóm ngoại tuyến, bỏ qua một nhóm cần TiaBridge.exe, không lỗi. Kiểm README, hai ví dụ inspection và typed-inspection cùng sáu bài benchmark reference đều đạt. Chưa thử trên Siemens.

## R65 · CW · SEL S5Time

[Bộ thử](tests/selection_s5time.js) tạo XML V16 và V20. CV cho qua 1.578 ca sai, gồm 1.536 chuỗi khi đích là Bool, Int hoặc Real và 42 ca khác về kiểu, đầu vào chưa gán hoặc giá trị không biểu diễn được. CW bác đủ 1.578 ca và giữ 554 đối chứng. Trong đó 512 chuỗi kiểm giá trị khi G đổi và giữ đích ở vòng tắt EN. Các bộ thử SEL Time và LTime, PT, ET và chân Bool của timer vẫn đạt.

Kiểm riêng bằng cách nhân lần lượt các số 0 đến 999 với từng đơn vị 10, 100, 1.000 và 10.000 mili giây, sau đó loại trùng. Ở mỗi phiên bản, SEL S5Time sao chép đúng 3.700 giá trị qua IN1 và bác cả 3.700 ca khi cộng thêm một mili giây. Đạt 14.800/14.800 ca.

Linux, Node 24.22.3, đạt 127 nhóm ngoại tuyến, bỏ qua một nhóm cần TiaBridge.exe, không lỗi. Kiểm README, hai ví dụ inspection và typed-inspection cùng sáu bài benchmark reference đều đạt. Chưa thử trên Siemens.

## R64 · CV · SEL Time và LTime

[Bộ thử](tests/selection_duration.js) tạo XML V16 và V20. CU bỏ sót 292 ca khi chỉ theo dõi cuộn Healthy, gồm 96 ca đích Bool, Int hoặc Real trong bàn giao. CV bác đủ 292 ca và giữ 300 đối chứng. Có kiểm đích hằng, lát byte, sai miền, nguồn chưa gán và đầu vào lỗi nhưng không được chọn. Các bộ thử PT, ET và chân Bool của timer vẫn đạt.

Kiểm riêng 2.304 chuỗi tám vòng quét trên hai phiên bản. Với Time, ghép đủ 36 cặp từ −2147483648, −100, −1, 0, 1 và 2147483647 mili giây. Với LTime dùng −2147483649, −0,5, −0,000001, 0, 0,000001 và 2147483648 mili giây. Mỗi cặp thử đủ 16 tổ hợp G cho bốn vòng bật EN, sau mỗi vòng tắt EN và đảo G để kiểm giữ đích. Đạt cả 2.304 chuỗi.

Linux, Node 24.22.3, đạt 126 nhóm ngoại tuyến, bỏ qua một nhóm cần TiaBridge.exe, không lỗi. Kiểm README, hai ví dụ inspection và typed-inspection cùng sáu bài benchmark reference đều đạt. Chưa thử trên Siemens.

## R63 · CU · SEL String, Char và WChar

[Bộ thử](tests/selection_text.js) tạo XML V16 và V20. CT bỏ sót 384 ca khi chỉ theo dõi cuộn Healthy. Trong đó có 288 đích không hợp lệ gồm Bool, Int, Time, biến văn bản khác loại, hằng và lát byte. Còn 96 ca chọn nguồn khác loại, hằng Bool hoặc biến chưa gán. CU bác đủ 384 ca và giữ 276 đối chứng, gồm đầu vào không được chọn bị lỗi, EN tắt và chế độ không bật strictSymbols.

Kiểm riêng 3.456 chuỗi tám vòng quét trên hai phiên bản và ba kiểu. Với String, ghép đủ 36 cặp từ `001`, chuỗi rỗng, `true`, `T#1s`, ` 1` và `<ok>`. Với Char và WChar, ghép 36 cặp từ 0, 1, dấu cách, A, a và dấu hỏi. Mỗi cặp thử đủ 16 tổ hợp G cho bốn vòng bật EN, sau mỗi vòng tắt EN và đảo G để kiểm giá trị được giữ lại. Đạt cả 3.456 chuỗi.

Linux, Node 24.22.3, đạt 125 nhóm ngoại tuyến, bỏ qua một nhóm cần TiaBridge.exe, không lỗi. Kiểm README, hai ví dụ inspection và typed-inspection cùng sáu bài benchmark reference đều đạt. Chưa thử trên Siemens.

## R62 · CT · SEL Real và LReal

[Bộ thử](tests/selection_real.js) tạo XML V16 và V20. CS bỏ sót 224 ca khi chỉ kiểm cuộn Healthy. Có 160 ca đích sai gồm Bool, Int, Time, hằng và lát byte. Còn 64 ca chọn đầu vào Bool, Time, biến chưa gán hoặc lát thiếu giá trị gốc. CT chặn đủ 224 ca và giữ 192 đối chứng, gồm cả lúc dữ liệu thiếu nằm ở đầu vào không được chọn. Kiểm thêm vòng quét kế khi tắt EN và đảo G.

Kiểm riêng 384 chuỗi tám vòng quét trên hai phiên bản, cả bốn cặp kiểu SEL và đích Real hoặc LReal. Ba cặp đầu vào là (0.25, −1.5), (2, #X), (#X, 0.0) với X kiểu Int bằng 32767. Dùng đủ 16 tổ hợp G cho bốn lượt bật EN, mỗi lượt theo sau bằng một vòng tắt EN và đảo G. Đạt cả 384 chuỗi.

Linux, Node 24.22.3, đạt 124 nhóm ngoại tuyến, bỏ qua một nhóm cần TiaBridge.exe, không lỗi. Kiểm README, ví dụ inspection và typed-inspection cùng sáu bài benchmark reference đều đạt. Chưa thử trên Siemens.

## R61 · CS · Đích SEL số nguyên và chuỗi bit

[Bộ thử](tests/selection_destination.js) tạo XML V16 và V20. CR bỏ sót 148 ca khi chỉ theo dõi cuộn Healthy, gồm 48 ca SEL Int ghi vào Bool, Time hoặc Real, 48 ca ghi vào hằng, lát bit hoặc lát byte chưa khởi tạo, 8 ca vượt miền lưu và 44 ca ghi vào LReal từ 11 kiểu còn lại. CS bác đủ 148 ca và giữ 100 đối chứng. [Kiểm nguồn](tests/selection_input.js) dùng đích cùng kiểu SEL và giá trị kỳ vọng hợp lệ để bộ kiểm manifest không chặn trước lần đọc nguồn sai. Giữ đủ 576 lỗi đầu vào và 240 đối chứng.

Kiểm riêng 1.032 chuỗi ba vòng quét với đích SInt trên hai phiên bản. Ghi 11, tắt EN và đổi G, bật EN để chọn giá trị từ −129 đến 128. Thử cả hai chiều đổi G. Ghi đúng 1.024 ca trong miền và bác đủ 8 ca vượt biên.

Linux, Node 24.22.3, đạt 123 nhóm ngoại tuyến, bỏ qua một nhóm cần TiaBridge.exe, không lỗi. Kiểm README, hai ví dụ inspection và typed-inspection cùng benchmark reference đều đạt. Chưa thử trên Siemens.

## R60 · CR · SEL kiểu Bool

[Bộ thử](tests/selection_bool.js) tạo XML V16 và V20. CQ bỏ sót 48 ca đích Int, Time hoặc Real, 48 ca ghi vào hằng, lát byte hoặc lát bit thiếu dữ liệu gốc và 24 ca đầu vào được chọn sai kiểu hoặc bằng 2. CR bác đủ 120 ca. Đạt 104 đối chứng gồm biến Bool, lát bit đã khởi tạo, đầu vào sai nằm ở nhánh không chọn, mạng tắt và chế độ không nghiêm ngặt.

Kiểm riêng 128 chuỗi năm vòng quét trên hai phiên bản. Với từng bit từ 0 đến 15 của Word khởi tạo bằng 0, 0x5555, 0xAAAA hoặc 65535, cho SEL lần lượt nghỉ, ghi FALSE, ghi TRUE, nghỉ rồi ghi FALSE. Mỗi lần nghỉ giữ nguyên giá trị, mỗi lần ghi chỉ tác động bit đã chọn.

Linux, Node 24.22.3, đạt 122 nhóm ngoại tuyến, bỏ qua một nhóm cần TiaBridge.exe, không lỗi. Kiểm README đạt. Chưa thử trên Siemens.

## R59 · CQ · Đích QU, QD và Q

[Bộ thử](tests/box_bit_outputs.js) tạo XML V16 và V20 cho CTU, CTD, CTUD và bốn bộ định thời TON, TONR, TOF, TP. Khi chỉ kiểm CV hoặc ET, CP bỏ sót 96 ca đích Real, Int hoặc Time của bộ đếm, 48 ca tương tự của bộ định thời và 96 ca hằng, lát byte hoặc lát bit thiếu giá trị gốc. CQ bác cả 240 ca. Đạt 144 đối chứng gồm biến Bool, lát bit đã khởi tạo và chế độ không nghiêm ngặt.

Kiểm riêng CTUD với PV bằng 1. Ghi QU và QD vào hai bit i và 15 − i cùng một Word. Thử i từ 0 đến 15, bốn giá trị đầu 0, 0xAAAA, 0x5555 và 65535 trên cả hai phiên bản. Đạt 128 chuỗi bốn vòng quét với CV lần lượt bằng 0, 1, 1, 0. Các bit khác giữ nguyên.

Linux, Node 24.22.3, đạt 121 nhóm ngoại tuyến, bỏ qua một nhóm cần TiaBridge.exe, không lỗi. Kiểm README đạt. Chưa thử trên Siemens.

## R58 · CP · Đích CV của bộ đếm

[Bộ thử](tests/counter_values.js) tạo XML V16 và V20 cho CTU, CTD và CTUD với En tắt hoặc bật. CO nhận sai 72 ca Real, LReal hoặc Time, 48 ca Bool, hằng, lát bit hoặc lát byte chưa khởi tạo và 16 ca CTD nạp giá trị vượt miền đích. CP bác đủ 136 ca. Đạt 68 đối chứng gồm cả biến nguyên, lát byte đã khởi tạo và chế độ không nghiêm ngặt.

Kiểm riêng 18 tổ hợp của hai phiên bản, ba bộ đếm và ba đích SInt, Byte, USInt. Đặt PV bằng 1, luân phiên En tắt rồi bật, đếm lên với CTU và CTUD, đếm xuống với CTD. Cả 18 chuỗi đạt đến biên và cả 18 lần vượt biên đều báo lỗi CV khi chỉ kiểm Q ở bước cuối. [Kiểm PV](tests/counter_presets.js) đạt 228/228 ca và [kiểm chân điều khiển](tests/counter_controls.js) đạt 420/420 ca.

Linux, Node 24.22.3, đạt 120 nhóm ngoại tuyến, bỏ qua một nhóm cần TiaBridge.exe, không lỗi. Kiểm README đạt. Chưa thử trên Siemens.

## R57 · CO · Đích ET của bộ định thời

[Bộ thử](tests/timer_elapsed.js) tạo XML V16 và V20 cho TON, TONR, TP và TOF. CN nhận sai 48 ca Real, LReal hoặc Int ở 50 hoặc 100 ms, 8 ca hằng, 8 ca lát byte và 16 ca thời gian 0,5 hoặc 2147483648 ms ghi vào Time. CO bác đủ 80 ca, đạt 72 đối chứng gồm Time, LTime và chế độ không nghiêm ngặt. Các ca thông thường dùng chu kỳ 50 ms. Ca sát giới hạn Time dùng chu kỳ bằng PT để thử trong vài vòng. TOF bắt đầu đếm từ sườn xuống.

Thử riêng vòng đầu với En tắt và PT chưa khởi tạo. Trên hai phiên bản và bốn loại bộ định thời, ghi được 0 vào cả 16 đích Time hoặc LTime và bác cả 32 đích Real, LReal, Int hoặc Bool. [Kiểm PT](tests/timer_presets.js) đạt 168/168 ca, [kiểm chân](tests/timer_pins.js) đạt 124/124 ca và [kiểm miền](tests/v3_presets.js) đạt 52/52 ca.

Linux, Node 24.22.3, đạt 119 nhóm ngoại tuyến, bỏ qua một nhóm cần TiaBridge.exe, không lỗi. Kiểm README đạt. Chưa thử trên Siemens.

## R56 · CN · Nguồn PT của bộ định thời

[Bộ thử](tests/timer_presets.js) tạo XML V16 và V20 cho TON, TONR, TP và TOF, chu kỳ 50 ms. CM nhận sai 48 ca Real, LReal hoặc Int cho thời gian 50 hoặc 100 ms, 16 ca lát byte, 16 ca hằng thiếu đơn vị và 8 ca tiền tố LT# trái với kiểu Time trong XML. CN bác đủ 88 ca, đạt 80 đối chứng gồm Time, LTime, hằng có đơn vị và chế độ không nghiêm ngặt. Đổi giá trị đầu vào về 0 khi đang đếm để kiểm thời gian đã lấy mẫu. [Kiểm miền](tests/v3_presets.js) đạt 16 đối chứng, bác 36 ca sai. [Kiểm chân](tests/timer_pins.js) đạt 50 đối chứng, bác 74 ca sai.

Linux, Node 24.22.3, đạt 118 nhóm ngoại tuyến, bỏ qua một nhóm cần TiaBridge.exe, không lỗi. Kiểm README đạt, rà soát độc lập đạt 45/45, phát hiện 15/15 đột biến trên năm đối chứng. Đạt 6/6 bài LAD. Đã đo phản hồi MCP với 2b4ab6c và cửa sổ quét với 25247c5. Hai ví dụ inspection và typed-inspection đều đạt 3/3. Chưa thử trên Siemens.

## R55 · CM · Nguồn PV của bộ đếm

[Bộ thử](tests/counter_presets.js) dùng CTU, CTD và CTUD trên XML V16 và V20, kiểm đồng thời CV và Q khi En tắt và bật. CL cho qua 48 ca Real hoặc LReal mang giá trị nguyên, 24 ca biến Time, 24 ca hằng 1.0 hoặc T#1ms và 12 ca đọc lát byte chưa khởi tạo. CM bác đủ 108 ca, đạt 120 đối chứng gồm Int ở hai biên, lát byte, hằng thập phân và thập lục phân cùng chế độ không nghiêm ngặt. [Bộ thử miền](tests/v3_presets.js) giữ 16 đối chứng và bác 36 ca sai.

Kiểm độc lập trên hai phiên bản XML với ba loại bộ đếm, mỗi chuỗi năm vòng quét. Dùng các giá trị 0, 1, 2, 3, 31, 63, 126, 127. Đạt 576 chuỗi dùng SInt, USInt, Int, UInt, DInt hoặc UDInt làm nguồn cho bộ đếm Int. Bác 192 chuỗi dùng Real hoặc LReal.

Linux, Node 24.22.3, đạt 117 nhóm ngoại tuyến, bỏ qua một nhóm cần TiaBridge.exe, không lỗi. Kiểm README đạt, rà soát độc lập đạt 45/45, phát hiện 15/15 đột biến trên năm đối chứng. Đạt 6/6 bài LAD và phát hiện 6/6 lỗi đối chứng. Đã đo phản hồi MCP với 2b4ab6c và cửa sổ quét với 25247c5. Hai ví dụ inspection và typed-inspection đều đạt 3/3. Chưa thử trên Siemens.

## R54 · CL · Chân điều khiển của bộ đếm

[Bộ thử](tests/counter_controls.js) tạo XML V16 và V20 cho năm cặp bộ đếm và chân. CK nhận sai 120 ca Int, Real hoặc String, 40 ca lát byte và 30 ca thiếu dữ liệu đầu ở Bool, bit X hoặc nhánh song song. CL chặn cả 190 ca. Đạt 230 đối chứng với biến Bool, tiếp điểm, bit X của Word và Int, hằng Bool, chân bỏ trống và chế độ không nghiêm ngặt.

Kiểm độc lập đạt 2.048 chuỗi năm vòng cho R của CTU và CTUD trên V16 và V20. Thử từng bit trong Word và Int, bốn mẫu bit đầu, bốn cặp mức En và R ở vòng hai rồi đặt lại và đếm tiếp. Bác 80 ca dùng Real, LReal, DInt, String hoặc Byte trực tiếp.

Đã gán Reset và Down bằng false ở đầu kịch bản CTUD và Reset bằng false ở đầu ba ca [batch-counter](benchmarks/lad/suites/batch-counter.json). Giữ nguyên kết quả mong đợi. Mã benchmarkSha256 của bộ LAD đổi từ tiền tố e84545df thành f19488ab. Chạy lại cùng bộ mới khi so các phiên bản. Đạt 6/6 bài LAD và phát hiện 6/6 lỗi đối chứng.

Linux, Node 24.22.3, đạt 116 nhóm ngoại tuyến, bỏ qua một nhóm cần TiaBridge.exe, không lỗi. Kiểm README đạt, rà soát độc lập đạt 45/45. Phát hiện 15/15 đột biến trên năm đối chứng. Đã đo phản hồi MCP với 2b4ab6c và cửa sổ quét với 25247c5. Hai ví dụ inspection và typed-inspection đều đạt 3/3. Chưa thử trên Siemens.

## R53 · CK · Chân R của TONR

[Bộ thử](tests/tonr_reset.js) tạo XML V16 và V20. Với chu kỳ 50 ms và PT bằng 100 ms, cho IN bật và R tắt ba vòng rồi thử bốn cặp mức IN, R. CJ bỏ lọt 24 ca Int, Real hoặc String và tám ca lát byte. CJ còn nhận 12 ca thiếu dữ liệu đầu ở Bool, bit X hoặc tiếp điểm trong nhánh song song. CK chặn cả 44 ca. Đạt 46 đối chứng gồm Bool trực tiếp và qua tiếp điểm, bit X trong Word và Int, hằng Bool, chân bỏ trống và chế độ không nghiêm ngặt.

Kiểm độc lập đạt 1.024 chuỗi tám vòng trên V16 và V20. Dùng lần lượt từng bit của Word và Int, bốn mẫu bit đầu và bốn cặp mức IN, R sau khi Q bật, rồi đặt lại và chạy tiếp. Bác 40 ca dùng Real, LReal, DInt, String hoặc Byte trực tiếp.

Bộ kiểm dây và bộ kiểm thời gian trước đây nối R nhưng không đặt giá trị đầu cho Clear và Reset. Đã gán false ở đầu hai kịch bản, giữ nguyên các giá trị mong đợi. Trên Linux, Node 24.22.3, đạt 115 nhóm ngoại tuyến, bỏ qua một nhóm cần TiaBridge.exe, không lỗi. Kiểm README đạt, LAD đạt 6/6, rà soát độc lập đạt 45/45. Phát hiện 15/15 đột biến trên năm đối chứng. Đã đo phản hồi MCP với 2b4ab6c và cửa sổ quét với 25247c5. Hai ví dụ inspection và typed-inspection đều đạt 3/3. Chưa thử trên Siemens.

## R52 · CJ · Bit nhớ sườn

[Bộ thử](tests/edge_memory.js) tạo XML V16 và V20 cho PCONTACT, NCONTACT, RTRIG và FTRIG. Trên CI, cả 96 ca sai vẫn qua khi chỉ kiểm Q. Trong đó có 48 biến Int, Real hoặc String, 16 lát byte, tám bit X thiếu dữ liệu gốc, tám hằng và 16 nhánh đã xác định kết quả. Với hằng làm bit nhớ và tín hiệu giữ cùng mức, xung lặp ở vòng thứ hai. CJ báo lỗi ở cả 96 ca. Đạt 72 đối chứng gồm Bool có và chưa có giá trị đầu, bit X trong Word và Int qua năm vòng, cùng chế độ không nghiêm ngặt qua hai vòng.

Kiểm độc lập trên V16 và V20 đạt 2.048 ca bảy vòng quét cho bốn lệnh, dùng từng bit X0 đến X15 trong Word và Int làm bộ nhớ, với bốn mẫu bit ban đầu và hai chuỗi đầu vào. Bác thêm 160 ca dùng trực tiếp Real, LReal, DInt, String hoặc Byte làm bộ nhớ.

Linux, Node 24.22.3. Đạt 114 nhóm ngoại tuyến, bỏ qua một nhóm cần TiaBridge.exe, không lỗi. Kiểm README đạt. LAD đạt 6/6, rà soát độc lập đạt 45/45. Đã cập nhật vị trí thay dòng đọc bit nhớ RTRIG và FTRIG trong phép thử mất lịch sử sườn. Phát hiện 15/15 đột biến trên năm đối chứng. Đã đo phản hồi MCP với 2b4ab6c và cửa sổ quét với 25247c5. Hai ví dụ inspection và typed-inspection đều đạt 3/3. Chưa thử trên Siemens.

## R51 · CI · Tín hiệu PCONTACT và NCONTACT

[Bộ thử](tests/edge_contact_input.js) tạo XML V16 và V20. Mỗi ca đặt bit nhớ ngược mức tín hiệu, giữ tín hiệu hai vòng và kiểm cả đầu ra lẫn bit nhớ. Trên CH, cả 52 ca sai đều lọt qua, gồm 24 tín hiệu Int, Real hoặc String, tám lát byte, bốn bit X thiếu Word gốc và 16 nhánh nối tiếp hoặc song song có kết quả đã xác định. CI bác đủ 52 ca và giữ 68 đối chứng có biến Bool, hằng, bit X của Word và Int hoặc chế độ không nghiêm ngặt.

Kiểm độc lập đạt 1.024 ca bảy vòng quét trên hai phiên bản, đọc từng bit X0 đến X15 của Word và Int với bốn mẫu bit và hai trạng thái nhớ ban đầu. Bác thêm 80 ca dùng trực tiếp Real, LReal, DInt, String hoặc Byte ở hai mức 0 và 1 với cả hai trạng thái nhớ.

Linux, Node 24.22.3. Đạt 113 nhóm ngoại tuyến, bỏ qua một nhóm cần TiaBridge.exe, không lỗi. Kiểm README đạt. LAD đạt 6/6, rà soát độc lập đạt 45/45 và phát hiện 15/15 đột biến trên năm đối chứng. Đã đo phản hồi MCP với 2b4ab6c và cửa sổ quét với 25247c5. Hai ví dụ inspection và typed-inspection đều đạt 3/3. Chưa thử trên Siemens.

## R50 · CH · Toán hạng NO và NC

[Bộ thử](tests/contact_input.js) tạo XML V16 và V20 cho NO và NC nối với COIL hoặc NCOIL. Chạy trên bản trích từ CG nhận sai 88 ca gồm 48 biến Int, Real hoặc String, 16 lát byte, tám bit X thiếu Word gốc và 16 tiếp điểm sai kiểu sau nhánh đã quyết định kết quả. CH bác đủ 88 ca và giữ 104 đối chứng gồm Bool, bit X của Word và Int, hằng và chế độ không nghiêm ngặt. Tổng 192 ca.

Lần thử yêu cầu mọi Bool phải có giá trị từ đầu làm hỏng 11 nhóm hồi quy, gồm kiểm mảng và cuộn dây hồi tiếp. Đã giữ mặc định false cho tiếp điểm thường đọc biến Bool chưa gán. [Kiểm tra G của SEL](tests/selection_contacts.js) vẫn bác Bool thiếu dữ liệu khi chân yêu cầu khởi tạo.

Kiểm độc lập trên V16 và V20 đạt 1.024 ca sáu vòng quét, đọc từng bit X0 đến X15 của Word và Int với bốn mẫu bit ban đầu cho mỗi cặp tiếp điểm và cuộn dây. CH bác thêm 80 ca dùng trực tiếp Real, LReal, DInt, String hoặc Byte ở hai mức 0 và 1.

Linux, Node 24.22.3. Đạt 112 nhóm ngoại tuyến, bỏ qua một nhóm cần TiaBridge.exe, không lỗi. Kiểm tra README đạt. LAD đạt 6/6, rà soát độc lập đạt 45/45 và phát hiện 15/15 đột biến trên năm đối chứng. Đã đo phản hồi MCP với 2b4ab6c và cửa sổ quét với 25247c5. Hai ví dụ inspection và typed-inspection đều đạt 3/3. Chưa thử trên Siemens.

## R49 · CG · Đích cuộn dây nối sau chốt

[Bộ thử](tests/coil_destination.js) tạo XML V16 và V20, nối từng chốt SR và RS vào COIL, NCOIL, SET và RESET. Khi chỉ kiểm bit nhớ và theo dõi đích qua watch, CF nhận sai 448 ca gồm 192 biến Real, Int hoặc String, 64 lát byte, 64 bit X chưa có Word gốc lúc ghi và 128 hằng. CG bác đủ 448 ca.

Cả 328 đối chứng đạt. Trong đó 320 ca thử năm vòng quét với Bool, bit X của Word và Int, hoặc chế độ không nghiêm ngặt. Tám ca còn lại cấp Word ở vòng quét thứ hai, ngay trước khi SET hoặc RESET tác động. Tổng 776 ca. Hai bộ [bit nhớ](tests/latch_memory.js) và [đích Q riêng](tests/latch_output.js) vẫn đạt.

Kiểm độc lập không dùng chốt trên V16 và V20. Cả 2.048 ca sáu vòng quét đều đạt với bốn loại cuộn dây, bit X0 đến X15 của Word và Int, bốn mẫu bit và hai mức tín hiệu đầu. CG bác thêm 80 ca dùng trực tiếp Real, LReal, DInt, String hoặc Byte làm đích.

Linux, Node 24.22.3. Đạt 111 nhóm ngoại tuyến, bỏ qua một nhóm cần TiaBridge.exe, không lỗi. Kiểm tra README đạt. LAD đạt 6/6, rà soát độc lập đạt 45/45 và phát hiện 15/15 đột biến trên năm đối chứng. Đã đo phản hồi MCP với 2b4ab6c và cửa sổ quét với 25247c5. Hai ví dụ inspection và typed-inspection đều đạt 3/3. Chưa thử trên Siemens.

## R48 · CF · Đích Q nối riêng vào SR và RS

[Bộ thử](tests/latch_output.js) tạo XML V16 và V20 với bốn cặp tín hiệu đầu vào. Khi chỉ kiểm bit nhớ và theo dõi Q qua watch, CE nhận sai 112 ca gồm 48 biến Real, Int hoặc String, 16 lát byte, 16 bit X thiếu Word gốc và 32 hằng. CF bác đủ 112 ca. Cả 80 đối chứng năm vòng quét đều đạt, gồm Bool chưa khởi tạo, đường nối tiếp không có Q riêng, bit X của Word và Int cùng chế độ không nghiêm ngặt. Tổng 192 ca. Hai bộ thử [bit nhớ](tests/latch_memory.js) và [chân phụ](tests/latch_secondary.js) vẫn đạt.

Kiểm độc lập đạt 4.096 ca sáu vòng quét khi nối Q vào một trong 16 bit X của Word hoặc Int. Thử bốn mẫu bit của biến gốc và cả hai trạng thái ban đầu của bit nhớ. CF bác thêm 160 ca dùng cả biến Real, LReal, DInt, String hoặc Byte làm Q khi chỉ theo dõi Q qua watch.

Linux, Node 24.22.3. Đạt 110 nhóm ngoại tuyến, bỏ qua một nhóm cần TiaBridge.exe, không lỗi. Kiểm tra README đạt. LAD đạt 6/6, rà soát độc lập đạt 45/45, phát hiện 15/15 đột biến trên năm đối chứng. Đã đo phản hồi MCP với 2b4ab6c và cửa sổ quét với 25247c5. Hai ví dụ inspection và typed-inspection đều đạt 3/3. Chưa thử trên Siemens.

## R47 · CE · Bit nhớ của SR và RS

[Bộ thử](tests/latch_memory.js) tạo XML V16 và V20. CD nhận sai 148 ca gồm 80 biến sai kiểu, 16 lát byte, 16 bit X thiếu Word gốc, 32 hằng và 4 lần giữ trạng thái chưa khởi tạo. CE bác đủ 148 ca và giữ đúng 28 đối chứng, gồm khởi tạo Bool bằng lần ghi đầu, ưu tiên chân phụ, giữ trạng thái, cập nhật từng bit của Word và Int, cùng chế độ không nghiêm ngặt. Tổng 176 ca. Bộ thử [chân phụ](tests/latch_secondary.js) vẫn đạt 212/212.

Kiểm độc lập trên XML V16 và V20 với SR và RS. Cả 2.560 ca hợp lệ đều đạt qua sáu vòng quét, bao phủ 16 vị trí bit trên Word và Int, năm mẫu giá trị gốc và bốn cặp tín hiệu đầu vào ban đầu. CE bác thêm 224 ca dùng cả biến Real, LReal, DInt, String hoặc Byte làm bit nhớ.

Linux, Node 24.22.3. Đạt 109 nhóm ngoại tuyến, bỏ qua một nhóm cần TiaBridge.exe, không lỗi. LAD đạt 6/6, rà soát độc lập đạt 45/45, phát hiện 15/15 đột biến trên năm đối chứng. Đã đo phản hồi MCP với 2b4ab6c và cửa sổ quét với 25247c5. Cả hai ví dụ inspection và typed-inspection đều đạt. Chưa thử trên Siemens.

## R46 · CD · Chân R1 của SR và S1 của RS

[Bộ thử](tests/latch_secondary.js) tạo XML V16 và V20. CC nhận sai 156 ca gồm 120 ca Real, 16 ca thiếu giá trị Bool hoặc Word gốc, 12 hằng sai, bốn hằng dùng làm bộ nhớ sườn và bốn đầu vào Real của PCONTACT. CD bác đủ 156 ca, giữ đúng 56 đối chứng. Đối chứng gồm cả hai trạng thái chân chính, ưu tiên chân phụ, giữ bit qua vòng quét, biểu thức logic, so sánh, bắt sườn, hằng hợp lệ và chế độ không nghiêm ngặt. Tổng 212 ca. Hai bộ thử [G trực tiếp](tests/selection_gate.js) và [biểu thức cấp cho G](tests/selection_contacts.js) vẫn đạt.

Kiểm độc lập trên XML V16 và V20 với hai trạng thái bit nhớ ban đầu, hai trạng thái chân chính, bật hoặc tắt strictSymbols, bốn dạng đầu vào phụ, Bool và bốn kiểu số. Bác 1.536 ca sai, giữ đúng 2.048 đối chứng.

Linux, Node 24.22.3. Đạt 108 nhóm ngoại tuyến, bỏ qua một nhóm cần TiaBridge.exe, không lỗi. Benchmark LAD đạt 6/6. Đã đối chiếu cửa sổ scan với 25247c5 và đo phản hồi MCP với 2b4ab6c. Kiểm độc lập đạt 45/45. Cập nhật tên tham số trong phép thử đột biến mất lịch sử sườn. Năm nhóm gốc đều đạt, phát hiện 15/15 thay đổi. Chưa thử trên Siemens.

## R45 · CC · Biểu thức cấp cho G của SEL

[Bộ thử](tests/selection_contacts.js) tạo XML V16 và V20. CB nhận sai 82 ca, gồm 50 tiếp điểm Real, 12 tiếp điểm thiếu dữ liệu Bool hoặc thiếu giá trị gốc của bit X, 12 ca sai kiểu ở tiếp điểm sườn hoặc bộ nhớ sườn và tám ca dùng hằng làm bộ nhớ. Ví dụ với `RTRIG(FALSE)`, lệnh không thể lưu trạng thái bật, nên ở vòng quét thứ hai vẫn chọn IN1. CC bác đủ 82 ca và giữ đúng 54 đối chứng. Tổng 136 ca. Hai bộ thử [G trực tiếp](tests/selection_gate.js) và [dữ liệu được chọn](tests/selection_input.js) vẫn đạt 72/72 và 816/816.

Kiểm độc lập với NO, NC và hai biểu thức lồng nhau, năm kiểu Real, LReal, Int, DInt và Bool, thay đổi strictSymbols và EN trên XML V16 và V20. Bác 192 tiếp điểm sai kiểu khi bật cả hai, giữ đúng 704 đối chứng.

Linux, Node 24.22.3. Đạt 107 nhóm ngoại tuyến, bỏ qua một nhóm cần TiaBridge.exe, không lỗi. Benchmark LAD đạt 6/6. Đã đối chiếu cửa sổ scan với 25247c5 và đo phản hồi MCP với 2b4ab6c. Kiểm độc lập đạt 45/45. Cập nhật vị trí đột biến mất lịch sử sườn theo hàm đọc bộ nhớ mới. Năm nhóm gốc đều đạt và phát hiện 15/15 thay đổi. Chưa thử trên Siemens.

## R44 · CB · Kiểm chân G của SEL

[Bộ thử](tests/selection_gate.js) tạo XML V16 và V20. CA nhận sai 40 ca gồm 30 biến sai kiểu, sáu hằng sai, hai biến Bool chưa khởi tạo và hai bit lấy từ Word chưa khởi tạo. CB bác đủ 40 ca, giữ đúng 32 đối chứng. Đối chứng gồm đổi G giữa các vòng quét, EN tắt, hằng hợp lệ, bit X, biểu thức logic, phép so sánh và chế độ tắt strictSymbols. Tổng 72 ca. [Kiểm đầu vào được chọn](tests/selection_input.js) vẫn đạt 816/816.

Linux, Node 24.22.3. Đạt 106 nhóm ngoại tuyến, bỏ qua một nhóm cần TiaBridge.exe, không lỗi. Benchmark LAD đạt 6/6. So với 25247c5, kiểm cửa sổ scan định vị 14/14 lỗi và không báo sai 14 đối chứng. Hai bộ inspection và typed-inspection đều đạt 3/3. Kiểm độc lập đạt 45/45. Thử đột biến đạt năm nhóm gốc và phát hiện 15/15 thay đổi. Đã đo phản hồi MCP với mốc 2b4ab6c theo benchmarks/validation. Chưa thử trên Siemens.

## R43 · CA · Chọn dữ liệu nguyên với SEL

[Bộ thử](tests/selection_input.js) tạo XML V16 và V20 với 12 kiểu nguyên và ba cách viết tên kiểu. BZ nhận sai 576 ca khi SEL chọn số có phần thập phân khác 0, số ngoài miền hoặc hằng Bool. CA bác đủ 576 ca và giữ đúng 240 đối chứng. Đối chứng gồm hai biên, đổi G, chân không được chọn có dữ liệu sai, EN tắt, chuỗi, Bool và số thực. Tổng 816 ca.

Kiểm độc lập dùng 25 cặp giá trị mỗi kiểu, cách viết và phiên bản XML. Mỗi chân lần lượt nhận giá trị nhỏ nhất, giá trị kế tiếp, 1 và hai giá trị lớn nhất trong miền mô phỏng. Đạt 1.800 ca hợp lệ qua nhiều vòng quét, kể cả khi EN tắt hoặc khi chân không được chọn có dữ liệu sai. Sau các bước hợp lệ, đổi giá trị được chọn thành 0,5 ở từng trạng thái G. BZ nhận sai cả 3.600 ca này, CA bác đủ 3.600 ca.

Linux, Node 24.22.3. Đạt 105 nhóm ngoại tuyến, bỏ qua một nhóm cần TiaBridge.exe, không lỗi. Benchmark LAD đạt 6/6. So với 25247c5, kiểm cửa sổ scan định vị 14/14 lỗi và không báo sai 14 đối chứng. Hai bộ inspection và typed-inspection đều đạt 3/3. Kiểm độc lập đạt 45/45. Thử đột biến đạt năm nhóm gốc và phát hiện 15/15 thay đổi. Đã đo phản hồi MCP với mốc 2b4ab6c theo benchmarks/validation. Chưa thử với Siemens.

## R42 · BZ · So sánh và kiểm khoảng

[Bộ thử](tests/comparison_input.js) tạo XML V16 và V20 với sáu phép so sánh và hai phép kiểm khoảng. BY nhận sai 3.024 ca trên 12 kiểu nguyên với ba cách viết tên kiểu. Ví dụ với SrcType Int, giá trị 1,5 vẫn lớn hơn 1 và thuộc khoảng từ 1 tới 2. BZ chặn đủ các đầu vào sai và giữ đúng 828 đối chứng, gồm điểm biên, nhánh có dòng logic đầu vào false, chuỗi và số thực. Tổng 3.852 ca.

Kiểm độc lập 5.250 ca dùng BigInt để tính kết quả mong đợi cho cả tám phép toán. Dùng bảy kiểu nguyên, ba cách viết tên kiểu, V16 và V20 cùng 125 tổ hợp giá trị và hai cận, kể cả cận đảo. Mỗi ca cho dòng logic vào true ở vòng quét đầu rồi false ở vòng sau với giá trị có phần lẻ. Đạt 5.250/5.250.

Linux, Node 24.22.3. Đạt 104 nhóm ngoại tuyến, bỏ qua một nhóm cần TiaBridge.exe, không lỗi. Benchmark LAD đạt 6/6. So với 25247c5, kiểm cửa sổ scan định vị 14/14 lỗi và không báo sai 14 đối chứng. Hai bộ inspection và typed-inspection đều đạt 3/3. Kiểm độc lập đạt 45/45. Thử đột biến đạt năm nhóm gốc và phát hiện 15/15 thay đổi. Đã đo phản hồi MCP với mốc 2b4ab6c theo benchmarks/validation. Chưa thử với Siemens.

## R41 · BY · Kiểu nguồn và căn bậc hai nguyên

[Bộ thử](tests/unary_input.js) dùng XML V16 và V20. Với X kiểu Real bằng 2,25, BX cho SQRT bằng 1 khi SrcType là Int và 1,5 khi là INT hoặc int. BY từ chối cả ba. Trên chín phép toán, 12 kiểu nguyên và ba cách viết tên kiểu, BY từ chối đúng 2.592 đầu vào sai và 30 kết quả 64 bit không an toàn, giữ đủ 792 đối chứng. Tổng 3.414 ca. Với n bằng 80.000.000, ba bước n² − 1, n², n² + 1 cho căn nguyên lần lượt là n − 1, n và n.

Đối chiếu ngoài bộ thử bằng bất đẳng thức BigInt `q² ≤ x < (q + 1)²`. Chọn 40 căn từ khoảng 67 tới 95 triệu và bảy đầu vào quanh mỗi bình phương, lệch từ −3 tới +3. Kiểm ba kiểu nguyên 64 bit, ba cách viết tên kiểu, V16 và V20, mỗi ca hai vòng quét bật rồi tắt EN. Bản BY trước khi hiệu chỉnh căn sai 684 trong 5.040 ca. Sau hiệu chỉnh đạt đủ 5.040 ca.

Linux, Node 24.22.3. Đạt 103 nhóm ngoại tuyến, bỏ qua một nhóm cần TiaBridge.exe, không lỗi. Benchmark LAD đạt 6/6. So với 25247c5, kiểm cửa sổ scan định vị đúng 14/14 lỗi và không báo sai 14 đối chứng. Hai bộ inspection và typed-inspection đều đạt 3/3. Kiểm độc lập đạt 45/45. Thử đột biến đạt năm nhóm gốc và phát hiện 15/15 thay đổi. Đã đo phản hồi MCP với mốc 2b4ab6c theo benchmarks/validation. Chưa thử với Siemens.

## R40 · BX · Kiểm nguồn trước khi làm tròn

Kiểm bổ sung ngoài bộ hồi quy đạt 2.064 ca. Với từng phép làm tròn, chạy 129 giá trị từ −16 đến 16 bước 0,25 trên XML V16 và V20, nguồn Real và LReal, đích DInt. Mỗi ca bật EN ở vòng quét đầu rồi tắt EN và đổi đầu vào thành 42 ở vòng sau để kiểm tra đầu ra giữ nguyên.

[Kiểm nguồn chuyển đổi](tests/conversion_input.js) dùng XML V16 và V20, 12 kiểu nguyên và ba cách viết tên kiểu nguồn. BW nhận sai 1.152 ca ở bốn phép làm tròn. Chẳng hạn với X kiểu Real bằng 1,5 và SrcType Int, TRUNC và FLOOR trả 1, ROUND và CEIL trả 2. BX chặn đủ các ca sai và giữ đúng 624 đối chứng mới, gồm hai biên miền, EN tắt và nguồn Real hoặc LReal với số âm và số cách đều. Tổng cộng bộ kiểm nguồn từ chối đúng 2.088 ca và giữ đủ 1.104 đối chứng. [Kiểm kiểu đích](tests/conversion_spelling.js) đạt 960/960 và [kiểm cận](tests/scale_bounds.js) đạt 600/600.

Linux, Node 24.22.3. Đạt 102 nhóm ngoại tuyến, bỏ qua một nhóm cần TiaBridge.exe, không lỗi. Benchmark LAD đạt 6/6. So với 25247c5, kiểm cửa sổ scan định vị đúng 14/14 lỗi và không báo sai 14 đối chứng. Hai bộ inspection và typed-inspection đều đạt 3/3. Kiểm độc lập đạt 45/45. Thử đột biến đạt năm nhóm gốc và phát hiện 15/15 thay đổi. Đo phản hồi MCP với mốc 2b4ab6c theo hướng dẫn trong benchmarks/validation. Chưa thử với Siemens.

## R39 · BW · Kiểu nguồn của SCALE_X

[Kiểm nguồn chuyển đổi](tests/conversion_input.js) dùng XML V16 và V20, 12 kiểu nguyên và ba cách viết tên kiểu nguồn. Trên BV, `SCALE_X(0, #X, 4, #Q, Int, Int)` với X kiểu Real bằng 0,5 vẫn trả 2. BV nhận sai 360 ca. BW chặn đủ 360 ca, kể cả khi hai cận bằng nhau. Mô phỏng giữ đúng 240 đối chứng SCALE_X, gồm nguồn Real hoặc LReal, biên miền và scan tắt EN. Tính cả CONV và NORM_X, BW từ chối đúng 936 ca và giữ đủ 480 đối chứng. Bộ [kiểm cận](tests/scale_bounds.js) đạt 600/600.

Linux, Node 24.22.3. Đạt 102 nhóm ngoại tuyến, bỏ qua một nhóm cần TiaBridge.exe, không lỗi. Benchmark LAD đạt 6/6. So với 25247c5, kiểm cửa sổ scan định vị đúng 14/14 lỗi và không báo sai 14 đối chứng. Hai bộ inspection và typed-inspection đều đạt 3/3. Kiểm độc lập đạt 45/45. Thử đột biến đạt năm nhóm gốc và phát hiện 15/15 thay đổi. Chưa thử với Siemens.

## R38 · BV · Hai cận nguyên của SCALE_X

[Ca tổng hợp](tests/scale_bounds.js) dùng XML V16 và V20, ba cách viết tên kiểu đích và 12 kiểu nguyên. BU báo đạt nhầm 432 ca, gồm MAX bằng 32768 với đích Int và VALUE bằng 0. Với hai cận LInt là −9007199254740991 và 2, BU trả 1 ở đầu trên và −4503599627370495 ở điểm giữa thay vì 2 và −4503599627370494. BV chặn cả 432 ca sai và đạt đủ 168 đối chứng, gồm 12 ca LInt trước đó bị lệch một đơn vị.

Linux, Node 24.22.3. Đạt 102 nhóm ngoại tuyến, bỏ qua một nhóm cần TiaBridge.exe, không lỗi. Benchmark LAD đạt 6/6. So với 25247c5, kiểm cửa sổ scan định vị đúng 14/14 lỗi và không báo sai 14 đối chứng. Hai suite inspection và typed-inspection đều đạt 3/3. Kiểm độc lập đạt 45/45. Thử đột biến đạt năm nhóm gốc và phát hiện 15/15 thay đổi. Chưa thử với Siemens.

## R37 · BU · Nguồn nguyên của CONV và NORM_X

[Ca tổng hợp](tests/conversion_input.js) dùng XML V16 và V20, 12 kiểu nguyên và ba cách viết tên kiểu nguồn. Với SrcType Int và biến Real bằng 1,5, BT cho phép CONV sang Real và NORM_X từ 0 đến 3 trả 0,5. BT báo đạt nhầm 576 ca đầu vào sai. BU từ chối đúng cả 576 ca và giữ đủ 240 đối chứng hợp lệ, gồm biên miền, EN tắt, hai cận bằng nhau và nguồn Real hoặc LReal.

Linux, Node 24.22.3. Đạt 101 nhóm ngoại tuyến, bỏ qua một nhóm cần TiaBridge.exe, không lỗi. Benchmark LAD đạt 6/6. So với 25247c5, kiểm cửa sổ scan định vị đúng 14/14 lỗi và không báo sai 14 đối chứng. Hai suite inspection và typed-inspection đều đạt 3/3. Kiểm độc lập đạt 45/45. Thử đột biến đạt năm nhóm gốc và phát hiện 15/15 thay đổi. Chưa thử với Siemens.

## R36 · BT · Kiểu đích của nhóm chuyển đổi

[Ca tổng hợp](tests/conversion_spelling.js) dùng XML V16 và V20, sáu phép tính và ba cách viết tên kiểu đích. Với DestType INT, BS ghi 0,6 thay vì 1 cho CONV và SCALE_X từ 0 đến 1. Trên 960 ca, BS sai 108 ca làm tròn, 216 ca giữ giá trị trước tràn và không từ chối 180 ca kết quả nguyên 64 bit vượt miền. BT đạt đủ 432 ca làm tròn, 324 ca giữ giá trị, 180 ca từ chối và 24 đối chứng Real hoặc LReal.

Linux, Node 24.22.3. Đạt 100 nhóm ngoại tuyến, bỏ qua một nhóm cần TiaBridge.exe, không lỗi. Benchmark LAD đạt 6/6. So với 25247c5, kiểm cửa sổ scan định vị đúng 14/14 lỗi và không báo sai 14 đối chứng. Hai suite inspection và typed-inspection đều đạt 3/3. Kiểm độc lập đạt 45/45. Thử đột biến đạt năm nhóm gốc và phát hiện 15/15 thay đổi. Chưa thử trên Siemens.

## R35 · BS · Kiểu XML của phép logic và dịch bit

[Ca tổng hợp](tests/bit_spelling.js) dùng XML V16 và V20, 12 kiểu nguyên, năm phép tính, hai cách viết hoa và thường. BR từ chối 240/240 ca hợp lệ vì không nhận ra kiểu. BS nhận đúng cả 240 ca, kể cả bit 31 không dấu, bit 40 và phép dịch phải số âm. Kiểm thêm 480 ca với đầu vào có phần lẻ hoặc vượt miền ở scan thứ hai, cả 480 đều bị từ chối đúng vì sai dữ liệu đầu vào.

Linux, Node 24.22.3. Đạt 99 nhóm ngoại tuyến, bỏ qua một nhóm cần TiaBridge.exe, không lỗi. Benchmark LAD đạt 6/6. So với 25247c5, kiểm cửa sổ scan định vị đúng 14/14 lỗi và không báo sai 14 đối chứng. Hai suite inspection và typed-inspection đều đạt 3/3. Kiểm độc lập đạt 45/45. Thử đột biến đạt năm nhóm gốc và phát hiện 15/15 thay đổi. Chưa thử trên Siemens.

## R34 · BR · Tên kiểu XML và bình phương

[Ca tổng hợp](tests/arithmetic_spelling.js) dùng XML V16 và V20. BQ báo đạt nhầm 150 ca cần từ chối và sai 20 trong 46 đối chứng. Ví dụ, khi ghi INT thay cho Int, ADD(1, X) nhận X bằng 1,5 và DIV(7, 2) cho 3,5. SQR kiểu Int cắt bình phương của 1,5 còn 2. BR từ chối đủ 150 ca, gồm cả bình phương 64 bit vượt miền an toàn, và giữ đúng 46 đối chứng.

Linux, Node 24.22.3. Đạt 98 nhóm ngoại tuyến, bỏ qua một nhóm cần TiaBridge.exe, không lỗi. Benchmark LAD đạt 6/6. So với 25247c5, kiểm cửa sổ scan định vị đúng 14/14 lỗi, không báo sai 14 đối chứng và đạt 10/10 phép dò. Hai suite inspection và typed-inspection đều đạt 3/3. Kiểm độc lập đạt 45/45. Thử đột biến đạt năm nhóm gốc và phát hiện 15/15 thay đổi. Chưa thử với Siemens.

## R33 · BQ · Trị tuyệt đối và giới hạn

[Ca tổng hợp](tests/abs_limit_input.js) dùng XML V16 và V20, 12 kiểu nguyên. BP báo đạt nhầm 204 trong 222 ca sai. Ví dụ, ABS kiểu Int cho 1 khi X bằng 1,5 và LIMIT(0, X, 3) nhận cả X vượt miền Int vì kết quả sau giới hạn là 3. BQ báo lỗi đầu vào ở đủ 222 ca. Cả 104 đối chứng hợp lệ đều đạt, gồm kiểm EN tắt, hai cận bằng nhau hoặc đảo thứ tự, Real và LReal.

Linux, Node 24.22.3. Đạt 97 nhóm ngoại tuyến, bỏ qua một nhóm cần TiaBridge.exe, không lỗi. Benchmark LAD đạt 6/6. So với 25247c5, kiểm cửa sổ scan định vị đúng 14/14 lỗi, không báo sai 14 đối chứng và đạt 10/10 phép dò. Hai suite inspection và typed-inspection đều đạt 3/3. Kiểm độc lập đạt 45/45. Thử đột biến đạt năm nhóm gốc và phát hiện 15/15 thay đổi. Chưa thử với Siemens.

## R32 · BP · Số học trên dữ liệu nguyên

[Ca tổng hợp](tests/math_input.js) dùng XML V16 và V20, 12 kiểu số nguyên và bảy phép tính. BO báo đạt nhầm 250 trong 288 ca dữ liệu sai. Ví dụ, sau khi X đổi từ 1 sang 1,5, ADD(1, X) kiểu Int vẫn ghi 2. Trong 172 đối chứng hợp lệ, BO sai hai ca chia LWord vì trả 3,5 cho 7 chia 2. BP chặn đủ 288 ca và giữ đúng 172 đối chứng, gồm bốn ca Real và LReal. [Thử riêng 64 bit](tests/wide_math.js) kiểm thêm tràn trung gian và kết quả âm trên LWord.

Linux và Node 24.22.3. Đạt 96 nhóm ngoại tuyến, bỏ qua một nhóm cần TiaBridge.exe, không lỗi. Benchmark LAD đạt 6/6. So với 25247c5, kiểm cửa sổ scan định vị đúng 14/14 lỗi, không báo sai 14 đối chứng và đạt 10/10 phép dò. Hai suite inspection và typed-inspection đều đạt 3/3. Kiểm tra độc lập đạt 45/45. Đã cập nhật vị trí thay cận trên của chỉ số mảng trong [bộ thử đột biến](benchmarks/validation/mutations.js), chạy đạt năm nhóm gốc và phát hiện đủ 15/15 thay đổi. Chưa thử với Siemens.

## R31 · BO · Logic theo bit

[Ca tổng hợp](tests/logic_input.js) dùng XML V16 và V20, 12 kiểu và ba phép W_AND, W_OR, W_XOR. BN báo đạt nhầm 368 trong 482 ca không hợp lệ, ví dụ W_OR(0, TRUE) cho 1. BN còn sai 30 trong 288 đối chứng hợp lệ, gồm W_OR(0, −1) trên SInt. BO chặn đủ 482 ca sai và giữ 288 đối chứng. Đã kiểm ba vị trí toán hạng, giá trị đổi giữa scan, đầu vào không ảnh hưởng kết quả và W_XOR trên LInt cho kết quả −2^53 ngoài miền mô phỏng.

Linux và Node 24.22.3. Đạt 95 nhóm ngoại tuyến, bỏ qua một nhóm cần TiaBridge.exe, không lỗi. Benchmark LAD đạt 6/6. So với 25247c5, kiểm cửa sổ scan định vị đúng 14/14 lỗi, không báo sai 14 đối chứng và đạt 10/10 phép dò. Hai suite inspection và typed-inspection đều đạt 3/3. Chưa thử với Siemens.

## R30 · BN · Miền của IN khi dịch

[Ca tổng hợp](tests/shift_input.js) sử dụng 12 kiểu, XML V16 và V20, cả SHL lẫn SHR với N bằng 0. BM báo đạt nhầm 240 trong 288 ca sai khi so với giá trị đã ép kiểu. Ví dụ SHR(1.5, 0) trên SInt cho 1. BN chặn đủ 288 ca gồm TRUE, T#1ms, 1.5, hai giá trị vượt biên và biến chuyển từ 1 sang 1.5 ở scan thứ hai. Cả 192 đối chứng với hai đầu miền, hằng hệ 16 và biến đổi từ 1 sang 2 đều đạt. Với kiểu 64 bit, hai đầu miền là giới hạn biểu diễn an toàn của mô phỏng.

Linux và Node 24.22.3. Đạt 94 nhóm ngoại tuyến, bỏ qua một nhóm cần TiaBridge.exe, không lỗi. Benchmark LAD đạt 6/6. Đối chiếu với 25247c5, phép kiểm cửa sổ scan định vị đúng cả 14 lỗi và không báo sai 14 đối chứng. Đạt 10/10 phép dò trên mã hiện tại. Chưa kiểm với Siemens.

## R29 · BM · Miền số vị trí dịch

[Kiểm XML tự tạo](tests/shift_count.js) dùng V16 và V20, 12 kiểu đích và hai lệnh SHL, SHR. Trong 240 ca sai, BL báo đạt nhầm 204 ca khi dùng chính kết quả ép kiểu làm kỳ vọng. Ví dụ SHL(4, 1.5) với Int cho 8. BM chặn đủ 240 ca gồm −1, 1.5, TRUE, 65.536 và biến đổi từ 1 sang 1.5 ở scan thứ hai. Cả 144 đối chứng hợp lệ với 0, 65.535 và biến bằng 1 đều đạt.

Node 24.22.3 trên Linux. Ngoại tuyến đạt 93 nhóm, bỏ qua một nhóm thiếu TiaBridge.exe, không lỗi. Benchmark LAD đạt 6/6. So với 25247c5, kiểm theo cửa sổ scan phát hiện đúng vị trí đầu tiên của cả 14 biến thể lỗi và không báo sai 14 bản đúng. Mười phép dò mô hình đạt trên mã hiện tại. Chưa có đối chứng Siemens.

## R26 · BL · Dịch có dấu

[Kiểm XML tự tạo](tests/wide_shift.js) bổ sung 24 ca SInt, Int và DInt cùng chín đối chứng không dấu. BK sai 18 ca, gồm dịch phải số âm và dịch trái vào bit dấu. BL đạt cả 33 ca mới và 31 ca 64 bit đã có.
Ngoại tuyến đạt 92 nhóm, bỏ qua một nhóm cần cầu nối đã biên dịch, không lỗi.

## R24 · BK · Dịch LInt

[Kiểm XML tự tạo](tests/wide_shift.js) bổ sung 15 ca LInt gồm bảy ca số âm. BJ sai 12 ca, trong đó SHR(−7, 1) mất dấu và SHL(1, 32) trả 0. BK đạt 15 ca mới và 16 ca LWord, ULInt trước đó. Mỗi kiểu có một ca phải báo lỗi khi dịch 1 sang trái 53 vị trí.
Ngoại tuyến đạt 92 nhóm, bỏ qua một nhóm cần cầu nối đã biên dịch, không lỗi.

## R23 · BJ · Logic trên LWord và ULInt

[Kiểm XML tự tạo](tests/wide_logic.js) cho W_AND, W_OR và W_XOR với hai hoặc ba đầu vào. BI sai tám ca cần giữ bit 32 hoặc 52. BJ đạt cả 12 ca, gồm bốn đối chứng cho XOR hai giá trị bằng nhau và OR hai giá trị nhỏ.
Ngoại tuyến đạt 92 nhóm, bỏ qua một nhóm cần cầu nối đã biên dịch, không lỗi.

## R22 · BI · Dịch bit 64 vị trí

[Kiểm XML tự tạo](tests/wide_shift.js) cho LWord và ULInt. BH sai mười ca liên quan bit cao và không báo lỗi ở hai ca dịch 1 sang trái 53 vị trí. BI đạt cả 16 ca gồm 14 kết quả số và hai lỗi mong đợi. Có kiểm dịch 0, 32, 52, 53 và 64 vị trí, kể cả mất bit ngoài bề rộng 64.
Ngoại tuyến đạt 91 nhóm, bỏ qua một nhóm cần cầu nối đã biên dịch, không lỗi.

## R21 · BH · Số học 64 bit

[Kiểm XML tự tạo](tests/wide_math.js) trên LInt và ULInt. BG bỏ lọt sáu ca cộng, trừ và nhân vượt miền hỗ trợ. BH chặn cả sáu và hai ca nhân ba thừa số có kết quả trung gian vượt miền rồi nhân 0. Bảy đối chứng kiểm biên trên, thương nguyên, phần dư và phép chia số âm.
Ngoại tuyến đạt 90 nhóm, bỏ qua một nhóm cần cầu nối đã biên dịch, không lỗi.

## R20 · BG · Hằng 64 bit trên mạng LAD

[Kiểm MOVE](tests/wide_literals.js) trên XML tự tạo cho ba kiểu LInt, ULInt và LWord. BF không báo lỗi đọc ở cả chín ca vượt miền an toàn, kể cả 9007199254740993 có thể bị làm tròn xuống 9007199254740992. BG báo lỗi cả chín và giữ sáu đối chứng thập phân và hệ 16 tại biên trên an toàn.
Ngoại tuyến đạt 89 nhóm, bỏ qua một nhóm cần cầu nối đã biên dịch, không lỗi.

## R19 · BF · Số nguyên 64 bit

BE đọc LINT#9007199254740993 thành 9007199254740992. [Kiểm FB](tests/int_start.js) bằng XML tự tạo cho thấy BE nhận 24 mẫu ngoài phạm vi hỗ trợ của mô hình. BF chặn cả 24 trên LInt, ULInt và LWord, gồm hằng thập phân và hệ 16 vượt miền an toàn. Mười đối chứng đạt, gồm hai biên mỗi kiểu và dạng LW rút gọn.
Ngoại tuyến đạt 88 nhóm, bỏ qua một nhóm cần cầu nối đã biên dịch, không lỗi.

## R18 · BE · Byte, Word và DWord

[Kiểm FB](tests/int_start.js) bằng XML tự tạo. BD nhận 18 ca sai trên ba kiểu mới. BE chặn 18 ca đó và sáu ca bổ sung tràn hệ 16 hoặc sai tiền tố rút gọn. Giữ 12 đối chứng gồm hai biên, hằng hệ 16 và dạng rút gọn tại biên trên. Sáu kiểu số nguyên BD vẫn qua kiểm thử.
Ngoại tuyến đạt 88 nhóm, bỏ qua một nhóm cần cầu nối đã biên dịch, không lỗi.

## R17 · BD · Số nguyên

[Kiểm FB](tests/int_start.js) với XML tự tạo. BC nhận cả 36 ca sai gồm hai phía vượt miền, sai tiền tố, số lẻ, TRUE và chuỗi rỗng trên sáu kiểu. BD chặn 36 ca khi nạp và giữ 18 đối chứng gồm hai biên và hằng hệ 16 có tiền tố.
Ngoại tuyến đạt 88 nhóm, bỏ qua một nhóm cần cầu nối đã biên dịch, không lỗi.

## R16 · BC · Giá trị đầu của biến Bool

[Kiểm FB và GlobalDB](tests/bool_start.js) trên XML tự tạo V16 và V20 cho thấy BB đọc sai cả bốn ca BOOL#TRUE và nhận 32 mẫu sai hoặc trùng. BC đạt 32 đối chứng và chặn 32 mẫu sai. [Kiểm UDT](tests/udt_start.js) bật và tắt trace. BB nhận 16 khai báo trùng, kể cả trường hợp hai giá trị trái nhau. BC chặn cả 16, giữ tám đối chứng có giá trị mặc định và ghi đè hợp lệ, gồm false và 0.

Linux Node 24.22.3, 87 nhóm đạt, không lỗi, bỏ qua một nhóm codec PLCSIM vì thiếu bridge biên dịch. Chưa kiểm trên thiết bị.

## R15 · BB · Giá trị ban đầu của DB

[Hai mẫu XML tự tạo](tests/db_array_start.js) đặt phần tử đầu bằng TRUE, một mẫu dùng danh sách và một mẫu lồng StartValue trong Subelement. BA bỏ qua cả hai và cho phép kỳ vọng FALSE đạt sai 16 lần. BB chặn đủ 16 ca khi bật strictSymbols. 32 đối chứng đạt gồm đọc biến khác cùng DB và gán init từng phần tử trên mảng không có StartValue.

[Kiểm watch](tests/db_watch.js) trên BA và BB dùng V16 và V20 tự tạo, bật và tắt trace, có và không có danh sách watch. Tám lượt chạy qua 32 chu kỳ giữ số 0 làm chỉ số, giữ giá trị 19 đến khi ghi đè, rồi giữ giá trị mới. Tám ca bỏ khởi tạo chỉ số đều bị chặn. Linux Node 24, 85 nhóm đạt, không lỗi, một nhóm codec PLCSIM bỏ qua vì thiếu bridge biên dịch. Chưa thử thiết bị thật.

## R14 · BA · Tránh đọc nhầm phần tử 0

Trên AZ, đặt A[0] bằng true nhưng không gán Packed. Mạng `NO(#A[#Packed.%B1]) => COIL(#Q)` trong XML tự tạo cho Q bằng true, báo đạt sai do ép giá trị thiếu về 0. BA trả lỗi chỉ số chưa khởi tạo và cho phép đọc lại DSL với hậu tố B1. [Kiểm lát cắt](tests/index_slice.js) thử biến cục bộ, mảng lồng và DB, với đầu vào 255, 256, 512 hoặc thiếu giá trị. Kiểm cả trường hợp chỉ số Bool.

[Kiểm CALL](tests/call_db_index.js) dùng hai định dạng XML tự tạo V16 và V20, bật và tắt trace, thay đổi hoa thường tên DB. Cả AZ và BA đạt bốn đối chứng, chặn 12 ca lỗi ở chu kỳ thứ tư do trùng đích hoặc vượt cận trong hay ngoài. Toàn bộ 83 nhóm đạt, không lỗi, bỏ qua codec PLCSIM cần bridge biên dịch. Chưa có đối chứng Siemens.

## R13 · AZ · Chỉ số mảng và ghi trả CALL

[Kiểm XML](tests/index_roundtrip.js) tái hiện AY chỉ đọc với 16#A. AZ sinh lại sáu cách viết của 10 trên V16 và V20 tự tạo, kiểm đầu ra bật và tắt ở cả hai chế độ strictSymbols. Giữ chế độ chỉ đọc cho các bản UInt có thể đổi kiểu. Bản sửa đầu giới hạn DInt làm hỏng đối chứng UDInt. Sau sửa, [40 đối chứng đạt và 44 ca ngoài miền bị chặn](tests/index_range.js).

[Bài đo](benchmarks/scan/indexed.js) với 2.000 chu kỳ, strictSymbols bật, trace tắt, trung vị năm lượt sau hai lượt làm nóng. Chạy cùng tệp với đường dẫn gốc bản AY, sau đó chạy ngay trên AZ. Linux Node 24.22.3.

| Đầu ra | Chỉ số | AY (ms) | AZ (ms) |
|---|---|---:|---:|
| 2 | Cố định | 31,62 | 18,80 |
| 2 | Động | 28,57 | 23,89 |
| 8 | Cố định | 102,57 | 59,30 |
| 8 | Động | 94,24 | 53,38 |

Thời gian phụ thuộc tải máy, chưa đo trên PLC. Tổng 81 nhóm đạt, 0 lỗi, bỏ qua codec PLCSIM cần bridge biên dịch.

## R12 · AY · Chi phí CALL và miền kiểu chỉ số

[Bài đo](benchmarks/scan/call.js) chạy runProject với một FC sao chép các đầu vào Bool, đổi mẫu sau 1.000 chu kỳ và kiểm tất cả đầu ra sau mỗi nửa. Tổng 2.000 chu kỳ, strictSymbols bật, trace tắt. Linux Node 24.22.3, trung vị năm lượt sau hai lượt làm nóng. Chạy cùng tệp với tham số là thư mục chứa server trích từ AX, sau đó chạy không tham số cho AY.

| Cặp vào và ra | AX (ms) | AY (ms) |
|---|---:|---:|
| 1 | 7,15 | 6,34 |
| 8 | 36,77 | 14,56 |
| 32 | 249,24 | 32,92 |

Thời gian phụ thuộc tải máy. Bài đo không dự báo chu kỳ PLC. [Kiểm đích động](tests/call_indexed.js) đảo hai địa chỉ sau chu kỳ đầu và bắt lỗi chồng ở chu kỳ ba. [Kiểm hằng](tests/index_range.js) giữ 40 đối chứng, chặn 44 ca sai từng qua AX kể cả khi MOVE tắt. Không loại nhầm UDInt 4294967295. Tổng 80 nhóm đạt, 0 lỗi, bỏ qua codec PLCSIM cần bridge biên dịch.

## R11 · AX · Kiểm chỉ số trước khi chạy

Ở AW, khi MOVE không được cấp điện, 2#102 vẫn qua kiểm tĩnh vì parseInt chỉ đọc tiền tố hợp lệ. [Kiểm hằng XML](tests/index_literals.js) ở AX bật và tắt MOVE. Mỗi chế độ chặn chín chuỗi sai, ba kiểu sai và một giá trị ngoài cận. Sáu đối chứng mỗi chế độ đạt, gồm 1_0 và 2#10_10 cùng trỏ đến phần tử 10 khi bật.

[Kiểm mảng có dấu](tests/slice_array.js) đối chiếu từng byte và toàn phần tử bằng Buffer, gồm SInt, Int, DInt, hai định dạng XML tự tạo, bật và tắt trace. Trên cả AW và AX, 72 chu kỳ đúng và phát hiện 24 kỳ vọng sai. Không phát hiện lỗi đổi chỉ số trong phạm vi đó.

Linux Node 24, 79 nhóm đạt, 0 lỗi, bỏ qua codec PLCSIM cần bridge biên dịch. Chưa có đối chứng Siemens.

## R10 · AW · Giữ dấu sau khi ghi lát cắt

[Ma trận kiểu số](tests/slice_signed.js) gồm 48 ca có dấu và 48 đối chứng không dấu trên XML V16 và V20 tự tạo. AV sai 40 ca có dấu. Ví dụ xoá bit 7 của SInt đang bằng −1 cho 4294967167 thay vì 127. AW đạt 96/96 khi so với kết quả tính bằng lũy thừa của hai và kiểm cả giá trị cuối. [Kiểm khối lồng](tests/slice_frame.js) ghi 128 vào byte cao của hai biến cùng tên. UInt ở khối gọi phải bằng 32768 và Int trong FC hoặc FB phải bằng −32768. AV cho cả hai bằng 32768. AW đạt cả hai cấu hình.

Linux Node 24, 77 nhóm đạt, 0 lỗi, bỏ qua codec PLCSIM cần bridge biên dịch. Đây là kiểm mô hình ngoại tuyến, chưa xác nhận bằng Siemens.

## R9 · AV · Giới hạn cắt bit

Ở AU, [thử trực tiếp Simulator](tests/slice_width.js) cho thấy 78 lần đọc ngoài 32 bit vẫn trả kết quả, 76 lần ghi thay đổi dữ liệu bên dưới và hai lần ghi D1 bị bỏ qua. JavaScript tính độ dịch theo modulo 32. AV chặn cả 78 lần đọc và 78 lần ghi trước khi sửa dữ liệu. 78 đối chứng trong 32 bit đạt, gồm cả biến cục bộ và toàn cục.

[Kiểm XML](tests/slice_xml.js) trên hai định dạng tự tạo V16 và V20 chặn 18 mạng sai, giữ bốn mạng hợp lệ và từ chối hai yêu cầu tạo TON có lát cắt trên instance. Ví dụ AU biến TON(#Clock.%X0, PT=T#1s) thành TON(#Clock, PT=T#1s) sau khi đọc lại. Đây là giới hạn mô hình ngoại tuyến, chưa có đối chứng Siemens. Toàn bộ 75 nhóm đạt, một nhóm codec PLCSIM bỏ qua do thiếu bridge biên dịch, không lỗi.

## R8 · AU · Thứ tự ghi trả của CALL

Trên AT, 24 cặp XML cùng đích đổi chân thắng khi chỉ đảo thứ tự Parameter. [Thử lại](tests/call_alias.js) với FC/FB, Output và InOut, V16/V20 tự tạo, strictSymbols bật/tắt, cả biến thể khác hoa thường. AU từ chối 96/96 mẫu mơ hồ, giữ 72/72 đối chứng gồm hai biến khác nhau, dùng chung Input với Output và hai lời gọi riêng. Có thể chạy với đối số là thư mục trích AT để thấy kiểm thử thất bại. [Trình tạo](tests/call_generation.js) chặn thêm sáu biến thể Output, InOut và Return.

[Ma trận chỉ số](tests/call_indexed.js) dùng hai đầu ra trái nhau và chín cặp chỉ số từ -1 đến 1. AT báo đạt cả chín khi chỉ nhìn giá trị sau cùng. AU báo lỗi ba cặp trùng, sáu cặp khác đạt, cả khi bật và tắt trace. Nếu một đầu ra đổi I từ 0 sang 1, đầu kia ghi A[0] trong cả hai thứ tự tham số. [Kiểm miền ghi](tests/call_regions.js) đối chiếu 6.561 cặp với tập bit liệt kê độc lập, gồm các lát cắt trong 32 bit và địa chỉ tuyệt đối. Đây là kiểm bộ so miền, chưa chứng minh dữ liệu PLC thực.

Linux Node 24, 73 nhóm đạt, 0 lỗi, bỏ qua một nhóm codec PLCSIM cần bridge biên dịch.

## R7 · AS · Khi Lamp đúng dù khai báo sai

Với Node 24.22.3 trên Linux, [bài đổi hướng](tests/call_direction.js) chạy FC và FB, XML V16 và V20 tự tạo, strictSymbols bật và tắt. Mỗi tổ hợp có hai chân và ba hướng sai cho mỗi chân. Ở AR, cả 48 biến thể vẫn cho Lamp đúng khi Start bật rồi tắt. Chạy lại bằng `node tests/call_direction.js /đường/dẫn/bản-AR` với thư mục server trích từ f7ae5e7. Kiểm thử cố ý báo lỗi trên AR. Ở AS cả 48 dừng trước mô phỏng, đủ 8 đối chứng khác hoa thường đạt.

Lần sửa đầu còn nhận Ret_Val kiểu Void. Dùng chung danh sách tham số với trình tạo đã loại trường hợp đó. Kiểm thêm Return kiểu Bool, chân dự phòng chưa nối có và không có trong giao diện, tên trùng khác hoa thường. [Bài Instance](tests/call_instance.js) chặn 5 biến thể, kể cả đảo thứ tự và lặp cùng tên, giữ mạng bên cạnh đọc được. Bản gốc inspection chạy đủ sáu chu kỳ.

Ở AT, [bài InOut](tests/call_inout.js) đảo một bit hai lần trong cùng chu kỳ. Chỉ kiểm giá trị cuối có thể bỏ sót cả hai lần gọi. Vì vậy mạng giữa chép giá trị sau lần đảo đầu sang Between. Với cả hai giá trị ban đầu ở bốn cấu hình FC/FB và V16/V20, Between đảo và Value trở về giá trị ban đầu. Cả 12 biến thể chỉ đổi hướng ở lần gọi thứ hai đều báo đúng mạng 3.

Toàn bộ ngoại tuyến 70 đạt, 1 bỏ qua (codec PLCSIM cần bridge biên dịch), 0 lỗi. Các biến thể dùng chung mô hình, chưa có đối chứng Siemens.

## R6 · AR · TON 200 ms với sáu chu kỳ quét

[Trình tạo](examples/timer/explore.js) dùng lại khối start-delay và biến thể mất Cancel. Có 84 kịch bản, gồm sáu độ dài chu kỳ nhân 14 lựa chọn xung. Mỗi kịch bản chạy 14 chu kỳ cho hai mạch và hai kiểu XML tự tạo V16, V20. Tổng 4.704 chu kỳ mô hình. Đối chiếu ET và Ready với công thức theo số lượt từ lần khởi động gần nhất, dừng tạo tệp nếu lệch. [Kiểm lại](tests/ton_explore.js) bằng độ dài dãy đầu vào bật, kể cả 30, 80 và 125 ms khi PT không chia hết cho chu kỳ.

Chromium ngoại tuyến chạy qua đủ 84 cấu hình bằng nút kiểm cả 14. 78 cấu hình có Cancel cho ít nhất một khác biệt, sáu đối chứng không xung cho cùng Ready ở cả hai mạch. Với xung ở lượt 3, thời gian quét 50 ms, chỉ lượt 5–7 phân biệt được hai mạch. Đầu lượt 5 là 200 ms, cuối lượt là 250 ms. Chữ 200% làm trang rộng 431 px trên màn hình 320 px ở lần thử đầu. Sau sửa, trang vừa 320 px ở cả hai cỡ chữ.

Đây là đối chiếu nội bộ. Hai kiểu XML đi qua cùng một trình chạy. Chưa đo lịch quét biến thiên hoặc xác nhận thời gian trên PLC.

## R6 · CALL · AN → AO → AP · 29/12/2026

Linux, Node 24.22.3, XML tự tạo. [Ca đọc](tests/call_pins.js) dùng cùng Start bật rồi tắt, kiểm Lamp cả hai chu kỳ trên FC và FB, mỗi loại ở V16 và V20. Có thể chạy `node tests/call_pins.js /đường/dẫn/bản-AN` với bản trích Git 84ecf9f để thấy kiểm thử thất bại như dự kiến.

| Thay đổi duy nhất | Số ca | AN | AO và AP |
|---|---:|---|---|
| Thêm Readyy vào lần lượt ba dây |12|12 đạt sai|12 chặn|
| Thêm Parameter EN hoặc eNo |8|8 đạt sai|8 chặn|
| Thêm Parameter sEnSe trùng Sense |4|4 không đạt, thiếu chẩn đoán tại bộ đọc|4 chặn|
| Sai tên Section hoặc thêm CallInfo thứ hai |8|8 đạt sai|8 chặn|
| Bỏ tên Parameter |4|4 lỗi đọc toLowerCase|4 chặn có chẩn đoán|
| Gốc, đổi hoa thường, ENO để hở rõ ràng |12|12 đạt|12 đạt|

Tổng 28/36 mạng có vấn đề vẫn đạt trên AN. AO chặn cả 36, kiểm mạng không thể sửa và project dừng trước mô phỏng. [Chiều sinh](tests/call_generation.js) trên AO chấp nhận 16 ca xung đột. AP từ chối 4 DSL trùng đối số và 12 ca catalog hoặc instance FC ở hai profile. Hai lệnh khác nhau có thể dùng lại cùng tên chân.

AP chạy `npm run test:offline` đạt 66 nhóm, bỏ qua một codec PLCSIM vì thiếu bridge, không lỗi. `node benchmarks/lad/run.js reference` đạt 6/6. `node server/test-project.js examples/inspection/suite.json --format json` đạt, hai mạng CALL trong FB_Inspection vẫn cho phép sửa. Đây là bằng chứng về mô hình nội bộ, chưa xác nhận khả năng nhập Siemens hoặc hành vi thiết bị.

## R5 · AN · Bài đếm CTU

[Trình tạo](examples/counter/practice.js) liệt kê 64 chuỗi Tick sáu bit. Giữ 42 chuỗi có ít nhất hai cụm mức 1, thêm một chu kỳ Clear ở mỗi đầu với Tick bằng 0. Dùng cùng XML FB_Batch của bài sáu chu kỳ, chu kỳ 50 ms, ngưỡng 2. Đối chiếu Value, Batch.Q và Done cuối mỗi chu kỳ trước khi ghi HTML. 336 chu kỳ, 1.008 phép so trong mô hình nội bộ. [Kiểm thử](tests/counter_practice.js) đếm số cặp 01 trên từng tiền tố để kiểm lại bảng. Không thử cạnh lên trùng reset, tràn bộ đếm hoặc xác nhận trên Siemens.

Chromium ngoại tuyến 320 px, nạp nội dung HTML bằng Playwright. Với cả 42 đề, nhập đủ được 8/8 rồi đổi riêng Done ở lượt cuối thành 1 được 7/8 và một dòng giải thích. Kiểm khi chưa chọn thì tiêu điểm về Value đầu tiên. Đây là kiểm hành vi giao diện, chưa đo kết quả học.

## R5 · AK–AL · 28/12/2026 giờ Việt Nam

`node tests/rail_sources.js` nhận tùy chọn đường dẫn tới bản trích Git. Trên AJ cf564ad lệnh in số liệu rồi trả mã lỗi như dự kiến. Thử XML tổng hợp V16 và V20 ở cùng phiên bản Node. Một tiếp điểm điều khiển hai cuộn. Mỗi lần chỉ thêm một đầu nối.

|Mốc|Đối chứng đạt|Chặn nguồn mơ hồ|Chặn chân lạ|
|---|---:|---:|---:|
|AJ|18/18|0/20|0/40|
|AK 17865c6|18/18|20/20|0/40|
|AL c857fb3|18/18|20/20|40/40|

Thêm Powerrail vào đầu hoặc cuối năm dây. AJ cho qua 20/20 khi chỉ thử Start bật. Bổ sung bước tắt bắt 4/20, đúng ở dây có Contact.out. Với 16 ca còn lại bộ đọc bỏ qua nguồn thừa hoặc gộp nguồn trùng. Vòng sau, thêm inx trên từng dây cho Contact, Coil, SCoil và RCoil. AK trả cùng DSL như đối chứng ở 40/40. AL chặn trước khi chạy và không cho sửa. Đối chứng gồm đảo thứ tự đầu dây và thay loại cuộn, không phải 18 chương trình độc lập. Chưa đo tỷ lệ lỗi thực tế.

Kiểm HTML bằng Chromium ngoại tuyến, JavaScript tắt và nạp nội dung qua Playwright ở 320 px. Mở các mục, thấy Coil#23.inx và chiều rộng trang 320 px. Chưa mở trực tiếp trên Windows.

## AH–AI · 28/12/2026 giờ Việt Nam

Linux x64, Node 24.22.3. Chạy `node tests/timer_pins.js` với thư mục trích từ git archive làm đối số để so từng mốc. Khi tái hiện lỗi trên bản cũ, lệnh in số liệu rồi thoát khác 0. Mỗi suite chỉ kiểm #Healthy ở NW2. NW1 có một timer hoặc counter, thay đúng một kết nối trong XML tự tạo V16/V20.

|Bản đọc|Giữ đối chứng|Chặn tên chân sai|Chặn dây thiếu đầu hoặc OpenCon lẫn đích thật|
|---|---:|---:|---:|
|AG fc8ad56|50/50|0/18|0/56|
|AH 84ca325|50/50|18/18|0/56|
|AI 08358ad|50/50|18/18|56/56|

Các đối chứng gồm 14 mạch gốc, 8 đổi chữ hoa thường và 28 đầu ra mở có chủ ý. Từ AI, mỗi mẫu lỗi đều phải bị chặn trước khi chạy, có chẩn đoán ở NW1 và không thể sửa qua DSL. Kiểm `npm run test:offline` từ 61 lên 62 nhóm đạt, một nhóm bỏ qua vì thiếu TiaBridge.exe, 0 lỗi. `node benchmarks/validation/mutations.js` bắt 15/15, `node benchmarks/validation/review.js` đạt 45/45 và bài counter đạt sáu chu kỳ. Không suy ra tỷ lệ lỗi trong thực tế, tính hợp lệ theo lược đồ Siemens hay khả năng chạy trên thiết bị.

## AD–AG · 28/12/2026 giờ Việt Nam

[AF từ git archive](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/commit/580281748f44996bbc3b89acece4671a9dfa4cb3) · Linux x64, Node 24.22.3, không npm install. Kiểm hai README bằng `node server/tia_profile.js --check-readme`. `npm run test:offline` đạt 61, bỏ qua 1, lỗi 0. Thiếu TiaBridge.exe cho nhóm codec PLCSIM. [CI Windows](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/actions/runs/52249880757/job/161578428458) chạy kiểm ngoại tuyến thành công. Chưa biên dịch hoặc mô phỏng với Siemens.

|Đối chứng|Trước|Sau|
|---|---|---|
|[Chân lệnh](tests/pin_coverage.js) · V16/V20, chỉ kiểm đầu ra A còn đúng|AC báo đạt cả 62 mẫu hỏng|Chặn 62/62, giữ 12/12 mẫu đúng|
|[Q của CTU và CTD](tests/counter_q.js) · hai phiên bản, hai cách nối, sáu scan|AE bỏ sót 4 phép gán trực tiếp khi chỉ kiểm CV, chặn 4 mạng nối cuộn|Chạy đủ 8/8, giữ 8/8 đối chứng, bác 26/26 mẫu mơ hồ hoặc sai chân|
|[25 XML công khai](RESEARCH.md) · số network đọc đủ|AE 163/224|AF 168/224. Phần tăng gồm 5 CTU.Q nối Coil.in. Chưa có CTD.Q ngoài mẫu tự tạo.|

Chạy `node tests/pin_coverage.js` và `node tests/counter_q.js`. Thêm thư mục bản trích AC (844c766) cho lệnh đầu hoặc AE (b8cc422) cho lệnh sau để thấy lỗi trên bản cũ. Các mẫu bị sửa có chủ đích, không dùng tỷ lệ này ước lượng tần suất ngoài thực tế.

Đã thử bài dây nối bằng Chromium 156 ngắt mạng ở 320, 390 và 1280 px. Đủ 11 dây, mở và gập lời giải. Trong bài bộ đếm, chu kỳ 3 giữ cao vẫn đếm 1 và chu kỳ 5 Done bật. Chạy riêng `node benchmarks/validation/review.js` đạt 45/45, `node benchmarks/validation/mutations.js` phát hiện 15/15, `node benchmarks/lad/run.js reference` đạt 6/6 và bắt 6/6 đối chứng âm. `node benchmarks/scan/run.js` kiểm theo cửa sổ phát hiện 14/14, báo nhầm 0/14. Không có phép đo thao tác người thật.

## AA–AC · 28/12/2026 giờ Việt Nam

[Mã AB](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/commit/67749a5d2854a0c8ae2d90f740d624730f6a9b9f) từ git archive trên Linux x64 Node 24.22.3. `node server/tia_profile.js --check-readme` và `npm run test:offline` chạy từ bản sạch. 58 đạt, 0 lỗi, 1 bỏ qua do thiếu TiaBridge.exe. [Windows CI offline](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/actions/runs/52244903223/job/161562606571) thành công, không có phần mềm Siemens trong phép thử. Đã đối chiếu 45/45 ca riêng, 15/15 đột biến, 6/6 lời giải và 6/6 đối chứng âm. Kiểm theo cửa sổ thấy 14/14 sai lệch và 0/14 báo nhầm.

|Phép thử có chủ đích|Z ff3b939|AB|
|---|---|---|
|[Xung 1 scan](tests/typed_comparison.js), 6 vị trí × 2 dung sai × 2 profile|Bỏ lọt 24/24|Bỏ lọt 0/24, giữ 8/8 đối chứng số|
|[Khóa suite trùng](tests/suite_keys.js), gồm tên thoát Unicode|Chấp nhận 8/8|Từ chối 8/8, mã CLI 2|
|Đổi nhãn LAD thành FBD trong cả 3 XML của bài Ready|Suite vẫn đạt|Từ chối từ NW1|

Để tái hiện, chạy `node tests/typed_comparison.js` và `node tests/suite_keys.js` từ gốc. Thêm đường dẫn tới bản giải nén Z làm đối số cuối để thấy kiểm thử thất bại trên bản cũ. `node tests/check_xml.js` kiểm các bản tự tạo V16/V20, tệp hỏng lẫn tệp hợp lệ, tên khối trùng, thoát ký tự HTML, không ghi đè và kiểm mã thoát. [Bài tự tạo](examples/inspection/xml-review.js) cho 1 network đọc đủ, 1 thiếu nguồn, 1 ngôn ngữ khác và 1 lệnh chưa hỗ trợ. Đã thử nội dung HTML ở Chromium 156 ngắt mạng trong khung 320/390/1280 px.

[Đối chứng khác nguồn](RESEARCH.md) dùng 16 tệp nhãn V15 hoặc V21, đếm được 202 network ở cả trình đọc XML độc lập và công cụ. Số đếm khớp chưa xác nhận ngữ nghĩa. Chưa đo năng suất người dùng.

## W–Y · 28-12-2026, giờ Việt Nam

[Bản Y đã đo](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/commit/4a2fba8f477aab3b62467c149ef4e777edc14b58) từ git archive trên Linux x64 với Node 24.22.3. `node server/tia_profile.js --check-readme` đạt. `npm run test:offline` cho 55 nhóm đạt, 0 lỗi và 1 bỏ qua, tăng từ 51/0/1 tại V. Thiếu bridge/TiaBridge.exe nên chưa kiểm codec số không dấu và thời gian trong C# đã biên dịch. [CI Windows](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/actions/runs/52205835880/job/161438011714) kiểm tài liệu và bộ offline, không build bridge.

|Đối chứng|Kết quả|
|---|---|
|Mã dạng chuỗi, 9 cặp × 2 profile XML tự tạo|Ở V chấp nhận sai 16/24, bác sai 14/18. Tại Y cả hai về 0.|
|5 bảng trạng thái độc lập × 2 profile × 4 kiểu ca|Xóa phép kiểm có chủ ý, V vẫn đạt 20/20, Y bật requireOutputs ghi cả 20 chưa xác minh. V và Y đều nhận 10/10 đúng và bắt 10/10 sai. Trung vị 7,53 và 9,22 ms cho 40 ca trong lần đo lại, không có lợi thế tốc độ.|
|Rà soát và hồi quy|45/45 rà soát đạt. Bắt 15/15 đột biến trên 5 đối chứng. Phát lại 6/6 lời giải tham chiếu. Kiểm cuối bước thấy 2/14 sai lệch, kiểm dày và kiểm cửa sổ cùng thấy 14/14 với 0/14 báo sai.|
|MCP chỉ đọc, 12 ca lỗi, 6.000 scan, đo ở X và V|Hai trang tóm tắt 10.322 byte, JSON 526.937 byte trên cả hai. Chỉ là kích thước phản hồi. Chưa đo token hay thời gian người dùng.|
|[Tạo bài Ready](START-HERE.md)|HTML sinh từ bản giải nén trùng từng byte với bản đã thử. Ghi lần hai vào cùng đích bị chặn, mã 2, giữ nguyên tệp. Chromium 156 nạp nội dung offline ở 320/390/1280 px, đúng cả ba kết luận. Báo cáo HTML riêng được kiểm cả ở 768 px và xuất PDF thử.|

[Lệnh tái lập và cách chọn bản V](benchmarks/validation/README.md) · [Bài 8 scan](validation/windows/README.md). Chỉ xác nhận Node và XML tổng hợp. Chưa xác minh XML xuất thực, biên dịch TIA, PLCSIM hoặc PLC. Bảng kết quả bên dưới thuộc lượt trước.

## Lịch sử trước W

**V3 đã kiểm tra tại 3acd69b · 51 nhóm đạt, 1 bỏ qua, 0 lỗi.** Linux x64, Node 24.22.3, 28-12-2026 UTC. [Số đo](benchmarks/validation/results.json) · [Lệnh tái lập](benchmarks/validation/README.md) · [Phạm vi chưa kiểm](BACKLOG.md).

|Phép kiểm trên cùng dữ liệu tổng hợp|V2 2b4ab6c|V3 3acd69b|
|---|---:|---:|
|So sánh sai của bộ nhớ sườn /1.024|224|0|
|XML hỏng được chấm đạt /84|84|0|
|Số scan sai /3.003|1.468|0|
|Ca Permit sai kết luận hoặc sai số scan /20|14|0|
|Mẫu mảng và CALL không hợp lệ vẫn đạt /22|22|0|
|Mẫu PT/PV không hợp lệ hoặc ngoài phạm vi vẫn đạt /36|36|0|
|Trường hợp thiếu bằng chứng vẫn qua bước chuẩn bị giả /6|6|0|
|Phép rà soát độc lập đạt /45|15|45|

Các tập có thể trùng, không cộng thành tổng số lỗi. Kỳ vọng dựa trên bảng trạng thái, tham chiếu số nguyên, hợp đồng tập lệnh hỗ trợ và quy tắc bằng chứng. Không ước lượng tỷ lệ lỗi của PLC thực. Chưa có runtime Siemens hay thiết bị thật. Mục K–U bên dưới ghi các phép đo theo giai đoạn.

## Lịch sử V2 · a808020 · 43 đạt, 1 bỏ qua, 0 lỗi

Linux x64, Node 24.22.3, 27-12-2026 UTC. Mỗi hàng là một lần chạy npm run test:offline. Thứ tự là đạt / bỏ qua / lỗi.

|Mốc|Nhóm|Bằng chứng khác|
|---|---|---|
|25247c5|39 / 1 / 0|Kiểm tra profile thành công|
|5d214e0|41 / 1 / 0|API, CLI, timer và counter|
|a00d60a|42 / 1 / 0|Thêm ma trận test V16/V20, cả hai demo inspection 3/3|

[Phương pháp, thời gian chạy, đo trước/sau, đối chứng thủ công và giới hạn](benchmarks/scan/README.md) · [Dữ liệu](benchmarks/scan/results.json). Kiểm tra cũ dày, diff và cửa sổ đều phát hiện 14/14. Kiểm cuối bước 2/14. Không đánh đồng hai profile của cùng logic với hai lỗi độc lập. Thiếu TiaBridge.exe nên bỏ qua codec PLCSIM. Không chạy TIA, PLCSIM, PLC thật, thử người hoặc agent trả phí.

## H · Truy vết sau phản biện

42 đạt / 1 bỏ qua / 0 lỗi. Lặp benchmark với runner trước từ git archive 25247c5, không đổi số lỗi bắt được. Kiểm riêng lastWrite đúng 14/14 lần. Theo thứ tự bảng F, network dự kiến trên từng profile là 1, 1, 2, 1, 2, 2, 1. Test với SET không ghi ở scan sau trả null. FB_Inspection nhận đầu ra FB_Delay tại NW2, không gán nhầm NW1 của FB_Delay. Kiểm CLI text/HTML/JSON/JUnit và MCP stdio. Không chấm khả năng suy luận nguyên nhân. Ví dụ batch-threshold ghi Rotate ở NW2 nhưng giá trị PV sai nằm trong NW1. results.json giữ số đo ban đầu ở F. Chạy lại run.js để xuất thêm lastWriteNW.

## I · Phiên AI chỉ đọc

43 đạt / 1 bỏ qua / 0 lỗi. Lúc thử riêng initialize thất bại vì còn tham chiếu bridge ngoài phạm vi. Sau sửa, tests/offline_review.js chạy tiến trình Node 24 thật với --permission --allow-fs-read=*, 15 yêu cầu stdio gồm initialize, tools/list, hai dạng kết quả và các yêu cầu bị từ chối. Một yêu cầu hợp lệ sau chuỗi từ chối vẫn trả đúng. Thử thêm 3 lần khởi động sai, đều thoát lỗi. Kiểm tra schema profile đầy đủ và profile V16 qua bộ có sẵn. Chưa chạy với giao diện AI thương mại hoặc phiên TIA thực.

Kiểm tra bảng profile đạt. Replay LAD 6/6, đối chứng âm 6/6. Lặp benchmark scan với mã cũ từ archive, trùng kết quả H sau khi loại thời gian chạy. Tệp JSON ở F giữ nguyên để không ghi đè bằng chứng lịch sử.

## J · Bản giải nén sạch từ GitHub a808020

Đối chiếu FETCH_HEAD với HEAD. Xuất git archive vào thư mục trống ngoài checkout. Chạy kiểm tra profile, hai bản timer, hai suite inspection và typed-inspection (3/3 mỗi bộ), npm run test:offline (43 đạt, 1 codec bỏ qua, 0 lỗi) và benchmark LAD (6/6 đúng, phát hiện 6/6 lỗi). [Kết quả thô cuối](benchmarks/scan/observations.json) so với 25247c5, trung vị trên 28 lượt khi chạy 9 vòng.

|Cách|Bước|Bắt lỗi|Báo sai|Đúng scan đầu trong khoảng|ms|
|---|---:|---:|---:|---:|---:|
|Cũ cuối bước|11|2/14|0/14|0/14|13,51|
|Cũ dày|37|14/14|0/14|14/14|13,03|
|Cũ có XML chuẩn|11|14/14|0/14|12/14|28,93|
|Mới có truy vết|11|14/14|0/14|14/14|18,58|

Quan sát khớp H ngoài thời gian. Với demo tạo mới, good trả 0. bad trả 1 như mong đợi và xuất HTML. Chạy bad qua server chỉ đọc với quyền Node hạn chế cho cùng kết quả bước 2, scan 2, cuối 100 ms, 1/5 vi phạm, Rotate cần false nhưng là true, nơi ghi FB_Return NW1. Đã thử CLI và stdio trên Linux. Chưa chạy PowerShell hoặc xác nhận nhãn và menu của client AI cụ thể.

## K · V3 tái lập V2, 27-12-2026

Node 24.22.3 Linux x64, xuất từ commit GitHub 2b4ab6c. Kiểm profile thành công, offline 43 đạt, 1 bỏ qua codec thiếu bridge, 0 lỗi. LAD reference 6/6 và 6/6 lỗi bị phát hiện. Benchmark scan chạy trên cùng runner V2 tái lập 2,14,14,14 lần bắt lỗi theo bốn chế độ. Chưa dùng Siemens hoặc PLC thật.

## L · Bộ nhớ sườn

Chạy tests/v3_model.js với cùng bộ dữ liệu trên archive 2b4ab6c và mã mới. 16 cặp trạng thái hai kênh × 2 cách khởi tạo × 2 profile = 64 ca, 128 scan, 1024 phép so. V2 sai 224 (Rise/Fall 16 mỗi biến, PulseA/B 32 mỗi biến, WordA/B 64 mỗi biến), V3 sai 0. Kỳ vọng tính từ bảng chân trị RLO trước và sau, kiểm riêng từ nhớ và các bit lân cận. Đột biến trong bản nháp cục bộ thay đọc, thay ghi, dùng chung frame, đảo điều kiện sườn xuống đều bị bắt. Không suy rộng sang khả năng TIA chấp nhận bộ nhớ đóng gói.

## M · XML và network thiếu kết nối

Chạy node tests/v3_xml.js [đường-dẫn-bản-đối-chứng] với seed 314159. Hai profile giữ đúng 18/18 mẫu tốt. Từ 68/68 mẫu hỏng vẫn PASS ở V2 xuống 0/68, gồm mất nhánh OR, Card sai, trùng chân, UId lỗi, thiếu PT/PV. Chọn input cố ý che lỗi. Tiến trình con có giới hạn thời gian kiểm XML cụt, trùng thuộc tính, thiếu nháy, nhiều root. Rà soát độc lập trước khi siết cú pháp thuộc tính xác nhận 324 network tự sinh cho cùng cây đọc như V2. Đây là tập lỗi đích, chưa xác nhận XSD hay mọi dialect SimaticML.

## N · Thời gian và PLCSIM giả

node tests/v3_timing.js [thư-mục-V2], seed 3701, 3.003 đối chiếu số scan. Sai 1.468 trên V2 và 0 trên V3. Tập cố ý dày sát biên, kể cả vượt đúng 1 ns. 20 ca Permit (10 × V16/V20) so cả kết luận và số scan, sai 14 → 0. Ví dụ 51 ms tại chu kỳ 50 ms cần 2 scan. Với Req chuyển 0 → 1, On nối thẳng Req, không cho until On=0 đạt ngay bằng giá trị trước khi đổi. Bridge giả kiểm 9 cặp chồng lấn, 5 đối chứng hợp lệ, trạng thái chờ sau ghi và đầu vào lỗi. Chưa có bằng chứng về độ trễ thực của PLCSIM.

## O · Mảng và CALL

node tests/v3_arrays.js [thư-mục-V2] giữ đúng 8/8 mẫu hợp lệ. 22/22 mẫu không hợp lệ từng PASS, V3 chặn đủ 22 với chẩn đoán đúng nhóm. Gồm miền âm, nhiều chiều, DB, frame FB/FC, ghi trả, chỉ số đổi trong scan, init, set, watch, expect, until, kiểu tổng hợp và cận chưa hỗ trợ. Kiểm tra chéo độc lập bao gồm CALL bị vô hiệu hóa, không đọc chỉ số của khối chưa chạy. Còn hai trường hợp kiểm tra khởi tạo cần tách khỏi nghiệm thu thực thi.

## P · Bằng chứng thực thi

node tests/v3_execution.js [thư-mục-V2] dùng stub chỉ trả snapshot và kế hoạch giả. V2 cho đi tiếp cả 6 trường hợp thiếu bằng chứng. V3 dừng cả 6 trước lời gọi chuẩn bị, giữ 1/1 ca có hai nhánh hợp lệ. Kiểm cả CALL bị tắt, được gọi sau assertion cuối, snapshot ban đầu tự gán, chạy sau assertion duy nhất, yêu cầu chưa được kiểm và hai khóa sai chính tả. Summary báo 2 lỗi bị lược khi 12 ca lỗi. Bộ rà soát chéo phát triển riêng với 45 phép thử về stale output và mảng đạt 15/45 trên V2 và 45/45 sau P. Kịch bản chính được duy trì trong tests/v3_*.js. Chưa kết nối bridge thật.

## Q · Bộ đối chứng Windows

node tests/v3_windows.js trên Linux chạy CLI init, steps và check. Đã xác nhận bảng trống, thiếu, trùng, sai thứ tự, sai metadata và kích thích không khớp đều bị từ chối. Dữ liệu mô phỏng đúng trả 0, thay CV và Q ở scan 5 trả 1 và chỉ đúng hai sai khác. Bảng 8 dòng tính tay đối chiếu công thức chuyển trạng thái riêng và 32 giá trị mỗi profile XML. Bản nháp 8 STEP có đủ 32 Assert, chưa dịch hay chạy trong Siemens. Chưa chạy Lab.cmd trên Windows.

## R · Phản biện lần hai cho XML

Mở rộng lệnh ở M thêm 8 kiểu × 2 profile. Trên toàn bộ 84 mẫu lỗi, V2 chấp nhận 84, bản Q chấp nhận 16 và R chấp nhận 0. 18/18 đối chứng tốt vẫn đạt. Đã chạy offline và LAD reference khi đối chiếu đọc FlgNet với mã V2. Có 153 chuỗi DSL khác nhau khớp hoàn toàn. Cùng chuỗi DSL có thể xuất phát từ tệp tốt lẫn tệp thiếu dây, do vậy số chuỗi này không phải số tệp hợp lệ. Không dùng tỷ lệ trên mẫu cố ý gây lỗi để dự đoán XML nhà máy.

## S · Độ nhạy của test và lượng dữ liệu

[Chạy lại](benchmarks/validation/README.md). 5 nhóm gốc đạt, phát hiện 15/15 đột biến nguồn. Bộ 45 phép thử độc lập đã đưa vào Git, khớp kết quả ở P. Trên 12 ca lỗi, 6.000 scan, phản hồi MCP V2 là 8.079 byte summary và 525.359 byte JSON. Tại R tương ứng 8.169 và 526.937 byte, trung vị handler 2,84 và 5,92 ms. Lần chạy cùng máy của V2 là 3,88 và 6,58 ms. Thời gian dao động theo máy và JIT. Dữ liệu tóm tắt đã lớn hơn do thêm thông tin thực thi và vẫn thiếu chi tiết hai ca cuối.

## T · Phân trang lỗi ở MCP chỉ đọc

Stdio hạn chế quyền, 23 ca lỗi xen 2 ca đạt. Ba trang 10 + 10 + 3 theo thứ tự suite, gồm lỗi tên biến, không trùng, bác continuation sai và báo cáo đã đổi. tests/offline_review.js giữ kiểm tra không ghi và không khởi chạy bridge. Chưa thử client AI cụ thể.

|Phản hồi cho mẫu S|Byte JSON-RPC|Byte text bên trong|Trung vị handler ms|
|---|---:|---:|---:|
|V2 summary, 10 lỗi|8.079|3.722|2,04|
|V2 JSON đủ trace|525.359|232.201|3,88|
|V3 summary, 10 lỗi|8.353|3.855|2,40|
|V3 trang kế, 2 lỗi|1.969|874|2,65|
|V3 JSON đủ trace|526.937|232.950|4,18|

Hai phản hồi V3 cộng 10.322 byte để đọc lỗi đầu của đủ 12 ca. Chi phí là chạy lại và thêm một request. Chỉ cần tối đa 10 ca thì V2 trả ít byte hơn. JSON cung cấp nhiều thông tin hơn các trang. Không đo token hay năng suất lao động.

## U · Giá trị đặt timer và counter

node tests/v3_presets.js [thư-mục-V2], XML V16/V20. V2 cho qua 36/36 trường hợp sai hoặc ngoài quy ước mô hình, V3 từ chối đủ 36. Giữ 16/16 đối chứng đúng. Có PT chưa gán, âm, 0, quá giới hạn TIME, literal sai, TP/TOF/TONR, PV vượt Int, phân số và counter 64 bit chưa hỗ trợ. Lần thử bổ sung phát hiện parseInt đọc một phần 2#102, nay từ chối cả hai profile. Kiểm trong ngữ cảnh có thực thi và lấy mẫu, không chứng minh mọi lệnh trong đường chưa chạy.

## V · Kiểm tra sạch

Xuất Git archive 3acd69b, kiểm tra profile và chạy 51/1/0. Bỏ qua codec PLCSIM cần TiaBridge.exe đã biên dịch. Cả hai demo inspection đạt 3/3. Phiếu LAD 6/6 mẫu chuẩn và bắt 6/6 đối chứng âm. Chạy benchmark scan với V2 rồi chạy lại với V3 cho cùng ma trận, chỉ nhìn cuối bước phát hiện 2/14, kiểm dày, diff và cửa sổ đều bắt 14/14, báo sai 0/14. Cửa sổ định vị đúng scan đầu 14/14 như V2. Giá trị V3 là loại bỏ thêm kết luận sai ở các tập kiểm tra riêng nêu trên. Demo bad trả mã 1, scan 2, 100 ms, FB_Return NW1. Đã thử Node CLI và stdio trên Linux. Chưa chạy Windows, Siemens hoặc đo với kỹ sư.
