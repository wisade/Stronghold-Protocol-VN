# Triển khai miễn phí lên Render

Hướng dẫn này dành cho bản dịch tiếng Việt của **Stronghold Protocol: Alliance**.
Cách rẻ nhất (0 đồng) là đưa mã nguồn lên GitHub rồi để [Render](https://render.com)
build và chạy server. Render Free không cần thẻ tín dụng.

> **Lưu ý bản quyền:** `public/assets/` và `public/fonts/` là tài nguyên của
> Arknights (© Hypergryph / Yostar), **không** được commit lên GitHub.
> Repo chỉ chứa mã nguồn, bản dịch và dữ liệu; lúc build, Render tự tải art/audio
> từ các mirror công khai. Chỉ dùng cho mục đích học tập, phi thương mại.

## 1. Đưa code lên GitHub

```powershell
cd G:\Stronghold-Protocol-VN-Translation\Stronghold-Protocol
git init -b main
git add -A
git commit -m "Bản dịch tiếng Việt + cấu hình deploy Render"
gh repo create Stronghold-Protocol-VN --public --source . --remote origin --push
```

Nếu chưa có GitHub CLI, làm thủ công:

1. Tạo repo mới tại <https://github.com/new>, tên `Stronghold-Protocol-VN`,
   **không** thêm README/gitignore.
2. Chạy:
   ```powershell
   git remote add origin https://github.com/<TÊN-GITHUB>/Stronghold-Protocol-VN.git
   git push -u origin main
   ```

File `.gitignore` đã chặn `public/assets/`, `public/fonts/`, `node_modules/`,
`.cache/`, `logs/` và `data/local-assets.json`, nên repo chỉ khoảng vài chục MB.

## 2. Tạo service trên Render

1. Đăng nhập <https://dashboard.render.com> bằng tài khoản GitHub (miễn phí,
   không cần thẻ).
2. Chọn **New → Blueprint**.
3. Chọn repo `Stronghold-Protocol-VN` vừa push.
4. Render đọc `render.yaml` và hiện service `stronghold-protocol-vn`.
   Bấm **Apply** / **Deploy**.

Hoặc dùng link một chạm:

```text
https://render.com/deploy?repo=https://github.com/<TÊN-GITHUB>/Stronghold-Protocol-VN
```

Build lần đầu mất khoảng 5–10 phút vì phải tải ~270 MB art/audio. Khi xong,
link dạng:

```text
https://stronghold-protocol-vn.onrender.com
```

Mở `/healthz` để kiểm tra:

```text
https://stronghold-protocol-vn.onrender.com/healthz
```

## 3. Giới hạn của gói Free (2026)

| Mục | Giới hạn |
|---|---|
| RAM / CPU | 512 MB / 0.1 CPU |
| Ngủ khi rảnh | Sau 15 phút không có HTTP/WebSocket; vào lại chờ ~1 phút |
| Giờ chạy | 750 giờ/tháng (đủ cho 1 service chạy 24/7 nếu cần) |
| Băng thông | ~5 GB/tháng (art được cache ở trình duyệt 1 ngày) |
| Ổ đĩa | Tạm thời, mất khi restart; server vốn không cần lưu trữ |
| Build | 500 phút/tháng |

Vì server không có database và không lưu trận đấu, restart giữa chừng chỉ làm
mất các phòng đang chơi — không mất dữ liệu người dùng.

### Giữ server thức (tùy chọn)

Tạo một cron miễn phí ở <https://cron-job.org> gọi
`https://stronghold-protocol-vn.onrender.com/healthz` mỗi 10 phút. Render tính
750 giờ/tháng nên một service vẫn nằm trong hạn mức. Nếu không cần chơi thường
xuyên thì bỏ qua, để Render tự ngủ cho tiết kiệm.

## 4. Cập nhật bản dịch

```powershell
git add -A
git commit -m "Cập nhật bản dịch"
git push
```

Render tự deploy lại mỗi khi `main` có commit mới (`autoDeployTrigger: commit`).
Build lại sẽ tải lại art; nếu chỉ sửa chữ/UI, có thể tạm đổi `buildCommand`
trong Dashboard để bỏ bước tải art.

## 5. Sự cố thường gặp

| Hiện tượng | Cách xử lý |
|---|---|
| Build lỗi ở `fetch-assets` | Xem log Render; thường do mirror chậm. Bấm **Manual Deploy → Clear build cache & deploy**. Game vẫn chạy với art dự phòng nếu build tiếp tục. |
| Trang tải chậm lần đầu | Server free vừa ngủ dậy; chờ ~1 phút rồi tải lại. |
| Không vào được phòng | Kiểm tra `/healthz`; đảm bảo trình duyệt dùng `https` (WebSocket tự chuyển `wss`). |
| Hết 5 GB băng thông | Chờ tháng sau, nâng cấp, hoặc chuyển sang VPS/Tailscale. |
| Muốn có bàn cờ 3D gốc | Cần `public/assets/local/` + `data/local-assets.json` từ bản Release đầy đủ; repo GitHub cố ý không chứa các file này. |

## 6. Tên miền riêng (tùy chọn)

Render cho gắn domain miễn phí: **Settings → Custom Domains**, trỏ CNAME về
`stronghold-protocol-vn.onrender.com`, chờ Render cấp TLS. Không cần thẻ.
