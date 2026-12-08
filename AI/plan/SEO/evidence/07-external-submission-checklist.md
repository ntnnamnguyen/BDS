# Evidence 07 — External submission checklist

**Trạng thái:** Chưa thực hiện external state; chờ chủ sở hữu phê duyệt và cấp quyền.

## Google Search Console

- [ ] Owner chọn và verify Domain property `hanoiestate.vn`.
- [ ] Xác nhận production `robots.txt` và `sitemap.xml` trả 200.
- [ ] Submit `https://hanoiestate.vn/sitemap.xml` và lưu screenshot/export không chứa secret.
- [ ] Inspect homepage, project listing/detail hoàn chỉnh, calculator, insight indexable và contact.
- [ ] Ghi canonical/index status, release timestamp và owner.

## GA4

- [ ] Owner/legal duyệt account, property, retention, internal traffic và consent behavior.
- [ ] Điền deployment env; không commit ID cấu hình production nếu policy không cho phép.
- [ ] Bật feature switch trên preview trước.
- [ ] DebugView xác nhận event một lần đúng trigger và payload không PII.
- [ ] Xác nhận failed lead không phát `submit_lead`.

## Bing/IndexNow

- [ ] Verify Bing Webmaster Tools và submit sitemap.
- [ ] Chỉ bật IndexNow sau khi publish/update/delete workflow ổn định.
- [ ] Không gửi draft/admin/mock URL; chỉ gửi canonical thay đổi.

Không đánh dấu Phase 07 Complete trước khi các bằng chứng bên ngoài được owner xác nhận.
