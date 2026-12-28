# Bài đối chứng 8 chu kỳ cho Windows

Mục đích là kiểm tra sườn đầu tiên khi bit nhớ trong DB khởi tạo bằng 1 và bộ đếm không tăng lặp khi đầu vào giữ mức cao. Bản Linux đã kiểm tra bộ so CSV với dữ liệu tổng hợp. Chưa chạy launcher trên Windows, biên dịch đoạn Test Suite hoặc thu dữ liệu Siemens. Mọi kết quả trao đổi đều do người đo tự khai.

## Chuẩn bị

Dùng Node.js 24 và PowerShell, mở thư mục chứa Lab.cmd. Không cần npm install hay khóa. Lưu bảng và file thử ngoài repo. Hai lệnh đầu chỉ tạo tệp mới, không ghi đè. Có thể thay .\Lab.cmd bằng node .\lab.js.

```powershell
.\Lab.cmd init "$env:TEMP\lad-observed.csv"
.\Lab.cmd steps "$env:TEMP\lad-steps.txt"
.\Lab.cmd check "$env:TEMP\lad-observed.csv"
```

Lần kiểm tra tệp trống phải trả 2. Nếu thiếu môi trường có bản quyền phù hợp, giữ trạng thái chưa đo. Không kết nối PLC vật lý. Không dùng dữ liệu vận hành hoặc thêm thông tin nhận dạng máy vào CSV.

## Mẫu độc lập

Dùng bản sao dự án đào tạo tách mạng. Với V20, kiểm tra trước [CPU, firmware, Test Suite và PLCSIM Advanced được hỗ trợ](https://docs.tia.siemens.cloud/r/en-us/v20/tia-portal-test-suite/application-test/test-case-execution/introduction). Bật hỗ trợ mô phỏng cho dự án thử. Dùng S7-1500 tiêu chuẩn tương thích. Tạo hai Global DB và một FB LAD. OB1 gọi FB đúng một lần mỗi scan với cùng instance, không có nguồn ghi khác.

- DB_Lab chứa X, Reset, Rise, Fall, Q kiểu Bool và CV kiểu Int. Truyền X và Reset vào FB, nối bốn đầu ra về các biến cùng tên. Không dùng I/O phần cứng.
- DB_Edges có hai bit Bool Rising và Falling. Cả hai bằng TRUE ngay trước scan 1. Dùng hai địa chỉ riêng, không tái sử dụng.
- NW1 đưa X qua P_TRIG với bộ nhớ DB_Edges.Rising đến cuộn Rise.
- NW2 đưa X qua N_TRIG với bộ nhớ DB_Edges.Falling đến cuộn Fall.
- NW3 dùng IEC CTU kiểu Int trong vùng Static của FB. CU nhận X, R nhận Reset, PV bằng 2, lấy CV và Q. Khởi tạo instance mới và reset tại scan 1.

Kiểm tra tên biến và chế độ bằng [cú pháp Test Suite V20](https://docs.tia.siemens.cloud/r/en-us/v20/tia-portal-test-suite/application-test/basic-instructions), hai nguồn tra cứu 27-12-2026 UTC. File steps là bản nháp để rà soát trong một test case, có 8 STEP, mỗi bước RUN đúng một cycle rồi so 4 đầu ra. Kiểm tra biên dịch và ánh xạ trước khi thử trong môi trường ảo. Nếu phát sinh scan phụ, đổi instance giữa các bước, không ghi nhận được mọi giá trị hoặc phiên bản thiếu khả năng này, dừng và lưu sai khác riêng. Với V16 cần xác minh hỗ trợ phiên bản trước, không mặc định dùng được cú pháp V20. Không suy ra chu kỳ từ thời gian chờ hoặc Watch Table.

## Ghi độc lập và kiểm tra

Ghi X, Reset và bốn giá trị quan sát cuối từng scan từ runtime vào CSV gốc. Không điền từ bảng kỳ vọng hay suy ra số đo chỉ từ thông báo PASS. Dùng UTF-8, dấu phẩy, không dấu cách quanh trường, không sửa tiêu đề. Dòng 2 gồm nguồn plcsim-advanced, ngày đo YYYY-MM-DD, TIA 16 hoặc 20, số update, model CPU bắt đầu bằng 15 (ví dụ 1511-1 PN), firmware, phiên bản PLCSIM Advanced và phương pháp single-cycle. Hai phiên bản phần mềm/firmware cần dạng số chấm. Ghi 0/1 cho Bool, số nguyên Int cho CV. Nếu chỉ thử bộ so bằng dữ liệu tự tạo dùng synthetic, ngày và sáu trường NA.

|Scan|X|Reset|Rise|Fall|CV|Q|
|---:|---:|---:|---:|---:|---:|---:|
|1|0|1|0|1|0|0|
|2|1|0|1|0|1|0|
|3|1|0|0|0|1|0|
|4|0|0|0|1|1|0|
|5|1|0|1|0|2|1|
|6|0|0|0|1|2|1|
|7|0|1|0|0|0|0|
|8|1|0|1|0|1|0|

Bảng tính bằng tay. Scan 1 có sườn xuống do nhớ 1. Scan 3 không có sườn mới. Scan 5 vừa đạt ngưỡng. Scan 7 xóa đếm. Chạy lại lệnh check và xem $LASTEXITCODE. Mã 0 là trùng bảng, 1 là lệch đầu ra kèm vị trí, 2 là chưa đủ dữ liệu, sai đầu vào hoặc lỗi tệp. Bộ so kiểm hình thức, không xác thực nguồn, giấy phép, tương thích CPU hoặc năm sản xuất. Luôn trả independentlyVerified=false. Lưu riêng bản đo gốc và môi trường để đối chiếu nếu phát hiện sai khác.
