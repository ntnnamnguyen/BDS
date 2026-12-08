# Evidence 08 — Preview QA matrix

**Trạng thái:** Local automated/lab QA hoàn tất một phần; preview có API, database và owner sign-off còn thiếu.

| URL/type | Local automated | Manual preview còn cần |
|---|---|---|
| Homepage | Build pass; route dynamic | API-backed 200, H1, CTA, featured project, Lighthouse |
| Projects listing | Build pass; quality schemas typecheck | Filter/search, empty/error, canonical, mobile |
| Project complete | Build pass; gate/unit tests | Fact sheet, JSON-LD parse/validator, lead dialog, map |
| Project incomplete | noindex/sitemap exclusion coded | Confirm robots/canonical/visible warning |
| Calculator | Lighthouse before/after; accessible sliders; PDF on demand | Keyboard flow, screen reader, PDF download |
| Insight hub | Accessibility 100; intentional noindex with zero verified posts | Re-test once first article passes gate |
| Insight detail | Article gate/build pass | Source/byline/schema validator with verified article |
| Contact | Accessibility 100; build pass | Success/failure lead against preview API |
| About/methodology/privacy/disclaimer | Static build pass | Legal/brand owner sign-off |
| Admin | Metadata noindex and Basic Auth proxy present | Unauthorized/authorized flow, noindex response |
| 404/error/loading | Framework build pass | Manual mobile/desktop smoke |
| robots/sitemap/social image | Build routes pass | Production 200/content-type/domain validation |

## Checklist mỗi URL preview

- [ ] Status/redirect/canonical/robots đúng.
- [ ] Một H1 và landmark/heading hierarchy hợp lệ.
- [ ] OG/Twitter image mở được.
- [ ] JSON-LD parse và khớp visible content.
- [ ] Keyboard focus, label/error association và reduced motion.
- [ ] Không console error/failed critical request.
- [ ] CTA/lead/calculator đúng trigger; analytics không PII/double-fire.
