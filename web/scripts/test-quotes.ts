import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";

import {
  evaluatePaymentScheme,
  paymentSchemeSchema,
} from "@/features/investment/calculator";
import {
  buildQuoteFileName,
  buildQuoteSummaryCardPayload,
  buildQuoteZaloMessage,
} from "@/features/quotes/quote-export";
import {
  adminQuoteSnapshotSchema,
  generateQuoteShortCode,
  policyLoanBreakdownSchema,
  publicQuoteSnapshotSchema,
  toPublicQuoteSnapshot,
} from "@/features/quotes/schemas";
import { redactAuditPayload } from "@/server/audit/audit-redaction";

function buildFixtureAdminQuote(
  installmentCount: number,
  options?: { withDeposit?: boolean; includeLoan?: boolean },
) {
  const isTts = installmentCount === 4;
  const isStarlake = options?.withDeposit === true;
  const installments = isStarlake
    ? [
        { order: 1, label: "Lần 1", timing: { kind: "MILESTONE_EVENT" as const, monthOffset: 0 }, buyerPercent: 10 },
        { order: 2, label: "Lần 2", timing: { kind: "DAYS_AFTER_PREV" as const, daysAfterPrev: 90 }, buyerPercent: 10 },
        { order: 3, label: "Lần 3", timing: { kind: "DAYS_AFTER_PREV" as const, daysAfterPrev: 90 }, buyerPercent: 10 },
        { order: 4, label: "Lần 4", timing: { kind: "DAYS_AFTER_PREV" as const, daysAfterPrev: 90 }, buyerPercent: 10 },
        { order: 5, label: "Lần 5", timing: { kind: "DAYS_AFTER_PREV" as const, daysAfterPrev: 90 }, buyerPercent: 10 },
        { order: 6, label: "Lần 6 — Bàn giao", timing: { kind: "DAYS_AFTER_PREV" as const, daysAfterPrev: 180 }, buyerPercent: 45, includeKpbt: true, isHandoverMilestone: true },
        { order: 7, label: "Lần 7 — Sổ hồng", timing: { kind: "DAYS_AFTER_PREV" as const, daysAfterPrev: 180 }, buyerPercent: 5 },
      ]
    : isTts
      ? [
          { order: 1, label: "Đợt 1", timing: { kind: "MILESTONE_EVENT" as const, monthOffset: 0 }, buyerPercent: 10 },
          { order: 2, label: "Đợt 2", timing: { kind: "MILESTONE_EVENT" as const, monthOffset: 1 }, buyerPercent: 15 },
          { order: 3, label: "Đợt 3", timing: { kind: "MILESTONE_EVENT" as const, monthOffset: 2 }, buyerPercent: 70 },
          { order: 4, label: "Đợt 4 — Sổ hồng", timing: { kind: "MILESTONE_EVENT" as const, monthOffset: 30 }, buyerPercent: 5, includeKpbt: true, isHandoverMilestone: true },
        ]
      : [
          { order: 1, label: "Đợt 1", timing: { kind: "MILESTONE_EVENT" as const, monthOffset: 0 }, buyerPercent: 20 },
          ...Array.from({ length: 10 }, (_, idx) => ({
            order: idx + 2,
            label: `Đợt ${idx + 2}`,
            timing: { kind: "DAYS_AFTER_PREV" as const, daysAfterPrev: 60 },
            buyerPercent: 5,
          })),
          { order: 12, label: "Đợt 12 — Bàn giao", timing: { kind: "MILESTONE_EVENT" as const, monthOffset: 24 }, buyerPercent: 25, includeKpbt: true, isHandoverMilestone: true },
          { order: 13, label: "Đợt 13 — Sổ hồng", timing: { kind: "MILESTONE_EVENT" as const, monthOffset: 30 }, buyerPercent: 5 },
        ];

  const scheme = paymentSchemeSchema.parse({
    code: isTts ? "tts_95" : "td_schedule",
    name: isTts ? "Thanh toán sớm 95%" : "Tiến độ chuẩn",
    category: isTts ? "EARLY_PAYMENT" : "INSTALLMENT",
    depositAmount: isStarlake ? 300_000_000 : 0,
    deductDepositFromFirstInstallment: Boolean(isStarlake),
    vatRate: 0.1,
    kpbtPercent: 2,
    kpbtBase: "BEFORE_VAT_LIST",
    discounts: isTts
      ? [{ order: 1, label: "CK TTS 10%", kind: "PERCENT", value: 10, base: "WITH_VAT" }]
      : [],
    installments,
  });

  const computedSnapshot = evaluatePaymentScheme({
    scheme,
    listedPriceWithVat: isStarlake ? 23_053_000_000 : 10_000_000_000,
    opportunityRatePercent: 6,
    referenceDate: "2026-01-01",
  });

  return adminQuoteSnapshotSchema.parse({
    id: "quote-uuid-1",
    shortCode: "ab23cd45ef67",
    projectId: "proj-uuid-1",
    projectName: "Starlake The Prime",
    projectSlug: "starlake-the-prime-k8ct1",
    policyVersionId: "policy-uuid-1",
    policyVersionCode: "CSBH-2026-V1",
    policyTitle: "Chính sách bán hàng Q1/2026",
    status: "ACTIVE",
    customerName: "Nguyễn Văn A",
    unitCode: "K8C-1105",
    unitType: "3PN",
    areaNetSqm: 112.5,
    listedPriceWithVat: isStarlake ? 23_053_000_000 : 10_000_000_000,
    priceBeforeVatOverride: null,
    selectedSchemeCode: scheme.code,
    selectedLtvPercent: options?.includeLoan ? 70 : null,
    opportunityRatePercent: 6,
    floatingInterestRateOverride: null,
    loanTermYearsOverride: null,
    loanEvaluationMode: "EARLY_PAYOFF",
    referenceDate: "2026-01-01",
    advisorNote: "Áp dụng theo bảng hàng tuần 12.",
    internalNote: "Giá nét nội bộ - khách VIP",
    frozenScheme: scheme,
    computedSnapshot,
    expiresAt: null,
    revokedAt: null,
    createdById: "admin-1",
    createdByName: "Thế Nam",
    createdAt: "2026-12-20T05:00:00.000Z",
    updatedAt: "2026-12-20T05:00:00.000Z",
  });
}

// Fixture 1 — Short-code & Web Crypto (workerd safe)
test("Fixture 1: generateQuoteShortCode returns 12 unambiguous chars and service uses Web Crypto only", () => {
  const seen = new Set<string>();
  const codePattern = /^[a-hjkmnp-z2-9]{12}$/;

  for (let i = 0; i < 50; i++) {
    const code = generateQuoteShortCode();
    assert.equal(code.length, 12);
    assert.match(code, codePattern);
    assert.equal(seen.has(code), false, `Duplicate shortCode generated: ${code}`);
    seen.add(code);
  }

  const serviceSrc = fs.readFileSync(
    path.join(process.cwd(), "src/server/quotes/quotes.service.ts"),
    "utf8",
  );
  assert.ok(serviceSrc.includes("crypto.getRandomValues"));
  assert.ok(!serviceSrc.includes("node:crypto"));
  assert.ok(!serviceSrc.includes("node:fs"));
});

// Fixture 2 — Strict DTO separation (Public vs Admin)
test("Fixture 2: toPublicQuoteSnapshot strips internalNote, createdById, and createdByName", () => {
  const adminQuote = buildFixtureAdminQuote(4);
  const publicQuote = toPublicQuoteSnapshot(adminQuote);
  const reparsed = publicQuoteSnapshotSchema.parse(publicQuote);

  assert.equal(reparsed.customerName, "Nguyễn Văn A");
  assert.equal(reparsed.advisorNote, "Áp dụng theo bảng hàng tuần 12.");
  assert.equal(reparsed.unitCode, "K8C-1105");
  assert.equal(
    reparsed.computedSnapshot.pricing.effectivePriceWithVat,
    adminQuote.computedSnapshot.pricing.effectivePriceWithVat,
  );

  assert.equal("internalNote" in reparsed, false);
  assert.equal("createdById" in reparsed, false);
  assert.equal("createdByName" in reparsed, false);
  assert.ok(!JSON.stringify(reparsed).includes("Giá nét nội bộ - khách VIP"));
});

// Fixture 3 — PII Redaction in audit-redaction.ts
test("Fixture 3: redactAuditPayload masks customerName and internalNote recursively", () => {
  const redacted = redactAuditPayload({
    customerName: "Nguyễn Văn A",
    internalNote: "Ghi chú mật",
    nested: {
      customerName: "Trần B",
      unitCode: "K8C-1105",
    },
  }) as {
    customerName: string;
    internalNote: string;
    nested: { customerName: string; unitCode: string };
  };

  assert.equal(redacted.customerName, "[REDACTED]");
  assert.equal(redacted.internalNote, "[REDACTED]");
  assert.equal(redacted.nested.customerName, "[REDACTED]");
  assert.equal(redacted.nested.unitCode, "K8C-1105");
});

// Fixture 4 — PNG Summary Card Payload, Zalo Message & File Name
test("Fixture 4: buildQuoteSummaryCardPayload switches yearly vs installments and Zalo message leaks no internalNote", () => {
  const starlakePublic = toPublicQuoteSnapshot(
    buildFixtureAdminQuote(7, { withDeposit: true }),
  );
  const td13Public = toPublicQuoteSnapshot(buildFixtureAdminQuote(13));
  const tts4Public = toPublicQuoteSnapshot(buildFixtureAdminQuote(4));

  const starlakePayload = buildQuoteSummaryCardPayload(starlakePublic);
  assert.equal(starlakePayload.kind, "quote");
  assert.equal(starlakePayload.scheduleMode, "yearly");
  assert.ok(starlakePayload.scheduleRows.length <= 6);
  assert.equal(starlakePayload.isKpbtEstimated, true);

  const td13Payload = buildQuoteSummaryCardPayload(td13Public);
  assert.equal(td13Payload.kind, "quote");
  assert.equal(td13Payload.scheduleMode, "yearly");
  assert.ok(td13Payload.scheduleRows.length <= 6);

  const ttsPayload = buildQuoteSummaryCardPayload(tts4Public);
  assert.equal(ttsPayload.kind, "quote");
  assert.equal(ttsPayload.scheduleMode, "installments");
  assert.equal(ttsPayload.scheduleRows.length, 4);

  const quoteUrl = `https://hosochungcu.com/q/${starlakePublic.shortCode}`;
  const zaloMsg = buildQuoteZaloMessage(starlakePublic, quoteUrl);
  assert.ok(zaloMsg.includes("Starlake The Prime"));
  assert.ok(zaloMsg.includes("K8C-1105"));
  assert.ok(zaloMsg.includes(`/q/${starlakePublic.shortCode}`));
  assert.ok(!zaloMsg.includes("Giá nét nội bộ - khách VIP"));

  const pngName = buildQuoteFileName(starlakePublic, "png");
  const pdfName = buildQuoteFileName(starlakePublic, "pdf");
  assert.match(pngName, /^[a-z0-9-]+\.png$/);
  assert.match(pdfName, /^[a-z0-9-]+\.pdf$/);
});

// Fixture 5 — Static Contracts for RBAC, Audit, Robots & Migration 0010
test("Fixture 5: RBAC, recordAudit, REVOKED/EXPIRED guard, robots.ts, and migration 0010 contracts hold", () => {
  const actionsSrc = fs.readFileSync(
    path.join(process.cwd(), "src/features/quotes/actions.ts"),
    "utf8",
  );
  const serviceSrc = fs.readFileSync(
    path.join(process.cwd(), "src/server/quotes/quotes.service.ts"),
    "utf8",
  );
  const robotsSrc = fs.readFileSync(
    path.join(process.cwd(), "src/app/robots.ts"),
    "utf8",
  );
  const migrationSrc = fs.readFileSync(
    path.join(process.cwd(), "prisma/migrations/0010_project_quote_snapshots.sql"),
    "utf8",
  );

  assert.ok(actionsSrc.includes('requireAdminPermission("projects:write")'));
  assert.ok(
    actionsSrc.includes('requireAdminPermission("projects:delete_draft")'),
  );
  assert.ok(serviceSrc.includes("getPrisma()"));
  assert.ok(serviceSrc.includes("recordAudit("));
  assert.ok(serviceSrc.includes('state: "REVOKED"'));
  assert.ok(serviceSrc.includes('state: "EXPIRED"'));
  assert.ok(!serviceSrc.includes("new PrismaClient("));

  // Allow crawling /q/[code] so search engines observe <meta name="robots" content="noindex"> (Test 7).
  assert.ok(robotsSrc.includes('"/admin"'));
  assert.ok(!robotsSrc.includes('"/q"'));
  assert.ok(!robotsSrc.includes('"/q/"'));

  assert.ok(
    migrationSrc.includes('CREATE TABLE IF NOT EXISTS "project_quote_snapshots"'),
  );
  assert.ok(
    migrationSrc.includes(
      'CREATE UNIQUE INDEX IF NOT EXISTS "project_quote_snapshots_short_code_key"',
    ),
  );
  assert.ok(
    migrationSrc.includes(
      'CREATE INDEX IF NOT EXISTS "project_quote_snapshots_project_id_created_at_idx"',
    ),
  );
  assert.ok(
    migrationSrc.includes(
      'CREATE INDEX IF NOT EXISTS "project_quote_snapshots_status_created_at_idx"',
    ),
  );
  assert.ok(
    migrationSrc.includes(
      'CREATE INDEX IF NOT EXISTS "project_quote_snapshots_unit_code_idx"',
    ),
  );
});

// Fixture 6 — UI Editorial v4, Lazy PDF & server-only boundary
test("Fixture 6: QuoteExportActions and QuoteSheetPdf satisfy Editorial v4, lazy PDF, and server-only rules", () => {
  const actionsUiSrc = fs.readFileSync(
    path.join(process.cwd(), "src/features/quotes/components/QuoteExportActions.tsx"),
    "utf8",
  );
  const pdfSrc = fs.readFileSync(
    path.join(process.cwd(), "src/features/quotes/components/QuoteSheetPdf.tsx"),
    "utf8",
  );

  const pdfShellSrc = fs.readFileSync(
    path.join(process.cwd(), "src/lib/pdf/PdfDocumentShell.tsx"),
    "utf8",
  );
  const brandContractSrc = fs.readFileSync(
    path.join(process.cwd(), "src/lib/export/brand-contract.ts"),
    "utf8",
  );

  assert.ok(actionsUiSrc.includes('"use client"'));
  assert.ok(actionsUiSrc.includes("downloadReactPdfDocument"));
  assert.ok(actionsUiSrc.includes('import("./QuoteSheetPdf")'));
  assert.ok(actionsUiSrc.includes("ExportShareBar"));
  assert.ok(!/zalo/i.test(actionsUiSrc));
  assert.ok(!actionsUiSrc.includes("text-white"));
  assert.ok(!actionsUiSrc.includes("bg-white"));
  assert.ok(!actionsUiSrc.includes("rounded-full"));
  assert.ok(!actionsUiSrc.includes("@/server/"));

  assert.ok(pdfSrc.includes("PDF_FONT_FAMILY"));
  assert.ok(pdfSrc.includes("PdfDocumentShell"));
  assert.ok(pdfSrc.includes("wrap={false}"));
  assert.ok(pdfShellSrc.includes("EXPORT_PALETTE.card"));
  assert.ok(brandContractSrc.includes('card: "#FFFFFF"'));
  assert.ok(pdfShellSrc.includes("fixed"));
});

// Test 7 — Public /q/[code]/page.tsx contract (force-dynamic, noindex, PII-free metadata, REVOKED/EXPIRED)
test("Test 7: /q/[code]/page.tsx enforces force-dynamic, noindex, PII-free metadata, and REVOKED/EXPIRED states", () => {
  const pageSrc = fs.readFileSync(
    path.join(process.cwd(), "src/app/(public)/q/[code]/page.tsx"),
    "utf8",
  );

  assert.ok(pageSrc.includes('export const dynamic = "force-dynamic"'));
  assert.ok(pageSrc.includes("export const revalidate = 0"));
  assert.ok(pageSrc.includes("await params"));
  assert.ok(pageSrc.includes("getPublicQuoteSnapshotByShortCode("));
  assert.ok(pageSrc.includes("index: false"));
  assert.ok(pageSrc.includes("follow: false"));
  assert.ok(pageSrc.includes("noarchive: true"));
  assert.ok(pageSrc.includes("nocache: true"));
  assert.ok(!pageSrc.includes("customerName"));
  assert.ok(pageSrc.includes("REVOKED"));
  assert.ok(pageSrc.includes("EXPIRED"));
  assert.ok(pageSrc.includes("notFound()"));
  assert.ok(pageSrc.includes("/contact"));
  assert.ok(pageSrc.includes("/projects"));
  assert.ok(!pageSrc.includes("text-white"));
  assert.ok(!pageSrc.includes("bg-white"));
  assert.ok(!pageSrc.includes("rounded-full"));
});

// Test 8 — PublicQuoteView.tsx Editorial v4 & server-only/PII boundary
test("Test 8: PublicQuoteView.tsx adheres to Editorial v4 and excludes internalNote and @/server/", () => {
  const viewSrc = fs.readFileSync(
    path.join(process.cwd(), "src/features/quotes/components/PublicQuoteView.tsx"),
    "utf8",
  );

  assert.ok(viewSrc.includes('"use client"'));
  assert.ok(viewSrc.includes("evaluatePaymentScheme"));
  assert.ok(viewSrc.includes("FinancialLabPolicyScheduleCard"));
  assert.ok(viewSrc.includes("QuoteExportActions"));
  assert.ok(viewSrc.includes("metric-value"));
  assert.ok(viewSrc.includes("overflow-x-auto"));
  assert.ok(viewSrc.includes("hasNewerActivePolicy"));
  assert.ok(viewSrc.includes("latestActivePolicy"));
  assert.ok(!viewSrc.includes("text-white"));
  assert.ok(!viewSrc.includes("bg-white"));
  assert.ok(!viewSrc.includes("rounded-full"));
  assert.ok(!viewSrc.includes("internalNote"));
  assert.ok(!viewSrc.includes("@/server/"));
});

// Test 9 — policyLoanBreakdownSchema preserves 3-phase loan fields and stays backward compatible
test("Test 9: policyLoanBreakdownSchema preserves 3-phase loan fields and parses legacy snapshots", () => {
  const stressBase = {
    key: "base" as const,
    label: "Cơ sở",
    interestRate: 9.5,
    monthlyPayment: 42_000_000,
    netMonthlyCashflow: -12_000_000,
    monthlyOutOfPocket: 12_000_000,
    pressureLevel: "moderate" as const,
  };
  const legacyPayload = {
    maxLtvPercent: 70,
    htlsLtvPercent: 70,
    selectedLtvPercent: 70,
    htlsLoanAmount: 4_200_000_000,
    nonHtlsLoanAmount: 0,
    totalLoanAmount: 4_200_000_000,
    equityRequired: 1_800_000_000,
    htlsStartMonthOffset: 0,
    htlsEndMonthOffset: 24,
    htlsMonths: 24,
    htlsRate: 0,
    nonHtlsInterestRate: 9.5,
    floatingInterestRate: 9.5,
    loanTermYears: 20,
    prepaymentFeePercent: 2,
    promoMonthlyPayment: 0,
    postGraceBase: stressBase,
    postGracePlus2: { ...stressBase, key: "plus2" as const, label: "+2%", interestRate: 11.5 },
    postGracePlus4: { ...stressBase, key: "plus4" as const, label: "+4%", interestRate: 13.5 },
    paymentJumpAmount: 42_000_000,
  };

  const parsedLegacy = policyLoanBreakdownSchema.parse(legacyPayload);
  assert.equal(parsedLegacy.principalGraceMonths, undefined);
  assert.equal(parsedLegacy.postHtlsGraceMonths, undefined);
  assert.equal(parsedLegacy.postHtlsGraceMonthlyPayment, undefined);
  assert.equal(parsedLegacy.amortizingStartMonthOffset, undefined);

  const threePhasePayload = {
    ...legacyPayload,
    principalGraceMonths: 36,
    postHtlsGraceMonths: 12,
    postHtlsGraceMonthlyPayment: 33_250_000,
    amortizingStartMonthOffset: 36,
  };

  const parsedThreePhase = policyLoanBreakdownSchema.parse(threePhasePayload);
  assert.equal(parsedThreePhase.principalGraceMonths, 36);
  assert.equal(parsedThreePhase.postHtlsGraceMonths, 12);
  assert.equal(parsedThreePhase.postHtlsGraceMonthlyPayment, 33_250_000);
  assert.equal(parsedThreePhase.amortizingStartMonthOffset, 36);
});

test("Test 10: createQuoteSnapshotInputSchema defaults to FULL_TERM and legacy EARLY_PAYOFF high-pressure snapshots remain valid", async () => {
  const { createQuoteSnapshotInputSchema } = await import(
    "@/features/quotes/schemas"
  );

  const parsedInput = createQuoteSnapshotInputSchema.parse({
    projectId: "proj-uuid-1",
    selectedSchemeCode: "htls_24m",
    unitCode: "A-1205",
    listedPriceWithVat: 6_500_000_000,
  });
  assert.equal(parsedInput.loanEvaluationMode, "FULL_TERM");

  const legacyAdminQuote = buildFixtureAdminQuote(4, { includeLoan: true });
  assert.equal(legacyAdminQuote.loanEvaluationMode, "EARLY_PAYOFF");

  const legacyPublicQuote = toPublicQuoteSnapshot(legacyAdminQuote);
  assert.equal(
    publicQuoteSnapshotSchema.parse(legacyPublicQuote).loanEvaluationMode,
    "EARLY_PAYOFF",
  );

  const legacyHighStress = policyLoanBreakdownSchema.parse({
    maxLtvPercent: 70,
    htlsLtvPercent: 70,
    selectedLtvPercent: 70,
    htlsLoanAmount: 4_550_000_000,
    nonHtlsLoanAmount: 0,
    totalLoanAmount: 4_550_000_000,
    equityRequired: 1_950_000_000,
    htlsStartMonthOffset: 0,
    htlsEndMonthOffset: 24,
    htlsMonths: 24,
    htlsRate: 0,
    nonHtlsInterestRate: 10.5,
    floatingInterestRate: 10.5,
    loanTermYears: 20,
    prepaymentFeePercent: 0,
    promoMonthlyPayment: 0,
    postGraceBase: {
      key: "base",
      label: "Cơ sở",
      interestRate: 10.5,
      monthlyPayment: 45_000_000,
      netMonthlyCashflow: -45_000_000,
      monthlyOutOfPocket: 45_000_000,
      pressureLevel: "high",
    },
    postGracePlus2: {
      key: "plus2",
      label: "+2%",
      interestRate: 12.5,
      monthlyPayment: 51_000_000,
      netMonthlyCashflow: -51_000_000,
      monthlyOutOfPocket: 51_000_000,
      pressureLevel: "high",
    },
    postGracePlus4: {
      key: "plus4",
      label: "+4%",
      interestRate: 14.5,
      monthlyPayment: 58_000_000,
      netMonthlyCashflow: -58_000_000,
      monthlyOutOfPocket: 58_000_000,
      pressureLevel: "high",
    },
    paymentJumpAmount: 45_000_000,
  });
  assert.equal(legacyHighStress.postGraceBase.pressureLevel, "high");
  assert.equal(legacyHighStress.postGracePlus2.pressureLevel, "high");
  assert.equal(legacyHighStress.postGracePlus4.pressureLevel, "high");
});
