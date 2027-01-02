# V3 · research/mcp-autonomous-rd-v3

**Mốc DU, 02-01-2027 giờ Việt Nam.** Trong chế độ strictSymbols, CALL yêu cầu kết quả hữu hạn và đích Real hoặc LReal khi ghi trả các chân số thực. Chặn 336 ca sai kiểu, đạt 544 đối chứng. Đạt 149 nhóm ngoại tuyến, bỏ qua một nhóm cần TiaBridge.exe. Còn trường hợp chân Output kiểu Time ghi vào biến Int. Xem [bàn giao](HANDOVER.md).

**Mốc DT, 02-01-2027 giờ Việt Nam.** Khi bật strictSymbols, CALL kiểm kết quả Bool và đích ghi trước khi trả đầu ra về khối gọi. Đã chặn 168 ca ghi sai kiểu và đạt 224 đối chứng. Đạt 148 nhóm ngoại tuyến, bỏ qua một nhóm cần TiaBridge.exe. Còn trường hợp chân Output kiểu Real ghi vào biến Int. Xem [bàn giao](HANDOVER.md).

**Mốc DS, 02-01-2027 giờ Việt Nam.** Khi bật strictSymbols, CALL kiểm kiểu và giá trị Bool trước khi truyền vào Input hoặc InOut của FC và FB. Đã chặn 336 ca sai kiểu và đạt 416 đối chứng. Đạt 147 nhóm ngoại tuyến, bỏ qua một nhóm cần TiaBridge.exe. Còn trường hợp chân Output kiểu Bool ghi vào biến Int. Xem [bàn giao](HANDOVER.md).

**Mốc DR, 01-01-2027 giờ Việt Nam.** Khi bật strictSymbols, CALL chặn số nguyên vượt miền Input hoặc InOut trước khi vào FC hoặc FB. Đã chặn 288 ca vượt miền SInt và đạt 880 đối chứng. Đạt 146 nhóm ngoại tuyến, bỏ qua một nhóm cần TiaBridge.exe. Còn trường hợp truyền Int vào chân Bool. Xem [bàn giao](HANDOVER.md).

**Mốc DQ, 01-01-2027 giờ Việt Nam.** Với strictSymbols, CALL kiểm miền số nguyên trước khi ghi trả Output và InOut. Đã chặn 288 lần ghi vượt miền SInt, đạt 880 đối chứng và kiểm 16 lần ghi trả bị hủy. Đạt 145 nhóm ngoại tuyến, bỏ qua một nhóm cần TiaBridge.exe. Còn trường hợp truyền Int vượt miền vào chân Input kiểu SInt. Xem [bàn giao](HANDOVER.md).

**Mốc DP, 01-01-2027 giờ Việt Nam.** Khi bật strictSymbols, CALL chặn chân Output kiểu Bool, Int hoặc Time ghi vào biến văn bản trước khi chạy khối con. Đã kiểm 4.128 ca và 48 lần chuyển EN từ tắt sang bật. Đạt 144 nhóm ngoại tuyến, bỏ qua một nhóm cần TiaBridge.exe. Còn trường hợp CALL ghi giá trị Int vượt miền vào SInt. Xem [bàn giao](HANDOVER.md).

**Mốc DO, 01-01-2027 giờ Việt Nam.** Khi bật strictSymbols, CALL kiểm kiểu văn bản trước khi truyền vào Input và InOut. Đạt 143 nhóm ngoại tuyến, bỏ qua một nhóm cần TiaBridge.exe. Còn trường hợp Output kiểu Bool, Int hoặc Time ghi trả vào String[8]. Xem [bàn giao](HANDOVER.md).

**Mốc DN, 01-01-2027 giờ Việt Nam.** Khi bật strictSymbols, CALL chặn ghi trả chuỗi từ Output hoặc InOut vào biến khác kiểu. Đạt 142 nhóm ngoại tuyến, bỏ qua một nhóm cần TiaBridge.exe. Còn trường hợp CALL truyền chuỗi vào chân Input kiểu Bool, Int hoặc Time. Xem [bàn giao](HANDOVER.md).

**Mốc DM, 01-01-2027 giờ Việt Nam.** Khi bật strictSymbols, CALL kiểm sức chứa chuỗi trước khi ghi trả Output và InOut của FC hoặc FB. Đạt 141 nhóm ngoại tuyến, bỏ qua một nhóm cần TiaBridge.exe. Còn trường hợp CALL ghi chuỗi vào đích Bool, Int hoặc Time. Xem [bàn giao](HANDOVER.md).

**Mốc DL, 01-01-2027 giờ Việt Nam.** Khi bật strictSymbols, CALL kiểm sức chứa String[n] khi đọc Input và InOut cho FC hoặc FB. Đạt 140 nhóm ngoại tuyến, bỏ qua một nhóm cần TiaBridge.exe. Còn trường hợp ghi trả chuỗi vào biến đích quá nhỏ. Xem [bàn giao](HANDOVER.md).

**Mốc DK, 01-01-2027 giờ Việt Nam.** Khi bật strictSymbols, mô phỏng kiểm mẫu String[n] do watch yêu cầu kể cả khi tắt trace. Đạt 139 nhóm ngoại tuyến, bỏ qua một nhóm cần TiaBridge.exe. Còn trường hợp truyền chuỗi quá dài qua đầu vào FC. Xem [bàn giao](HANDOVER.md).

**Mốc DJ, 01-01-2027 giờ Việt Nam.** Mô phỏng strictSymbols báo lỗi khi mẫu chuỗi thực tế đem so sánh trong expect hoặc until vượt sức chứa String[n]. Đạt 138 nhóm ngoại tuyến, bỏ qua một nhóm cần TiaBridge.exe. Còn trường hợp watch chỉ định biến có chuỗi quá dài. Xem [bàn giao](HANDOVER.md).

**Mốc DI, 01-01-2027 giờ Việt Nam.** Khi bật strictSymbols, mô phỏng báo lỗi nếu chuỗi mong đợi trong expect hoặc until vượt sức chứa String[n]. Đạt 137 nhóm ngoại tuyến, bỏ qua một nhóm cần TiaBridge.exe. Còn trường hợp until đọc chuỗi quá dài trước khi có giá trị hợp lệ ở vòng sau. Xem [bàn giao](HANDOVER.md).

**Mốc DH, 01-01-2027 giờ Việt Nam.** EQ và NE trong mô phỏng strictSymbols kiểm giới hạn String[n] của từng biến khi phép so sánh được thực hiện. Đạt 136 nhóm ngoại tuyến, bỏ qua một nhóm cần TiaBridge.exe. Giá trị mong đợi trong expect và until vẫn có thể vượt sức chứa. Xem [bàn giao](HANDOVER.md).

**Mốc DG, 01-01-2027 giờ Việt Nam.** Mô phỏng strictSymbols kiểm sức chứa nguồn String[n] của SEL và MOVE, bỏ qua nhánh SEL không được chọn. Đạt 135 nhóm ngoại tuyến, bỏ qua một nhóm cần TiaBridge.exe. Chưa kiểm độ dài toán hạng EQ và NE hoặc thử trên Siemens. [Bàn giao](HANDOVER.md) · [Kết quả](TEST-REPORT.md).

**Mốc DF, 01-01-2027 giờ Việt Nam.** Mô phỏng strictSymbols chặn SEL ghi chuỗi quá dài vào đích String[n]. Đạt 134 nhóm ngoại tuyến, bỏ qua một nhóm cần TiaBridge.exe. Chưa kiểm giới hạn của nguồn được chọn hoặc thử trên Siemens. [Bàn giao](HANDOVER.md) · [Kết quả](TEST-REPORT.md).

**Mốc DE, 01-01-2027 giờ Việt Nam.** Khi strictSymbols bật, MOVE từ chối chuỗi vượt sức chứa của bất kỳ đích String[n] nào trước khi ghi. Đạt 133 nhóm ngoại tuyến, bỏ qua một nhóm cần TiaBridge.exe. SEL chưa kiểm giới hạn này. Chưa thử trên Siemens. [Bàn giao](HANDOVER.md) · [Kết quả](TEST-REPORT.md).

**Mốc DD, 01-01-2027 giờ Việt Nam.** Mô phỏng strictSymbols kiểm nguồn văn bản và mọi đích MOVE, giữ nguyên mã sản phẩm. Đạt 132 nhóm ngoại tuyến, bỏ qua một nhóm cần TiaBridge.exe. Chưa kiểm giới hạn String[n] trong bộ mô phỏng hay chạy trên Siemens. [Bàn giao](HANDOVER.md) · [Kết quả](TEST-REPORT.md).

**Mốc DC, 01-01-2027 giờ Việt Nam.** Mô phỏng strictSymbols kiểm nguồn và các đích MOVE cho 12 kiểu số nguyên và chuỗi bit. Đạt 131 nhóm ngoại tuyến, bỏ qua một nhóm cần TiaBridge.exe. Chưa thử trên Siemens. [Bàn giao](HANDOVER.md) · [Kết quả](TEST-REPORT.md).

**Mốc DB, 31-12-2026.** Mô phỏng strictSymbols kiểm độ phân giải của nguồn S5Time và kiểu từng đích MOVE trước khi ghi. Đạt 131 nhóm ngoại tuyến, bỏ qua một nhóm cần TiaBridge.exe. Chưa thử trên Siemens. [Bàn giao](HANDOVER.md) · [Kết quả](TEST-REPORT.md).

**Mốc DA, 31-12-2026.** Mô phỏng strictSymbols kiểm nguồn Time hoặc LTime và từng đích MOVE trước khi ghi. Đạt 131 nhóm ngoại tuyến, bỏ qua một nhóm cần TiaBridge.exe. Chưa thử trên Siemens. [Bàn giao](HANDOVER.md) · [Kết quả](TEST-REPORT.md).

**Mốc CZ, 31-12-2026.** Mô phỏng strictSymbols kiểm nguồn Real hoặc LReal và từng đích MOVE trước khi ghi. Đạt 130 nhóm ngoại tuyến, bỏ qua một nhóm cần TiaBridge.exe. Chưa thử trên Siemens. [Bàn giao](HANDOVER.md) · [Kết quả](TEST-REPORT.md).

**Mốc CY, 31-12-2026.** Mô phỏng strictSymbols kiểm nguồn Int và miền của từng đích MOVE. Đạt 129 nhóm ngoại tuyến, bỏ qua một nhóm cần TiaBridge.exe. Chưa thử trên Siemens. [Bàn giao](HANDOVER.md) · [Kết quả](TEST-REPORT.md).

**Mốc CX, 31-12-2026.** Mô phỏng strictSymbols kiểm nguồn Bool và từng đích MOVE trước khi ghi. Đạt 128 nhóm ngoại tuyến, bỏ qua một nhóm cần TiaBridge.exe. Chưa thử trên Siemens. [Bàn giao](HANDOVER.md) · [Kết quả](TEST-REPORT.md).

**Mốc CW, 31-12-2026.** Mô phỏng strictSymbols kiểm kiểu và độ chính xác của SEL S5Time theo đơn vị thời gian. Đạt 127 nhóm ngoại tuyến, bỏ qua một nhóm cần TiaBridge.exe. Chưa thử trên Siemens. [Bàn giao](HANDOVER.md) · [Kết quả](TEST-REPORT.md).

**Mốc CV, 31-12-2026.** Mô phỏng strictSymbols kiểm kiểu và miền biểu diễn thời lượng của SEL Time và LTime. Đạt 126 nhóm ngoại tuyến, bỏ qua một nhóm cần TiaBridge.exe. Chưa thử trên Siemens. [Bàn giao](HANDOVER.md) · [Kết quả](TEST-REPORT.md).

**Mốc CU, 31-12-2026.** Mô phỏng strictSymbols kiểm đích và nguồn được chọn của SEL String, Char và WChar. Đạt 125 nhóm ngoại tuyến, bỏ qua một nhóm cần TiaBridge.exe. Chưa thử trên Siemens. [Bàn giao](HANDOVER.md) · [Kết quả](TEST-REPORT.md).

**Mốc CT, 31-12-2026.** Mô phỏng strictSymbols kiểm đích và giá trị được chọn của SEL Real và LReal. Đạt 124 nhóm ngoại tuyến, bỏ qua một nhóm cần TiaBridge.exe. Chưa thử trên Siemens. [Bàn giao](HANDOVER.md) · [Kết quả](TEST-REPORT.md).

**Mốc CS, 31-12-2026.** Mô phỏng strictSymbols kiểm đích SEL số nguyên và chuỗi bit theo giá trị được chọn. Đạt 123 nhóm ngoại tuyến, bỏ qua một nhóm cần TiaBridge.exe. Chưa thử trên Siemens. [Bàn giao](HANDOVER.md) · [Kết quả](TEST-REPORT.md).

**Mốc CR, 31-12-2026.** Mô phỏng strictSymbols kiểm cả nguồn được chọn và đích SEL kiểu Bool. Đạt 122 nhóm ngoại tuyến, bỏ qua một nhóm cần TiaBridge.exe. Chưa thử trên Siemens. [Bàn giao](HANDOVER.md) · [Kết quả](TEST-REPORT.md).

**Mốc CQ, 31-12-2026.** Mô phỏng strictSymbols kiểm đích Bool của QU, QD và Q ngay cả khi chỉ theo dõi giá trị đếm hoặc thời gian. Đạt 121 nhóm ngoại tuyến, bỏ qua một nhóm cần TiaBridge.exe. Chưa thử trên Siemens. [Bàn giao](HANDOVER.md) · [Kết quả](TEST-REPORT.md).

**Mốc CP, 31-12-2026.** Mô phỏng strictSymbols kiểm kiểu đích CV và khả năng lưu giá trị đếm của CTU, CTD và CTUD. Đạt 120 nhóm ngoại tuyến, bỏ qua một nhóm cần TiaBridge.exe. Chưa thử trên Siemens. [Bàn giao](HANDOVER.md) · [Kết quả](TEST-REPORT.md).

**Mốc CO, 31-12-2026.** Mô phỏng strictSymbols kiểm đích ET của TON, TONR, TP và TOF trước mỗi lần ghi. Đạt 119 nhóm ngoại tuyến, bỏ qua một nhóm cần TiaBridge.exe. Chưa thử trên Siemens. [Bàn giao](HANDOVER.md) · [Kết quả](TEST-REPORT.md).

**Mốc CN, 31-12-2026.** Mô phỏng strictSymbols kiểm nguồn PT của TON, TONR, TP và TOF khi lấy mẫu. Đạt 118 nhóm ngoại tuyến, bỏ qua một nhóm cần TiaBridge.exe. Chưa thử trên Siemens. [Bàn giao](HANDOVER.md) · [Kết quả](TEST-REPORT.md).

**Mốc CM, 31-12-2026.** Mô phỏng strictSymbols kiểm nguồn PV của CTU, CTD và CTUD trước khi cập nhật giá trị đếm. Đạt 117 nhóm ngoại tuyến, bỏ qua một nhóm cần TiaBridge.exe. Chưa thử trên Siemens. [Bàn giao](HANDOVER.md) · [Kết quả](TEST-REPORT.md).

**Mốc CL, 31-12-2026.** Mô phỏng strictSymbols kiểm các chân đặt lại, nạp và đếm xuống được nối riêng của CTU, CTD và CTUD. Đạt 116 nhóm ngoại tuyến, bỏ qua một nhóm cần TiaBridge.exe. Chưa thử trên Siemens. [Bàn giao](HANDOVER.md) · [Kết quả](TEST-REPORT.md).

**Mốc CK, 30-12-2026.** Mô phỏng strictSymbols kiểm kiểu và giá trị khởi tạo của chân R khi nối vào TONR. Đạt 115 nhóm ngoại tuyến, bỏ qua một nhóm cần TiaBridge.exe. Chưa thử trên Siemens. [Bàn giao](HANDOVER.md) · [Kết quả](TEST-REPORT.md).

**Mốc CJ, 30-12-2026.** Mô phỏng strictSymbols bác hằng và biến sai kiểu dùng làm bit nhớ sườn. Đạt 114 nhóm ngoại tuyến, bỏ qua một nhóm cần TiaBridge.exe. Chưa thử trên Siemens. [Bàn giao](HANDOVER.md) · [Kết quả](TEST-REPORT.md).

**Mốc CI, 30-12-2026.** Mô phỏng strictSymbols kiểm tín hiệu vào PCONTACT và NCONTACT kể cả khi nhánh khác đã quyết định kết quả. Đạt 113 nhóm ngoại tuyến, bỏ qua một nhóm cần TiaBridge.exe. Chưa thử trên Siemens. [Bàn giao](HANDOVER.md) · [Kết quả](TEST-REPORT.md).

**Mốc CH, 30-12-2026.** Mô phỏng strictSymbols kiểm tiếp điểm NO và NC, kể cả trong nhánh nối tiếp hoặc song song đã xác định kết quả. Đạt 112 nhóm ngoại tuyến, bỏ qua một nhóm cần TiaBridge.exe. Chưa thử trên Siemens. [Bàn giao](HANDOVER.md) · [Kết quả](TEST-REPORT.md).

**Mốc CG, 30-12-2026.** Mô phỏng strictSymbols kiểm đích của bốn loại cuộn dây, kể cả khi kịch bản chỉ theo dõi đích qua watch. Đạt 111 nhóm ngoại tuyến, bỏ qua một nhóm cần TiaBridge.exe. Chưa thử trên Siemens. [Bàn giao](HANDOVER.md) · [Kết quả](TEST-REPORT.md).

**Mốc CF, 30-12-2026.** Mô phỏng strictSymbols kiểm biến đích Q nối riêng vào SR và RS, kể cả khi giữ bit nhớ. Đạt 110 nhóm ngoại tuyến, bỏ qua một nhóm cần TiaBridge.exe. Chưa thử trên Siemens. [Bàn giao](HANDOVER.md) · [Kết quả](TEST-REPORT.md).

**Mốc CE, 30-12-2026.** Mô phỏng strictSymbols kiểm bit nhớ của SR và RS. Đạt 109 nhóm ngoại tuyến, bỏ qua một nhóm cần TiaBridge.exe. Chưa thử trên Siemens. [Bàn giao](HANDOVER.md) · [Kết quả](TEST-REPORT.md).

**Mốc CD, 30-12-2026.** Mô phỏng strictSymbols kiểm chân R1 của SR và S1 của RS. Đạt 108 nhóm ngoại tuyến, bỏ qua một nhóm cần TiaBridge.exe. Chưa thử trên Siemens. [Bàn giao](HANDOVER.md) · [Kết quả](TEST-REPORT.md).

**Mốc CC, 30-12-2026.** SEL kiểm tiếp điểm và bộ nhớ sườn trong biểu thức cấp cho G khi strictSymbols và EN bật. Đạt 107 nhóm ngoại tuyến, bỏ qua một nhóm cần TiaBridge.exe. Chưa thử trên Siemens. [Bàn giao](HANDOVER.md) · [Kết quả](TEST-REPORT.md).

**Mốc CB, 30-12-2026.** SEL kiểm kiểu và giá trị của chân G nối trực tiếp khi mô phỏng dự án với strictSymbols. Đạt 106 nhóm ngoại tuyến, bỏ qua một nhóm cần TiaBridge.exe. Chưa thử trên Siemens. [Bàn giao](HANDOVER.md) · [Kết quả](TEST-REPORT.md).

**Mốc CA, 30-12-2026.** Mô phỏng kiểm đầu vào nguyên được chọn của SEL theo từng vòng quét. Đạt 105 nhóm ngoại tuyến, bỏ qua một nhóm cần TiaBridge.exe. Chưa thử trên Siemens. [Bàn giao](HANDOVER.md) · [Kết quả](TEST-REPORT.md).

**Mốc BZ, 30-12-2026.** Mô phỏng kiểm từng toán hạng nguyên khi so sánh và kiểm khoảng. Đạt 104 nhóm ngoại tuyến, bỏ qua một nhóm cần TiaBridge.exe. Chưa thử trên Siemens. [Bàn giao](HANDOVER.md) · [Kết quả](TEST-REPORT.md).

**Mốc BY, 30-12-2026.** Mô phỏng kiểm nguồn nguyên cho chín phép toán một đầu vào và sửa căn bậc hai nguyên sát số chính phương lớn. Đạt 103 nhóm ngoại tuyến, bỏ qua một nhóm cần TiaBridge.exe. Chưa thử trên Siemens. [Bàn giao](HANDOVER.md) · [Kết quả](TEST-REPORT.md).

**Mốc BX, 30-12-2026.** Mô phỏng kiểm kiểu nguồn trước khi làm tròn với TRUNC, ROUND, CEIL và FLOOR. Đạt 102 nhóm ngoại tuyến, bỏ qua một nhóm cần TiaBridge.exe. Chưa thử trên Siemens. [Bàn giao](HANDOVER.md) · [Kết quả](TEST-REPORT.md).

**Mốc BW, 30-12-2026.** Mô phỏng kiểm chân VALUE của SCALE_X theo SrcType, giữ kiểm hai cận theo DestType. Đạt 102 nhóm ngoại tuyến, bỏ qua một nhóm cần TiaBridge.exe. Chưa thử trên Siemens. [Bàn giao](HANDOVER.md) · [Kết quả](TEST-REPORT.md).

**Mốc BV, 29-12-2026.** Mô phỏng kiểm cả MIN và MAX theo kiểu đích nguyên của SCALE_X, ngay cả khi VALUE bằng 0 hoặc 1. Đạt 102 nhóm ngoại tuyến, bỏ qua một nhóm cần TiaBridge.exe. Chưa thử trên Siemens. [Bàn giao](HANDOVER.md) · [Kết quả](TEST-REPORT.md).

**Mốc BU, 29-12-2026.** Mô phỏng kiểm nguồn nguyên của CONV và NORM_X trước khi tính. Đạt 101 nhóm ngoại tuyến, bỏ qua một nhóm cần TiaBridge.exe. Chưa thử trên Siemens. [Bàn giao](HANDOVER.md) · [Kết quả](TEST-REPORT.md).

**Mốc BT, 29-12-2026.** Mô phỏng đọc đúng kiểu đích khi đổi cách viết hoa trong XML, giữ quy tắc làm tròn và kiểm tràn. Đạt 100 nhóm ngoại tuyến, bỏ qua một nhóm cần TiaBridge.exe. Chưa thử trên Siemens. [Bàn giao](HANDOVER.md) · [Kết quả](TEST-REPORT.md).

**Mốc BS, 29-12-2026.** Mô phỏng giữ đúng độ rộng và dấu khi tên kiểu XML của phép logic và dịch bit thay đổi cách viết hoa. Đạt 99 nhóm ngoại tuyến, bỏ qua một nhóm cần TiaBridge.exe. Chưa thử trên Siemens. [Bàn giao](HANDOVER.md) · [Kết quả](TEST-REPORT.md).

**Mốc BR, 29-12-2026.** Mô phỏng nhận kiểu số học XML viết hoa hoặc thường, kiểm dữ liệu nguyên trước khi bình phương. Đạt 98 nhóm ngoại tuyến, bỏ qua một nhóm cần TiaBridge.exe. Chưa thử trên Siemens. [Bàn giao](HANDOVER.md) · [Kết quả](TEST-REPORT.md).

**Mốc BQ, 29-12-2026.** Mô phỏng kiểm dữ liệu nguyên trước khi lấy trị tuyệt đối hoặc giới hạn giá trị. Đạt 97 nhóm ngoại tuyến, bỏ qua một nhóm cần TiaBridge.exe. Chưa thử trên Siemens. [Bàn giao](HANDOVER.md) · [Kết quả](TEST-REPORT.md).

**Mốc BP, 29-12-2026.** Mô phỏng kiểm từng đầu vào số nguyên trước khi tính, kể cả khi nhân với 0. Đạt 96 nhóm ngoại tuyến, bỏ qua một nhóm cần TiaBridge.exe. Chưa thử trên Siemens. [Bàn giao](HANDOVER.md) · [Kết quả](TEST-REPORT.md).

**Mốc BO, 29-12-2026.** Kiểm từng đầu vào và giữ dấu của phép logic theo bit. Đạt 95 nhóm ngoại tuyến, bỏ qua một nhóm cần TiaBridge.exe. Chưa thử trên Siemens. [Bàn giao](HANDOVER.md) · [Kết quả](TEST-REPORT.md).

**Mốc BN, 29-12-2026.** Kiểm đầu vào IN của SHL và SHR trước khi dịch. Đạt 94 nhóm ngoại tuyến, bỏ qua một nhóm cần TiaBridge.exe. Chưa thử trên Siemens. [Bàn giao](HANDOVER.md) · [Kết quả](TEST-REPORT.md).

**Mốc BM, 29-12-2026.** Kiểm miền số vị trí dịch trên 12 kiểu dữ liệu ở hai profile XML. Đạt 93 nhóm ngoại tuyến, một nhóm bỏ qua. Chưa thử trên Siemens. [Bàn giao hiện tại](HANDOVER.md) · [Kết quả](TEST-REPORT.md).

**Mốc AG, 28-12-2026.** Rà XML và dây nối, kiểm đủ đích MOVE, đọc Q của bộ đếm đơn trong mô phỏng, giữ so sánh BOOL chính xác ở strictSymbols và từ chối khóa JSON trùng. Giữ đúng mã dạng chuỗi, kiểm trạng thái đầu ra sau lệnh ghi và tạo bài thực hành 6 chu kỳ. [Mốc AF đã xác minh](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/commit/580281748f44996bbc3b89acece4671a9dfa4cb3) · [PR nháp #5](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/pull/5). [Đầu nhánh gồm bàn giao](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/commits/research/mcp-autonomous-rd-v3). Chưa merge hoặc phát hành. Package vẫn là 1.4.0, MIT. V3 là tên vòng nghiên cứu.

Giữ quyết định 2, tập trung kiểm tra hồi quy LAD từ XML. Ưu tiên ngăn kết luận đạt dựa trên dữ liệu không hợp lệ, tín hiệu cũ hoặc khối chưa thực thi. Giữ chế độ MCP chỉ đọc, hỗ trợ lấy thêm ca lỗi mà không cần tải timeline.

- 61 nhóm đạt, 1 bỏ qua, 0 lỗi. 45/45 phép rà soát riêng và 15/15 đột biến bị phát hiện. Kiểm hồi quy bằng mẫu tự tạo, rà cấu trúc thêm 25 tệp XML công khai. [Kết quả chi tiết](TEST-REPORT.md).
- Bước sử dụng đầu tiên là [thử đếm hai sản phẩm và đọc dây nối](START-HERE.md). Bước kiểm chứng tiếp theo cần [Windows và Siemens hợp lệ](validation/windows/README.md). Chưa có trace Siemens, dữ liệu nhà máy hay thử nghiệm nhu cầu trực tiếp.
- [Checkpoint](CHECKPOINT.md) · [Quyết định](DECISIONS.md) · [Tồn đọng](BACKLOG.md) · [Tiếp quản](HANDOVER.md). Các mục dưới đây là lịch sử V2.

# Tiến độ kiểm chứng · 27-12-2026 UTC

**Bàn giao ngoại tuyến hoàn tất.** Mã chạy gần nhất đã xác minh trên GitHub là [a808020](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/commit/a8080206166ed0cac04cab3578d0fe2519421c2c). [Commit mới nhất gồm hồ sơ](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/commits/research/mcp-product-validation-v2) · [Bắt đầu](START-HERE.md) · [Tiếp quản](HANDOVER.md) · [Kết quả](TEST-REPORT.md). Chưa merge hoặc phát hành.

Giữ MIT và 31/29 công cụ đầy đủ. Hướng đầu tư duy nhất là kiểm tra LAD từ XML. Mẫu thử đạt 43 nhóm, bỏ qua 1, lỗi 0. Chưa đo trên Siemens hoặc máy thật, chưa thử với người dùng. Không còn tiến trình cần giữ. Việc tiếp theo cần một môi trường Windows có license phù hợp và dữ liệu thử được phép dùng.

## Nhật ký lịch sử

Mốc 25247c59782df098099d710059ec26d202a322b2. Tra commit bằng git log --oneline -- PROJECT-STATE.md. Thứ tự từ cũ đến mới.
- A · [Kiểm toán](docs/validation/audit.md) · 39 đạt, 1 bỏ qua, 0 lỗi. 6/6 đối chứng âm.
- B · [Nhu cầu và nguồn](docs/validation/needs.md) · kế thừa A, chưa đổi mã.
- C · [Đối chứng](docs/validation/competition.md) · chạy rank.js, 9 hướng, 4 bộ trọng số. Kết quả A giữ nguyên.
- D · [Đặc tả và thử nhu cầu](docs/validation/decision.md) · chưa đổi mã, dùng chuẩn A.
- E · [Giao diện và nguồn Siemens](docs/validation/scan-checks.md) · 41 đạt, 1 bỏ qua codec, 0 lỗi. 6/6 chuẩn, 6/6 lỗi phát hiện.
- F · [Benchmark và nguồn](benchmarks/scan/README.md) · 42 đạt, 1 bỏ qua, 0 lỗi. 14/14 bắt lỗi, 0/14 báo sai trên dữ liệu tổng hợp.
- G · [Hồ sơ tiếp quản](HANDOVER.md) · đã xác nhận GitHub a00d60a, mã và kết quả F giữ nguyên. Đang kiểm tra khả năng truy vết.
- H · [Kết quả truy vết](TEST-REPORT.md) · 42/1/0, 14/14 vị trí ghi đúng. GitHub đã xác nhận b412075.
- I · [Chỉ đọc và hướng dẫn AI](START-HERE.md) · đã xác minh 0c681ac trên GitHub. 43 đạt, 1 bỏ qua, 0 lỗi.
- J · Đã kiểm tra từ archive sạch của a808020. Kết quả [43/1/0 và dữ liệu đối chứng](TEST-REPORT.md).
