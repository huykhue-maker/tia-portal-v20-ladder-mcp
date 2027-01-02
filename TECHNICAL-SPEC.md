# Phạm vi và tiêu chí nghiệm thu

## DU · Chân Real và LReal khi CALL ghi trả

Khi strictSymbols và EN cùng bật, CALL kiểm các chân Output và InOut kiểu Real hoặc LReal đã nối. Kết quả phải là số hữu hạn. Đích ghi phải là biến hoặc phần tử mảng kiểu Real hoặc LReal như quy tắc của MOVE trong mô phỏng. Biến Int vẫn sai kiểu ngay cả khi kết quả là số nguyên.

Mỗi vòng quét kiểm kết quả và đích đã giải chỉ số trước khi sao chép bất kỳ đầu ra nào về khối gọi. Lỗi không hoàn tác thay đổi bên trong khối con. Nhánh tắt bỏ qua CALL. Khi tắt strictSymbols, cách ghi cũ được giữ nguyên. Phép kiểm này không mô phỏng việc làm tròn Real trên thiết bị.

## DT · Chân Bool khi CALL ghi trả

Khi strictSymbols và EN cùng bật, sau khi FC hoặc FB chạy, mô phỏng kiểm từng chân Output và InOut kiểu Bool được nối. Giá trị trả về phải là true, false, 0 hoặc 1. Đích phải là biến Bool ghi được hoặc một bit trong từ nhớ đã khởi tạo. Có thể ghi lần đầu vào một biến Bool chưa có giá trị. Biến Int chứa 0 hoặc 1 vẫn sai kiểu.

Mỗi vòng quét kiểm lại kết quả và từ nền của phần tử mảng được chọn. Nếu có lỗi, CALL chưa ghi trả bất kỳ đầu ra nào về khối gọi. Những thay đổi bên trong khối con đã chạy không được hoàn tác. Nhánh tắt bỏ qua lệnh gọi. Khi tắt strictSymbols, CALL giữ cách ghi cũ.

## DS · Chân Bool khi truyền vào CALL

Khi strictSymbols và EN cùng bật, CALL kiểm mỗi chân Input và InOut khai báo Bool theo quy tắc của `paramBool`. Biến phải có kiểu Bool và đã khởi tạo. Mô phỏng chấp nhận true, false và giá trị 0 hoặc 1 lưu trong biến Bool. Biến Int chứa 0 hoặc 1 vẫn sai kiểu. Hằng và điều kiện dùng chung quy tắc với chân điều khiển của SEL. Khi đọc một bit trong từ nhớ, từ nền phải có sẵn.

Mỗi lần gọi đều đọc lại dữ liệu theo chỉ số hiện tại. Nếu một chân sai, lỗi nêu tên khối con, chân và mạng gọi. Mô phỏng chưa tạo vùng nhớ FB mới, chưa cập nhật các chân đã lưu, chưa chạy FC hoặc FB và chưa ghi trả cho khối gọi. Nhánh tắt bỏ qua phép kiểm. Khi tắt strictSymbols, CALL giữ cách đọc cũ. DS chưa kiểm kiểu đích cho chân chỉ ghi Output kiểu Bool.

## DR · Miền số nguyên khi truyền vào CALL

Khi strictSymbols và EN cùng bật, trước mỗi lần gọi FC hoặc FB, mô phỏng đọc lại từng chân Input và InOut theo chỉ số hiện tại. Với chân thuộc bảng miền số nguyên của MOVE, nguồn phải có kiểu nguyên và giá trị đã khởi tạo. Giá trị phải là số nguyên an toàn của JavaScript, nằm trong miền của cả nguồn và chân nhận. Hằng số được kiểm theo kiểu và cơ số. Khi đọc một phần của từ nhớ, giá trị nền phải có sẵn.

Mô phỏng kiểm các đầu vào trước khi tạo vùng nhớ FB, cập nhật bất kỳ chân nào của khối con hoặc ghi nhận khối con đã chạy. Ví dụ, nếu chân thứ hai nhận 128 ở SInt, chân thứ nhất của FB vẫn giữ giá trị lần trước. Lỗi nêu khối con, tên chân, kiểu cần nhận và mạng gọi. Khi EN tắt, CALL bỏ qua các đầu vào. Khi tắt strictSymbols, mô phỏng không áp dụng phép kiểm miền này. Chiều ghi trả vẫn theo DQ.

## DQ · Miền số nguyên khi CALL ghi trả

Khi strictSymbols và EN cùng bật, mỗi lần FC hoặc FB chạy xong, CALL xác định các đích theo chỉ số hiện tại và kiểm chồng lấn trước khi ghi trả. Với chân Output hoặc InOut thuộc bảng miền nguyên của MOVE, kết quả phải là số nguyên biểu diễn chính xác trong miền an toàn của JavaScript và nằm trong miền nguyên của đích. Ví dụ, chân Int có thể ghi −128 hoặc 127 vào SInt. Nếu đích là một phần của từ nhớ, giá trị nền phải được khởi tạo.

Khi một kết quả vượt miền, lỗi nêu tên khối con, tên chân và mạng gọi. Không chân nào của lần gọi đó được ghi trả. Khối con đã chạy, mô phỏng không hoàn tác các thay đổi bên trong khối. Nhánh tắt và chế độ không bật strictSymbols giữ nguyên hành vi. Việc kiểm miền khi truyền đầu vào nằm ngoài phạm vi DQ.

## DP · Chân Output không phải văn bản ghi vào biến văn bản

Khi bật strictSymbols, ở lần đầu CALL có EN bật, mô phỏng kiểm kiểu khai báo của cả chân Output và biến nhận. Nếu một trong hai là văn bản, cả hai phải cùng loại String, WString, Char hoặc WChar. Với đích có chỉ số, dùng kiểu phần tử. String và String[n] cùng loại, sức chứa vẫn được kiểm riêng theo từng giá trị.

Nếu chân Output có kiểu khác loại văn bản của đích, mô phỏng báo tên khối, tên chân và kiểu cần ghi trước khi tạo vùng nhớ FB, chạy khối con hoặc ghi bất kỳ chân nào. Với InOut, giữ thông báo lỗi đầu vào khi chân không phải văn bản và lỗi đích khi chân là văn bản. Không đổi cách xử lý khi EN tắt, khi tắt strictSymbols hoặc khi cả hai phía đều không phải văn bản.

## DO · Kiểu văn bản ở đầu vào CALL

Khi bật strictSymbols, lần đầu nhánh CALL có EN bật, mô phỏng đối chiếu kiểu của từng nguồn với khai báo Input hoặc InOut của FC hoặc FB. Nếu một phía là văn bản, hai phía phải cùng loại String, WString, Char hoặc WChar. String và String[n] cùng loại. Với mảng, dùng kiểu phần tử. Biểu thức logic có kiểu Bool. Các cặp đều không phải văn bản nằm ngoài phép kiểm này.

Khi sai kiểu, lỗi nêu tên khối, chân và kiểu cần có, không ghi giá trị. Với InOut, lỗi đích văn bản theo quy tắc DN vẫn được báo trước. Mô phỏng kiểm xong các khai báo mới tạo hoặc dùng lại vùng nhớ FB, ghi nhận khối đã chạy và truyền giá trị. Nhánh tắt bỏ qua kiểm kiểu. Các lần gọi sau vẫn tính lại chỉ số và kiểm sức chứa theo giá trị từng lần.

## DN · Kiểu biến nhận chuỗi qua CALL

Khi bật strictSymbols, ở lần đầu nhánh CALL được bật, mô phỏng đối chiếu kiểu khai báo của từng chân Output hoặc InOut kiểu văn bản với kiểu đích trong khối gọi. Với mảng, dùng kiểu phần tử. Như với MOVE, String, WString, Char và WChar là bốn kiểu riêng. String và String[n] cùng kiểu, kể cả khi hai bên khác sức chứa. Mô phỏng vẫn kiểm sức chứa của giá trị trong từng lần truyền theo quy tắc DM.

Nếu kiểu không khớp, CALL báo tên khối, tên chân và kiểu cần ghi, không kèm giá trị. Lỗi xảy ra trước khi chạy các mạng của FC hoặc FB nên chưa chân nào ghi trả cho khối gọi. Nhánh tắt bỏ qua phép kiểm. Quy tắc này chưa kiểm kiểu truyền vào chân chỉ có chiều Input.

## DM · Ghi trả chuỗi qua CALL

Khi bật strictSymbols, sau mỗi lần FC hoặc FB chạy, mô phỏng kiểm chuỗi trả về qua Output và InOut theo sức chứa String[n] của cả chân và biến nhận. Mỗi phía có khai báo giới hạn đều phải chứa đủ số điểm mã Unicode của chuỗi. InOut được kiểm riêng khi truyền vào và khi ghi trả vì giá trị có thể thay đổi trong khối.

Nếu có chuỗi quá dài, mô phỏng báo tên khối, tên chân và giới hạn, không ghi nội dung chuỗi. Khi đó CALL chưa ghi trả bất kỳ chân nào cho khối gọi. Phép kiểm này không hoàn tác lệnh đã chạy bên trong khối. Mô phỏng tính lại chỉ số đích mỗi lần gọi và bỏ qua truyền tham số khi nhánh tắt. Chưa kiểm đầy đủ kiểu đích hoặc đối chiếu mã hóa trên Siemens.

## DL · Truyền chuỗi vào CALL

Khi bật strictSymbols, mỗi lần CALL thực thi, mô phỏng đọc một lần giá trị truyền vào chân Input hoặc InOut của FC hoặc FB. Trước khi gán cho khối được gọi, mô phỏng so số điểm mã Unicode với sức chứa String[n] của từng phía có khai báo giới hạn. Nếu vượt giới hạn nhỏ hơn, lỗi ghi tên khối được gọi, tên chân và sức chứa, không ghi nội dung chuỗi.

Kế hoạch CALL lưu giới hạn theo kiểu khai báo, không lưu giá trị hay địa chỉ đã giải chỉ số. Khi nhánh tắt, CALL bỏ qua bước truyền và kiểm này. Chưa kiểm chiều ghi trả đầu ra về biến đích tại CALL. Chưa đối chiếu với mã hóa trên Siemens.

## DK · Mẫu String[n] trong watch

Khi bật strictSymbols, mỗi biến String[n] trong danh sách `watch` được kiểm theo sức chứa đã khai báo sau từng vòng quét, kể cả khi tắt trace hoặc bảng sự kiện đã đầy. Kiểm cả giá trị cuối nếu bước gán cuối có `run` bằng 0. Khi so sánh với bản đối chứng, kiểm cả giá trị khởi tạo được lấy mẫu trước vòng đầu tiên. Lỗi ghi tên biến và sức chứa, không ghi nội dung chuỗi.

Khi danh sách trống hoặc không khai báo watch, các biến tự động đưa vào báo cáo không chịu thêm phép kiểm này. Việc gán một giá trị chưa được đọc rồi thay thế trước mẫu đầu vẫn được phép. Giữ nguyên kiểm chỉ số động. Mô phỏng đếm điểm mã Unicode, chưa đối chiếu với mã hóa trên Siemens.

## DJ · Chuỗi thực tế trong expect và until

Khi bật strictSymbols, mỗi lần so sánh trong `expect` hoặc `until` đều kiểm mẫu chuỗi theo sức chứa String[n] của biến. Nếu vượt giới hạn, báo `error` kèm bước, loại kiểm tra, tên biến, chữ `actual` và sức chứa. Một vòng sau ghi đè giá trị không làm mất lỗi. Nếu vừa đổi đầu vào và chưa quét, `until` vẫn đợi một vòng trước khi so sánh. Giữ nguyên phép kiểm giá trị mong đợi của DI.

Không kiểm thêm khi chỉ gán bằng init, set hoặc khi biến nằm trên nhánh tắt và không được so sánh. Chưa kiểm riêng mẫu do watch yêu cầu. Đếm điểm mã Unicode trong mô phỏng, chưa đối chiếu với mã hóa trên Siemens.

## DI · Sức chứa của giá trị mong đợi trong expect và until

Khi bật strictSymbols, mô phỏng kiểm chuỗi mong đợi theo kiểu String[n] của biến tại khối vào. Đếm điểm mã Unicode như EQ và NE. Kiểm một lần trước khi so sánh, kể cả khi `until` đặt thời gian chờ bằng 0. Vượt giới hạn thì trả `error` kèm bước, loại kiểm tra, tên biến và sức chứa. Chuỗi hợp lệ nhưng khác giá trị thực tế vẫn cho kết quả `failed` nếu điều kiện chưa đạt khi hết thời gian chờ.

Không thêm kiểm tra độ dài cho `init`, `set`, biến chưa dùng trên nhánh tắt, String không ghi giới hạn, Char hoặc WChar. Chưa kiểm sức chứa của mẫu thực tế mà `until` đọc trước khi có giá trị hợp lệ. Cách đếm này chỉ dùng trong mô phỏng, chưa đối chiếu với mã hóa của Siemens.

## DH · Sức chứa của toán hạng EQ và NE

Trong mô phỏng strictSymbols, khi kết quả logic đầu vào là đúng, EQ và NE kiểm chuỗi bên trái theo giới hạn khai báo riêng của IN1 và bên phải theo giới hạn riêng của IN2. Dùng chung cách đếm điểm mã Unicode của SEL và MOVE cho `String[n]` có n thập phân. Nếu vượt giới hạn, báo lỗi tại toán hạng tương ứng trước khi so sánh, kể cả khi hai chuỗi bằng nhau. Giữ nguyên khoảng trắng, số 0 ở đầu và dấu tổ hợp.

Khi tiếp điểm phía trước tắt, phép so sánh không đọc hai toán hạng. Không thêm giới hạn cho String không ghi độ dài, Char hoặc WChar. Chưa kiểm sức chứa của giá trị mong đợi trong expect và until. Đây là quy ước mô phỏng, chưa đối chiếu mã hóa trên Siemens.

## DG · Sức chứa của nguồn SEL và MOVE

Khi strictSymbols và EN cùng bật, SEL lấy giới hạn từ biến IN0 hoặc IN1 mà G chọn. MOVE lấy giới hạn từ biến nguồn. Với mỗi biến kiểu `String[n]` có n thập phân, lệnh dùng giới hạn nhỏ nhất của nguồn và các đích. Mô phỏng đếm điểm mã Unicode tối đa một lượt, giữ nguyên chuỗi nếu vừa chỗ. Nếu vượt giới hạn, lệnh báo lỗi trước khi ghi. Khi nguồn có giới hạn nhỏ nhất, kể cả khi bằng đích, thông báo chỉ rõ `SEL IN0`, `SEL IN1` hoặc `MOVE text input`. Nếu đích hẹp hơn thì báo lỗi đích.

SEL bỏ qua cả độ dài và giá trị của nguồn còn lại. Khi EN tắt, giữ nguyên đích. Không thêm giới hạn cho String không ghi độ dài, Char hoặc WChar. Quy tắc này áp dụng lúc sao chép, chưa kiểm riêng độ dài trong EQ và NE. Chưa đối chiếu bảng mã hoặc cách xử lý tràn của Siemens.

## DF · Sức chứa của đích SEL

Khi strictSymbols và EN cùng bật, SEL chọn IN0 nếu G tắt hoặc IN1 nếu G bật. Với đích `String[n]` có giới hạn thập phân, SEL dùng cùng phép đếm điểm mã Unicode như MOVE. Nếu giá trị được chọn dài quá n, lệnh báo `invalid SEL destination` trước khi ghi. Chuỗi vừa chỗ giữ nguyên khoảng trắng, dấu tổ hợp và số 0 đầu. Không kiểm độ dài nhánh còn lại.

Khi EN tắt, giữ nguyên giá trị đích. Không thay đổi chế độ strictSymbols tắt, String không ghi độ dài, Char hoặc WChar. Chưa kiểm sức chứa của biến nguồn. Quy ước mô phỏng này chưa đối chiếu bảng mã hay cách xử lý tràn của Siemens.

## DE · Sức chứa của đích MOVE

Với strictSymbols và EN cùng bật, MOVE kiểm từng biến đích rồi so độ dài giá trị nguồn với giới hạn nhỏ nhất trong các đích `String[n]`. Mô phỏng đếm điểm mã Unicode, giữ nguyên khoảng trắng và không chuẩn hóa chuỗi. Ví dụ `Á😀` vừa `String[2]`, còn `001` vượt giới hạn. Khi quá dài, lệnh báo `invalid MOVE destination` trước khi ghi bất kỳ đích nào. Không cắt chuỗi.

Chỉ áp dụng giới hạn khi đích khai báo n bằng chữ số thập phân. Giữ nguyên cách xử lý String không ghi độ dài, Char, WChar, SEL, EN tắt và strictSymbols tắt. Chưa kiểm sức chứa của biến nguồn. Đây là quy ước thử ngoại tuyến. Chưa mô phỏng bảng mã, số byte hay cách PLC xử lý tràn.

## DD · MOVE nguồn văn bản

Khi strictSymbols và EN cùng bật, MOVE yêu cầu biến nguồn String, Char hoặc WChar đã có giá trị chuỗi. Dùng chung quy tắc với SEL. Giữ nguyên chuỗi rỗng, chữ hoa và thường, khoảng trắng và số 0 đầu. Nguồn chưa khởi tạo hoặc hằng XML có kiểu văn bản gây lỗi `invalid MOVE text input`. Khi thiếu ConstantType, tiền tố STRING#, CHAR# hay WCHAR# cũng bị từ chối.

Mọi đích phải là biến cùng loại văn bản với nguồn. Kiểm tất cả trước khi ghi đích đầu tiên. Đích khác loại, lát cắt hoặc hằng gây lỗi `invalid MOVE destination`. EN tắt giữ nguyên đích. strictSymbols tắt giữ cách xử lý cũ. String[8] và String[12] cùng được xem là String. Chưa mô phỏng sức chứa, mã hóa, đệm hay cắt chuỗi trên PLC. Chưa đối chiếu Siemens.

## DC · MOVE nguồn DInt và các kiểu nguyên cùng cơ chế

Khi strictSymbols và EN cùng bật, MOVE kiểm miền của SInt, Int, DInt, LInt, USInt, UInt, UDInt, ULInt, Byte, Word, DWord và LWord. DInt nhận số nguyên từ −2147483648 đến 2147483647. Với kiểu 64 bit, chỉ mô phỏng số nguyên an toàn của JavaScript. Hằng có kiểu khai báo phải khớp tiền tố nếu có. Khi thiếu ConstantType, chỉ suy ra kiểu nguyên từ tiền tố kiểu, kể cả B#, W#, DW# và LW#. Nguồn chưa khởi tạo, hằng sai hoặc lát cắt thiếu giá trị nền gây lỗi `invalid MOVE integer input`.

Kiểm mọi đích trước khi ghi. Chỉ chấp nhận biến thuộc các kiểu trên chứa được giá trị nguồn. Ví dụ DInt bằng 32767 ghi được vào Int, còn 32768 gây lỗi `invalid MOVE destination`. Lát cắt đích cần giá trị nền nguyên đã khởi tạo để giữ các bit khác. EN tắt giữ đích. strictSymbols tắt giữ xử lý cũ. Chưa xác minh trên Siemens.

## DB · MOVE nguồn S5Time

Khi strictSymbols và EN cùng bật, MOVE dùng quy tắc S5Time của SEL. Giá trị trong bộ nhớ tính theo mili giây. Nguồn phải được khởi tạo và biểu diễn chính xác bằng 0 đến 999 bước ở ít nhất một thang 10, 100, 1000 hoặc 10000 mili giây. Ví dụ 9990 và 10000 hợp lệ, 10010 bị từ chối. Không làm tròn. Tiền tố S5T# hoặc S5TIME# xác định kiểu khi XML thiếu ConstantType và phải khớp khi có ConstantType. Nguồn sai gây lỗi `invalid MOVE duration input`.

Mọi đích phải là biến S5Time. Kiểm tất cả trước khi ghi. Hằng, lát cắt và đích khác kiểu kể cả Time hoặc LTime gây lỗi `invalid MOVE destination`. Khi EN tắt, đích giữ nguyên. Khi strictSymbols tắt, giữ xử lý cũ. Chưa xác minh chuyển kiểu trên Siemens.

## DA · MOVE nguồn Time và LTime

Khi strictSymbols và EN cùng bật, MOVE dùng chung quy tắc thời lượng với SEL. Biến nguồn phải được khởi tạo. Time nhận số nguyên mili giây từ −2147483648 đến 2147483647. LTime yêu cầu giá trị quy đổi được sang số nguyên nano giây an toàn của JavaScript và đổi ngược đúng giá trị ban đầu. Tiền tố T#, TIME#, LT# hoặc LTIME# xác định kiểu khi XML thiếu ConstantType và phải khớp khi có ConstantType. Nguồn sai gây lỗi `invalid MOVE duration input`.

Mọi đích phải là biến Time hoặc LTime biểu diễn được giá trị nguồn. Kiểm tất cả trước khi ghi. Hằng, lát cắt, sai kiểu hoặc vượt miền đích gây lỗi `invalid MOVE destination`. EN tắt giữ đích. strictSymbols tắt giữ xử lý cũ. Chưa xác nhận chuyển kiểu trên Siemens.

## CZ · MOVE nguồn Real và LReal

Khi strictSymbols và EN cùng bật, MOVE yêu cầu biến Real hoặc LReal đã khởi tạo và có giá trị hữu hạn. Hằng thập phân có thể dùng số mũ và dấu gạch dưới giữa hai chữ số. Tiền tố REAL# hoặc LREAL# xác định kiểu khi XML thiếu ConstantType và phải khớp khi có ConstantType. Nguồn sai gây lỗi `invalid MOVE real input`.

Dùng chung quy tắc đích với SEL Real và LReal. Kiểm mọi đích trước khi ghi, kể cả đích thứ hai. Hằng, lát cắt hay biến khác kiểu Real và LReal gây lỗi `invalid MOVE destination`. EN tắt giữ đích. strictSymbols tắt giữ xử lý cũ. Mô phỏng dùng số hữu hạn JavaScript, chưa mô phỏng làm tròn Real 32 bit hay xác nhận chuyển kiểu trên Siemens.

## CY · MOVE nguồn Int

Khi bật strictSymbols và EN, MOVE yêu cầu nguồn Int đã khởi tạo, nguyên và trong khoảng −32768 đến 32767. Áp dụng cho biến Int, hằng khai báo Int và hằng có tiền tố INT# khi XML bỏ kiểu. Không tự gán kiểu Int cho hằng thiếu cả kiểu lẫn tiền tố. Nguồn sai gây lỗi `invalid MOVE integer input`.

Trước khi ghi, kiểm từng đích theo quy tắc đích nguyên của SEL. Giá trị phải nằm trong miền của từng đích. Ghi vào lát cắt cần giá trị nền nguyên đã khởi tạo. Ví dụ 255 có thể ghi vào một Byte, còn 256 bị chặn. Đích là hằng, khác kiểu nguyên hoặc ngoài miền đều gây lỗi `invalid MOVE destination`. EN tắt giữ đích, strictSymbols tắt giữ xử lý cũ. Quy tắc này áp dụng cho mô phỏng ngoại tuyến, chưa xác nhận chuyển kiểu trên Siemens.

## CX · MOVE nguồn Bool

Khi bật strictSymbols và EN, MOVE đọc một lần giá trị nguồn Bool đã khởi tạo. Hằng Bool nhận TRUE, FALSE, 1 hoặc 0 với tiền tố BOOL# tùy chọn. Khi XML không khai báo kiểu hằng, chỉ nhận diện nguồn Bool qua TRUE, FALSE hoặc tiền tố BOOL#. Nguồn Bool không hợp lệ gây lỗi `invalid MOVE input`.

Mọi đích phải là biến Bool hoặc bit của một giá trị nguyên đã khởi tạo. Không cho ghi vào hằng. Nếu một đích sai kiểu, báo `invalid MOVE destination` trước khi ghi đích đầu tiên. Với EN tắt, MOVE giữ nguyên đích. Giữ cách xử lý cũ khi tắt strictSymbols hoặc khi nguồn có kiểu khác. Đây là quy tắc mô phỏng ngoại tuyến, chưa xác nhận khả năng biên dịch trên Siemens.

## CW · SEL S5Time

Khi strictSymbols và EN cùng bật, SEL S5Time yêu cầu nguồn được G chọn đã khởi tạo và đích ghi được, cả hai cùng kiểu S5Time. Hằng có thể mang kiểu qua XML hoặc tiền tố S5T# hay S5TIME#. Nếu có cả hai thì kiểu phải khớp. Mô phỏng lưu mili giây và chỉ nhận giá trị bằng 0 đến 999 lần một đơn vị 10, 100, 1.000 hoặc 10.000 mili giây. Ví dụ 10.000 ms hợp lệ với 100 nhịp 100 ms, còn 10.010 ms gây lỗi đầu vào do không có cách biểu diễn chính xác.

Khi EN tắt, SEL giữ nguyên đích. SEL Time và LTime cùng các chân PT và ET vẫn giữ miền cũ. Chưa mô phỏng mã nhị phân của S5Time hay đối chiếu trên Siemens.

## CV · SEL Time và LTime

Trong strictSymbols, khi EN bật, SEL chỉ đọc đầu vào do G chọn. Giá trị phải biểu diễn được ở cả kiểu nguồn, kiểu của SEL và kiểu đích. Time dùng mili giây nguyên từ −2147483648 đến 2147483647. LTime dùng mili giây trong mô hình Number và kiểm đổi qua số nguyên nano giây an toàn. Hằng cần đơn vị và kiểu Time hoặc LTime từ XML hay tiền tố T#, TIME#, LT# hoặc LTIME#. Nếu có cả hai thì kiểu phải khớp. Biến nguồn phải được khởi tạo.

SEL cho phép 0 và thời lượng âm. PT của bộ định thời vẫn phải dương và ET không âm. Ví dụ LT#500us đi qua SEL LTime có thể ghi vào LTime. Đích Time sẽ gây lỗi `invalid SEL destination` vì phải làm tròn. Nếu chọn giá trị đó ở SEL Time thì lỗi ở IN0 hoặc IN1. Không ghi đích khi EN tắt. Giữ cách xử lý cũ khi không bật strictSymbols. Chưa kiểm S5Time hoặc đối chiếu với Siemens.

## CU · SEL văn bản

Khi bật strictSymbols và EN, SEL String, Char và WChar chỉ đọc biến do G chọn. Biến này phải có giá trị chuỗi và cùng loại văn bản với SEL. Đích phải là biến cùng loại, có thể ghi lần đầu khi chưa khởi tạo. Không tự đổi Char sang String hoặc ngược lại. Lỗi `invalid SEL IN0` hoặc `invalid SEL IN1` chỉ đầu vào không hợp lệ. Đích sai kiểu, hằng hoặc lát gây lỗi `invalid SEL destination` trước khi ghi.

Khi EN tắt, đích giữ nguyên. Chế độ không bật strictSymbols giữ cách xử lý cũ. Mô hình sao chép chính xác chuỗi JavaScript, gồm khoảng trắng, số 0 ở đầu và chuỗi rỗng. String[8] và String[12] cùng được xem là String. Chưa kiểm độ dài, cách đệm, cắt chuỗi, mã hóa PLC hay hằng văn bản. Chưa đối chiếu Siemens.

## CT · SEL Real và LReal

Trong strictSymbols, khi EN bật, SEL Real và LReal chỉ đọc đầu vào do G chọn. Cho phép số hữu hạn từ Real, LReal, nhóm số nguyên, chuỗi bit và hằng số. Lát cần giá trị gốc đã khởi tạo. Nếu chọn Bool, thời lượng hoặc biến chưa gán, báo lỗi ở IN0 hoặc IN1. Đích phải là biến Real hoặc LReal, có thể ghi lần đầu dù chưa khởi tạo. Đích là hằng, lát hoặc biến khác kiểu đều gây lỗi `invalid SEL destination` trước khi ghi.

Khi EN tắt, giữ giá trị cũ. Giữ cách xử lý cũ khi tắt strictSymbols. Cả hai kiểu số thực dùng Number hữu hạn của JavaScript. Chưa mô phỏng làm tròn riêng theo độ rộng Real trên PLC, chưa đối chiếu Siemens.

## CS · Đích SEL số nguyên và chuỗi bit

Trong strictSymbols, khi EN bật và SEL có kiểu nguyên hoặc chuỗi bit, kiểm đích theo cùng quy tắc với CV sau khi kiểm đầu vào được chọn. Đích phải là biến nguyên hoặc chuỗi bit chứa được giá trị được chọn ở vòng quét đó. Có thể khởi tạo bằng cách ghi cả biến. Ghi lát byte, word hoặc dword cần dữ liệu gốc đã khởi tạo. Từ chối hằng, lát bit, biến sai kiểu và giá trị ngoài miền đích với lỗi `invalid SEL destination`. Ví dụ SEL Int có thể ghi 127 vào SInt nhưng bị chặn nếu G đổi và chọn 128.

Giữ nguyên các phép kiểm đầu vào, quy tắc CV và cách xử lý khi EN tắt hoặc không bật strictSymbols. Đây là quy ước của mô phỏng ngoại tuyến, chưa xác nhận trên Siemens.

## CR · Đầu vào và đích SEL kiểu Bool

Trong strictSymbols, khi mạng cho phép SEL kiểu Bool chạy, đọc G một lần và chỉ kiểm đầu vào được chọn, IN0 khi G tắt hoặc IN1 khi G bật. Đầu vào phải có giá trị bit hợp lệ. Kiểm đích trước khi ghi, kể cả khi ca thử chỉ theo dõi đầu ra khác. Cho phép biến Bool nguyên vẹn chưa gán hoặc lát bit có dữ liệu gốc đã khởi tạo. Từ chối đích là hằng, biến sai kiểu, lát byte hoặc lát bit thiếu dữ liệu gốc. Lỗi nêu SEL và chân IN0, IN1 hoặc destination.

Giữ nguyên xử lý khi mạng tắt, khi tắt strictSymbols và với các kiểu SEL khác. Chưa xác nhận trên Siemens.

## CQ · Đầu ra Bool của bộ đếm và bộ định thời

Trong strictSymbols, kiểm kiểu đích tại mỗi lần ghi QU hoặc QD của bộ đếm và Q của bộ định thời, kể cả khi đầu vào tắt. Cho phép ghi vào biến Bool nguyên vẹn chưa gán hoặc lát bit có dữ liệu gốc đã khởi tạo. Từ chối hằng, biến sai kiểu và lát bit thiếu dữ liệu gốc. Lỗi nêu tên lệnh và chân.

Giữ quy tắc tính giá trị, nhánh logic nối tiếp, chân bỏ trống và chế độ không nghiêm ngặt. Đầu ra Q thay thế của CTU hoặc CTD trong XML tiếp tục dùng ánh xạ QU hoặc QD của bộ đọc mô phỏng. Chưa xác nhận trên Siemens.

## CP · Đầu ra giá trị đếm

Trong strictSymbols, mỗi lần CTU, CTD hoặc CTUD ghi CV, đích phải là biến số nguyên hoặc chuỗi bit được mô phỏng hỗ trợ và chứa được giá trị đếm hiện tại. Ví dụ bộ đếm Int có thể ghi 127 vào SInt nhưng khi tăng lên 128 sẽ báo lỗi trước khi ghi. Giá trị âm không ghi được vào đích không dấu. Đích 64 bit vẫn giới hạn ở số nguyên an toàn của Number.

Cho phép khởi tạo bằng cách ghi cả biến. Ghi lát byte, word hoặc dword yêu cầu giá trị gốc đã khởi tạo để giữ các bit còn lại. Từ chối hằng và lát bit. Giữ cách đếm, ngưỡng PV, hành vi khi bỏ trống CV hoặc tắt strictSymbols. Đây là quy ước của mô phỏng ngoại tuyến, chưa xác nhận trên Siemens.

## CO · Đầu ra thời gian đã trôi qua

Trong strictSymbols, mỗi lần TON, TONR, TP hoặc TOF ghi ET, đích phải là biến Time hoặc LTime biểu diễn được giá trị tại vòng quét đó. ET có thể bằng 0 ngay cả khi PT chưa được lấy mẫu. Đích Time nhận mili giây nguyên đến 2147483647, đích LTime dùng cùng giới hạn nano giây như PT. Nếu giá trị vượt miền hoặc phải làm tròn, mô phỏng báo lỗi trước khi ghi ET. Ví dụ, với bộ định thời LTime và PT bằng LT#500us, đích Time nhận được giá trị đầu tiên bằng 0 nhưng không chứa được 0,5 ms khi hết giờ.

Không bắt buộc nối ET. Giữ thời điểm lấy mẫu PT, cách tính Q và hành vi khi tắt strictSymbols. Phạm vi chỉ gồm mô phỏng ngoại tuyến.

## CN · Thời gian đặt trước của bộ định thời

Với strictSymbols, mỗi lần TON, TONR, TP hoặc TOF lấy mẫu PT, nguồn phải là Time hoặc LTime có giá trị dương trong miền của cả nguồn và bộ định thời. Time dùng mili giây nguyên đến 2147483647. LTime giới hạn ở số nano giây biểu diễn an toàn trong mô hình. Hằng phải ghi đơn vị và có kiểu từ XML hoặc tiền tố T#, TIME#, LT# hay LTIME#. Nếu có cả hai, kiểu phải khớp. Ví dụ, dùng `PT=T#100ms` thay cho `PT=100`.

Giữ các thời điểm lấy mẫu hiện có. Thay đổi PT trong lúc bộ định thời đang chạy không rút ngắn khoảng đã lấy mẫu. Ngoài strictSymbols vẫn dùng cách đọc cũ. Quy tắc chỉ áp dụng cho mô phỏng ngoại tuyến.

## CM · Giá trị đặt trước của bộ đếm

Với strictSymbols, CTU, CTD và CTUD kiểm toán hạng PV mỗi vòng quét, kể cả khi ngõ đếm tắt. Nguồn phải thuộc nhóm số nguyên hoặc chuỗi bit có miền nguyên được bộ mô phỏng hỗ trợ. Kiểm cú pháp và miền của hằng theo kiểu nguồn, kiểm giá trị của biến và yêu cầu dữ liệu gốc khi đọc lát. Từ chối nguồn Real, LReal hoặc Time ngay cả khi giá trị là 1.

Giữ kiểm tra miền của bộ đếm có dấu hoặc không dấu 8, 16 hoặc 32 bit sau khi đọc nguồn. Nguồn và bộ đếm có thể khác độ rộng nếu giá trị hợp lệ trong cả hai miền. Giữ cách đọc cũ ngoài strictSymbols. Phạm vi này chỉ áp dụng cho mô phỏng ngoại tuyến.

## CL · Chân điều khiển của bộ đếm

Trong strictSymbols, kiểm R của CTU và CTUD, LD của CTD và CTUD, CD của CTUD ở từng vòng quét. Nếu chân bỏ trống, dùng false. Nếu đã nối, cần hằng Bool, biến Bool có giá trị, bit X có dữ liệu gốc hoặc biểu thức logic hợp lệ. Ví dụ, với R nối biến Reset, phải đặt giá trị đầu cho Reset kể cả khi chưa có xung đếm. Lỗi ghi rõ bộ đếm và chân sai, ví dụ `invalid CTU R`.

Giữ thứ tự ưu tiên đặt lại rồi nạp của CTUD và quy tắc hai sườn đồng thời triệt tiêu nhau. Khi tắt strictSymbols, giữ cách mô phỏng cũ. Chưa xác nhận trên Siemens.

## CK · Chân đặt lại của TONR

Trong mô phỏng strictSymbols, khi bỏ trống chân R của TONR, tín hiệu đặt lại mặc định là false. Khi đã nối R, phải cấp hằng Bool, biến Bool có giá trị, bit X có dữ liệu gốc hoặc biểu thức logic có các đầu vào hợp lệ. Kiểm R ở mỗi vòng quét, kể cả khi IN tắt hay Q đã bật. Báo lỗi `invalid TONR R` khi dùng số hoặc chuỗi trực tiếp, lát byte hay biến Bool chưa khởi tạo. Với nhánh song song, vẫn kiểm tiếp điểm còn lại dù nhánh đầu đã dẫn điện.

Trong các kịch bản trước đây từng dựa vào giá trị mặc định của một biến nối R, cần đặt giá trị đầu cho biến đó. Khi tắt strictSymbols, giữ cách mô phỏng cũ. Chưa xác nhận trên Siemens.

## CJ · Bộ nhớ sườn

Trong mô phỏng strictSymbols, PCONTACT và NCONTACT lưu tín hiệu vào, RTRIG và FTRIG lưu kết quả logic đầu vào. Cả bốn lệnh kiểm bit nhớ trước khi cập nhật, kể cả khi nhánh khác đã quyết định đầu ra. Dùng biến Bool hoặc bit X của biến nguyên đã có giá trị. Báo lỗi nếu dùng hằng, biến số, chuỗi hoặc lát byte trực tiếp làm bit nhớ.

Ở vòng đầu, một biến Bool nguyên vẹn chưa gán vẫn cho mức trước bằng false. Nếu lệnh nằm trong biểu thức cấp cho chân yêu cầu khởi tạo, giữ yêu cầu này và báo lỗi theo tên chân. Giữ cách mô phỏng cũ khi tắt strictSymbols. Chưa xác nhận trên Siemens.

## CI · Tín hiệu của tiếp điểm sườn

Khi mô phỏng dự án với strictSymbols, PCONTACT và NCONTACT kiểm tín hiệu trước khi đọc và cập nhật bit nhớ. Tín hiệu chấp nhận hằng Bool, biến Bool hoặc bit X có dữ liệu biến gốc. Loại biến nguyên, thực, chuỗi và lát byte dùng trực tiếp thay tín hiệu, kể cả khi giá trị hiện tại là 0 hoặc 1. Kiểm cả khi nhánh nối tiếp đã tắt hoặc nhánh song song đã dẫn điện.

Biến Bool nguyên vẹn chưa gán vẫn mặc định false khi dùng làm tín hiệu ngoài chân yêu cầu khởi tạo. Nếu tiếp điểm nằm trong biểu thức cấp cho chân có yêu cầu riêng như G của SEL, giữ yêu cầu khởi tạo và báo lỗi theo tên chân. Chế độ không bật strictSymbols giữ cách xử lý cũ. CI chưa kiểm kiểu bit nhớ sườn ngoài các chân đã kiểm. Chưa xác nhận trên Siemens.

## CH · Tiếp điểm thường mở và thường đóng

Trong mô phỏng dự án bật strictSymbols, NO và NC kiểm tra toán hạng Bool trước khi tính tín hiệu. Chấp nhận hằng Bool và giá trị Bool hoặc 0, 1 của biến khai báo Bool. Loại biến số nguyên, số thực, chuỗi và lát byte dùng trực tiếp thay bit. Kiểm cả khi tín hiệu vào đã tắt hoặc một nhánh song song khác đã dẫn điện.

Tiếp điểm thường vẫn đọc biến Bool chưa gán là false, ví dụ cuộn dây hồi tiếp ở vòng quét đầu. Bit X cần dữ liệu số nguyên của biến gốc. Khi tiếp điểm cấp tín hiệu cho chân có quy tắc khởi tạo riêng như G của SEL, giữ yêu cầu đó và báo lỗi theo tên chân. Chế độ không bật strictSymbols giữ cách mô phỏng cũ. CH chưa mở rộng kiểm tra cho PCONTACT và NCONTACT ngoài các chân đã kiểm. Chưa xác nhận trên Siemens.

## CG · Đích cuộn dây

Trong mô phỏng dự án bật strictSymbols, COIL, NCOIL, SET và RESET yêu cầu đích Bool có thể ghi. Loại hằng, biến số nguyên, số thực, chuỗi và lát byte dùng thay bit. Việc chỉ theo dõi đích qua watch không bỏ qua kiểm tra. COIL và NCOIL ghi mỗi vòng quét. SET và RESET vẫn kiểm kiểu đích khi tín hiệu tắt, nhưng chỉ ghi khi tín hiệu bật.

Lần ghi đầu có thể khởi tạo cả biến Bool. Khi ghi một bit X, cần giá trị nguyên của biến gốc để bảo toàn các bit còn lại. Nếu SET hoặc RESET chưa tác động, có thể cấp giá trị gốc ở vòng quét sau, trước khi ghi. Chế độ không bật strictSymbols giữ cách xử lý cũ. Phạm vi này chưa kiểm kiểu tiếp điểm đầu mạng và chưa được xác nhận trên Siemens.

## CF · Đích Q của chốt SR và RS

Trong dự án strictSymbols, nếu chốt có đích Q riêng thì kiểm đích trước khi cập nhật bit nhớ. Q nhận kết quả mỗi vòng quét, kể cả khi cả hai chân tắt và chốt giữ trạng thái. Vì vậy có thể ghi lần đầu vào một biến Bool chưa khởi tạo. Khi ghi một bit X phải có giá trị nguyên của biến gốc để bảo toàn các bit khác. Từ chối hằng, lát byte, biến số và chuỗi dùng trực tiếp làm Q dù kịch bản chỉ theo dõi Q qua watch.

Nếu bỏ đích Q riêng, chốt vẫn chuyển tín hiệu cho phần tử nối tiếp. CF chưa kiểm kiểu đích của cuộn dây nối sau chốt. Chế độ không bật strictSymbols giữ cách mô phỏng cũ. Chưa xác nhận trên Siemens.

## CE · Bit nhớ của chốt SR và RS

Trong dự án strictSymbols, chốt cần biến nhớ Bool có thể ghi. Không dùng hằng, biến số, chuỗi hoặc cả byte làm bit nhớ. Khi cả hai chân tắt, kiểm giá trị đang giữ trước khi đọc Q. Khi có tín hiệu ghi, chốt có thể khởi tạo trực tiếp biến Bool chưa có giá trị. Thứ tự ưu tiên của chân phụ giữ nguyên.

Khi chốt dùng một bit X, từ chối nếu chưa có giá trị nguyên cho biến gốc, kể cả khi ghi. Việc cập nhật bit cần giữ các bit còn lại và dấu của biến gốc. Dự án không bật strictSymbols vẫn xử lý như trước. CE chưa kiểm kiểu biến nối riêng vào Q. Chưa xác nhận trên Siemens.

## CD · Chân phụ của chốt SR và RS

Trong dự án strictSymbols, kiểm chân R1 của SR và S1 của RS theo quy tắc Bool như G của SEL. Báo lỗi nêu tên lệnh và chân nếu biến sai kiểu, thiếu giá trị, hằng sai hoặc bộ nhớ sườn là hằng. Kiểm cả tiếp điểm trong nhánh nối tiếp và song song. Phép so sánh giữ kiểu riêng. Mỗi biểu thức chỉ chạy một lần mỗi vòng quét.

Khi chân chính tắt, chân phụ vẫn có thể đổi bit nhớ nên vẫn được kiểm. Khi cả hai tắt, chốt giữ trạng thái. Khi cả hai bật, R1 đặt lại SR và S1 đặt RS. Dự án không bật strictSymbols giữ cách xử lý cũ. Phạm vi CD chỉ gồm chân phụ, chưa kiểm kiểu bit nhớ của chính chốt. Chưa đối chiếu Siemens.

## CC · Tiếp điểm trong biểu thức cấp cho G của SEL

Khi strictSymbols và EN cùng bật, áp dụng quy tắc Bool của CB cho từng tiếp điểm NO, NC, PCONTACT, NCONTACT trong biểu thức cấp cho G. Kiểm cả nhánh nối tiếp và song song, kể cả khi tiếp điểm khác đã quyết định kết quả. Bộ nhớ sườn của PCONTACT, NCONTACT, RTRIG và FTRIG cần một bit đã khởi tạo. Từ chối hằng ở vị trí bộ nhớ vì không thể lưu trạng thái giữa hai vòng quét. Tính biểu thức một lần để mỗi lệnh bắt sườn chỉ cập nhật bộ nhớ một lần.

Phép so sánh vẫn kiểm dữ liệu theo kiểu toán hạng của chính nó. Khi EN tắt, SEL giữ OUT và không đọc G. Giữ cách xử lý cũ khi tắt strictSymbols và với tiếp điểm ngoài biểu thức cấp cho G của SEL. Chưa thử trên Siemens.

## CB · Chân G nối trực tiếp của SEL

Khi strictSymbols và EN cùng bật, kiểm G trước khi đọc đầu vào được chọn. Biến cấp trực tiếp cho G phải có kiểu Bool và giá trị true, false, 0 hoặc 1. Có thể lấy một bit X từ vùng nhớ đã khởi tạo. Nếu thiếu giá trị gốc thì báo lỗi. Hằng Bool hoặc hằng tự suy kiểu nhận TRUE, FALSE, 0 và 1, kể cả dạng có tiền tố BOOL#. G bằng false chọn IN0, true chọn IN1.

Khi EN tắt, bỏ qua G và giữ OUT. Giữ cách xử lý cũ cho biểu thức logic và cho dự án tắt strictSymbols. CB chưa kiểm kiểu từng tiếp điểm bên trong biểu thức cấp cho G. Đây là quy ước mô phỏng ngoại tuyến, chưa xác nhận trên Siemens.

## CA · Chọn dữ liệu nguyên với SEL

Khi EN bật, SEL đọc IN0 nếu G tắt hoặc IN1 nếu G bật. Nếu value_type là kiểu nguyên, mô phỏng kiểm giá trị vừa chọn trước khi ghi OUT. Tên kiểu không phân biệt hoa thường. Từ chối Bool, số có phần lẻ và số vượt miền khai báo hoặc miền nguyên an toàn của Number. Khi G đổi, kiểm đầu vào mới ở chính vòng quét đó. Bỏ qua giá trị của chân còn lại.

Khi EN tắt, SEL bỏ qua cả hai đầu vào và giữ OUT. Với kiểu Real, LReal, String và Bool, giữ cách sao chép cũ, kể cả phần lẻ và số 0 đầu chuỗi. Phạm vi kiểm mới chỉ gồm dữ liệu nguyên được chọn. Chưa xác nhận mô hình này trên Siemens.

## BZ · So sánh và kiểm khoảng

Khi dòng logic đi vào điều kiện là true và SrcType là kiểu nguyên, mô phỏng kiểm cả hai toán hạng của EQ, NE, LT, LE, GT và GE. Với IN_RANGE và OUT_RANGE, kiểm đủ MIN, giá trị và MAX trước khi xét điều kiện. Ví dụ, ngay cả khi giá trị đã nhỏ hơn MIN, MAX vẫn phải đúng kiểu. Tên kiểu không phân biệt hoa thường. Từ chối Bool, số có phần lẻ và số vượt miền đã khai báo hoặc miền nguyên an toàn của Number.

Khi dòng logic đầu vào là false, điều kiện trả false và bỏ qua việc đọc các chân đó. IN_RANGE nhận cả hai điểm biên. Real và LReal vẫn cho phép số lẻ. So sánh chuỗi trong dự án kiểm nghiêm ngặt vẫn phân biệt `001` với `1` và chỉ hỗ trợ EQ hoặc NE. Đây là quy ước mô phỏng ngoại tuyến, chưa đối chiếu với Siemens.

## BY · Phép toán một đầu vào

Khi EN bật, SQRT, EXP, LN, SIN, COS, TAN, ASIN, ACOS và ATAN dùng cùng quy tắc kiểm đầu vào nguyên như ABS và SQR. Đọc SrcType không phân biệt hoa thường. Từ chối Bool, số có phần lẻ và số vượt miền đã khai báo hoặc miền nguyên an toàn của Number. Giữ phép tính số thực cho Real và LReal.

Với kiểu nguyên, cắt phần lẻ của kết quả về phía 0. Khi SQRT trả số nguyên có bình phương lớn hơn đầu vào, giảm kết quả đi một để bù sai số làm tròn của Number. Tràn ở kiểu 8, 16 hoặc 32 bit hạ ENO. Với LInt, ULInt và LWord, báo lỗi nếu kết quả sau khi cắt không phải số nguyên an toàn hoặc âm với kiểu không dấu. Khi EN tắt hoặc căn bậc hai có đối số âm hợp lệ, giữ giá trị đích. Đây là quy ước của mô phỏng ngoại tuyến. Chưa xác nhận tổ hợp kiểu và phép toán nào được Siemens hỗ trợ.

## BX · Kiểu nguồn của bốn phép làm tròn

Khi EN bật và SrcType là kiểu nguyên, mô phỏng kiểm đầu vào TRUNC, ROUND, CEIL và FLOOR ở mỗi scan trước khi làm tròn. Báo lỗi khi đầu vào là Bool, có phần lẻ, ngoài miền kiểu nguồn hoặc ngoài miền nguyên an toàn của Number. Khi EN tắt, bỏ qua phép kiểm và giữ giá trị đích. Với nguồn Real và LReal, TRUNC vẫn cắt phần lẻ, ROUND chọn số chẵn khi cách đều, CEIL làm tròn lên và FLOOR làm tròn xuống. Đây là quy tắc mô phỏng ngoại tuyến, chưa xác nhận trên Siemens.

## BW · Kiểu nguồn của SCALE_X

Khi EN bật, SCALE_X kiểm VALUE theo SrcType và hai cận theo DestType. Nếu nguồn khai báo kiểu nguyên, mỗi scan đều từ chối Bool, giá trị lẻ, giá trị ngoài miền kiểu nguồn hoặc ngoài miền nguyên an toàn của Number. Hai cận bằng nhau vẫn phải kiểm VALUE. Nguồn Real và LReal vẫn nhận tỷ lệ lẻ kể cả khi đích là Int. Không giới hạn tỷ lệ trong đoạn từ 0 đến 1. Khi EN tắt, mô phỏng giữ giá trị đích và bỏ qua phép kiểm. Quy tắc này chỉ áp dụng cho mô phỏng ngoại tuyến, chưa xác nhận trên Siemens.

## BV · Hai cận của SCALE_X

Khi EN bật và DestType là kiểu nguyên, mô phỏng kiểm cả MIN và MAX trước khi nội suy. Báo lỗi nếu cận là Bool, có phần lẻ, vượt miền kiểu đích hoặc vượt miền nguyên an toàn của Number. VALUE vẫn nhận tỷ lệ lẻ với nguồn Real. Khi EN tắt, bỏ qua phép kiểm và giữ giá trị đích.

Nếu hiệu hai cận LInt vượt miền nguyên an toàn, mô phỏng tính `(1 - VALUE) * MIN + VALUE * MAX` trước khi làm tròn để tránh mất chữ số khi trừ hai cận. Phép tính vẫn dùng Number nên có thể có sai số dấu phẩy động. Chưa xác nhận trên Siemens.

## BU · Kiểu nguồn khi chuyển đổi và chuẩn hóa

Khi SrcType khai báo kiểu nguyên, mô phỏng kiểm giá trị đầu vào CONV và cả ba giá trị MIN, VALUE, MAX của NORM_X ở từng scan có EN bật. Báo lỗi nếu đầu vào có phần lẻ, ngoài miền kiểu nguồn hoặc là Bool. Với LInt, ULInt và LWord, chỉ nhận số nguyên trong miền an toàn của Number. Biến Real có giá trị nguyên trong miền vẫn được nhận. Hai cận bằng nhau chỉ làm hạ ENO sau khi kiểm đủ các đầu vào. Khi EN tắt, giữ giá trị đích và không kiểm đầu vào. Giữ cách tính cũ khi nguồn là Real hoặc LReal. Đây là quy tắc mô phỏng ngoại tuyến, chưa xác nhận trên Siemens.

## BT · Kiểu đích khi chuyển đổi

Mô phỏng chuẩn hóa kiểu đích trước khi làm tròn và kiểm tràn. CONV và SCALE_X dùng Math.round khi đích là số nguyên, kể cả LInt, ULInt và LWord. ROUND giữ quy tắc chọn số chẵn khi cách đều. TRUNC, CEIL và FLOOR giữ cách làm tròn riêng. Khi kết quả nguyên vượt miền 8, 16 hoặc 32 bit, ENO hạ và giá trị cũ được giữ. Với đích nguyên 64 bit, báo lỗi nếu kết quả ngoài miền số nguyên an toàn của Number hoặc âm ở kiểu không dấu. Các quy tắc này chỉ mô tả mô phỏng ngoại tuyến, chưa được xác nhận trên Siemens.

## BS · Kiểu XML của phép logic và dịch bit

W_AND, W_OR, W_XOR, SHL và SHR chuẩn hóa tên kiểu trước khi kiểm đầu vào và chọn phép tính. Word, WORD và word cùng dùng dữ liệu 16 bit không dấu. Không thay đổi giới hạn giá trị, cách dịch có dấu hoặc yêu cầu N là UInt. Mô phỏng 64 bit vẫn chỉ nhận số nguyên trong miền an toàn của Number. Chưa đối chiếu với Siemens.

## BR · Kiểu số học XML và SQR

ADD, SUB, MUL, DIV, MOD, MIN, MAX và SQR dùng cùng quy tắc cho tên kiểu XML viết hoa hoặc thường. Ví dụ DIV(7, 2) kiểu INT cho 3 như Int. SQR nguyên kiểm đầu vào mỗi scan được kích hoạt. Nếu bình phương vượt miền 8, 16 hoặc 32 bit thì hạ ENO và giữ giá trị cũ. Với LInt, ULInt và LWord, kết quả ngoài miền số nguyên an toàn của Number gây lỗi để tránh lưu giá trị làm tròn. Real và LReal giữ phần lẻ. Đây là quy ước mô phỏng, chưa xác nhận trên Siemens.

## BQ · ABS và LIMIT

Với kiểu số nguyên, ABS kiểm đầu vào và LIMIT kiểm cả hai cận cùng giá trị cần giới hạn trước khi tính. Mỗi scan có EN bật phải nhận giá trị nguyên trong miền mô phỏng, kể cả cận không quyết định kết quả. Dùng kiểu khai báo ở lệnh trước kiểu đích khi kiểm đầu vào. Chấp nhận các cách viết Int, INT, int. Hằng Bool và Time không thay cho số nguyên. Khi EN tắt, bỏ qua đầu vào. Khi hai cận hợp lệ nhưng cận dưới lớn hơn cận trên, LIMIT vẫn hạ ENO và giữ kết quả cũ. Đây là quy ước ngoại tuyến, chưa xác nhận trên Siemens.

## BP · Đầu vào số học

Khi ADD, SUB, MUL, DIV, MOD, MIN hoặc MAX dùng kiểu số nguyên đã khai báo ở lệnh hoặc đích, mỗi scan kích hoạt phải có đủ đầu vào là số nguyên trong miền kiểu đó. Hằng còn phải hợp lệ theo kiểu của chính nó. Mô phỏng báo lỗi trước khi tính nếu gặp Bool, giá trị thiếu, số có phần lẻ hoặc ngoài miền, kể cả khi một thừa số khác bằng 0. Giá trị biến Real bằng đúng số nguyên vẫn được chấp nhận nếu nằm trong miền. Các phép tính Real và LReal vẫn giữ phần lẻ.

Mô phỏng LWord theo miền không dấu an toàn của Number như ULInt. Khi chia hai số nguyên, bỏ phần lẻ của thương. Giữ quy tắc ENO bằng 0 khi chia cho 0 với đầu vào hợp lệ. Đây là quy ước thử ngoại tuyến, chưa xác nhận các tổ hợp kiểu và lệnh trên Siemens.

## BO · Logic theo bit

Trước W_AND, W_OR và W_XOR, mô phỏng kiểm từng đầu vào ở mỗi scan được kích hoạt, kể cả khi các bit của nó không ảnh hưởng kết quả. Hằng phải là số nguyên hợp lệ. Giá trị phải thuộc miền kiểu của phép tính. Với số có dấu, kết quả giữ bit dấu. Với DWord và UDInt, đọc bit 31 theo quy ước không dấu. Mô hình dùng BigInt tạm thời cho logic 64 bit và báo lỗi khi đầu vào hoặc kết quả vượt miền số nguyên an toàn của Number. Đây là quy ước mô phỏng, chưa xác nhận các kiểu được hỗ trợ trên thiết bị thật.

## BN · Kiểm tra đầu vào phép dịch

Với mỗi lần thực thi SHL hoặc SHR, IN phải là số nguyên trong miền kiểu dịch đã chọn. Hằng dùng cú pháp số nguyên và phải nằm trong miền kiểu của hằng. Với biến, mô phỏng kiểm giá trị tại scan đang chạy. Không tự đổi Bool thành 0 hoặc 1, cắt phần lẻ hay bỏ các bit cao của IN để cho vừa miền. Ca lỗi dừng trước khi ghi kết quả, kể cả với N bằng 0. Giới hạn mô phỏng 64 bit vẫn là các số nguyên JavaScript biểu diễn an toàn. Quy tắc giữ các bit thấp của kết quả SHL hợp lệ không đổi.

## BM · Số vị trí dịch

Khi SHL hoặc SHR được kích hoạt, mô phỏng kiểm giá trị N ở từng scan theo miền UInt từ 0 đến 65.535, cùng quy ước với chân N trong [bộ sinh XML](server/ladder/gen.js). Hằng UInt phải hợp lệ theo cú pháp số nguyên. Giá trị biến phải là số nguyên trong miền trên. Khi N sai, ca báo lỗi trước khi ghi đầu ra. Số vị trí hợp lệ vượt bề rộng vẫn theo quy ước dịch có dấu hoặc không dấu của các mốc trước. Chưa xác nhận bằng phần mềm Siemens.

## BL · Dịch SInt, Int và DInt

Mô hình ngoại tuyến mở rộng quy ước của BK xuống 8, 16 và 32 bit. SHR lặp bit dấu kể cả khi số vị trí bằng hoặc vượt bề rộng. SHL chỉ giữ các bit trong bề rộng đích, đọc kết quả theo bù hai. Dịch trái 1 đến vị trí bit dấu cho giá trị âm nhỏ nhất của kiểu tương ứng. Chưa đối chiếu trên thiết bị Siemens.

## BK · Dịch LInt có dấu

Mô hình ngoại tuyến dùng dịch phải số học cho LInt. SHR chèn bit dấu, kể cả khi dịch từ 64 vị trí trở lên thì số âm cho −1. SHL bỏ các bit vượt bề rộng 64 rồi diễn giải theo bù hai có dấu. Dữ liệu đầu vào và kết quả phải thuộc miền số nguyên an toàn của Number. Quy ước này chưa được đối chiếu trên thiết bị Siemens.

## BJ · Logic trên LWord và ULInt

W_AND, W_OR và W_XOR trên LWord và ULInt dùng BigInt tạm thời cho mọi toán hạng, tránh ép xuống 32 bit. Mô hình chỉ nhận số nguyên không âm trong miền an toàn của Number. Các phép này không tạo thêm bit cao hơn bit cao nhất đang có nên kết quả vẫn biểu diễn chính xác trong miền đó.

## BI · Dịch bit LWord và ULInt

SHL và SHR trên LWord và ULInt dùng BigInt tạm thời. SHL bỏ bit vượt bề rộng 64 trước khi kiểm miền an toàn. SHR chèn 0 từ bên trái. Dịch từ 64 vị trí cho 0. Đầu vào, số vị trí và kết quả phải là số nguyên không âm trong miền an toàn của Number. Chưa mở rộng cho LInt có dấu.

## BH · Số học LInt và ULInt

ADD, SUB và MUL kiểm toán hạng và kết quả từng bước trong miền số nguyên an toàn. ULInt không nhận số âm. Mô phỏng dừng với lỗi nếu vượt miền hỗ trợ, kể cả khi nhân tiếp với 0. DIV và MOD dùng BigInt tạm thời để chia nguyên về phía 0 và lấy phần dư rồi chuyển lại thành Number. Chia cho 0 vẫn đặt ENO bằng 0.

## BG · Hằng trên mạng LAD

Khi trình mô phỏng đọc toán hạng hằng kiểu LInt, ULInt hoặc LWord, áp dụng cùng quy tắc miền an toàn như giá trị khởi tạo BF. Kịch bản báo lỗi nếu hằng không biểu diễn được an toàn. Kiểm tra diễn ra khi đọc, chưa bao phủ nhánh không chạy hoặc kết quả tính toán.

## BF · Giới hạn mô phỏng khởi tạo 64 bit

Chỉ nhận StartValue trong miền số nguyên an toàn của JavaScript, từ −9007199254740991 đến 9007199254740991 cho LInt và từ 0 đến 9007199254740991 cho ULInt và LWord. Mô hình cho phép tiền tố LW cho LWord. Giới hạn này chỉ áp dụng cho khởi tạo trong mô phỏng, không mô tả miền số thực tế của PLC hay bảo đảm độ chính xác của phép tính tiếp theo.

## BE · Khởi tạo chuỗi bit

Byte, Word và DWord dùng quy tắc đọc số của BD với miền không dấu lần lượt 8, 16 và 32 bit. Mô hình nhận tiền tố kiểu đầy đủ hoặc B, W và DW tương ứng. Ví dụ DW#16#FFFF_FFFF cho 4294967295. Chưa áp dụng cho LWord.

## BD · Khởi tạo số nguyên

Mô hình ngoại tuyến chỉ nhận SInt, Int, DInt và ba kiểu tương ứng không dấu trong phép kiểm mới. Tiền tố nếu có phải khớp kiểu. Giá trị thập phân có thể có dấu. Dạng có cơ số 2, 8, 10 hoặc 16 được đọc là độ lớn không dấu rồi kiểm miền kiểu đích. Dấu gạch dưới chỉ phân cách chữ số.

## R16 · Khởi tạo Bool và giá trị ghi đè

Khi nạp dự án ngoại tuyến, mỗi Member trong giao diện chỉ có tối đa một StartValue trực tiếp. Hai khai báo riêng của kiểu UDT và biến dùng kiểu đó có thể có giá trị khác nhau. Bool nhận TRUE, FALSE, 1, 0 với tiền tố BOOL# tùy chọn, không phân biệt hoa thường. Dạng không hỗ trợ gây lỗi kèm tệp và tên biến khi nạp dự án. Đây là quy ước của mô hình ngoại tuyến.

## R15 · Khởi tạo mảng

Khi giải mã Member có kiểu Array, ghi nhận StartValue trực tiếp hoặc lồng bên trong. Trong strictSymbols, từ chối truy cập có chỉ số đến mảng đó thay vì dùng 0 khi mô hình bỏ qua giá trị ban đầu. Quy tắc bảo thủ áp dụng cả khi kịch bản gán lại phần tử. Các mảng không được tham chiếu không cản trở đọc biến vô hướng khác. Mảng không có StartValue vẫn nhận init theo từng phần tử. Chưa giải mã danh sách giá trị hoặc quy ước của từng phiên bản Siemens.

## R14 · Lát cắt dùng làm chỉ số

DSL giữ hậu tố lát cắt trên toán hạng chỉ số cục bộ hoặc toàn cục, kể cả phần tử mảng lồng. Với strictSymbols, khi lấy chỉ số từ lát cắt, cơ sở phải có giá trị nguyên an toàn trước phép dịch bit. Lát cắt X cho kiểu Bool nên không dùng làm chỉ số nguyên. Cách đọc ngoài ngữ cảnh chỉ số giữ nguyên.

## R13 · Chỉ số trong DSL và địa chỉ ghi trả

DSL chấp nhận chỉ số nguyên an toàn theo cùng quy tắc chữ số với kiểm tĩnh, giữ nguyên cách viết. Suy ra DInt nếu vừa miền, tiếp đến UDInt nếu phù hợp, còn lại LInt. Khi kiểu hằng chỉ số của biến trong XML khác kiểu suy ra, giữ mạng ở chế độ chỉ đọc để tránh đổi kiểu khi sinh lại.

Mỗi bảng ký hiệu lưu cận mảng đã phân tích theo chuỗi khai báo. Chỉ số thực tế vẫn được kiểm ở mỗi lần truy cập. CALL dùng lại địa chỉ vừa kiểm trong cùng lần ghi trả cho phần tử nguyên vẹn. Lát cắt vẫn đi qua bước đọc, sửa và ghi.

## R12 · Tra chân CALL và kiểm kiểu chỉ số

Mỗi Simulator lập bảng ánh xạ tên chân cho từng lệnh CALL khi chạy lần đầu. Bảng tồn tại trong phiên mô phỏng, giả định giao diện đã giải mã không đổi. Vẫn đọc lại đầu vào, lấy đúng vùng nhớ của lần gọi và tính lại các đích có chỉ số trước khi ghi trả. Đích tĩnh chỉ cần kiểm chồng lấn một lần trong cùng phiên.

Trong strictSymbols, hằng chỉ số phải thuộc miền kiểu đã khai báo và nằm trong cận mảng. Địa chỉ đã tính dùng kiểu nội bộ auto để không ép UDInt về DInt. Vẫn áp dụng giới hạn số nguyên an toàn của JavaScript.

## R11 · Hằng chỉ số mảng

Trong dự án strictSymbols, dùng chung indexLiteral khi kiểm tĩnh và tính địa chỉ. Chấp nhận số thập phân có dấu hoặc số không dấu có tiền tố 2#, 8#, 10#, 16#. Mỗi dấu gạch dưới phải nằm giữa hai chữ số hợp lệ. Kiểm số nguyên an toàn của JavaScript và cận mảng riêng. Chưa kiểm miền giá trị theo độ rộng từng kiểu hằng. Quy tắc này không mở rộng cú pháp nhập chỉ số của DSL.

## R10 · Kiểu số sau khi ghi slice

Trong strictSymbols, ghép các bit rồi diễn giải lại toàn biến theo kiểu khai báo ở khối đang chạy. SInt, Int và DInt dùng bù hai ở 8, 16 và 32 bit. Đọc phần cắt B, W, D vẫn cho mẫu bit không dấu. Không thay đổi phép gán toàn biến hay suy đoán dấu cho mô phỏng thiếu thông tin kiểu.

## R9 · Giới hạn slice

Mô phỏng chỉ truy cập X0–31, B0–3, W0–1 và D0. Kiểm kiểu strictSymbols có thể giới hạn thêm theo khai báo. Giữ cú pháp 64 bit để đọc và sinh XML cho biến thường. SliceAccessModifier phải phân tích được trên thành phần cuối và không dùng cho instance. Không coi việc đọc được XML là bằng chứng mô phỏng được toán hạng.

## R8 · Nhiều chân ghi trong một CALL

Khi sinh XML hoặc nạp dự án, so các đích Output, InOut và Return trong từng lời gọi. Mỗi tên toán hạng được so không phân biệt hoa thường. Đích nguyên biến chiếm toàn miền của biến. Slice dùng khoảng bit nửa mở, địa chỉ tuyệt đối dùng vùng và độ lệch bit. Chỉ số động còn được tính sau khi chạy khối con, trước khi ghi trả bất kỳ chân nào. Hai đích giao nhau gây lỗi. Hai CALL riêng vẫn thực hiện theo thứ tự mạng. Một Input có thể đọc cùng đích với một Output.

Quy tắc bảo thủ của mô hình ngoại tuyến. Chưa chứng minh ánh xạ giữa tên và địa chỉ phần cứng, tương đương với Siemens hay ngữ nghĩa truyền tham chiếu. Kiểm tại thời gian chạy không hoàn tác tác động trước đó của khối con. Không dùng kết quả ca lỗi.

## R7 · Đối chiếu CALL trước mô phỏng

Bộ đọc đánh dấu mạng không đầy đủ nếu một CallInfo có nhiều con Instance trực tiếp. Bộ nạp dự án so mọi Parameter đã khai báo, kể cả chân chưa nối, với callEntryFromInterface của khối đích. Tên không phân biệt hoa thường, Section phải khớp chính xác ở cả hai chế độ strictSymbols. Từ chối tên đích trùng, tên lạ và Return kiểu Void. Phép so này cần cả hai khối. Đọc riêng một tệp chưa xác nhận hướng chân. Chưa kiểm tương thích kiểu dữ liệu, đủ tham số bắt buộc hay mọi ràng buộc Instance của Siemens.

## R6 · Hợp đồng chân CALL

Trong [FB_Inspection](examples/inspection/blocks/FB_Inspection.xml), CallInfo cung cấp tên và hướng của từng chân dữ liệu. Bộ đọc chỉ nhận đúng một CallInfo. Khai báo tham số cần tên duy nhất không phân biệt hoa thường và Section thuộc Input, Output, InOut hoặc Return. Mỗi NameCon liên quan phải trỏ đến chân đã khai báo hoặc en, eno. Mô hình dành riêng en và eno cho luồng điều khiển, inst cho instance DSL. Có thể từ chối mẫu thật chưa hỗ trợ. Không kết luận các tên này bị Siemens cấm.

DSL từ chối tên đối số lặp trong cùng danh sách, kể cả thay đổi hoa thường. Sinh FC không nhận inst. Bộ kiểm này chưa chứng minh CallInfo khớp mọi khía cạnh của block đích và không thay kiểm tra từng đầu ra.

## Điều kiện đọc FlgNet từ AI

Kiểm chân TON, TOF, TP và TONR theo [catalog](server/ladder/catalog.js), không phân biệt hoa thường. Bộ đọc yêu cầu mỗi Wire có ít nhất hai đầu. Nếu có OpenCon thì chỉ chấp nhận một cặp NameCon và OpenCon, sau đó vẫn kiểm các điều kiện riêng của lệnh. Đây là giới hạn biểu diễn của mô hình ngoại tuyến. Có thể chặn cả mẫu hợp lệ chưa hỗ trợ. Nếu cả Wire của đầu ra tùy chọn bị xóa, bộ đọc không biết ý định ban đầu. Cần so bản chuẩn và kiểm chính đầu ra đó.

## Giao diện V3

- Suite JSON đọc từ tệp chỉ cho phép entry, blockDir, baselineBlockDir, compareTolerance, strictSymbols, requirements, cases và $schema. Sửa tên sai thay vì bỏ qua. Khi strictSymbols bật, không nhận chuyển mảng hoặc UDT nguyên khối qua CALL. Kiểm tra cận tĩnh và chỉ số động tại từng truy cập, cả watch có chỉ số khi tắt trace. Từ chối chỉ số chưa gán.
- Thời lượng run làm tròn lên, timeout làm tròn xuống đến số scan nguyên. run dạng số là số scan, timeout dạng số là ms. Chuỗi thời lượng có độ phân giải tối đa ns. Mô phỏng vẫn có bước nguyên ms. Sau init hoặc set, until strict không nhận kết quả cũ. Nếu đã run dương, timeout tính từ sau run. Sau khi đổi dữ liệu giữa ca phải chạy trước expect. Cho phép snapshot khởi tạo để xem dữ liệu và so sánh. Không chấp nhận expect đầu ra local trước scan đầu trong suite strict đơn.
- PT được kiểm khi lấy mẫu trong chế độ strict. TIME dương theo ms nguyên đến 2147483647. LTIME giới hạn trong biểu diễn ns an toàn, mô hình vẫn tính thời gian bằng Number. PV phải thuộc miền nguyên có dấu hoặc không dấu 8/16/32 bit của counter. Từ chối định dạng literal không hợp lệ đã nêu trong TEST-REPORT.
- JSON có result.executedBlocks theo thứ tự vào block lần đầu, checkedBlockCount cho biết bao nhiêu block đầu danh sách đã chạy trước kiểm tra cuối. execution thống kê phần thiếu trên các kết quả thu được. Ca gặp lỗi giữa chừng không cung cấp bằng chứng. Summary có executedBlockCount và tối đa 10 tên mẫu cho mỗi nhóm thiếu. Coverage yêu cầu kiểm tra sau scan. prepare_download kiểm đủ các ca, khối và phép quan sát, vẫn cần các chốt xác nhận cũ. verify_suite từ chối các miền địa chỉ thô chồng nhau của biến khác nhau và không cho quan sát ngay sau ghi. Thời gian chờ không đồng bộ với scan PLC.
- --offline-review chỉ nhận format và failureCursor tùy chọn. Mặc định trả 10 ca failed/error đầu theo thứ tự manifest. omittedFailures đếm số ca còn phía sau. Nếu có nextFailureCursor, gửi lại nguyên chuỗi ở failureCursor cùng format summary. JSON và cursor loại trừ nhau. Mỗi lần chạy lại, kiểm tra dấu vân tay của báo cáo gọn trước khi trả trang mới. Mã --stdio đầy đủ giữ giao diện cũ. Các giới hạn khác ở [BACKLOG](BACKLOG.md).

## Mốc V2

Giữ MIT, Node 24, stdio, CLI và hai profile hiện có. Không phụ thuộc model, không thêm thư viện. [Quyết định](docs/validation/decision.md) và [hợp đồng expectEachScan](docs/validation/scan-checks.md) mô tả kiểm tra Bool mỗi scan, giới hạn và cách xử lý lỗi. [Benchmark](benchmarks/scan/README.md) ghi cổng thử và đối chứng.

## Vòng phản biện sau F

1. Tại lần sai đầu tiên của mỗi biến, lưu lastWrite gồm block và network (từ 1) của lệnh ghi mô phỏng cuối cùng vào biến đó **trong cùng scan**. Nếu không quan sát lệnh ghi, trả null. Không dùng site của scan trước, set của suite, hay biến local cùng tên trong frame khác. Ghi đầu ra từ CALL vào biến caller phải chỉ đúng nơi gọi. Dữ liệu giới hạn trong một scan, không đòi trace. Hiển thị ở MCP summary, JSON, text, HTML và JUnit. Kiểm bằng bảng network viết tay của 7 lỗi × 2 profile, trường hợp giữ giá trị và CALL. Không suy luận căn nguyên từ vị trí ghi.
2. Chế độ MCP tùy chọn `node server/index.js --offline-review <suite.json>` chỉ công bố và thực thi tia_test_ladder_project, chỉ nhận format summary hoặc json, luôn chạy toàn bộ suite đã chỉ định khi khởi động. Không tải bridge, không đọc đường dẫn do model chọn hay ghi file. Bác tham số thừa, live, outHtmlPath, chọn file khác và tool khác. Thiếu file phải báo lỗi, không tự chuyển sang chế độ đầy đủ. Thử thật qua JSON-RPC stdio, giữ profile mặc định 31/29 công cụ. Suite và XML do người vận hành chọn phải đáng tin, đây không phải sandbox của hệ điều hành.

Mọi lần thử dùng file tổng hợp, thuật toán thủ công hoặc bridge giả. Không kết nối thiết bị. Điều kiện dừng là sai oracle, làm hỏng kiểm thử cũ hoặc biểu diễn kết quả không đúng mức bằng chứng.

### W · Product identifiers

In strict offline projects keep initialized String/Char family inputs as text for set, init, MOVE, exact expect and until. Compare initialized text with EQ or NE. Treat whitespace and leading zeroes as significant. Unsupported ordering and mixed comparisons raise errors. Text belongs in assertions and JSON, outside numeric waveforms. This models exact JS strings only. No PLC encoding, padding, maximum length, truncation, locale ordering, literal parsing or Siemens runtime equivalence is implied. Test with `node tests/v3_text.js`. Legacy untyped runs can still coerce values.

### X · Which outputs did the case actually check?

Run `node server/test-project.js examples/inspection/outputs.json`. Remove the step 2 assertion on a copy, keeping its run. Even with a matching waveform, the required high state is now unverified. A case in a strict offline manifest can request `"requireOutputs": {"#Ready": [false,true]}`. Use one or both distinct boolean values in any order. Each key must be the canonical name of a scalar Bool Output/Return of the entry block. No arrays, structures, slices, InOut, absolute addresses, aliases or global operands. This option is rejected for live, PLCSIM, download preparation and untyped dry runs. No change in permissions or tool count.

The case must explicitly check each listed state with a successful expect, until, or expectEachScan after a LAD write to that output in the same case. Reading a watch or the initial default alone gives no credit. Direct init/set of that output is rejected. A retained value can be checked after an earlier write. A completed interval credits its last sample only. JSON result.outputEvidence gives one row per requested state, with the first qualifying assertion's step, scan and last write (caller site when copying back a CALL). A missing witness is null. This does not trace the upstream cause or prove branch coverage, state order, simultaneity, timing or independence of the expected values.

A missing check produces case error, requirement unverified and nonzero CLI exit. A failed assertion retains failed status even if a state is missing too. Report errors remain errors in baseline comparisons. With the option omitted, requirements still aggregate linked case results without checking specific outputs. See [measurements](benchmarks/validation/README.md).

## AA · Tín hiệu số và khóa JSON

So sánh hai phiên bản trong strictSymbols dùng tên chuẩn của watch và tên gốc của phép kiểm. Nếu ít nhất một bên khai báo Bool thì so chính xác, kể cả sau khi ghi nhận dưới dạng 0/1. Các kênh số giữ compareTolerance theo đơn vị người dùng chọn. Không suy diễn kiểu khi tắt strictSymbols. [Đối chứng](tests/typed_comparison.js) gồm áp suất Int và đầu ra chạy động cơ Bool.

Bộ đọc suite kiểm cú pháp JSON rồi so tên khóa đã giải mã trong phạm vi từng đối tượng. Không thể tìm lại khóa bị mất nếu bên gọi đã chuyển văn bản thành đối tượng JavaScript. Theo [RFC 8259 §4](https://www.rfc-editor.org/rfc/rfc8259#section-4), thứ tự xử lý khóa trùng khác nhau giữa các trình đọc. Ở đây tệp trùng khóa bị từ chối với số dòng để tránh mất phép kiểm. [Kiểm dòng lệnh](tests/suite_keys.js).

## AD–AF · Chân lệnh và biến thể đầu ra bộ đếm

Phân tích trên bản xuất thử. Mỗi đích MOVE phải nối đến một Access riêng qua một IdentCon trên dây hai đầu. Kiểm tập chân đánh số liên tiếp và Card nếu có trên MOVE và phép toán thuộc MATH_FROM_PART. Phát hiện lệnh không tới được từ bất kỳ gốc nào của mạng. Không thể phát hiện mọi đích bị mất khi cả chân cuối và khai báo số lượng đều biến mất.

Đối với CTU và CTD, đầu ra Q trong XML được nối vào đường QU hoặc QD tương ứng của mô hình ngoại tuyến. Hỗ trợ nối trực tiếp vào biến hoặc cấp cho cuộn dây và quan sát thành viên Q trên instance đơn. Vẫn đọc QU và QD kiểu cũ. Không nhận cả hai cách viết cho một chân. CTUD giữ hai đầu ra riêng. Giữ nguyên XML thô trong --wiring. Gắn nhãn read-only, bỏ học chữ ký từ network có ánh xạ và không đánh dấu editable ngay cả khi DSL in lại ổn định. Không thay bộ sinh XML, bridge hay quy trình ghi. Không kết luận về việc Siemens chấp nhận tên chân nào, cách gán kiểu hay thời điểm cập nhật giữa chu kỳ. [Sáu chu kỳ giả lập](examples/counter/suite.json).
