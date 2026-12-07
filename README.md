# 卫戍协议：盟约 · Giao thức Cứ điểm: Minh ước (Stronghold Protocol: Alliance)

Bản **phục dựng không chính thức** do người hâm mộ tạo ra cho chế độ chơi thủ thành cờ tự động theo mùa "Giao thức Cứ điểm: Minh ước" của tựa game Arknights: Mở và chơi ngay trên trình duyệt, có thể chơi đơn hoặc hợp tác trực tuyến từ 1 đến 4 người.

![version](https://img.shields.io/badge/version-0.1.3-2ea44f)
![license](https://img.shields.io/badge/code%20license-GPL--3.0--or--later-blue)
![node](https://img.shields.io/badge/node-22%20%7C%2024-339933)

## Tuyên bố

> [!IMPORTANT]
> - Dự án này là **tác phẩm không chính thức** do người chơi tự làm, **không có bất kỳ mối quan hệ nào**, cũng như chưa được ủy quyền hoặc công nhận bởi Shanghai Hypergryph Network Technology Co., Ltd. (Hypergryph), Yostar và các công ty liên kết.
> - Bản quyền của các tài liệu như tên gọi, nhân vật, đồ họa, âm nhạc, hiệu ứng âm thanh, văn bản và dữ liệu liên quan đến "Arknights" và "Giao thức Cứ điểm" thuộc về chủ sở hữu quyền ban đầu. Các tài liệu này **không áp dụng** giấy phép GPL-3.0 của dự án này; GPL chỉ bao gồm phần mã nguồn do chính dự án này viết.
> - Chỉ dành cho mục đích học tập, giao lưu và sử dụng cá nhân phi thương mại. **Nghiêm cấm mọi hình thức kiếm lợi nhuận**, bao gồm nhưng không giới hạn ở: bán dự án này hoặc gói tích hợp, tải xuống trả phí hoặc phân phối trả phí, máy chủ tính phí hoặc cày thuê tính phí, các phương thức kiếm tiền từ quảng cáo / quyên góp / hội viên, cũng như bất kỳ mục đích thương mại nào khác.
> - Mã nguồn trong kho lưu trữ không bao gồm các tài liệu đồ họa và âm thanh của trò chơi (chỉ có dữ liệu được tạo ra từ bảng dữ liệu chính thức và một vài ảnh chụp màn hình trò chơi, chúng cũng không áp dụng GPL); Gói tích hợp trong [Releases](../../releases/latest) có kèm theo tài liệu để thuận tiện cho người chơi, việc tải xuống đồng nghĩa với việc bạn đồng ý với tuyên bố này. Vui lòng không sử dụng tài liệu cho các mục đích ngoài dự án này hoặc phân phối lại chúng riêng lẻ. Xem chi tiết các điều khoản tại [NOTICE.md](NOTICE.md).
> - Nếu chủ sở hữu quyền cho rằng dự án này vi phạm quyền lợi của họ, vui lòng liên hệ qua Issue, chúng tôi sẽ **xóa ngay lập tức** nội dung liên quan.
> - Dự án này được cung cấp theo "hiện trạng", **không cung cấp bất kỳ hình thức bảo đảm nào**, người dùng tự chịu rủi ro khi sử dụng.

Bản tóm tắt tiếng Anh (English summary): [bên dưới](#english).

| Phòng Đồng minh | Vòng Chọn Chiến lược | Giai đoạn Nghỉ ngơi (Cửa hàng / Minh ước) |
|---|---|---|
| ![Phòng](docs/img/room.jpg) | ![Chiến lược](docs/img/band-draft.jpg) | ![Nghỉ ngơi](docs/img/prep.jpg) |
| **Vòng xoay Hướng triển khai** | **Tác chiến** | **Đợt tấn công cuối cùng** |
| ![Hướng](docs/img/facing-wheel.jpg) | ![Tác chiến](docs/img/combat.jpg) | ![Đợt tấn công cuối cùng](docs/img/final-assault.jpg) |

## Chơi trực tuyến (miễn phí)

**<https://stronghold-protocol-vn.onrender.com>**

Server chạy trên gói Render Free: tự ngủ sau 15 phút không có người, lần đầu vào có thể chờ ~1 phút. Không cần cài đặt gì; tạo phòng rồi gửi link `?room=KEY` cho bạn bè. Muốn tự host bản của bạn, xem [hướng dẫn triển khai](docs/HUONG-DAN-TRIEN-KHAI.md).

## Mục lục

- [Tuyên bố](#tuyên-bố) · [Chơi trực tuyến](#chơi-trực-tuyến-miễn-phí) · [Giới thiệu](#giới-thiệu) · [Tổng quan tính năng](#tổng-quan-tính-năng)
- [Bắt đầu nhanh](#bắt-đầu-nhanh): [Gói tích hợp](#cách-1-gói-tích-hợp-khuyên-dùng) · [Chạy từ mã nguồn](#cách-2-chạy-từ-mã-nguồn) · [Yêu cầu hệ thống](#yêu-cầu-hệ-thống) · [Cổng & Cấu hình](#cổng-và-cấu-hình) · [Chơi qua mạng LAN](#chơi-cùng-bạn-bè-mạng-lan)
- [Phương thức kết nối](#phương-thức-kết-nối) · [Thao tác](#thao-tác) · [Tài liệu](#tài-liệu) · [Phát triển & Kiểm thử](#phát-triển-và-kiểm-thử) · [Cấu trúc dự án](#cấu-trúc-dự-án)
- [Giấy phép](#giấy-phép) · [Lời cảm ơn & Nguồn dữ liệu](#lời-cảm-ơn-và-nguồn-dữ-liệu) · [Đóng góp](#đóng-góp)

## Giới thiệu

"Giao thức Cứ điểm: Minh ước" là sự kết hợp giữa Cờ tự động + Thủ thành: Trong giai đoạn nghỉ ngơi, bạn chiêu mộ các toán viên tại trung tâm điều phối, bày trận, trang bị đồ; trong giai đoạn tác chiến, toán viên sẽ tự động được triển khai để nghênh kích kẻ địch ùa ra từ cổng đỏ, kẻ địch lọt qua sẽ làm trừ máu mục tiêu. Dự án này đã phục dựng lại lối chơi đó ngay trên trình duyệt, các quy tắc và chỉ số được đối chiếu sát nhất có thể với bảng dữ liệu chính thức và PRTS.

- **Mô phỏng Độc lập** (Chơi đơn) và **Mô phỏng Đồng minh** (Hợp tác từ 1 đến 4 người, không có PvP; vị trí trống có thể thêm đồng đội AI).
- Máy chủ là một chương trình Node.js, **các trận chiến được mô phỏng ngay trong trình duyệt của từng người chơi** (giống như bản chính thức), máy chủ chỉ lo quản lý kinh tế và các hiệp đấu, một máy tính mini cấu hình thấp cũng có thể mở máy chủ.
- Phiên bản hiện tại 0.1.3: Đã sửa các lỗi do người chơi và cộng đồng GitHub báo cáo sau khi phát hành bản 0.1.2, chi tiết xem tại [CHANGELOG.md](CHANGELOG.md). Vẫn còn một số ít quy tắc được triển khai theo phỏng đoán, nếu có điểm nào không nhất quán với bản chính thức, hoan nghênh bạn phản hồi qua Issue.

## Tổng quan tính năng

- **Một ván chơi hoàn chỉnh**: Xác nhận thông tin ván đấu → Vòng chọn chiến lược (40 chiến lược) → 14 hiệp đấu → Danh hiệu tổng kết; khi đạt điều kiện ở độ khó Hiểm cảnh trở lên sẽ bước vào hiệp 15 "Lõi ẩn".
- **4 mức độ khó**: Tiêu chuẩn / Hiểm cảnh / Tuyệt cảnh / Tối hậu, có bộ thông số riêng cho mô phỏng Độc lập và Đồng minh, tất cả đều được lấy từ dữ liệu chính thức.
- **Giai đoạn nghỉ ngơi**: Chiêu mộ, làm mới, đóng băng, nâng cấp trung tâm điều phối; khu vực chuẩn bị và khu chuẩn bị tạm thời; kéo từ khu chuẩn bị vào bàn cờ để triển khai, dùng **vòng xoay hướng** để chọn hướng. Mô phỏng Đồng minh dùng chung bể thẻ chiêu mộ.
- **Thăng cấp Tinh nhuệ**: 3 toán viên cùng tên sẽ tự động ghép thành bản Tinh nhuệ, đồng thời nhận một lần chiêu mộ miễn phí ở bậc cao hơn.
- **Toán viên & Điều phối**: 112 toán viên có thể chiêu mộ (+ Tinh nhuệ) cùng với các kỹ năng, thiên phú và đặc điểm của họ; trước khi bắt đầu, có thể chọn kỹ năng mang theo cho mỗi toán viên (toàn bộ 283 kỹ năng đều được làm thủ công) và mô-đun của bản Tinh nhuệ.
- **Minh ước & Số tầng**: 23 minh ước (8 minh ước cốt lõi thế lực + minh ước bổ sung), số tầng được giữ nguyên trong suốt ván chơi, mỗi minh ước tối đa 999 tầng.
- **Trang bị & Cơ biến**: Trang bị và pháp thuật, trang bị cùng tên có thể hợp thành, các tổ hợp nhất định sẽ kích hoạt hiệu ứng minh ước; trang bị đã phát sẽ bị khóa trên người toán viên. Trước khi một số hiệp đấu bắt đầu, sẽ có vòng chọn thẻ Cơ biến (trang bị, tiền vốn, toán viên, số tầng, tiền thưởng, v.v.).
- **Tự động Tác chiến**: Kỹ năng tự động thi triển theo "Chiến lược kỹ năng" chính thức; cản địch theo bán kính tiếp xúc, khi người cản địch gục ngã, toán viên tiếp xúc tiếp theo sẽ thay thế; có Sát thương Nguyên tố và Bùng nổ Nguyên tố; vật triệu hồi do người chơi tự đặt bằng tay; đẩy lùi / kéo theo lực và trọng lượng; toán viên bị hạ gục vẫn ở tại chỗ và hiển thị thời gian đếm ngược tái triển khai.
- **Địa hình & Kẻ địch**: Các thiết bị địa hình như Công sự cản trở, Bục bắn, Máy thổi luồng Originium, Đầm lầy, Lưới tản nhiệt, Thủy triều, v.v.; kẻ địch bay trên không, lơ lửng gần mặt đất và kẻ địch có tiền thưởng.
- **Phòng thủ liên quân (Liên phòng)**: Khi có người lọt quái, và có người hoàn thành xuất sắc tác chiến, đồng đội hoàn thành xuất sắc sẽ mang theo đội hình sang giúp đánh chặn những kẻ địch bị lọt.
- **Đợt tấn công cuối cùng & Lõi ẩn**: Hai người dùng chung một chiến trường, toàn đội cùng nhau cấu rỉa một thanh máu của thủ lĩnh; 10 thủ lĩnh phe địch, thủ lĩnh khổng lồ có phạm vi chịu đòn khoảng 5×3 ô, kèm theo quy tắc giới hạn sát thương như bản chính thức.
- **Danh hiệu Tổng kết**: 6 danh hiệu bao gồm Ngôi sao Vệ thú, Minh ước Bất hủ, Vững như Bàn thạch, v.v.
- **Mất kết nối & Kết nối lại**: Sau khi mất kết nối trong mô phỏng Đồng minh, mở lại trang trong vòng 10 phút là có thể quay lại chỗ ngồi cũ, trong lúc rớt mạng hệ thống sẽ tự động tác chiến theo đội hình gốc, bạn cũng có thể chọn "Tạm rời" để giao cho AI quản lý; mô phỏng Độc lập cho phép bạn quay lại tiếp tục trong vòng 24 giờ (trên cùng một trình duyệt).
- **Chi tiết Tương tác**: Khi lọt quái, máu mục tiêu ở thanh trên cùng sẽ giảm theo thời gian thực (chốt ở lúc tổng kết); việc chọn, kéo thả và phát trang bị đều theo các ô vuông trên mặt đất; việc mua, nâng cấp và chọn thẻ cơ biến đều cần bấm xác nhận hai lần; khi chỉ có một người chơi, ngoại trừ lúc tác chiến, sẽ không tính thời gian.
- **Hình ảnh & Âm thanh**: Chibi Spine chân thực, BGM và hiệu ứng âm thanh chính thức, biểu cảm (6 bộ × 6 biểu cảm), hiệu ứng tác chiến; có tùy chọn bàn cờ 3D chính thức (cần trích xuất vân lý / texture từ máy khách client của bạn).
- **Điện thoại & Máy tính**: Hỗ trợ chạm và kéo, nhấn giữ để xem chi tiết, khuyến nghị sử dụng màn hình ngang; trong cài đặt có thể giảm chất lượng hình ảnh, bật tắt số sát thương, cũng có thể bật "Vô hạn tiền vốn" (mua, làm mới và nâng cấp miễn phí) và "Vô hạn triển khai" (không giới hạn số người triển khai, có thể đặt ở bất kỳ ô nào trên bàn cờ) cho phòng hiện tại; cả hai tùy chọn này đều có hiệu lực đối với mọi người trong phòng. Trong cài đặt còn có thể điều chỉnh trạng thái kích hoạt và số tầng của từng minh ước có mặt trong ván đấu hiện tại (0–999, bấm "Đặt lại" để khôi phục nguyên trạng), tính năng này cũng có hiệu lực đối với tất cả người chơi trong phòng.

## Bắt đầu nhanh

### Cách 1: Gói tích hợp (Khuyên dùng)

Gói tích hợp đã bao gồm mã nguồn, môi trường chạy và toàn bộ tài liệu đồ họa / âm thanh (bao gồm vân lý bàn cờ 3D chính thức), chỉ cần giải nén là chơi được, không cần tải thêm bất cứ thứ gì.

1. **Cài đặt Node.js 22 hoặc 24 (LTS)**
   - Windows: Chạy `winget install OpenJS.NodeJS.LTS` trong PowerShell, hoặc truy cập <https://nodejs.org/zh-cn/download> để tải bộ cài đặt.
   - macOS: `brew install node@22`, hoặc tải bộ cài đặt từ trang chủ.
   - Linux: Dùng trình quản lý gói của bản phân phối, nvm hoặc fnm.
2. **Tải về**: Tại trang [Releases](../../releases/latest), tải gói tích hợp (zip) phiên bản mới nhất (v0.1.3), giải nén vào một thư mục có đường dẫn ngắn (trên Windows, khuyên bạn không nên đặt trong thư mục đồng bộ của OneDrive).
3. **Khởi động**
   - Windows: Nhấp đúp vào **`scripts\start-windows.bat`**. Nếu hiện "Cảnh báo bảo mật", chọn "Run"; Nếu tường lửa Windows hiện thông báo, vui lòng tích chọn "Private networks" và cho phép.
   - macOS / Linux: Chạy `./scripts/start.sh` (hoặc `bash scripts/start.sh`) trong thư mục đã giải nén.
4. Trình duyệt sẽ tự động mở `http://localhost:3000`. Địa chỉ mạng LAN hiển thị trong cửa sổ lệnh có thể gửi trực tiếp cho bạn bè cùng mạng. Đóng cửa sổ lệnh (hoặc nhấn `Ctrl+C`) sẽ dừng máy chủ.

### Cách 2: Chạy từ mã nguồn

```bash
git clone https://github.com/sganggs/Stronghold-Protocol.git
cd Stronghold-Protocol
npm install        # Cài đặt môi trường (postinstall sẽ copy pixi / preact / three vào public/vendor)
npm run setup      # Kiểm tra môi trường và tải khoảng 270 MB đồ họa/âm thanh từ máy chủ công khai (có thể gián đoạn, chạy lại sẽ tải tiếp)
npm start          # Khởi động máy chủ: http://localhost:3000
```

Bạn cũng có thể chạy trực tiếp tập lệnh khởi động (Windows `scripts\start-windows.bat`, macOS / Linux `scripts/start.sh`): Trong lần đầu tiên, nó sẽ tự động cài đặt môi trường, tải tài liệu, sau đó khởi động máy chủ và mở trình duyệt.

- **Tài liệu từ Client cục bộ (Tùy chọn)**: Bàn cờ 3D chính thức, một số biểu tượng giao diện chính thức (khung nút giao tiếp và bảng biểu cảm, biểu tượng loại mô-đun, v.v.) cùng với mô hình chính thức của Originium Slug và Infused Originium Slug cần được trích xuất từ PC Client của Arknights trên máy bạn (Client gốc trên Windows, CrossOver hoặc PlayCover trên macOS). Khi `npm run setup` phát hiện có Client, nó sẽ hỏi xem có trích xuất hay không (cần Python 3.8+, môi trường được cài đặt trong `.venv-extract` của dự án, không ảnh hưởng đến hệ thống); sau đó bạn có thể dùng `node tools/setup.mjs --local` để trích xuất lại, hoặc dùng `--game "<…/StreamingAssets/AB/Windows>"` để chỉ định đường dẫn. Nếu không có Client, game vẫn chạy bình thường, những tài liệu này sẽ được thay thế bằng phong cách mô phỏng: bàn cờ 2D, các biểu tượng tương tự, Originium Slug thường được nhuộm màu. Các biểu cảm và hình ảnh hướng dẫn "Cách chơi" sẽ được tải từ máy chủ công khai cùng với các tài liệu trên, không cần Client. Máy chủ không có Client (ví dụ Linux VPS) cũng có thể copy `public/assets/local/` và `data/local-assets.json` từ gói tích hợp **cùng phiên bản**, xem mục "Tài liệu từ Client cục bộ" trong [docs/DEPLOY.md](docs/DEPLOY.md).
- Quá trình tải tài liệu ưu tiên sử dụng GitHub, khi thất bại sẽ tự động chuyển sang máy chủ lưu trữ jsDelivr.
- Bạn có thể chạy `npm run doctor` (tức là `node tools/doctor.mjs`) bất cứ lúc nào để chẩn đoán: Phiên bản Node, tài liệu đã đầy đủ chưa, cổng có bị chiếm dụng không, địa chỉ mạng LAN và tường lửa.

### Yêu cầu hệ thống

| Hạng mục | Yêu cầu |
|---|---|
| Máy tính mở Server | Windows / macOS / Linux, Node.js 22 hoặc 24 (LTS); Dung lượng đĩa khoảng 400–500 MB (tài liệu, môi trường và các vân lý trích xuất cục bộ tùy chọn); RAM trống khoảng 100 MB, cộng thêm vài MB cho mỗi ván chơi |
| Người chơi | Trình duyệt hiện đại hỗ trợ WebGL (Chrome / Edge / Firefox / Safari bản mới nhất), Máy tính, điện thoại hoặc máy tính bảng (màn hình ngang) |
| Mạng lưới | Trong lần đầu tiên vào game, mỗi người chơi cần tải hàng chục MB tài liệu từ máy tính mở Server (sau đó sẽ sử dụng bộ nhớ đệm của trình duyệt); trong quá trình chơi, dung lượng dữ liệu truyền tải rất nhỏ |

Khi card đồ họa yếu, có thể giảm chất lượng hình ảnh trong "Cài đặt", hoặc thêm `?board=2d` (bắt buộc dùng bàn cờ 2D) / `?render=fallback` (hình ảnh đơn giản hóa không dùng WebGL) vào sau địa chỉ web.

### Cổng và cấu hình

Mặc định lắng nghe ở **TCP 3000**. Đổi cổng: Thêm `--port 3001` vào tập lệnh khởi động, hoặc đặt biến môi trường `PORT`.

| Biến môi trường | Mặc định | Chú thích |
|---|---|---|
| `PORT` | `3000` | Cổng lắng nghe |
| `HOST` | `0.0.0.0` | Địa chỉ lắng nghe (`127.0.0.1` = chỉ cho phép máy cục bộ, sử dụng khi đặt sau proxy ngược) |
| `SP_COMBAT` | `client` | `client`: Trình duyệt của từng người chơi tự mô phỏng trận chiến của mình (tải của máy chủ cực thấp); `server`: Trận chiến do máy chủ mô phỏng và truyền phát (stream) |
| `SP_VERIFY` | `off` | Máy chủ tính toán lại kết quả tác chiến do Client báo cáo: `off` (Tắt) / `sample` (Kiểm tra ngẫu nhiên khoảng 1/8) / `all` (Tính toán lại toàn bộ, tốn CPU hơn) |
| `TRUST_PROXY` | `auto` | Có tin cậy các tiêu đề chuyển tiếp như `X-Forwarded-For` hay không: `auto` chỉ tin cậy proxy từ máy cục bộ / mạng nội bộ; `1` luôn luôn; `0` không bao giờ |
| `DEBUG` | Trống | Đặt thành bất kỳ giá trị nào để xuất nhật ký chi tiết |
| `SP_NO_BROWSER` | Trống | Đặt thành `1` thì tập lệnh khởi động sẽ không tự động mở trình duyệt |

Cách thiết lập: macOS / Linux `PORT=8080 npm start`; PowerShell `$env:PORT=8080; npm start`; cmd `set "PORT=8080" && npm start`. Kiểm tra tình trạng: `GET /healthz`.

### Chơi cùng bạn bè (Mạng LAN)

1. Mở trang web → Nhập biệt danh → **Mô phỏng Đồng minh** → Tạo phòng. Chủ phòng chọn độ khó, có thể thêm / xóa đồng đội AI; trước khi bắt đầu cũng có thể đuổi các Tiến sĩ khác ra khỏi phòng (người đó có thể dùng mã khóa để vào lại).
2. Gửi **mã khóa Đồng minh** (gồm 4 chữ cái), hoặc lấy liên kết `http://<Địa chỉ>:3000/?room=Mã-khóa` qua "Sao chép liên kết" cho bạn bè.
3. Sau khi mọi người đã "Sẵn sàng", chủ phòng sẽ bắt đầu ván đấu.
4. Bạn bè dùng chung Wi-Fi / Router chỉ cần mở địa chỉ hiển thị trong cửa sổ lệnh (dạng `http://192.168.x.x:3000`) là được. Nếu không mở được, phần lớn là do tường lửa: Trong lần khởi động đầu tiên trên Windows, hãy cho phép "Private networks" trong cửa sổ bật lên, hoặc chạy `npm run doctor` để xem lệnh cụ thể; Wi-Fi khách (Guest Wi-Fi) thường bật "Cách ly AP" (AP Isolation), cũng sẽ dẫn đến việc không thể kết nối.

Sau khi làm mới trang hoặc rớt mạng, với Mô phỏng Đồng minh mở lại trang trong vòng 10 phút, với Mô phỏng Độc lập là 24 giờ để có thể quay lại chỗ ngồi cũ. Máy chủ lưu trữ phòng và ván đấu trong bộ nhớ RAM, **việc khởi động lại máy chủ sẽ kết thúc tất cả các ván đấu**.

## Phương thức kết nối

Khi bạn bè không ở cùng mạng LAN, dưới đây là một số cách làm phổ biến, hãy chọn một cách phù hợp với tình hình của bạn. Ở đây chỉ giới thiệu sơ lược, các công cụ và dịch vụ được đề cập chỉ là ví dụ, dự án này không có bất kỳ mối quan hệ nào với chúng và cũng không đề xuất sử dụng; vui lòng tuân theo các hướng dẫn chính thức của chúng về cài đặt, chi phí và quy tắc sử dụng. Chi tiết triển khai (tường lửa, tự khởi động, proxy ngược & HTTPS, Docker) xem tại **[docs/DEPLOY.md](docs/DEPLOY.md)**.

| Phương thức | Cách làm | Phù hợp với |
|---|---|---|
| **Kết nối trực tiếp cùng mạng LAN** | Gửi địa chỉ mạng LAN trong cửa sổ khởi động cho bạn bè | Ở chung một nhà, ký túc xá hoặc quán net |
| **Công cụ tạo mạng (Mạng LAN ảo)** | Ví dụ Tailscale, ZeroTier, EasyTier, Radmin VPN: Người mở server và bạn bè đều cài chung một công cụ và tham gia vào cùng một mạng, bạn bè dùng IP ảo của máy tính mở server để truy cập `http://<IP Ảo>:3000` | Một vài người quen cố định; Không phơi bày ra mạng công cộng (Internet). Bạn bè cũng phải cài Client, một số công cụ cần đăng ký tài khoản; khi khác khu vực địa lý có thể sẽ chậm đi |
| **Xuyên thủng NAT (NAT Traversal) / Đường hầm (Tunnel)** | Chỉ có người mở server chạy Client, bạn bè trực tiếp mở địa chỉ web. Ví dụ: tự xây dựng frp (cần một máy chủ có IP công cộng), `cloudflared tunnel --url http://localhost:3000` của Cloudflare (địa chỉ tạm thời, mỗi lần khởi động sẽ thay đổi; độ trễ có thể cao tùy khu vực) | Không muốn cấu hình router, không có IP công cộng; Khi băng thông của đường truyền miễn phí nhỏ, việc tải tài liệu lần đầu sẽ chậm hơn một chút |
| **Triển khai trực tiếp trên Cloud Server / VPS** | Chạy gói tích hợp trên VPS, hoặc dùng `Dockerfile` đi kèm trong kho lưu trữ; dùng Caddy / Nginx kèm HTTPS. Chọn khu vực gần người chơi, đường truyền tốt | Muốn mở máy chủ lâu dài, người chơi phân tán ở nhiều khu vực khác nhau |

Những lưu ý chung:

- Trò chơi là **một tiến trình Node.js chạy thường trực duy nhất + WebSocket** (đường dẫn `/ws`), chỉ có thể chạy một thực thể (instance), phải được triển khai ở đường dẫn gốc của tên miền; các nền tảng Serverless như Vercel và hệ thống lưu trữ tĩnh như GitHub Pages đều không sử dụng được. Proxy ngược cần phải chuyển tiếp nâng cấp (upgrade) WebSocket.
- Trò chơi không có hệ thống tài khoản, **bất kỳ ai biết địa chỉ đều có thể vào**. Vui lòng chỉ gửi địa chỉ cho bạn bè, không công khai địa chỉ và không tạo các sảnh công cộng; điều này đồng thời sẽ giảm thiểu rủi ro về bản quyền tài liệu.
- Khi có địa chỉ IPv4 công cộng, bạn cũng có thể mở cổng (Port Forwarding) trên Router, nhưng điều này sẽ trực tiếp phơi bày máy tính ở nhà của bạn ra mạng Internet, hãy ưu tiên các phương thức ở trên.

## Thao tác

| Thao tác | Phương pháp |
|---|---|
| Mua / Nâng cấp trung tâm điều phối / Chọn thẻ Cơ biến | Nhấn 1 lần để chọn, nhấn lần nữa để xác nhận (Phím `D` để Nâng cấp) |
| Triển khai / Di chuyển toán viên | Kéo từ khu chuẩn bị vào ô trên bàn cờ → Xuất hiện vòng xoay hướng → Vuốt lên / phải / xuống / trái để chọn hướng rồi buông tay; buông tay ở giữa hoặc bấm "✕ Nhấp để Hủy" để hủy. Khi kéo, mô hình nằm dưới con trỏ / ngón tay, ô chứa con trỏ chính là điểm rơi |
| Điều chỉnh hướng | Kéo toán viên về lại ô của chính họ, sau đó chọn lại hướng |
| Bán / Rút lui / Hủy trang bị | Nhấp vào ô chứa đơn vị → Nút "Bán +1", "Rút lui" ở phía dưới; bạn cũng có thể kéo toán viên trên bàn cờ về khu chuẩn bị để rút lui. Trang bị và pháp thuật trong khu chuẩn bị chỉ có thể "Hủy", trang bị đã phát sẽ bị khóa trên người toán viên (khi toán viên bị bán hoặc ghép thành bản Tinh nhuệ, trang bị sẽ được trả về khu chuẩn bị) |
| Trang bị | Kéo trang bị vào ô có toán viên (Mỗi người 2 món; nếu đầy sẽ hiện cửa sổ thay thế, món bị thay thế sẽ bị hủy); Kéo pháp thuật vào ô đất và chọn hướng |
| Xem chi tiết | Nhấn chuột phải hoặc nhấn giữ vào đơn vị / thẻ (Thuộc tính là chỉ số theo thời gian thực, cao hơn chỉ số cơ bản sẽ có màu xanh lá, thấp hơn sẽ có màu đỏ) |
| Phím tắt | `R` Làm mới · `F` Đóng băng · `D` Nâng cấp · `Space` Sẵn sàng · `Esc` Hủy / Đóng |
| Thao tác vòng xoay hướng bằng bàn phím | Dùng các phím mũi tên để xem trước · `Enter` Xác nhận · `Esc` Hủy |
| Tạm dừng (Mô phỏng Độc lập) | Trong lúc tác chiến (bao gồm cả Đợt tấn công cuối cùng / Lõi ẩn), nhấp "Tạm dừng" ở thanh trên cùng hoặc nhấn `Space`, nhấp "Tiếp tục tác chiến" (hoặc `Space`) để tiếp tục; trong mô phỏng Đồng minh không thể tạm dừng khi tác chiến |
| Biểu cảm | Nút "Giao tiếp" ở góc dưới bên trái, vuốt sang trái/phải (hoặc phím mũi tên) để đổi chủ đề, thời gian hồi là 1 giây |
| Quan sát (Spectate) | Sau khi trận chiến của bạn kết thúc (hoặc trong Giai đoạn nghỉ ngơi), nhấp vào hình đại diện của đồng đội ở bên trái → "Đến xem"; Bạn bè không tham chiến có thể nhập mã khóa Đồng minh ở sảnh và nhấp vào "Quan sát" (mỗi Đồng minh tối đa 2 người quan sát, tính năng mới trong tác phẩm này) |

Chi tiết về luật chơi, các thông số và các mẹo nhỏ, vui lòng xem tại **[docs/PLAYING.md](docs/PLAYING.md)** (trong trò chơi cũng có phần "Cách chơi" ở góc dưới bên trái).

## Tài liệu

| Tài liệu | Nội dung |
|---|---|
| [CHANGELOG.md](CHANGELOG.md) | Lịch sử cập nhật: Đã sửa những lỗi gì trong từng phiên bản, phản hồi nào đã được xác minh không phải là lỗi |
| [docs/PLAYING.md](docs/PLAYING.md) | Hướng dẫn cách chơi: Quy trình, kinh tế, chiêu mộ và thăng cấp, bày trận, liên phòng, minh ước, đợt tấn công cuối cùng, danh hiệu tổng kết |
| [docs/DEPLOY.md](docs/DEPLOY.md) | Hướng dẫn triển khai: Mở máy chủ trên Windows và tự khởi động, tường lửa, tạo mạng / đường hầm, proxy ngược & HTTPS, Docker, systemd, khắc phục sự cố |
| [docs/WINDOWS.md](docs/WINDOWS.md) | Gói di động Windows (Portable): Cách tạo một bản "Không cần cài đặt" (`scripts/make-windows-bundle.mjs`), trong đó chứa những gì, những lưu ý về bản quyền |
| [docs/DESIGN.md](docs/DESIGN.md) | Kiến trúc và hợp đồng (Tiếng Anh): Tech stack, phân công thư mục, giao thức mạng, kết xuất và UI, các sửa đổi quy tắc sau các lần chơi thử |
| [docs/SIM.md](docs/SIM.md) | Tham khảo động cơ mô phỏng trận chiến (Tiếng Anh): Hook, định dạng mô tả kỹ năng, hành vi mặc định của các class |
| [docs/META.md](docs/META.md) | Động cơ ván đấu và kinh tế (Tiếng Anh): Quy trình hiệp đấu, cửa hàng, liên phòng, chi tiết triển khai đợt tấn công cuối cùng |
| [docs/DATA.md](docs/DATA.md) | Dữ liệu trò chơi được tạo từ bảng dữ liệu chính thức (Tiếng Anh) |
| [docs/ASSETS.md](docs/ASSETS.md) | Nguồn tài liệu, cấu trúc thư mục và danh sách (Tiếng Anh) |
| [docs/BALANCE.md](docs/BALANCE.md) | Mô hình độ khó và đo lường (Tiếng Anh) |
| [docs/research/](docs/research/00-INDEX.md) | Nhật ký nghiên cứu các quy tắc, dữ liệu và giao diện chính thức |

## Phát triển & Kiểm thử

```bash
npm run dev                 # node --watch: Tự động khởi động lại sau khi sửa đổi mã máy chủ
node --test                 # Kiểm thử Đơn vị + Tích hợp (khoảng 3170 mục; các bài kiểm tra thiếu tài liệu/trình duyệt sẽ tự động bị bỏ qua)
SP_E2E=1 node --test test/ui/mock.e2e.test.js        # Kiểm thử E2E trên trình duyệt, yêu cầu Chrome cục bộ (có thể dùng CHROME_PATH để chỉ định đường dẫn)
SP_REAL_E2E=1 node --test test/ui/real.e2e.test.js   # Yêu cầu Chrome + Tài liệu đã được tải về
RENDER_E2E=1 node --test 'test/render/*.browser.test.js'   # Kiểm thử Render, một số mục cần vân lý bàn cờ được trích xuất cục bộ
```

- Dữ liệu trò chơi được tạo ra từ bảng dữ liệu chính thức thông qua lệnh `npm run build-data` (`tools/build-data.mjs`), vui lòng không sửa đổi thủ công `data/*.json`.
- GitHub Actions ([.github/workflows/ci.yml](.github/workflows/ci.yml)) chạy `npm ci`, `node --test` và kiểm tra khói máy chủ (smoke test) trên Ubuntu và Windows, Node 22 / 24.

## Cấu trúc dự án

| Đường dẫn | Nội dung |
|---|---|
| `server/` | Dịch vụ tĩnh Node HTTP + WebSocket (`/ws`), sảnh chờ, động cơ ván đấu (`match/`), mô phỏng chiến đấu (`sim/`, dùng chung cho cả trình duyệt và máy chủ) |
| `shared/` | Các hằng số và giao thức mạng dùng chung giữa Frontend và Backend |
| `public/` | Client trên trình duyệt (Module ES gốc, PixiJS + pixi-spine, bàn cờ 3D three.js, Preact + htm UI) |
| `data/` | Dữ liệu trò chơi được tạo ra từ bảng dữ liệu chính thức và danh sách tài liệu `assets.json` |
| `tools/` | `setup.mjs` / `doctor.mjs`, tải tài liệu `fetch-assets.mjs`, build dữ liệu, trích xuất cục bộ `local-extract/` |
| `scripts/` | Tập lệnh khởi động (Windows / macOS / Linux), tự khởi động Windows |
| `docs/` | Tài liệu và nghiên cứu |
| `test/` | Kiểm thử `node:test` |

## Giấy phép

- **Mã nguồn**: Phần mã nguồn do chính dự án này viết được phát hành theo giấy phép **GPL-3.0-or-later**, toàn văn xem tại [LICENSE](LICENSE); kèm theo một giấy phép bổ sung của khoản 7 GPL, cho phép phân phối kết hợp với Spine Runtimes trong pixi-spine (xem [NOTICE.md](NOTICE.md)).
- **Tài liệu trò chơi không nằm trong phạm vi cấp phép**: Bản quyền các nội dung đồ họa, âm nhạc, hiệu ứng âm thanh, văn bản và dữ liệu liên quan đến "Arknights" thuộc về chủ sở hữu quyền ban đầu, không áp dụng GPL, xem giới hạn sử dụng ở phần [Tuyên bố](#tuyên-bố) phía trên và [NOTICE.md](NOTICE.md).
- **Thành phần của bên thứ ba** tuân theo các giấy phép riêng của chúng: Các thư viện cài đặt qua npm (gói tích hợp có kèm theo các file giấy phép tương ứng trong thư mục `node_modules`), thuật toán của `tools/local-extract/aklz4.py` (BSD-3-Clause), cũng như font chữ, v.v., toàn văn danh sách và giấy phép xem tại [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).

## Lời cảm ơn & Nguồn dữ liệu

- Dữ liệu trò chơi: [Kengxxiao/ArknightsGameData](https://github.com/Kengxxiao/ArknightsGameData).
- Nguồn tài liệu: [yuanyan3060/ArknightsGameResource](https://github.com/yuanyan3060/ArknightsGameResource), [fexli/ArknightsResource](https://github.com/fexli/ArknightsResource), [isHarryh/Ark-Models](https://github.com/isHarryh/Ark-Models), [ArknightsAssets/ArknightsAssets2](https://github.com/ArknightsAssets/ArknightsAssets2); Font chữ từ [TimWangZi/The-font-of-Arknights](https://github.com/TimWangZi/The-font-of-Arknights) và Google Fonts (Noto Sans SC). Chi tiết xem tại [docs/ASSETS.md](docs/ASSETS.md).
- Tham khảo đối chiếu quy tắc: [PRTS - Wiki Arknights tiếng Trung](https://prts.wiki/).
- Giải nén LZ4AK: Thuật toán của `tools/local-extract/aklz4.py` đến từ [isHarryh/Ark-Unpacker](https://github.com/isHarryh/Ark-Unpacker) (BSD-3-Clause, qua MooncellWiki/UnityPy); Phân tích tài nguyên Unity sử dụng [UnityPy](https://github.com/K0lb3/UnityPy) (MIT).
- Thư viện: [PixiJS](https://pixijs.com/) (MIT), [pixi-spine](https://github.com/pixijs/spine) (MIT; trong đó Spine Runtime kèm theo tuân thủ [Spine Runtimes License](https://esotericsoftware.com/spine-runtimes-license)), [three.js](https://threejs.org/) (MIT), [Preact](https://preactjs.com/) + [htm](https://github.com/developit/htm) (MIT), [ws](https://github.com/websockets/ws) (MIT).

Xin cảm ơn các tác giả và người bảo trì của các dự án trên, cũng như Hypergryph đã mang đến tựa game này.

## Đóng góp

Hoan nghênh các bạn báo cáo lỗi (Issue), các điểm không đồng nhất với quy tắc chính thức hoặc đề xuất cải tiến, cũng hoan nghênh việc gửi Pull Request:

- Trước khi gửi PR, vui lòng chạy lệnh `node --test` và cập nhật đồng bộ các tài liệu liên quan; tài liệu sử dụng Tiếng Việt (hoặc Tiếng Trung Giản thể gốc), mã nguồn và chú thích sử dụng tiếng Anh.
- Mã nguồn được đóng góp sẽ được phát hành theo giấy phép GPL-3.0-or-later.
- Vui lòng không gửi bất kỳ tập tin tài liệu trò chơi nào (các thư mục như `public/assets/` đã bị loại trừ trong `.gitignore`).
- Dự án này kiên quyết phi thương mại: Vui lòng không gửi các tính năng kiếm tiền dưới bất kỳ hình thức nào như quảng cáo, trả phí, quyên góp, v.v.

---

## English

An **unofficial, non-commercial fan remake** of Arknights' seasonal auto-chess tower-defense mode *Stronghold Protocol: Alliance*, played in the browser: solo, or 1–4 player co-op (AI teammates can fill seats). Combat is simulated in each player's browser, so a low-power PC can host.

- **Run:** download the all-in-one bundle from [Releases](../../releases/latest), install Node.js 22 or 24, then double-click `scripts\start-windows.bat` (Windows) or run `./scripts/start.sh` (macOS / Linux) and open <http://localhost:3000>. From source: `npm install && npm run setup && npm start` (setup downloads ~270 MB of art from public mirrors, the emotes and the how-to-play pages included; the official 3D board, some official HUD icons and two enemy models are extracted from a local Arknights client — without one the game uses the 2D board and look-alike stand-ins, and a server can copy `public/assets/local/` and `data/local-assets.json` from the release bundle of the same version).
- **Play with friends:** create a co-op room and share the 4-letter key or the `?room=KEY` link. On a LAN, use the address printed at start; otherwise use a virtual-LAN tool, a tunnel or a VPS — see [docs/DEPLOY.md](docs/DEPLOY.md).
- **Disclaimer:** not affiliated with or endorsed by Hypergryph or Yostar. All Arknights names, art, audio, text and data are © their respective owners and are **not** covered by this project's GPL licence. For study and personal non-commercial use only — no selling, paid distribution, paid servers or monetisation of any kind. Content will be removed on request of the rights holders. Provided "as is", without warranty.
- **License:** code GPL-3.0-or-later ([LICENSE](LICENSE)); game assets excluded.