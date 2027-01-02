# Tài liệu kỹ thuật TIA Portal MCP

**Thay đổi V3** — Xem [đặc tả](../TECHNICAL-SPEC.md) trước khi dùng suite cũ. prepare_download yêu cầu mọi block LAD trong snapshot đã chạy trước một phép kiểm và mọi ca có quan sát sau scan. verify_suite yêu cầu chờ dương sau ghi và ánh xạ địa chỉ không chồng lấn giữa các biến. Kết quả ngoại tuyến không đủ để vận hành thiết bị.

[Chạy thử ngoại tuyến](../README.vi.md) · [English](reference.md)

Chạy các lệnh dưới đây tại thư mục gốc của kho.

## 1. Tính năng cốt lõi

- **DSL Ladder hai chiều** chuyển XML SimaticML thành văn bản ngắn gọn. [Phép đo trên bảy khối mẫu](../benchmarks/lad/README.md#representation-size) so sánh số byte UTF-8. Mức giảm token còn phụ thuộc vào mô hình và nội dung yêu cầu. Hỗ trợ tiếp điểm, cuộn dây, nhánh song song cổng `O`, khối Timer/Counter, khối toán học (`SUB`, `DIV`, `MOD`), hàm lượng giác (`SIN`, `COS`, `TAN`...), ép kiểu & chuẩn hóa Analog (`CONV`, `NORM_X`, `SCALE_X`, `LIMIT`), truy cập phần tử mảng dynamic `Arr[#idx]` và tập lệnh Motion Control S7-1200/1500 (`MC_Power`, `MC_Reset`, `MC_Home`, `MC_MoveAbsolute`, `MC_MoveRelative`, `MC_MoveVelocity`, `MC_MoveJog`, `MC_Halt`).
- **Hỗ trợ mã nguồn văn bản SCL/DB/UDT:** Xuất và biên dịch trực tiếp mã SCL vào khối chương trình trong TIA Portal qua External Text Sources (`tia_scl_source`).
- **Quản lý Watch Table tự động:** Tự động tạo, đọc, cập nhật, xóa bảng giám sát Watch Table và mở trực tiếp lên màn hình TIA Portal (`tia_watch_table`, `tia_show_in_editor`).
- **Tra cứu chéo Cross-Reference:** Quét toàn dự án hoặc từng khối để xác định chính xác các điểm đọc/ghi của từng biến, DB hoặc UDT (`tia_cross_reference`).
- **Cấu hình phần cứng & Mạng tự động (Zero-to-Project):** Tạo mới project, tra cứu Hardware Catalog, thêm CPU/Module mở rộng theo preset mã đặt hàng, cấu hình System/Clock Memory, PUT/GET, IP, Subnet, PROFINET IO-System và OPC UA (`tia_hardware_config`, `tia_network_config`). Khi thêm CPU, MCP giữ nguyên cấu hình bảo vệ mặc định; `disableSecurity: true` chỉ dùng khi đã chủ động chọn cho project mô phỏng.
- **Mô phỏng 2 tầng độc lập:**
  1. *Tầng 1 (Trong RAM Node.js):* `tia_dry_run_ladder` mô phỏng chu kỳ quét PLC tức thì trong RAM không cần bật TIA Portal hay PLC thật.
  2. *Tầng 2 (S7-PLCSIM Advanced Runtime API):* `tia_plcsim_runtime` dùng `Siemens.Simatic.Simulation.Runtime.Api.x64.dll` khi Runtime Manager của PLCSIM Advanced khả dụng. Chỉ chạy `register`, `read`, `write` và `run_sequence` sau khi `status` trả `runtimeAvailable: true`. S7-PLCSIM V20 GUI thông thường có thể chạy CPU nhưng không tự tạo kết nối Advanced Runtime Manager; trong trường hợp đó hãy dùng SIM Table trong GUI.
- **Phân tích tĩnh (`tia_analyze_ladder`):** Phát hiện lỗi Double Coil, thiếu xung cạnh, mâu thuẫn Set/Reset, biến chưa khai báo trước khi nạp vào PLC.
- **Phản chiếu động (`tia_escape_hatch`)** cho phép duyệt đối tượng Openness. Giới hạn quyền ghi và gọi phương thức khi dùng `set` và `invoke`.

---

## 2. Cấu trúc dự án

MCP xử lý `tools/call` theo FIFO để tránh chồng lệnh Openness. Client có thể hủy yêu cầu còn trong hàng đợi bằng `notifications/cancelled`. Khi một lệnh ghi đã gửi hết thời gian chờ, MCP trả `outcome: "unknown"` và đợi kết quả gốc trước khi gửi lệnh bridge tiếp theo. Kiểm tra `tia_status.diagnostics` và trạng thái đích trước khi thử lại.

`tia_status` trả Git HEAD của thư mục cài, SHA-256 mã server đã khởi động, ID build của bridge và phiên bản assembly Openness. `recentQueue` đo thời gian chờ trong hàng MCP, còn `recentCommands` đo từng lệnh bridge, gồm kết nối TIA, mở project và export. Blueprint học tối đa 24 lần export theo mặc định. `maxLearnBlocks` áp dụng cho cả lần thành công và thất bại.

Cache tag, DB và chữ ký CALL nằm trong RAM theo project và PLC. `exports/learned_catalog.json` chỉ giữ metadata LAD dùng chung. Simulator reset `Temp` trước mỗi scan/CALL và đặt `#Initial_Call` của OB ở scan đầu tiên. Analyzer cảnh báo `TEMP_READ_BEFORE_WRITE`.

```text
TIA_Portal_V20_MCP/
├── bridge/                        # Cầu nối C# (.NET Framework 4.8 x64) gọi TIA Openness V16/V20
│   ├── TiaBridge.cs               # Lõi Openness, dự án, block, tags, biên dịch, download
│   ├── TiaBridge.WatchAndScl.cs   # Watch Table, ShowInEditor, SCL External Source, Cross-Reference
│   ├── TiaBridge.HardwareAndNet.cs# Phần cứng (Catalog, CPU, Module, TO) & Mạng (IP, PROFINET, OPC UA)
│   ├── TiaBridge.PlcsimAndEscape.cs# Điều khiển S7-PLCSIM Runtime & Escape Hatch phản chiếu động
│   └── TiaBridge.exe              # File thực thi cầu nối (biên dịch qua build.ps1)
├── examples/timer/                # Ví dụ so sánh hai phiên bản logic TON
├── server/                        # Máy chủ MCP chạy trên Node.js (giao thức stdio JSON-RPC)
│   ├── index.js                   # Công bố 31 công cụ với V20 hoặc 29 với V16
│   └── ladder/                    # Bộ biên dịch DSL Ladder, AST, Analyzer và Simulator
├── skill/                         # File hướng dẫn tích hợp Skill cho AI Agent
│   └── SKILL.md
├── tests/                         # Bộ kiểm thử tự động (offline, TIA & cô lập đa PLC)
│   └── run_all.js
├── build.ps1                      # Script biên dịch TiaBridge.exe bằng csc.exe có sẵn trên Windows
├── package.json
└── README.md
```

---

## 3. Danh sách công cụ MCP cho V20

1. **Quản lý phiên & Dự án (5 tools):**
   - `tia_status`: Kiểm tra kết nối TIA Portal V20 và quyền Openness.
   - `tia_connect`: Gắn vào tiến trình TIA Portal đang mở hoặc khởi chạy mới.
   - `tia_open_project`: Mở file dự án `.ap20`.
   - `tia_save_project`: Lưu dự án.
   - `tia_close_project`: Đóng dự án; `disconnect`/`closeTia` vẫn hoạt động khi phiên chưa mở project.

2. **Dữ liệu & Cấu trúc (6 tools):**
   - `tia_project_blueprint`: Đọc sơ đồ tổng thể PLC, Blocks, DB, TO, Tags (hỗ trợ lọc `group`, giới hạn `maxLearnBlocks`, tự học UDT và trả `structuredContent`).
   - `tia_list_blocks`: Liệt kê các khối OB, FB, FC, DB.
   - `tia_read_tags`: Đọc bảng PLC Tags.
   - `tia_upsert_tags`: Thêm, cập nhật hoặc xóa PLC Tags bằng `delete: ["TagName"]`.
   - `tia_read_db_udt`: Đọc cấu trúc Global DB hoặc UDT.
   - `tia_edit_db_udt`: Tạo, sửa hoặc xóa Global DB, Instance DB hoặc UDT; xóa sao lưu XML trước.

3. **Thao tác khối Ladder (7 tools):**
   - `tia_read_ladder`: Đọc khối LAD dưới dạng DSL ngắn gọn hoặc ASCII rungs.
   - `tia_patch_ladder_network`: Chỉnh sửa, thay thế hoặc thêm từng Network bậc thang (hỗ trợ cổng `O` V20, `SUB`, `CONV`, `SIN`, `COS`, `NORM_X`, `SCALE_X`, `LIMIT`, Mảng, `MC_*`).
   - `tia_create_ladder_block`: Tạo mới OB, FB, FC dạng LAD; OB nhận `secondaryType: ProgramCycle | Startup | CyclicInterrupt` để sinh đúng thông tin hệ thống.
   - `tia_edit_block_interface`: Chỉnh sửa khai báo biến Input, Output, Temp, Static.
   - `tia_analyze_ladder`: Kiểm tra tĩnh (Double coil, Timer overlap, Cross-reference).
   - `tia_rollback_block`: Liệt kê/khôi phục backup hoặc xóa block/UDT sau khi tạo backup định danh.
   - `tia_export_raw`: Xuất SimaticML XML gốc khi cần tra cứu sâu.

4. **Biên dịch & Kiểm thử mô phỏng (5 tools):**
   - `tia_dry_run_ladder`: Mô phỏng chu kỳ quét PLC trong RAM không cần bật TIA.
   - `tia_test_ladder_project`: Phân tích và chạy ca nghiệm thu LAD từ `suite.json` trên XML offline hoặc block được chọn trong TIA. Mặc định trả báo cáo gọn.
   - `tia_compile`: Biên dịch Software / Hardware (báo cáo lỗi chi tiết).
   - `tia_sim_prepare`: Khởi động S7-PLCSIM V20 và xuất bảng SIM Table CSV.
   - `tia_download_and_online`: Kết nối Online/Offline và nạp xuống CPU ảo/PLC thật.

5. **Watch Table, SCL, Cross-Reference & Giao diện TIA (4 tools):**
   - `tia_watch_table`: Tạo, đọc, cập nhật, xóa, xuất/nhập Watch Table (và liệt kê Force Table) trực tiếp trong TIA Portal, hỗ trợ mở thẳng lên màn hình bằng `ShowInEditor`.
   - `tia_show_in_editor`: Mở nhanh khối lệnh, Watch Table, Tag Table, UDT hoặc khung nhìn phần cứng/mạng ngay trên giao diện TIA Portal V20.
   - `tia_scl_source`: Xuất/nhập nguồn `.scl`/`.db`/`.udt`; khi nhập đè block xác định được tên, sao lưu source cũ và dọn file tạm.
   - `tia_cross_reference`: Tra cứu chéo (Cross-Reference) toàn dự án hoặc theo khối để biết chính xác biến/DB/UDT đang được đọc/ghi ở đâu.

6. **Phần cứng, Mạng công nghiệp, PLCSIM Runtime & Escape Hatch (4 tools):**
   - `tia_hardware_config`: Tra cứu Hardware Catalog, xem preset mã đặt hàng, thêm CPU PLC (giữ nguyên bảo vệ mặc định, trừ khi yêu cầu thay đổi rõ ràng), cắm module mở rộng vào slot, cấu hình System/Clock Memory Byte, PUT/GET và tạo Technological Object (`TO_PositioningAxis`, `PID_Compact`...).
   - `tia_network_config`: Kiểm tra cả thiết bị trong DeviceGroups; đặt IP/kết nối Subnet bằng `plcName` hoặc `deviceName`, từ chối tên interface mơ hồ, cấu hình PROFINET IO-System (`createIoSystem`, `connect_io_system`, `pnDeviceName`) và OPC UA.
   - `tia_plcsim_runtime`: Điều khiển CPU ảo qua S7-PLCSIM Advanced Runtime Manager khi có kết nối API (đăng ký/gắn CPU ảo, Power/Run/Stop, đọc/ghi tín hiệu và chạy kịch bản test).
   - `tia_escape_hatch`: Công cụ phản chiếu động trên `IEngineeringObject` — cho phép soi thuộc tính/composition/service/method (`inspect`), đọc/ghi thuộc tính động (`get`/`set`), gọi phương thức (`invoke`) và quản lý handle `obj:N`.

### LAD, interface và I/O

- `CALL("FC_X", Ret_Val=#Out)` nối kết quả FC khi section `Return` khai báo `Ret_Val` có kiểu khác `Void`. Blueprint học chữ ký đầy đủ từ interface. Phân tích tĩnh tính `Input` là đọc, `Output` và `Return` là ghi, `InOut` là đọc/ghi.
- Các tool tạo/sửa DB, UDT và interface nhận `startValue` và `retain`. Ví dụ `{"name":"Speed","type":"Real","startValue":"1500.0","retain":true}` sinh `StartValue` và `Remanence="Retain"`. Dry-run nạp `Static` và `Constant` có giá trị khởi tạo khi tạo frame. `scenario.init` có thể đặt giá trị ban đầu cho frame gốc.
- Blueprint và thao tác `add_plc`/`plug_module` trả địa chỉ I/O và HwID khi Openness cung cấp. `plug_module` liệt kê cả các mục con để tìm kênh I/O của module.
- `configLog` của download ghi `CurrentSelection` và các lựa chọn enum của mỗi hộp thoại chọn cấu hình mà Openness báo. Escape Hatch giữ tối đa 500 handle theo thứ tự dùng gần nhất, nhận đường dẫn cho tham số `FileInfo`/`DirectoryInfo` và nhận tham số `Nullable<T>`. Với thiết bị ngoài PLC, dùng `target: "device:<Name>"`.
- MCP cung cấp `annotations` cho từng công cụ. `initialize` hướng dẫn đọc blueprint, chạy nghiệm thu LAD và xác nhận đích trước khi nạp, xóa hoặc ghi đè.

### Chuẩn bị và xác nhận nạp PLC

1. Lưu project, gọi `list_connections` và chọn đúng PLC, card mạng và chỉ số cổng đích.
2. Gọi `prepare_download` với `plcName`, `pcInterface`, `manifestPath`, `blocks` và `udts` cần cho suite. PLC thật yêu cầu IP trong `targetAddress`. Suite cần bật `strictSymbols: true`. Bridge chụp XML với quyền truy cập độc quyền. MCP phân tích, mô phỏng và yêu cầu compile khi suite đạt. Bridge có thể lưu thay đổi do compile.
3. Xem `verification.verifiedLadBlocks`, target, phạm vi Software/Hardware và kết quả compile. Dùng `{"action":"download","confirmationId":"…"}`. ID dùng một lần trong 5 phút. Khi `operatorApprovalRequired: true`, bridge hiện hộp thoại riêng trên phiên Windows đang chạy MCP. Người vận hành kiểm tra project, PLC, IP, phạm vi và tùy chọn RUN/STOP rồi chọn **Yes** trong tối đa 60 giây. Mặc định là **No**. Sau khi duyệt, bridge kiểm tra lại phiên bản và cổng đích trước khi nạp.

Cổng mô phỏng dành riêng `PN/IE / PLCSIM` số 1 dùng luồng ID hiện tại khi không truyền IP. Các đích còn lại yêu cầu xác nhận Windows. Nếu phiên Windows không hiện được hộp thoại hoặc hết thời gian, kế hoạch bị hủy. [Hộp thoại theo phiên Windows](https://learn.microsoft.com/en-us/windows/win32/api/wtsapi32/nf-wtsapi32-wtssendmessagew)

Chuẩn bị lại khi đổi project, IP, card mạng hoặc các tùy chọn STOP/RUN. Ca nghiệm thu bao phủ các block LAD được chọn. Compile áp dụng cho PLC đích và phần cứng nếu bật `includeHardware`. Sau khi nạp, đọc `configLog` để xem lựa chọn Openness đã áp dụng.

| Lệnh | Ví dụ DSL |
| --- | --- |
| Chốt ưu tiên Reset hoặc Set | `NO(#Set) => SR(#Bit, R1=NO(#Reset), Q=#State)` · `NO(#Reset) => RS(#Bit, S1=NO(#Set)) => COIL(#State)` |
| So sánh khoảng có tính biên | `IN_RANGE(0, #Val, 100, Int) => COIL(#Inside)` · `OUT_RANGE(0, #Val, 100, Int) => COIL(#Outside)` |
| Chọn dữ liệu theo cờ G | `SEL(#UseHigh, #Low, #High, #Result, Int)` |
| Slice Access & Bitwise/Shift | `NO(#Ctrl.%X0) => COIL(#Status.%X3)` · `W_AND(#A, #B, #Out, Word)` · `SHL(#A, 2, #Out, Word)` · `SHR(#B, 1, #Out, Word)` |
| `Struct` lồng nhau & suy luận `UDT` | Khai báo `type: "Struct", members: [...]` trong DB/UDT/interface; tự suy luận kiểu xuyên UDT nhiều cấp (`"DB_Line".Motor1.Cfg.MaxSpeed`) |
| Bắt cạnh của operand với bit nhớ riêng | `PCONTACT(#Signal, #RiseMem) => COIL(#Rise)` · `NCONTACT(#Signal, #FallMem) => COIL(#Fall)` |
| Math nhiều đầu vào | `ADD(#A, #B, #C, #D, #Sum, Int)`. `MUL`, `MIN` và `MAX` dùng cùng cú pháp. Dạng hai đầu vào `ADD(#A, #B, #Sum, Int)` vẫn dùng được. |

---

## 4. Hướng dẫn cài đặt & Cấu hình

### Chạy một project kiểm thử offline

Trên Windows, nhấp đúp `Run-Offline-Demo.cmd` để chạy ví dụ. Với Node.js, cũng có thể chạy từ thư mục gốc:

```powershell
node server/test-project.js examples/inspection/suite.json
```

Ví dụ dùng ba block XML tổng hợp. `FB_Inspection` gọi `FC_Eligible` để kiểm tra điều kiện và `FB_Delay` để theo dõi timer. Ba kịch bản kiểm tra tín hiệu giữ đủ lâu, xung ngắn và trường hợp chức năng bị tắt.

Để dùng cho project riêng, sao chép thư mục `examples/inspection`. Đặt XML của các OB/FB/FC LAD cần kiểm thử vào `blocks/`, kể cả các block được gọi qua `CALL`. Công cụ đọc cả thư mục con. Mỗi file XML chứa một block. Chọn `entry` trong `suite.json` và sửa danh sách `cases`. Mỗi case có tên riêng, có ít nhất một `expect` hoặc `until` và có thể chọn `entry` riêng. `blockDir` tính từ vị trí của `suite.json`.

Mỗi lần chạy chỉ đọc các XML một lượt. Mỗi case bắt đầu với vùng nhớ, bộ đếm và timer mới. Thiếu đích CALL, CALL đệ quy, network đọc không đầy đủ hoặc trùng tên block sẽ dừng bước nạp project và ghi lý do. Lỗi trong một case đã nạp vẫn cho phép chạy các case tiếp theo.

```powershell
node server/test-project.js examples/inspection/suite.json --format json
node server/test-project.js examples/inspection/suite.json --format junit
node server/test-project.js examples/inspection/suite.json --format html --out reports/inspection.html
```

Kết quả JSON gồm phát hiện phân tích tĩnh, từng phép so sánh, timeline và giá trị cuối. JUnit gồm một testcase cho phân tích tĩnh và một testcase cho mỗi case. CLI xuất báo cáo ra stdout hoặc ghi tệp khi có `--out`. Mã thoát `0` khi đạt, `1` khi có lỗi phân tích hoặc case không đạt và `2` khi không nạp được suite hoặc cú pháp CLI sai (chi tiết trên stderr).

Với agent, chốt bảng I/O, điều kiện khởi động, ưu tiên khi tín hiệu xuất hiện đồng thời và các trường hợp reset trong `suite.json` trước khi sửa LAD. Giữ cùng bộ kỳ vọng qua các vòng sửa và dùng `strictSymbols: true` để kiểm tra tên và kiểu biến. Khi tra cứu project, truyền `format: "dsl"` và `networks` cho `tia_read_ladder` để chỉ đọc phần cần thiết.

Gọi `tia_test_ladder_project` với `{"manifestPath":"D:/demo/suite.json"}`. Báo cáo mặc định chứa `ok`, số ca đạt, phát hiện tĩnh và assertion lỗi đầu tiên của mỗi ca được liệt kê. Chọn `format: "json"` để xem tất cả assertion và timeline, hoặc `format: "text"` / `"junit"` để dùng báo cáo tương ứng. Với TIA đã mở project, có thể chạy cùng suite trực tiếp trên các block được chọn:

```json
{"manifestPath":"D:/demo/suite.json","live":{"plcName":"PLC_1","blocks":["Main","FB_Sequence","DB_Settings"],"udts":["UDT_Settings"]}}
```

Liệt kê cả đích `CALL`, GlobalDB và UDT được tham chiếu. Bridge chụp XML và tag cùng lượt trên PLC đã chọn. MCP tái sử dụng bản chụp khi project đã lưu có cùng phiên bản và danh sách block/UDT. Project chưa lưu được đọc lại từ TIA. Xem `snapshot.reused` và `snapshot.exported` để biết số lần export thực tế.

Trong vòng sửa, truyền `scope: "affected"` và `targetBlock` hoặc `targetSymbol` cho `tia_test_ladder_project`. Báo cáo ghi các network liên quan trong `impact.networks` và số ca đã chạy hoặc bỏ qua trong `selection`. Dùng `selection.selectedOk` để xem kết quả lượt kiểm tra nhanh. Để nghiệm thu, chạy lại cùng suite với `scope: "full"` và compile phiên bản cần xác nhận.

`tia_dry_run_ladder` hỗ trợ `format: "summary"` cho vòng chỉnh sửa nhanh. Phản hồi có trạng thái `no_assertions` nếu chưa có phép kiểm tra hoặc `incomplete` nếu có network bị bỏ qua mà các phép kiểm tra đã chạy đều đạt. Số scan được giới hạn ở 100.000 mỗi ca và 500.000 cho toàn bộ suite, kể cả lượt chạy baseline. Báo cáo đầy đủ lưu tối đa 10.000 thay đổi mỗi ca và báo khi chạm giới hạn. Nếu timeline bị cắt trong so sánh baseline, kết quả sẽ báo lỗi so sánh.

Phạm vi kiểm tra là mô hình LAD trong RAM. Compile/import project Siemens và xác minh đặc tính CPU vẫn cần TIA Portal hoặc PLCSIM phù hợp.

#### Theo dõi yêu cầu nghiệm thu

Khai báo `requirements` trong suite bằng các mục `{"id":"MOTOR-03","description":"Stop ưu tiên khi hai nút cùng bật"}`. Mỗi ca dùng `requirementIds: ["MOTOR-03"]` để liên kết một hoặc nhiều yêu cầu. Mã phải tồn tại trong cùng suite.

Báo cáo `coverage` phân loại theo ID. `passed` nghĩa là mọi ca liên kết đều đạt. `failed` nghĩa là ít nhất một assertion trượt. `unverified` nghĩa là có ca liên kết gặp lỗi hoặc bị bỏ qua trong lượt kiểm tra nhanh. `untested` nghĩa là chưa có ca liên kết. Khi suite khai báo yêu cầu, `ok` đòi hỏi tất cả yêu cầu đạt. Báo cáo summary liệt kê ID theo trạng thái. JSON và JUnit có kết quả cho từng yêu cầu.

Chạy `npm run benchmark:lad` để phát lại sáu đề bằng MCP offline. Xem [Benchmark agent lập trình LAD](../benchmarks/lad/README.md) để xuất đề, chấm nhiều lần nộp và đọc số đo lượt gọi, thời gian và token.

#### Đối chiếu nghiệm thu trên PLCSIM Advanced

Nạp chương trình tương ứng lên CPU ảo dành cho kiểm thử và đưa instance vào RUN. Gọi `tia_plcsim_runtime` với `action: "verify_suite"`, chọn đúng instance và dùng lại suite có `strictSymbols: true`. Suite có thể đọc XML offline hoặc nhận `live` như `tia_test_ladder_project`.

```json
{
  "action": "verify_suite",
  "instanceName": "Virtual_Test",
  "manifestPath": "D:/demo/suite.json",
  "inputBindings": { "#Start": "%I0.0", "#Stop": "%I0.1" },
  "outputBindings": { "#Run": "%Q0.0" },
  "resetSteps": [
    { "write": { "#Start": false, "#Stop": true }, "waitMs": 100 },
    { "write": { "#Stop": false }, "waitMs": 100 }
  ]
}
```

Chọn các địa chỉ của project thử nghiệm. `resetSteps` phải đưa các ngõ vào test và trạng thái chương trình về điểm xuất phát của từng ca. Tool đối chiếu `expect` và `until` tại các mốc quan sát, báo giá trị RAM và PLCSIM ở sai khác đầu tiên và giữ mã yêu cầu trong kết quả. Các mốc PLCSIM tính theo thời gian thực trên máy, còn các thao tác ghi nhiều địa chỉ có thể đi qua các scan khác nhau. Các ca cần đúng một scan hoặc cạnh đồng thời nên dùng cơ chế đồng bộ chu kỳ của PLCSIM Advanced. [Tài liệu Siemens về đồng bộ chu kỳ](https://support.industry.siemens.com/cs/attachments/109977690/s7-plcsim_advanced_function_manual_API_en-US_en-US.pdf)

<a id="offline-tests"></a>

#### So sánh hành vi LAD trước và sau thay đổi

Dùng một `suite.json` và hai thư mục XML xuất của cùng PLC. `blockDir` trỏ đến bản hiện tại. Thêm `"baselineBlockDir": "blocks-before"` vào suite hoặc chỉ định thư mục gốc trên CLI. Đường dẫn tương đối được tính từ file suite.

```powershell
node server/test-project.js suite.json --baseline blocks-before --format json
```

Có thể thử đối chiếu thư mục mẫu với chính nó bằng `node server/test-project.js examples/typed-inspection/suite.json --baseline blocks`. Kết quả mong đợi là ba case trùng khớp.

Mỗi case cần `watch` liệt kê các tín hiệu muốn đối chiếu. Hai bản chạy cùng `init`, các bước và phép kiểm tra trong suite. Trình chạy so sánh trạng thái sau `init`, giá trị đã lấy mẫu sau mỗi chu kỳ quét, kết quả phép kiểm tra và trạng thái cuối. Báo cáo nêu điểm phân kỳ đầu tiên của mỗi case. Có thể đặt `"compareTolerance": 0.001` để cho phép sai số tuyệt đối cho giá trị số. Mặc định là so sánh chính xác. Thời điểm và kết quả đạt/trượt của phép kiểm tra vẫn đối chiếu chính xác. Khi bật `strictSymbols`, BOOL luôn được so chính xác dù dung sai số lớn. Với suite không phân kiểu, giữ dung sai bằng 0. Tệp JSON trùng tên khóa trong cùng đối tượng bị từ chối, kể cả tên viết bằng mã Unicode.

Với MCP, gọi `tia_test_ladder_project` và truyền thêm `baselineBlockDir`. JSON trả kết quả so sánh trong `comparison`. JUnit có thêm testcase cho phân tích tĩnh của bản gốc và từng phép so sánh. CLI trả mã `1` nếu một trong hai bản có lỗi kiểm thử hoặc phát hiện phân kỳ. Hai giá trị có thể trùng ở cuối case dù tín hiệu đã phân kỳ giữa hai lần kiểm tra.

#### Kiểm thử thư mục XML có DB, UDT và bảng tag

```powershell
node server/test-project.js examples/typed-inspection/suite.json --format junit
```

Đặt XML SimaticML của OB/FB/FC LAD, GlobalDB, PLC data type (UDT) và bảng PLC tag vào cùng cây `blockDir`. Dùng XML của một PLC. Trong case, gán các tag bằng tên khai báo, ví dụ `"PartPresent"`. Trình mô phỏng giữ biến ký hiệu và địa chỉ tuyệt đối ở các vùng nhớ riêng.

Đặt `"strictSymbols": true` trong `suite.json` để kiểm tra biến trong LAD và trong `init`, `set`, `watch`, `expect`, `until`. Công cụ kiểm tra tên biến, thành viên lồng nhau, số chiều và phạm vi của chỉ số mảng hằng, cùng giá trị test cho các kiểu vô hướng được hỗ trợ. Khi bỏ trường này, các case cũ vẫn dùng được biến toàn cục tự do. Giữ đúng cách viết tên biến cục bộ theo khai báo.

Mỗi case đọc lại `StartValue` vô hướng có trong XML GlobalDB hoặc trong UDT mà DB sử dụng. `init` ghi đè trong phạm vi của case. Có thể dùng `init` để cung cấp giá trị ban đầu cho từng phần tử mảng. Phần mô phỏng FB tạo vùng nhớ instance từ khai báo FB.

<a id="windows-setup"></a>

### Chọn phiên bản trên Windows

Để dùng TIA Portal V20, chuyển đến bước 1 bên dưới. Với V16, chọn đúng phiên bản khi biên dịch cầu nối như sau.

Trên máy Windows có STEP 7 V16 và TIA Portal Openness V16, chọn bản V16 bằng biến môi trường `TIA_PORTAL_VERSION` của tiến trình MCP. Sau đó build bridge đúng phiên bản. Nếu cài Siemens ở thư mục khác, đặt `TIA_PUBLIC_API_DIR` trỏ tới thư mục `PublicAPI\V16` chứa `Siemens.Engineering.dll` cho cả lúc build và lúc chạy MCP.

```powershell
$env:TIA_PORTAL_VERSION = '16'
powershell -NoProfile -ExecutionPolicy Bypass -File .\build.ps1 -PortalVersion 16
node server/index.js
```

Nếu dùng MCP client, thêm `"TIA_PORTAL_VERSION": "16"` vào `env` trong cấu hình server. Cấu hình mặc định là V20. Hai bridge có thể nằm cạnh nhau trong thư mục `bridge`. Bản V16 chạy `TiaBridge.V16.exe` và nhận dự án native `.ap16`.

Xem [bảng đối chiếu V16 và V20](../README.vi.md). Kiểm tra bằng `node server/tia_profile.js` từ cùng cấu hình dùng cho `tools/list`. Khả năng thực thi từng thao tác còn phụ thuộc API Openness và CPU trên máy đích.

- Khi tạo XML offline cho V16, truyền `portalVersion: "16"` cho `tia_create_ladder_block`.
- Bản import V16 chấp nhận XML SimaticML có thông tin phiên bản V16 và namespace tương thích. Dùng Openness V16 để xuất XML từ dự án nguồn.

Bài kiểm thử tích hợp dùng bản sao dự án V16 có một PLC đã cấu hình. Truyền thêm tên PLC nếu dự án có nhiều PLC. Bài test mở bản sao ở chế độ headless, import một FB tạm, xuất lại, compile phần mềm, xóa FB tạm và đóng phiên TIA. Dùng bản sao dành riêng cho kiểm thử vì bài test có sửa project trong phiên chạy.

```powershell
npm run test:tia-v16 -- "D:\Test\Copy\Copy.ap16" "PLC_1"
```

Xem yêu cầu DLL theo phiên bản và định dạng import/export trong [tài liệu Siemens Openness V16](https://support.industry.siemens.com/cs/attachments/109773802/TIAPortalOpenness_en-US.pdf).

### Bước 1: Thêm tài khoản vào nhóm Siemens TIA Openness (1 lần duy nhất)
Mở PowerShell bằng quyền Administrator và chạy:
```powershell
net localgroup "Siemens TIA Openness" $env:USERNAME /add
```
Sau đó đăng xuất (Sign out) và đăng nhập lại Windows.

### Bước 2: Biên dịch cầu nối C# cho V20
Trong thư mục gốc của dự án, chạy:
```powershell
powershell -ExecutionPolicy Bypass -File .\build.ps1
```

### Bước 3: Chạy kiểm thử tự động

Chỉ chạy kiểm thử tích hợp trên bản sao dự án trong môi trường riêng được cấp phép. Dùng `npm run test:offline` để thử ngoại tuyến.

```powershell
npm run test:offline        # Chỉ cần Node.js, có thể bỏ qua bước biên dịch bridge
npm run test:tia            # Kiểm thử bridge trên máy Windows có TIA V20 và Openness
npm run test:tia-isolation  # Kiểm thử cô lập đa PLC và checksum backup trên TIA headless
npm test                    # Chạy bộ test offline + TIA smoke test
```

Workflow `TIA V20 integration` có chế độ chạy thủ công trên nhánh mặc định và chạy hằng tuần khi đặt biến repo `TIA_INTEGRATION_ENABLED=true`. Dùng runner Windows x64 chuyên dụng gắn nhãn `tia-v20`, có cài TIA V20/Openness và tài khoản dịch vụ trong nhóm Siemens TIA Openness. Bộ kiểm thử tạo các project tạm để kiểm tra import, compile, export, cô lập đa PLC và backup/restore.

Khi sửa XML offline bằng `tia_patch_ladder_network`, truyền `xmlPath`, `ops` và `previewOnly: true` để xem DSL trước/sau, các khai báo mới và cảnh báo. Để áp dụng cùng thay đổi và nhận báo cáo rút gọn, dùng `compact: true` và bỏ `previewOnly`.

Để hoàn tác, gọi `tia_rollback_block` với `action: "list"` và cùng `xmlPath`. Sau đó gọi `action: "restore"` với `xmlPath` và tên `backupFile` đã chọn. Các bản sao mới gắn với đường dẫn file gốc. Bản sao từ phiên bản cũ vẫn có thể liệt kê bằng `blockName`.

### Bước 4: Cấu hình MCP Client (Ví dụ: Claude Desktop hoặc Antigravity)
Thêm vào file cấu hình `mcp_config.json`:
```json
{
  "mcpServers": {
    "tia-portal-v20": {
      "command": "node",
      "args": [
        "D:\\TIA_Portal_V20_MCP\\server\\index.js"
      ],
      "cwd": "D:\\TIA_Portal_V20_MCP",
      "env": {
        "TIA_PUBLIC_API_DIR": "C:\\Program Files\\Siemens\\Automation\\Portal V20\\PublicAPI\\V20"
      }
    }
  }
}
```

---

## Giấy phép
Phát hành theo giấy phép MIT. Bản quyền (c) 2026 huykhue-maker.
Tất cả các nhãn hiệu TIA Portal, S7-1200, S7-1500 thuộc bản quyền của Siemens AG.
