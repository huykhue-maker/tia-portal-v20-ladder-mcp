# F · Lệnh van có xuất hiện ngoài khoảng cho phép?

Ngày 27-12-2026 UTC. Linux x64, Node 24.22.3. [Kết quả JSON](results.json) từ 25247c5 so với runner 5d214e0. Gọi trực tiếp cùng hàm runProject của CLI và MCP, không đo thời gian JSON-RPC. [Đặc tả](../../docs/validation/decision.md) và [nguồn về nhu cầu](../../docs/validation/needs.md).

## Kiểm thủ công bằng bảng trạng thái

Tách phương pháp lập bảng khỏi phép chạy. Giả định chu kỳ 50 ms, đọc đầu vào trước khi chạy network theo thứ tự, lấy đầu ra cuối scan. Bộ nhớ sườn khởi tạo 0. Sau phần chuẩn bị, đọc từng bit từ trái sang phải. Dựa vào [R_TRIG của Siemens V20](https://docs.tia.siemens.cloud/r/en-us/v20/lad-s7-1200-s7-1500/bit-logic-operations-s7-1200-s7-1500/r_trig-detect-positive-signal-edge-s7-1200-s7-1500) và [tài liệu timer/counter](../../docs/validation/scan-checks.md), truy cập cùng ngày. Tình huống cảm biến đi về lấy cảm hứng từ PLC Talk, toàn bộ logic và dữ liệu đều tự tạo. Không sao chép chương trình hiện trường.

|Ca|Suy luận bằng tay|Đúng|Biến thể lỗi|Scan sai đầu trong ca|
|---|---|---|---|---|
|return-rise|Chuẩn bị một scan đang về. Sườn lên phải bị chặn, bỏ tiếp điểm tạo xung một scan.|00000|10000|2|
|return-fall|Ghi nhớ mức 1 khi đang về, sau đó hạ xuống. Thiếu điều kiện chiều chuyển động làm lọt sườn xuống.|0000|1000|2|
|delayed-retrigger|TON 100 ms bắt đầu tại 0, đủ tại đầu scan 3. Sườn Done qua cổng thiếu liên động.|000000|001000|3|
|stale-permit|Cho phép hai scan rồi ngắt. Đọc trước khi cập nhật dùng giá trị cũ một scan.|0000|1000|3|
|batch-threshold|Giữ cảm biến cao chỉ có một sườn. PV=1 thay vì 2 kích xung ngay.|00000|10000|1|
|hold-on|Một scan chuẩn bị, sau đó yêu cầu giữ bật. Nhánh sai cắt lệnh đúng một scan.|11111|01111|2|
|steady-leak|Bỏ liên động khi cảm biến giữ cao. Đối chứng lỗi kéo dài, cuối bước cũng thấy.|0000|1111|1|

Mỗi kiểu XML cần đối chiếu 33 mẫu cho bảy bản đúng và 33 cho bảy bản lỗi. Các chuỗi trong [cases.js](cases.js) được lập độc lập với đầu ra simulator. Runner dày kiểm tra toàn bộ chuỗi trên cả hai profile. Bảng này là căn cứ suy luận, chưa có người thử mù, chưa đo tỷ lệ phát hiện hoặc thời gian của kỹ sư. Người làm thủ công có thể thấy xung nếu theo dõi đủ từng scan. Không gán cho người kết quả của thuật toán chỉ xem cuối bước.

## Kết quả trước và sau

|Cách kiểm|Bắt /14|Bỏ sót|Báo sai /14 bản đúng|Trùng scan sai đầu của yêu cầu /14|Bước khai báo|Byte JSON|ms / 28 lượt|
|---|---:|---:|---:|---:|---:|---:|---:|
|1.4.0 expect cuối khoảng|2|12|0|0|11|1415|12,58|
|1.4.0 expect từng scan|14|0|0|14|37|2373|11,38|
|1.4.0 diff với XML chuẩn, watch Rotate|14|0|0|12|11|1415|34,52|
|Mới expectEachScan, không cần bản chuẩn|14|0|0|14|11|1471|15,32|

- Cùng 7 cặp đúng/sai × XML V16 và V20. Chỉ có **7 lỗi logic khác nhau**, 6 lỗi thoáng qua chọn có chủ đích. Trạng thái cuối của steady-leak báo ở scan 4. Bản diff báo đúng khác biệt từ scan 1 của stale-permit khi bật trễ, trước yêu cầu đang xét ở scan 3 khi tắt. Lần chấm thử đầu giả định hai mốc trùng nhau và đã bị bác. Đã ghi rõ ngoại lệ này trong dữ liệu, không sửa logic để tăng điểm.
- Đếm tổng bước và byte JSON gọn của 7 suite dùng lại, không gồm chi phí viết XML hay giữ bản chuẩn. Thời gian là trung vị 9 vòng sau 1 vòng làm nóng, xoay thứ tự. Đã tính đọc thư mục chuẩn trong diff, những bản ứng viên cùng ở RAM. Không tính tạo XML, chấm, khởi động hay kết xuất. Kiểm tra lặp toàn bộ lần hai khớp ngoài thời gian. Kết quả mới **không nhanh hơn cách viết dày** trong lần đo này. Không có kết luận về thời gian lao động.
- Báo cáo chỉ ra biến, bước, số vi phạm, scan, giá trị và thời gian. Không xác định tự động nguyên nhân vật lý hay network gây lỗi. Bảng cung cấp nguyên nhân vì biết trước đột biến. Các thao tác gồm NO/NC, COIL, RTRIG/FTRIG, TON, CTU, ghi và đọc qua network. Không bao phủ mọi lệnh hoặc ngắt. Không so với một model AI vì thiếu chạy mù cùng ngân sách và môi trường độc lập.
- 5 phép dò mô hình riêng × 2 profile dùng cùng expect dày cả trước và sau. Mốc cũ sai so với quy ước đã chọn trên cả 10, bản mới khớp 10. TONR sau nhả Reset trả ET=200 thay vì 0 tại cuối 350 ms. TON đổi PT sớm làm Q bật sớm, TP và TOF tắt sớm. CTUD cùng sườn ở 32767 trả 32766. Xem trường probes. Đây là ca hồi quy được chọn để tái hiện vấn đề, chưa đo bằng Siemens. Hai runner dùng chung nguồn XML nên không phát hiện được mọi lỗi chung của bộ sinh/đọc.

## Tái lập

Node 24, từ thư mục gốc. `node benchmarks/scan/run.js` chạy cả bốn chế độ trên mã hiện tại. Để đo phiên bản thật, dùng Git Bash hoặc Bash và mã nguồn cũ đã kiểm tra. Tham số before chạy mã Node trong thư mục đó.

```bash
set -eo pipefail
old=$(mktemp -d)
git archive 25247c59782df098099d710059ec26d202a322b2 server package.json | tar -x -C "$old"
node benchmarks/scan/run.js --before "$old"
node server/tia_profile.js --check-readme
npm run test:offline
node benchmarks/lad/run.js reference
```

Mốc cũ 39 đạt, 1 bỏ qua, 0 lỗi. Sau thay đổi 42 đạt, 1 bỏ qua, 0 lỗi. Các nhóm mới kiểm giao diện, mô hình có trạng thái và bảng trên. Cả hai lần đều thiếu codec bridge biên dịch. Benchmark LAD gốc 6/6 đạt và phát hiện 6/6 lỗi trước/sau. Hai suite inspection và typed-inspection đạt 3/3 mỗi bộ trên bản cuối. Không chạy các nhóm trực tuyến.
