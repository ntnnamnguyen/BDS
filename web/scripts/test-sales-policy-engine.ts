import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";

import {
  buildLegacySalesPolicyFromFinancialLab,
  calculateBreakEvenRatePercent,
  calculatePresentValueCost,
  comparePolicySchemes,
  EARLY_PAYMENT_UPFRONT_MAX_MONTH_OFFSET,
  evaluatePaymentScheme,
  isUnitTypeMatchingApplicable,
  paymentSchemeSchema,
} from "@/features/investment/calculator";
import { financialLabBlockDataSchema } from "@/features/projects/schemas";
import { evaluatedPaymentSchemeSchema } from "@/features/quotes/schemas";

// Fixture 1 — Starlake The Prime (K8C-1105)
test("Fixture 1: Starlake The Prime (K8C-1105) exact deposit deduction and KPBT estimation", () => {
  const starlakeScheme = paymentSchemeSchema.parse({
    code: "starlake_standard",
    name: "Tiến độ chuẩn Starlake K8C-1105",
    category: "INSTALLMENT",
    depositAmount: 300_000_000,
    deductDepositFromFirstInstallment: true,
    vatRate: 0.1,
    kpbtPercent: 2,
    kpbtBase: "BEFORE_VAT_LIST",
    discounts: [],
    installments: [
      {
        order: 1,
        label: "Lần 1 — Ký HĐMB",
        timing: { kind: "MILESTONE_EVENT", monthOffset: 0, milestoneEvent: "Ký HĐMB" },
        buyerPercent: 10,
      },
      {
        order: 2,
        label: "Lần 2",
        timing: { kind: "DAYS_AFTER_PREV", daysAfterPrev: 90 },
        buyerPercent: 10,
      },
      {
        order: 3,
        label: "Lần 3",
        timing: { kind: "DAYS_AFTER_PREV", daysAfterPrev: 90 },
        buyerPercent: 10,
      },
      {
        order: 4,
        label: "Lần 4",
        timing: { kind: "DAYS_AFTER_PREV", daysAfterPrev: 90 },
        buyerPercent: 10,
      },
      {
        order: 5,
        label: "Lần 5",
        timing: { kind: "DAYS_AFTER_PREV", daysAfterPrev: 90 },
        buyerPercent: 10,
      },
      {
        order: 6,
        label: "Lần 6 — Bàn giao & KPBT",
        timing: { kind: "DAYS_AFTER_PREV", daysAfterPrev: 180 },
        buyerPercent: 45,
        includeKpbt: true,
        isHandoverMilestone: true,
      },
      {
        order: 7,
        label: "Lần 7 — Sổ hồng",
        timing: { kind: "DAYS_AFTER_PREV", daysAfterPrev: 180 },
        buyerPercent: 5,
      },
    ],
  });

  const withoutOverride = evaluatePaymentScheme({
    scheme: starlakeScheme,
    listedPriceWithVat: 23_053_000_000,
  });

  assert.equal(withoutOverride.pricing.isKpbtEstimated, true);
  assert.equal(withoutOverride.schedule.length, 8);

  const [deposit, row1, row2, row3, row4, row5, row6, row7] =
    withoutOverride.schedule;
  assert.ok(deposit && row1 && row2 && row3 && row4 && row5 && row6 && row7);

  assert.equal(deposit.isDeposit, true);
  assert.equal(deposit.monthOffset, 0);
  assert.equal(deposit.buyerAmount, 300_000_000);
  assert.equal(row1.buyerAmount, 2_005_300_000);
  assert.equal(row2.buyerAmount, 2_305_300_000);
  assert.equal(row3.buyerAmount, 2_305_300_000);
  assert.equal(row4.buyerAmount, 2_305_300_000);
  assert.equal(row5.buyerAmount, 2_305_300_000);
  assert.equal(row6.buyerAmount, 10_373_850_000);
  assert.equal(row6.kpbtAmount, withoutOverride.pricing.kpbtAmount);
  assert.equal(row7.buyerAmount, 1_152_650_000);

  const totalHousingPaid = withoutOverride.schedule.reduce(
    (sum, r) => sum + r.buyerAmount + r.bankAmount,
    0,
  );
  assert.equal(totalHousingPaid, 23_053_000_000);

  const priceBeforeVatOverride = 20_957_272_727;
  const withOverride = evaluatePaymentScheme({
    scheme: starlakeScheme,
    listedPriceWithVat: 23_053_000_000,
    priceBeforeVatOverride,
  });
  assert.equal(withOverride.pricing.isKpbtEstimated, false);
  assert.equal(
    withOverride.pricing.kpbtAmount,
    Math.round(priceBeforeVatOverride * 0.02),
  );
});

// Fixture 2 — CapitaLand Maison Privée
test("Fixture 2: CapitaLand Maison Privée 4 schemes, chained discounts, 2PN+ eligibility, yearly summary", () => {
  const buildMaisonInstallments = (isEarly: boolean, isLoan: boolean) => {
    if (isEarly) {
      return [
        { order: 1, label: "Đợt 1", timing: { kind: "FIXED_DATE", fixedDate: "2026-06-15" }, buyerPercent: 95 },
        { order: 2, label: "Đợt 2", timing: { kind: "FIXED_DATE", fixedDate: "2029-03-15" }, buyerPercent: 5, includeKpbt: true, isHandoverMilestone: true },
      ];
    }
    if (isLoan) {
      return [
        { order: 1, label: "Đợt 1", timing: { kind: "FIXED_DATE", fixedDate: "2026-06-15" }, buyerPercent: 15 },
        { order: 2, label: "Đợt 2 — Giải ngân NH", timing: { kind: "FIXED_DATE", fixedDate: "2027-03-15" }, buyerPercent: 0, bankPercent: 70 },
        { order: 3, label: "Đợt 3 — Bàn giao", timing: { kind: "FIXED_DATE", fixedDate: "2028-09-15" }, buyerPercent: 10, includeKpbt: true, isHandoverMilestone: true },
        { order: 4, label: "Đợt 4 — Sổ hồng", timing: { kind: "FIXED_DATE", fixedDate: "2029-06-15" }, buyerPercent: 5 },
      ];
    }
    return [
      { order: 1, label: "Đợt 1", timing: { kind: "FIXED_DATE", fixedDate: "2026-06-15" }, buyerPercent: 20 },
      { order: 2, label: "Đợt 2", timing: { kind: "FIXED_DATE", fixedDate: "2027-06-15" }, buyerPercent: 25 },
      { order: 3, label: "Đợt 3 — Bàn giao", timing: { kind: "FIXED_DATE", fixedDate: "2028-06-15" }, buyerPercent: 50, includeKpbt: true, isHandoverMilestone: true },
      { order: 4, label: "Đợt 4 — Sổ hồng", timing: { kind: "FIXED_DATE", fixedDate: "2029-06-15" }, buyerPercent: 5 },
    ];
  };

  const schemes = [
    paymentSchemeSchema.parse({
      code: "tts_12_500",
      name: "Thanh toán nhanh 12% + 500tr",
      category: "EARLY_PAYMENT",
      discounts: [
        { order: 1, label: "CK thanh toán nhanh", kind: "PERCENT", value: 12, base: "WITH_VAT" },
        { order: 2, label: "Ưu đãi giữ chỗ", kind: "FIXED_VND", value: 500_000_000, base: "AFTER_PREV_DISCOUNT" },
      ],
      installments: buildMaisonInstallments(true, false),
    }),
    paymentSchemeSchema.parse({
      code: "td_10_500",
      name: "Tiến độ chuẩn 10% + 500tr",
      category: "INSTALLMENT",
      discounts: [
        { order: 1, label: "CK tiến độ", kind: "PERCENT", value: 10, base: "WITH_VAT" },
        { order: 2, label: "Ưu đãi giữ chỗ", kind: "FIXED_VND", value: 500_000_000, base: "AFTER_PREV_DISCOUNT" },
      ],
      installments: buildMaisonInstallments(false, false),
    }),
    paymentSchemeSchema.parse({
      code: "htls_6_500",
      name: "Vay HTLS 6% + 500tr",
      category: "HTLS_LOAN",
      discounts: [
        { order: 1, label: "CK HTLS", kind: "PERCENT", value: 6, base: "WITH_VAT" },
        { order: 2, label: "Ưu đãi giữ chỗ", kind: "FIXED_VND", value: 500_000_000, base: "AFTER_PREV_DISCOUNT" },
      ],
      loanConfig: {
        maxLtvPercent: 70,
        htlsLtvPercent: 70,
        htlsMonths: 24,
        htlsRate: 0,
        floatingInterestRate: 10.5,
        loanTermYears: 20,
        prepaymentFeePercent: 0,
      },
      installments: buildMaisonInstallments(false, true),
    }),
    paymentSchemeSchema.parse({
      code: "super_2pn_plus",
      name: "Siêu đặc quyền 2PN+ (10% + 500tr)",
      category: "CUSTOM",
      applicableUnitTypes: ["2PN+"],
      discounts: [
        { order: 1, label: "CK siêu đặc quyền", kind: "PERCENT", value: 10, base: "WITH_VAT" },
        { order: 2, label: "Quà tặng nội thất", kind: "FIXED_VND", value: 500_000_000, base: "AFTER_PREV_DISCOUNT" },
      ],
      installments: buildMaisonInstallments(false, false),
    }),
  ];

  const listedPriceWithVat = 15_000_000_000;
  const cmp3pn = comparePolicySchemes({
    schemes,
    listedPriceWithVat,
    referenceDate: "2026-01-01",
    unitType: "3PN",
    opportunityRatePercent: 6,
  });
  const cmp2pnPlus = comparePolicySchemes({
    schemes,
    listedPriceWithVat,
    referenceDate: "2026-01-01",
    unitType: "2PN+",
    opportunityRatePercent: 6,
  });

  // Check ordered compound discount: 15B - 12% (1.8B) - 500tr = 12.7B
  const tts = cmp3pn.schemes.find((s) => s.schemeCode === "tts_12_500");
  assert.ok(tts);
  assert.equal(tts.pricing.totalDiscountWithVat, 2_300_000_000);
  assert.equal(tts.pricing.effectivePriceWithVat, 12_700_000_000);

  // Check 10% + 500tr = 13.0B
  const td = cmp3pn.schemes.find((s) => s.schemeCode === "td_10_500");
  assert.ok(td);
  assert.equal(td.pricing.effectivePriceWithVat, 13_000_000_000);
  assert.deepEqual(
    td.yearlySummary.map((y) => y.calendarYear),
    [2026, 2027, 2028, 2029],
  );

  // Check unitType eligibility gate
  const super3pn = cmp3pn.schemes.find((s) => s.schemeCode === "super_2pn_plus");
  const super2pn = cmp2pnPlus.schemes.find(
    (s) => s.schemeCode === "super_2pn_plus",
  );
  assert.equal(super3pn?.isEligible, false);
  assert.equal(super3pn?.isFeasible, false);
  assert.equal(super2pn?.isEligible, true);
});

// Fixture 3 — Fair comparison PV_cost, break-even rate r*, 2-tier LTV (85%/70%), Feasibility Gate
test("Fixture 3: Fair PV_cost, r*, two-tier LTV (85%/70%) and Feasibility Gate on 10B unit", () => {
  const tts95 = paymentSchemeSchema.parse({
    code: "tts_95",
    name: "Thanh toán sớm 95%",
    category: "EARLY_PAYMENT",
    kpbtPercent: 0,
    discounts: [
      { order: 1, label: "CK TTS 10%", kind: "PERCENT", value: 10, base: "WITH_VAT" },
    ],
    installments: [
      { order: 1, label: "Đợt 1", timing: { kind: "MILESTONE_EVENT", monthOffset: 0 }, buyerPercent: 10 },
      { order: 2, label: "Đợt 2", timing: { kind: "MILESTONE_EVENT", monthOffset: 1 }, buyerPercent: 15 },
      { order: 3, label: "Đợt 3", timing: { kind: "MILESTONE_EVENT", monthOffset: 2 }, buyerPercent: 70 },
      { order: 4, label: "Đợt 4 — Sổ hồng", timing: { kind: "MILESTONE_EVENT", monthOffset: 30 }, buyerPercent: 5, isHandoverMilestone: true },
    ],
  });

  const td13Installments = [
    { order: 1, label: "Đợt 1", timing: { kind: "MILESTONE_EVENT", monthOffset: 0 }, buyerPercent: 20 },
    ...Array.from({ length: 10 }, (_, idx) => ({
      order: idx + 2,
      label: `Đợt ${idx + 2}`,
      timing: { kind: "DAYS_AFTER_PREV" as const, daysAfterPrev: 60 },
      buyerPercent: 5,
    })),
    { order: 12, label: "Đợt 12 — Bàn giao", timing: { kind: "MILESTONE_EVENT", monthOffset: 24 }, buyerPercent: 25, isHandoverMilestone: true },
    { order: 13, label: "Đợt 13 — Sổ hồng", timing: { kind: "MILESTONE_EVENT", monthOffset: 30 }, buyerPercent: 5 },
  ];

  const td13 = paymentSchemeSchema.parse({
    code: "td_13",
    name: "Tiến độ 13 đợt cách 60 ngày",
    category: "INSTALLMENT",
    kpbtPercent: 0,
    discounts: [
      { order: 1, label: "CK Tiến độ 3%", kind: "PERCENT", value: 3, base: "WITH_VAT" },
    ],
    installments: td13Installments,
  });

  const makeHtls = (prepaymentFeePercent: number) =>
    paymentSchemeSchema.parse({
      code: "htls_70",
      name: "Vay HTLS 85%/70%",
      category: "HTLS_LOAN",
      kpbtPercent: 0,
      discounts: [],
      loanConfig: {
        maxLtvPercent: 85,
        htlsLtvPercent: 70,
        htlsMonths: 24,
        htlsRate: 0,
        floatingInterestRate: 10.5,
        loanTermYears: 20,
        prepaymentFeePercent,
        htlsStartMonthOffset: 2,
        htlsEndMonthOffset: 26,
      },
      installments: [
        { order: 1, label: "Đợt 1 — Vốn tự có", timing: { kind: "MILESTONE_EVENT", monthOffset: 0 }, buyerPercent: 10 },
        { order: 2, label: "Đợt 2 — Vốn tự có", timing: { kind: "MILESTONE_EVENT", monthOffset: 1 }, buyerPercent: 5 },
        { order: 3, label: "Đợt 3 — Ngân hàng giải ngân", timing: { kind: "MILESTONE_EVENT", monthOffset: 2 }, buyerPercent: 0, bankPercent: 70 },
        { order: 4, label: "Đợt 4 — Bàn giao", timing: { kind: "MILESTONE_EVENT", monthOffset: 24 }, buyerPercent: 10, isHandoverMilestone: true },
        { order: 5, label: "Đợt 5 — Sổ hồng", timing: { kind: "MILESTONE_EVENT", monthOffset: 30 }, buyerPercent: 5 },
      ],
    });

  const listedPriceWithVat = 10_000_000_000;
  const htlsFee0 = makeHtls(0);
  const htlsFee2 = makeHtls(2);

  // At r = 6%: PV(TTS 95%) < PV_early(HTLS 70%, fee 0%) < PV(Tiến độ 13 đợt)
  const cmp6 = comparePolicySchemes({
    schemes: [tts95, td13, htlsFee0],
    listedPriceWithVat,
    opportunityRatePercent: 6,
    maxEquityBudget: 3_500_000_000,
    breakEvenBaselineSchemeCode: "tts_95",
  });
  const tts6 = cmp6.schemes.find((s) => s.schemeCode === "tts_95")!;
  const td6 = cmp6.schemes.find((s) => s.schemeCode === "td_13")!;
  const htls6 = cmp6.schemes.find((s) => s.schemeCode === "htls_70")!;

  assert.ok(htls6.pvCostEarlyPayoff !== null && htls6.pvCostFullTerm !== null);
  assert.ok(tts6.pvCost < htls6.pvCostEarlyPayoff);
  assert.ok(htls6.pvCostEarlyPayoff < td6.pvCost);

  // Feasibility Gate: maxEquityBudget = 3.5B excludes TTS 95% (9B) and recommends HTLS 70%
  assert.equal(tts6.isFeasible, false);
  assert.equal(htls6.isFeasible, true);
  assert.equal(cmp6.lowestPvSchemeCode, "tts_95");
  assert.equal(cmp6.recommendedFeasibleSchemeCode, "htls_70");

  // Full-term 20 years at 10.5% floating (r = 6%)
  assert.ok(htls6.pvCostFullTerm > htls6.pvCostEarlyPayoff);
  assert.ok(htls6.pvCostFullTerm > 11_000_000_000);

  // At r = 10%: PV_early(HTLS 70%, fee 0%) < PV(TTS 95%)
  const cmp10 = comparePolicySchemes({
    schemes: [tts95, td13, htlsFee0],
    listedPriceWithVat,
    opportunityRatePercent: 10,
  });
  const tts10 = cmp10.schemes.find((s) => s.schemeCode === "tts_95")!;
  const htls10 = cmp10.schemes.find((s) => s.schemeCode === "htls_70")!;
  assert.ok(htls10.pvCostEarlyPayoff !== null);
  assert.ok(htls10.pvCostEarlyPayoff < tts10.pvCost);

  // Break-even rates r*
  const rStarTd = calculateBreakEvenRatePercent(
    tts6.buyerCashflows,
    td6.buyerCashflows,
  );
  const rStarHtlsFee0 = calculateBreakEvenRatePercent(
    tts6.buyerCashflows,
    htls6.earlyPayoffCashflows!,
  );
  const htlsFee2Eval = evaluatePaymentScheme({
    scheme: htlsFee2,
    listedPriceWithVat,
    opportunityRatePercent: 6,
  });
  const rStarHtlsFee2 = calculateBreakEvenRatePercent(
    tts6.buyerCashflows,
    htlsFee2Eval.earlyPayoffCashflows!,
  );

  assert.ok(rStarTd !== null && rStarTd >= 9.5 && rStarTd <= 10.5, `rStarTd=${rStarTd}`);
  assert.ok(
    rStarHtlsFee0 !== null && rStarHtlsFee0 >= 6.5 && rStarHtlsFee0 <= 7.5,
    `rStarHtlsFee0=${rStarHtlsFee0}`,
  );
  assert.ok(
    rStarHtlsFee2 !== null && rStarHtlsFee2 >= 7.8 && rStarHtlsFee2 <= 8.6,
    `rStarHtlsFee2=${rStarHtlsFee2}`,
  );
  assert.ok(rStarHtlsFee2 > rStarHtlsFee0);

  // Verify two-tier LTV (selectedLtvPercent = 85 > htlsLtvPercent = 70)
  const htls85 = evaluatePaymentScheme({
    scheme: htlsFee0,
    listedPriceWithVat,
    opportunityRatePercent: 6,
    selectedLtvPercent: 85,
  });
  assert.ok(htls85.loan);
  assert.equal(htls85.loan.htlsLoanAmount, 7_000_000_000);
  assert.equal(htls85.loan.nonHtlsLoanAmount, 1_500_000_000);
  assert.ok(htls85.loan.promoMonthlyPayment > 0);
  const htls85LastRow = htls85.schedule[htls85.schedule.length - 1];
  assert.ok(htls85LastRow);
  assert.equal(htls85LastRow.label, "Đợt 5 — Sổ hồng");
  assert.equal(htls85LastRow.buyerPercent, 5);
  assert.equal(htls85LastRow.bankPercent, 0);

  // Verify PV helper excludes bank-only disbursements
  assert.equal(
    calculatePresentValueCost([{ monthOffset: 0, amount: 1_000_000 }], 6),
    1_000_000,
  );
});

// Fixture 4 — Legacy Backward Compatibility
test("Fixture 4: buildLegacySalesPolicyFromFinancialLab creates 3 valid schemes", () => {
  const legacyData = financialLabBlockDataSchema.parse({});
  const policy = buildLegacySalesPolicyFromFinancialLab(legacyData);

  assert.equal(policy.versionCode, "LEGACY_DEFAULT");
  assert.deepEqual(
    policy.schemes.map((s) => s.code),
    ["early_payment", "installment", "htls_loan"],
  );

  const comparison = comparePolicySchemes({
    schemes: policy.schemes,
    listedPriceWithVat: legacyData.defaultPropertyPrice,
    monthlyRent: legacyData.defaultMonthlyRent,
    opportunityRatePercent: 6,
  });
  assert.equal(comparison.schemes.length, 3);
  assert.ok(comparison.lowestPvSchemeCode !== null);
  for (const item of comparison.schemes) {
    assert.ok(Number.isFinite(item.pvCost) && item.pvCost > 0);
  }
});

// Fixture 5 — RBAC, Audit & Idempotent Migration Static Contract Check
test("Fixture 5: RBAC permissions, recordAudit, and idempotent SQL migration contracts hold", () => {
  const actionsPath = path.join(
    process.cwd(),
    "src/features/projects/sales-policy.actions.ts",
  );
  const servicePath = path.join(
    process.cwd(),
    "src/server/projects/sales-policy.service.ts",
  );
  const migrationPath = path.join(
    process.cwd(),
    "prisma/migrations/0009_project_sales_policies.sql",
  );

  const actionsSrc = fs.readFileSync(actionsPath, "utf8");
  const serviceSrc = fs.readFileSync(servicePath, "utf8");
  const migrationSrc = fs.readFileSync(migrationPath, "utf8");

  assert.ok(actionsSrc.includes('requireAdminPermission("projects:write")'));
  assert.ok(actionsSrc.includes('requireAdminPermission("projects:publish")'));
  assert.ok(
    actionsSrc.includes('requireAdminPermission("projects:delete_draft")'),
  );
  assert.ok(serviceSrc.includes("recordAudit("));
  assert.ok(serviceSrc.includes("getPrisma()"));
  assert.ok(!serviceSrc.includes("new PrismaClient("));

  assert.ok(
    migrationSrc.includes('CREATE TABLE IF NOT EXISTS "project_sales_policies"'),
  );
  assert.ok(
    migrationSrc.includes(
      'CREATE UNIQUE INDEX IF NOT EXISTS "project_sales_policies_project_id_version_code_key"',
    ),
  );
  assert.ok(
    migrationSrc.includes(
      'CREATE INDEX IF NOT EXISTS "project_sales_policies_project_id_status_idx"',
    ),
  );
});

// Regression 1 — Deposit merges into first FIXED_DATE installment year when referenceDate is omitted
test("Regression: deposit inherits first FIXED_DATE installment calendarYear without referenceDate", () => {
  const scheme = paymentSchemeSchema.parse({
    code: "deposit_fixed_date",
    name: "Đặt cọc kèm lịch ngày cố định",
    category: "INSTALLMENT",
    depositAmount: 300_000_000,
    deductDepositFromFirstInstallment: true,
    kpbtPercent: 0,
    installments: [
      {
        order: 1,
        label: "Đợt 1 — Ký HĐMB",
        timing: { kind: "FIXED_DATE", fixedDate: "2026-06-15" },
        buyerPercent: 20,
      },
      {
        order: 2,
        label: "Đợt 2 — Bàn giao",
        timing: { kind: "FIXED_DATE", fixedDate: "2027-06-15" },
        buyerPercent: 80,
        isHandoverMilestone: true,
      },
    ],
  });

  const evaluated = evaluatePaymentScheme({
    scheme,
    listedPriceWithVat: 10_000_000_000,
    opportunityRatePercent: 6,
  });

  assert.equal(evaluated.schedule[0]?.isDeposit, true);
  assert.equal(evaluated.schedule[0]?.calendarYear, 2026);
  assert.ok(
    !evaluated.yearlySummary.some((bucket) => bucket.label === "Năm thứ 1"),
  );
  const year2026 = evaluated.yearlySummary.find((b) => b.calendarYear === 2026);
  assert.ok(year2026);
  assert.equal(year2026.buyerAmount, 2_000_000_000);
  assert.deepEqual(
    evaluated.yearlySummary.map((b) => b.calendarYear),
    [2026, 2027],
  );
});

// Regression 2 — Partial principal grace inside HTLS (24m HTLS, 12m principal grace, 20y term)
test("Regression: partial principal grace (12m/24m HTLS) keeps 216 floating months and reduces payoff balance", () => {
  const scheme = paymentSchemeSchema.parse({
    code: "htls_partial_grace",
    name: "HTLS 24 tháng · ân hạn gốc 12 tháng",
    category: "HTLS_LOAN",
    kpbtPercent: 0,
    loanConfig: {
      maxLtvPercent: 70,
      htlsLtvPercent: 70,
      htlsMonths: 24,
      principalGraceMonths: 12,
      htlsRate: 0,
      floatingInterestRate: 10.5,
      loanTermYears: 20,
      prepaymentFeePercent: 0,
      htlsStartMonthOffset: 0,
      htlsEndMonthOffset: 24,
    },
    installments: [
      {
        order: 1,
        label: "Đợt 1 — Vốn tự có",
        timing: { kind: "MILESTONE_EVENT", monthOffset: 0 },
        buyerPercent: 30,
      },
      {
        order: 2,
        label: "Đợt 2 — Giải ngân NH",
        timing: { kind: "MILESTONE_EVENT", monthOffset: 0 },
        buyerPercent: 0,
        bankPercent: 70,
        isHandoverMilestone: true,
      },
    ],
  });

  const evaluated = evaluatePaymentScheme({
    scheme,
    listedPriceWithVat: 10_000_000_000,
    opportunityRatePercent: 6,
  });

  assert.ok(evaluated.loan);
  assert.ok(evaluated.earlyPayoffCashflows);
  assert.ok(evaluated.fullTermCashflows);

  const payoffPoint = evaluated.earlyPayoffCashflows.find(
    (cf) => cf.label === "Tất toán gốc cuối HTLS",
  );
  assert.ok(payoffPoint);
  assert.equal(payoffPoint.monthOffset, 24);
  assert.ok(
    payoffPoint.amount < evaluated.loan.htlsLoanAmount,
    `Expected payoff ${payoffPoint.amount} < ${evaluated.loan.htlsLoanAmount}`,
  );

  // Floating-rate payments after HTLS end (monthOffset > 24) must be exactly 240 - 24 = 216 months
  const postGracePoints = evaluated.fullTermCashflows.filter(
    (cf) => cf.monthOffset > 24,
  );
  assert.equal(postGracePoints.length, 216);

  // Months 13..24 must carry principal amortization payments even with htlsRate = 0%
  const amortInHtlsPoints = evaluated.earlyPayoffCashflows.filter(
    (cf) =>
      cf.label?.startsWith("Trả nợ giai đoạn ưu đãi") &&
      cf.monthOffset >= 13 &&
      cf.monthOffset <= 24,
  );
  assert.equal(amortInHtlsPoints.length, 12);
});

// UI Helper — generateRepeatedInstallments batch generator
test("Admin UI helper: generateRepeatedInstallments creates 8 consecutive 5% installments spaced 60 days", async () => {
  const { generateRepeatedInstallments } = await import(
    "@/app/(admin)/admin/projects/[id]/edit/_components/sales-policies/policy-form-defaults"
  );

  const generated = generateRepeatedInstallments({
    count: 8,
    percentPerInstallment: 5,
    daysInterval: 60,
    labelPrefix: "Đợt tiến độ",
    startOrder: 2,
  });

  assert.equal(generated.length, 8);
  assert.deepEqual(
    generated.map((row) => row.order),
    [2, 3, 4, 5, 6, 7, 8, 9],
  );
  for (let i = 0; i < generated.length; i += 1) {
    const row = generated[i]!;
    assert.equal(row.label, `Đợt tiến độ ${i + 1}`);
    assert.equal(row.buyerPercent, 5);
    assert.equal(row.bankPercent, 0);
    assert.equal(row.timing.kind, "DAYS_AFTER_PREV");
    assert.equal(row.timing.daysAfterPrev, 60);
  }
});

// UI RBAC & server-only boundary static contract check
test("Admin UI contract: ProjectSalesPoliciesPanel gates Activate/Archive on canPublish, Delete on canDeleteDraft, and never value-imports server-only service", () => {
  const panelPath = path.join(
    process.cwd(),
    "src/app/(admin)/admin/projects/[id]/edit/_components/sales-policies/ProjectSalesPoliciesPanel.tsx",
  );
  const src = fs.readFileSync(panelPath, "utf8");

  assert.ok(src.includes('"use client"'));
  assert.ok(src.includes("canPublish") && src.includes("handleActivate(policy)"));
  assert.ok(src.includes("canPublish") && src.includes("handleArchive(policy)"));
  assert.ok(src.includes("canDeleteDraft") && src.includes("handleDeleteDraft(policy)"));
  assert.ok(
    src.includes('policy.status !== "ACTIVE" && canPublish'),
    "Activate button must be gated on canPublish",
  );
  assert.ok(
    src.includes('policy.status === "ACTIVE" && canPublish'),
    "Archive button must be gated on canPublish",
  );
  assert.ok(
    src.includes('policy.status === "DRAFT" && canDeleteDraft'),
    "Delete draft button must be gated on canDeleteDraft",
  );

  // Ensure no value import of sales-policy.service (import type is allowed)
  const valueImportRegex =
    /import\s+(?!type\b)[^;]*from\s+["']@\/server\/projects\/sales-policy\.service["']/;
  assert.equal(
    valueImportRegex.test(src),
    false,
    "Client Component must not value-import server-only sales-policy.service",
  );
});


// Legacy adapter timingLabel + dynamic overrides
test("Legacy Financial Lab adapter supports custom timingLabel, month fallback, and policy overrides", () => {
  const data = financialLabBlockDataSchema.parse({
    defaultPropertyPrice: 10_000_000_000,
    defaultMonthlyRent: 35_000_000,
    paymentOptions: {
      earlyDiscountPercent: 8,
      gracePeriodMonths: 24,
      maxLtvPercent: 70,
      promoInterestRate: 0,
      floatingInterestRate: 10.5,
      loanTermYears: 20,
      installmentMilestones: [
        { label: "Đợt 1 — Ký hợp đồng", monthOffset: 0, percent: 25 },
        { label: "Đợt 2 — Phần thân", monthOffset: 6, percent: 25 },
        {
          label: "Đợt 3 — Bàn giao dự kiến",
          monthOffset: 24,
          percent: 50,
          timingLabel: "Dự kiến 12/2029",
        },
      ],
    },
  });

  const baselinePolicy = buildLegacySalesPolicyFromFinancialLab(data);
  const baseInstallment = baselinePolicy.schemes.find(
    (scheme) => scheme.code === "installment",
  );
  assert.ok(baseInstallment);
  assert.equal(baseInstallment.installments[0]?.timing.label, "Ký HĐMB");
  assert.equal(baseInstallment.installments[1]?.timing.label, "Tháng 6");
  assert.equal(
    baseInstallment.installments[2]?.timing.label,
    "Dự kiến 12/2029",
  );
  assert.equal(baseInstallment.installments[0]?.timing.milestoneEvent, undefined);
  assert.notEqual(
    baseInstallment.installments[0]?.timing.label,
    baseInstallment.installments[0]?.label,
  );

  const evaluatedBaseline = evaluatePaymentScheme({
    scheme: baseInstallment,
    listedPriceWithVat: data.defaultPropertyPrice,
    opportunityRatePercent: 6,
  });
  assert.equal(evaluatedBaseline.schedule[0]?.timingLabel, "Ký HĐMB");
  assert.equal(evaluatedBaseline.schedule[1]?.timingLabel, "Tháng 6");
  assert.equal(evaluatedBaseline.schedule[2]?.timingLabel, "Dự kiến 12/2029");

  const baseEarly = baselinePolicy.schemes.find(
    (scheme) => scheme.code === "early_payment",
  );
  const baseHtls = baselinePolicy.schemes.find(
    (scheme) => scheme.code === "htls_loan",
  );
  assert.equal(baseEarly?.discounts[0]?.value, 8);
  assert.equal(baseHtls?.shortLabel, "Vay 70%");
  assert.equal(baseHtls?.loanConfig?.htlsMonths, 24);
  assert.equal(baseHtls?.loanConfig?.floatingInterestRate, 10.5);
  assert.equal(baseHtls?.loanConfig?.loanTermYears, 20);

  const overriddenPolicy = buildLegacySalesPolicyFromFinancialLab(data, {
    earlyDiscountPercent: 12.5,
    gracePeriodMonths: 36,
    maxLtvPercent: 65,
    floatingInterestRate: 11.2,
    loanTermYears: 25,
  });
  const overriddenEarly = overriddenPolicy.schemes.find(
    (scheme) => scheme.code === "early_payment",
  );
  const overriddenHtls = overriddenPolicy.schemes.find(
    (scheme) => scheme.code === "htls_loan",
  );
  assert.ok(overriddenEarly);
  assert.ok(overriddenHtls);
  assert.equal(overriddenEarly.discounts[0]?.value, 12.5);
  assert.equal(overriddenHtls.shortLabel, "Vay 65%");
  assert.equal(overriddenHtls.loanConfig?.maxLtvPercent, 65);
  assert.equal(overriddenHtls.loanConfig?.htlsLtvPercent, 65);
  assert.equal(overriddenHtls.loanConfig?.htlsMonths, 36);
  assert.equal(overriddenHtls.loanConfig?.floatingInterestRate, 11.2);
  assert.equal(overriddenHtls.loanConfig?.loanTermYears, 25);
  assert.equal(overriddenHtls.installments[1]?.bankPercent, 65);
  assert.equal(
    (overriddenHtls.installments[0]?.buyerPercent ?? 0) +
      (overriddenHtls.installments[1]?.bankPercent ?? 0) +
      (overriddenHtls.installments[2]?.buyerPercent ?? 0),
    100,
  );

  const zeroDiscountPolicy = buildLegacySalesPolicyFromFinancialLab(data, {
    earlyDiscountPercent: 0,
  });
  const zeroDiscountEarly = zeroDiscountPolicy.schemes.find(
    (scheme) => scheme.code === "early_payment",
  );
  assert.equal(zeroDiscountEarly?.discounts.length, 0);
});

// SPEC 1 — Contract signing milestone (EXPLICIT), deposit non-double-counting & defaults
test("SPEC 1: EXPLICIT contract signing milestone deducts deposit without double-counting and defaults set flag on Đợt 1", async () => {
  const scheme = paymentSchemeSchema.parse({
    code: "explicit_hdmb",
    name: "Tiến độ có VBTT trước HĐMB",
    category: "INSTALLMENT",
    depositAmount: 200_000_000,
    deductDepositFromFirstInstallment: true,
    vatRate: 0.1,
    kpbtPercent: 2,
    kpbtBase: "BEFORE_VAT_LIST",
    installments: [
      {
        order: 1,
        label: "Đợt 1 — Ký VBTT",
        timing: { kind: "MILESTONE_EVENT", monthOffset: 0, milestoneEvent: "VBTT" },
        buyerPercent: 10,
      },
      {
        order: 2,
        label: "Đợt 2 — Ký HĐMB",
        timing: { kind: "MILESTONE_EVENT", monthOffset: 3, milestoneEvent: "Ký HĐMB" },
        buyerPercent: 15,
        isContractSigningMilestone: true,
      },
      {
        order: 3,
        label: "Đợt 3 — Thi công",
        timing: { kind: "MILESTONE_EVENT", monthOffset: 9 },
        buyerPercent: 25,
      },
      {
        order: 4,
        label: "Đợt 4 — Bàn giao & KPBT",
        timing: { kind: "MILESTONE_EVENT", monthOffset: 18 },
        buyerPercent: 45,
        includeKpbt: true,
        isHandoverMilestone: true,
      },
      {
        order: 5,
        label: "Đợt 5 — Sổ hồng",
        timing: { kind: "MILESTONE_EVENT", monthOffset: 24 },
        buyerPercent: 5,
      },
    ],
  });

  const evaluated = evaluatePaymentScheme({
    scheme,
    listedPriceWithVat: 10_000_000_000,
    opportunityRatePercent: 6,
  });

  assert.equal(evaluated.schedule[0]?.isDeposit, true);
  assert.equal(evaluated.schedule[0]?.buyerAmount, 200_000_000);
  assert.equal(evaluated.schedule[1]?.buyerAmount, 800_000_000);
  assert.equal(evaluated.schedule[2]?.buyerAmount, 1_500_000_000);
  assert.equal(evaluated.equityRequiredUntilContract, 2_500_000_000);
  assert.equal(evaluated.contractSigningBuyerPercent, 25);
  assert.equal(evaluated.contractSigningMilestoneSource, "EXPLICIT");

  // Legacy adapter must mark installment 1 as contract signing milestone on all 3 schemes
  const legacyPolicy = buildLegacySalesPolicyFromFinancialLab(
    financialLabBlockDataSchema.parse({}),
  );
  for (const s of legacyPolicy.schemes) {
    assert.equal(
      s.installments[0]?.isContractSigningMilestone,
      true,
      `Legacy scheme ${s.code} must flag Đợt 1 with isContractSigningMilestone`,
    );
  }

  // Admin form defaults must mark installment 1 as contract signing milestone
  const {
    createDefaultPaymentScheme,
    buildBlankSalesPolicyDraftSchemes,
  } = await import(
    "@/app/(admin)/admin/projects/[id]/edit/_components/sales-policies/policy-form-defaults"
  );
  for (const category of [
    "EARLY_PAYMENT",
    "HTLS_LOAN",
    "INSTALLMENT",
    "CUSTOM",
  ] as const) {
    const defaultScheme = createDefaultPaymentScheme(category, 1);
    assert.equal(
      defaultScheme.installments[0]?.isContractSigningMilestone,
      true,
      `Default scheme ${category} must flag Đợt 1 with isContractSigningMilestone`,
    );
  }
  const blankSchemes = buildBlankSalesPolicyDraftSchemes();
  assert.equal(blankSchemes[0]?.installments[0]?.isContractSigningMilestone, true);
});

// SPEC 2 — Contract signing milestone (INFERRED_LABEL & FIRST_INSTALLMENT)
test("SPEC 2: INFERRED_LABEL and FIRST_INSTALLMENT contract signing milestone fallbacks", () => {
  const inferredByLabel = paymentSchemeSchema.parse({
    code: "inferred_label",
    name: "Chính sách cũ không gắn cờ",
    category: "INSTALLMENT",
    kpbtPercent: 0,
    installments: [
      {
        order: 1,
        label: "Đợt 1 — Ký VBTT",
        timing: { kind: "MILESTONE_EVENT", monthOffset: 0 },
        buyerPercent: 5,
      },
      {
        order: 2,
        label: "Đợt 2 — Ký HĐMB",
        timing: { kind: "MILESTONE_EVENT", monthOffset: 2 },
        buyerPercent: 15,
      },
      {
        order: 3,
        label: "Đợt 3 — Bàn giao",
        timing: { kind: "MILESTONE_EVENT", monthOffset: 18 },
        buyerPercent: 80,
        isHandoverMilestone: true,
      },
    ],
  });

  const evalInferredLabel = evaluatePaymentScheme({
    scheme: inferredByLabel,
    listedPriceWithVat: 10_000_000_000,
  });
  assert.equal(evalInferredLabel.contractSigningMilestoneSource, "INFERRED_LABEL");
  assert.equal(evalInferredLabel.contractSigningBuyerPercent, 20);
  assert.equal(evalInferredLabel.equityRequiredUntilContract, 2_000_000_000);

  const inferredByTiming = paymentSchemeSchema.parse({
    code: "inferred_timing",
    name: "Nhận diện từ timing.milestoneEvent và timing.label",
    category: "INSTALLMENT",
    kpbtPercent: 0,
    installments: [
      {
        order: 1,
        label: "Đợt 1 — Đặt chỗ",
        timing: { kind: "MILESTONE_EVENT", monthOffset: 0, milestoneEvent: "VBTT" },
        buyerPercent: 5,
      },
      {
        order: 2,
        label: "Đợt 2 — Đóng bổ sung",
        timing: {
          kind: "MILESTONE_EVENT",
          monthOffset: 2,
          milestoneEvent: "Ký Hợp đồng mua bán",
        },
        buyerPercent: 10,
      },
      {
        order: 3,
        label: "Đợt 3 — Còn lại",
        timing: { kind: "MILESTONE_EVENT", monthOffset: 12 },
        buyerPercent: 85,
      },
    ],
  });

  const evalInferredTiming = evaluatePaymentScheme({
    scheme: inferredByTiming,
    listedPriceWithVat: 10_000_000_000,
  });
  assert.equal(evalInferredTiming.contractSigningMilestoneSource, "INFERRED_LABEL");
  assert.equal(evalInferredTiming.contractSigningBuyerPercent, 15);
  assert.equal(evalInferredTiming.equityRequiredUntilContract, 1_500_000_000);

  const inferredByTimingLabel = paymentSchemeSchema.parse({
    code: "inferred_timing_label",
    name: "Nhận diện từ timing.label",
    category: "INSTALLMENT",
    kpbtPercent: 0,
    installments: [
      {
        order: 1,
        label: "Đợt 1 — Đợt đầu",
        timing: { kind: "MILESTONE_EVENT", monthOffset: 0, label: "Ký hop dong mua ban" },
        buyerPercent: 18,
      },
      {
        order: 2,
        label: "Đợt 2 — Bàn giao",
        timing: { kind: "MILESTONE_EVENT", monthOffset: 12 },
        buyerPercent: 82,
      },
    ],
  });
  const evalInferredTimingLabel = evaluatePaymentScheme({
    scheme: inferredByTimingLabel,
    listedPriceWithVat: 10_000_000_000,
  });
  assert.equal(evalInferredTimingLabel.contractSigningMilestoneSource, "INFERRED_LABEL");
  assert.equal(evalInferredTimingLabel.contractSigningBuyerPercent, 18);

  const fallbackFirst = paymentSchemeSchema.parse({
    code: "fallback_first",
    name: "Không có nhãn HĐMB",
    category: "INSTALLMENT",
    kpbtPercent: 0,
    installments: [
      {
        order: 1,
        label: "Đợt 1 — Thanh toán lần đầu",
        timing: { kind: "MILESTONE_EVENT", monthOffset: 0 },
        buyerPercent: 12,
      },
      {
        order: 2,
        label: "Đợt 2 — Thanh toán còn lại",
        timing: { kind: "MILESTONE_EVENT", monthOffset: 12 },
        buyerPercent: 88,
      },
    ],
  });

  const evalFallback = evaluatePaymentScheme({
    scheme: fallbackFirst,
    listedPriceWithVat: 10_000_000_000,
  });
  assert.equal(evalFallback.contractSigningMilestoneSource, "FIRST_INSTALLMENT");
  assert.equal(evalFallback.contractSigningBuyerPercent, 12);
  assert.equal(evalFallback.equityRequiredUntilContract, 1_200_000_000);
});

// SPEC 3 — Early payment upfront equity (TTS 95%, TTS 70%, and non-early schemes)
test("SPEC 3: earlyPaymentUpfrontEquity separates <= 60d upfront cash from later handover/pink-book installments", () => {
  assert.equal(EARLY_PAYMENT_UPFRONT_MAX_MONTH_OFFSET, 2);

  const tts95 = paymentSchemeSchema.parse({
    code: "tts_95_kpbt",
    name: "TTS 95% gồm KPBT",
    category: "EARLY_PAYMENT",
    depositAmount: 100_000_000,
    deductDepositFromFirstInstallment: true,
    vatRate: 0.1,
    kpbtPercent: 2,
    kpbtBase: "BEFORE_VAT_LIST",
    discounts: [
      { order: 1, label: "CK TTS 8%", kind: "PERCENT", value: 8, base: "WITH_VAT" },
    ],
    installments: [
      {
        order: 1,
        label: "Đợt 1 — Ký HĐMB",
        timing: { kind: "MILESTONE_EVENT", monthOffset: 0 },
        buyerPercent: 25,
        isContractSigningMilestone: true,
      },
      {
        order: 2,
        label: "Đợt 2 — Đóng sớm 70% + KPBT",
        timing: { kind: "DAYS_AFTER_PREV", daysAfterPrev: 30 },
        buyerPercent: 70,
        includeKpbt: true,
        isHandoverMilestone: true,
      },
      {
        order: 3,
        label: "Đợt 3 — Nhận sổ hồng",
        timing: { kind: "MILESTONE_EVENT", monthOffset: 24 },
        buyerPercent: 5,
      },
    ],
  });

  const evalTts95 = evaluatePaymentScheme({
    scheme: tts95,
    listedPriceWithVat: 10_000_000_000,
  });
  assert.equal(
    evalTts95.earlyPaymentUpfrontEquity,
    Math.round(evalTts95.pricing.effectivePriceWithVat * 0.95) +
      evalTts95.pricing.kpbtAmount,
  );
  assert.equal(evalTts95.earlyPaymentUpfrontPercent, 95);
  assert.equal(evalTts95.earlyPaymentIncludesKpbt, true);

  const tts70 = paymentSchemeSchema.parse({
    code: "tts_70_no_kpbt",
    name: "TTS 70% không gồm KPBT bàn giao M18",
    category: "EARLY_PAYMENT",
    vatRate: 0.1,
    kpbtPercent: 2,
    kpbtBase: "BEFORE_VAT_LIST",
    discounts: [
      { order: 1, label: "CK TTS 5%", kind: "PERCENT", value: 5, base: "WITH_VAT" },
    ],
    installments: [
      {
        order: 1,
        label: "Đợt 1 — Ký HĐMB",
        timing: { kind: "MILESTONE_EVENT", monthOffset: 0 },
        buyerPercent: 20,
        isContractSigningMilestone: true,
      },
      {
        order: 2,
        label: "Đợt 2 — Đóng sớm 50%",
        timing: { kind: "DAYS_AFTER_PREV", daysAfterPrev: 30 },
        buyerPercent: 50,
      },
      {
        order: 3,
        label: "Đợt 3 — Bàn giao & KPBT",
        timing: { kind: "MILESTONE_EVENT", monthOffset: 18 },
        buyerPercent: 25,
        includeKpbt: true,
        isHandoverMilestone: true,
      },
      {
        order: 4,
        label: "Đợt 4 — Sổ hồng",
        timing: { kind: "MILESTONE_EVENT", monthOffset: 24 },
        buyerPercent: 5,
      },
    ],
  });

  const evalTts70 = evaluatePaymentScheme({
    scheme: tts70,
    listedPriceWithVat: 10_000_000_000,
  });
  assert.equal(
    evalTts70.earlyPaymentUpfrontEquity,
    Math.round(evalTts70.pricing.effectivePriceWithVat * 0.7),
  );
  assert.equal(evalTts70.earlyPaymentUpfrontPercent, 70);
  assert.equal(evalTts70.earlyPaymentIncludesKpbt, false);

  // FIXED_DATE future schedule without referenceDate still separates <= 60d upfront from handover
  const tts70FixedDate = paymentSchemeSchema.parse({
    code: "tts_70_fixed_date_future",
    name: "TTS 70% theo ngày cố định 2027",
    category: "EARLY_PAYMENT",
    depositAmount: 100_000_000,
    deductDepositFromFirstInstallment: true,
    vatRate: 0.1,
    kpbtPercent: 2,
    kpbtBase: "BEFORE_VAT_LIST",
    discounts: [
      { order: 1, label: "CK TTS 5%", kind: "PERCENT", value: 5, base: "WITH_VAT" },
    ],
    installments: [
      {
        order: 1,
        label: "Đợt 1 — Ký HĐMB",
        timing: { kind: "FIXED_DATE", fixedDate: "2027-01-15" },
        buyerPercent: 20,
        isContractSigningMilestone: true,
      },
      {
        order: 2,
        label: "Đợt 2 — Thanh toán sớm 50%",
        timing: { kind: "FIXED_DATE", fixedDate: "2027-02-15" },
        buyerPercent: 50,
      },
      {
        order: 3,
        label: "Đợt 3 — Bàn giao & KPBT",
        timing: { kind: "FIXED_DATE", fixedDate: "2028-06-15" },
        buyerPercent: 25,
        includeKpbt: true,
        isHandoverMilestone: true,
      },
      {
        order: 4,
        label: "Đợt 4 — Sổ hồng",
        timing: { kind: "FIXED_DATE", fixedDate: "2028-12-15" },
        buyerPercent: 5,
      },
    ],
  });
  const evalTts70FixedDate = evaluatePaymentScheme({
    scheme: tts70FixedDate,
    listedPriceWithVat: 10_000_000_000,
  });
  assert.equal(
    evalTts70FixedDate.earlyPaymentUpfrontEquity,
    Math.round(evalTts70FixedDate.pricing.effectivePriceWithVat * 0.7),
  );
  assert.equal(evalTts70FixedDate.earlyPaymentUpfrontPercent, 70);
  assert.equal(evalTts70FixedDate.earlyPaymentIncludesKpbt, false);

  const installmentScheme = paymentSchemeSchema.parse({
    code: "td_check_null",
    name: "Tiến độ chuẩn",
    category: "INSTALLMENT",
    installments: [
      {
        order: 1,
        label: "Đợt 1 — Ký HĐMB",
        timing: { kind: "MILESTONE_EVENT", monthOffset: 0 },
        buyerPercent: 100,
      },
    ],
  });
  const evalInstallment = evaluatePaymentScheme({
    scheme: installmentScheme,
    listedPriceWithVat: 10_000_000_000,
  });
  assert.equal(evalInstallment.earlyPaymentUpfrontEquity, null);
  assert.equal(evalInstallment.earlyPaymentUpfrontPercent, null);
  assert.equal(evalInstallment.earlyPaymentIncludesKpbt, false);

  const htlsScheme = paymentSchemeSchema.parse({
    code: "htls_check_null",
    name: "Vay HTLS",
    category: "HTLS_LOAN",
    loanConfig: {
      maxLtvPercent: 70,
      htlsLtvPercent: 70,
      htlsMonths: 24,
      htlsRate: 0,
      floatingInterestRate: 10.5,
      loanTermYears: 20,
      prepaymentFeePercent: 0,
    },
    installments: [
      {
        order: 1,
        label: "Đợt 1 — Ký HĐMB",
        timing: { kind: "MILESTONE_EVENT", monthOffset: 0 },
        buyerPercent: 30,
      },
      {
        order: 2,
        label: "Đợt 2 — Giải ngân NH",
        timing: { kind: "MILESTONE_EVENT", monthOffset: 1 },
        buyerPercent: 0,
        bankPercent: 70,
      },
    ],
  });
  const evalHtls = evaluatePaymentScheme({
    scheme: htlsScheme,
    listedPriceWithVat: 10_000_000_000,
  });
  assert.equal(evalHtls.earlyPaymentUpfrontEquity, null);
  assert.equal(evalHtls.earlyPaymentUpfrontPercent, null);
  assert.equal(evalHtls.earlyPaymentIncludesKpbt, false);
});

// SPEC 4 — Subtype-safe unit type matching
test("SPEC 4: isUnitTypeMatchingApplicable enforces one-way semantic subtype rules", () => {
  // Empty rules or empty/null unitType are always eligible
  assert.equal(isUnitTypeMatchingApplicable([], "2 Phòng ngủ").isEligible, true);
  assert.equal(isUnitTypeMatchingApplicable(["2PN"], "").isEligible, true);
  assert.equal(isUnitTypeMatchingApplicable(["2PN"], null).isEligible, true);

  // Broad bedroom rule matches standard + subtypes, rejects different bedroom count
  assert.equal(isUnitTypeMatchingApplicable(["2PN"], "2 Phòng ngủ").isEligible, true);
  assert.equal(
    isUnitTypeMatchingApplicable(["2PN"], "Căn hộ 2 phòng ngủ").isEligible,
    true,
  );
  assert.equal(isUnitTypeMatchingApplicable(["2PN"], "2PN + 1").isEligible, true);
  assert.equal(isUnitTypeMatchingApplicable(["2PN"], "2PN góc").isEligible, true);
  assert.equal(isUnitTypeMatchingApplicable(["2PN"], "2PN2WC").isEligible, true);
  assert.equal(isUnitTypeMatchingApplicable(["2PN"], "2PN1WC").isEligible, true);
  assert.equal(isUnitTypeMatchingApplicable(["3PN"], "3PN2VS").isEligible, true);
  assert.equal(isUnitTypeMatchingApplicable(["2PN+"], "2PN + 2WC").isEligible, false);
  assert.equal(
    isUnitTypeMatchingApplicable(["2PN"], "3 Phòng ngủ").isEligible,
    false,
  );

  // Dual-key one-way subtype rules
  assert.equal(
    isUnitTypeMatchingApplicable(["4PN"], "Căn hộ 4 phòng ngủ Dual-key").isEligible,
    true,
  );
  assert.equal(
    isUnitTypeMatchingApplicable(["4PN Dual-key"], "Căn hộ 4 phòng ngủ Dual-key")
      .isEligible,
    true,
  );
  assert.equal(
    isUnitTypeMatchingApplicable(["4PN Dual-key"], "4 Phòng ngủ").isEligible,
    false,
  );
  assert.equal(
    isUnitTypeMatchingApplicable(["4PN Dual-key"], "3PN Dual-key").isEligible,
    false,
  );
  assert.equal(
    isUnitTypeMatchingApplicable(["Dual-key"], "Căn hộ 4 phòng ngủ Dual-key")
      .isEligible,
    true,
  );
  assert.equal(
    isUnitTypeMatchingApplicable(["Dual-key"], "4 Phòng ngủ").isEligible,
    false,
  );

  // Narrow "+1" rule only matches "+1" subtypes, rejects standard and corner-only
  assert.equal(isUnitTypeMatchingApplicable(["2PN+"], "2PN + 1").isEligible, true);
  assert.equal(isUnitTypeMatchingApplicable(["2PN+"], "2PN+1").isEligible, true);
  assert.equal(
    isUnitTypeMatchingApplicable(["2PN+"], "2 Phòng ngủ + 1").isEligible,
    true,
  );
  assert.equal(
    isUnitTypeMatchingApplicable(["2PN+"], "2 Phòng ngủ").isEligible,
    false,
  );
  assert.equal(isUnitTypeMatchingApplicable(["2PN+"], "2PN góc").isEligible, false);
  assert.equal(isUnitTypeMatchingApplicable(["1PN+1"], "1PN+").isEligible, true);
  assert.equal(
    isUnitTypeMatchingApplicable(["1PN+1"], "1 Phòng ngủ + 1").isEligible,
    true,
  );
  assert.equal(
    isUnitTypeMatchingApplicable(["1PN+1"], "1 Phòng ngủ").isEligible,
    false,
  );

  // Specialized property types do not bleed into bedroom counts or each other
  assert.equal(
    isUnitTypeMatchingApplicable(["Penthouse"], "Penthouse").isEligible,
    true,
  );
  assert.equal(
    isUnitTypeMatchingApplicable(["Penthouse"], "4 Phòng ngủ").isEligible,
    false,
  );
  assert.equal(
    isUnitTypeMatchingApplicable(["Biệt thự"], "Biệt thự Đơn lập").isEligible,
    true,
  );
  assert.equal(
    isUnitTypeMatchingApplicable(["Biệt thự"], "Biệt thự Song lập").isEligible,
    true,
  );
  assert.equal(
    isUnitTypeMatchingApplicable(["Biệt thự"], "Boutique Shophouse").isEligible,
    false,
  );
  assert.equal(
    isUnitTypeMatchingApplicable(["Biệt thự"], "Sky Villa").isEligible,
    false,
  );
  assert.equal(
    isUnitTypeMatchingApplicable(["Biệt thự Đơn lập"], "Biệt thự Đơn lập")
      .isEligible,
    true,
  );
  assert.equal(
    isUnitTypeMatchingApplicable(["Biệt thự Đơn lập"], "Biệt thự").isEligible,
    false,
  );
  assert.equal(
    isUnitTypeMatchingApplicable(["Biệt thự Đơn lập"], "Biệt thự Song lập")
      .isEligible,
    false,
  );

  // Integration check through evaluatePaymentScheme
  const scheme2pnPlus = paymentSchemeSchema.parse({
    code: "only_2pn_plus",
    name: "Gói riêng căn 2PN+",
    category: "INSTALLMENT",
    applicableUnitTypes: ["2PN+"],
    installments: [
      {
        order: 1,
        label: "Đợt 1 — Ký HĐMB",
        timing: { kind: "MILESTONE_EVENT", monthOffset: 0 },
        buyerPercent: 100,
      },
    ],
  });
  assert.equal(
    evaluatePaymentScheme({
      scheme: scheme2pnPlus,
      listedPriceWithVat: 5_000_000_000,
      unitType: "2 Phòng ngủ",
    }).isEligible,
    false,
  );
  assert.equal(
    evaluatePaymentScheme({
      scheme: scheme2pnPlus,
      listedPriceWithVat: 5_000_000_000,
      unitType: "2PN + 1",
    }).isEligible,
    true,
  );
});

// SPEC 5 — Backward compatibility of evaluatedPaymentSchemeSchema
test("SPEC 5: evaluatedPaymentSchemeSchema parses both legacy snapshots and new milestone fields", () => {
  const scheme = paymentSchemeSchema.parse({
    code: "snapshot_compat",
    name: "Kiểm tra tương thích snapshot",
    category: "EARLY_PAYMENT",
    kpbtPercent: 2,
    installments: [
      {
        order: 1,
        label: "Đợt 1 — Ký HĐMB",
        timing: { kind: "MILESTONE_EVENT", monthOffset: 0 },
        buyerPercent: 95,
        isContractSigningMilestone: true,
      },
      {
        order: 2,
        label: "Đợt 2 — Sổ hồng",
        timing: { kind: "MILESTONE_EVENT", monthOffset: 24 },
        buyerPercent: 5,
        includeKpbt: true,
        isHandoverMilestone: true,
      },
    ],
  });

  const fullResult = evaluatePaymentScheme({
    scheme,
    listedPriceWithVat: 10_000_000_000,
  });

  // New payload preserves all 6 new fields
  const parsedNew = evaluatedPaymentSchemeSchema.parse(fullResult);
  assert.equal(parsedNew.equityRequiredUntilContract, fullResult.equityRequiredUntilContract);
  assert.equal(parsedNew.contractSigningBuyerPercent, 95);
  assert.equal(parsedNew.contractSigningMilestoneSource, "EXPLICIT");
  assert.equal(parsedNew.earlyPaymentUpfrontEquity, fullResult.earlyPaymentUpfrontEquity);
  assert.equal(parsedNew.earlyPaymentUpfrontPercent, 95);
  assert.equal(parsedNew.earlyPaymentIncludesKpbt, false);

  // Legacy payload missing all 6 new fields parses cleanly
  const legacyPayload = { ...fullResult };
  delete legacyPayload.equityRequiredUntilContract;
  delete legacyPayload.contractSigningBuyerPercent;
  delete legacyPayload.contractSigningMilestoneSource;
  delete legacyPayload.earlyPaymentUpfrontEquity;
  delete legacyPayload.earlyPaymentUpfrontPercent;
  delete legacyPayload.earlyPaymentIncludesKpbt;

  const parsedLegacy = evaluatedPaymentSchemeSchema.parse(legacyPayload);
  assert.equal(parsedLegacy.schemeCode, "snapshot_compat");
  assert.equal(parsedLegacy.equityRequiredUntilContract, undefined);
  assert.equal(parsedLegacy.contractSigningMilestoneSource, undefined);
  assert.equal(parsedLegacy.earlyPaymentUpfrontEquity, undefined);
});

test("SPEC A: 3-phase loan (principalGraceMonths > htlsMonths), backward compat, and refined Feasibility Gate", async () => {
  const { calculateMonthlyAmortizingPayment } = await import(
    "@/features/investment/amortization"
  );

  // 1) 3-phase loan: HTLS 24 months, principal grace 36 months, 20-year term (240 months)
  const threePhaseScheme = paymentSchemeSchema.parse({
    code: "htls_24_grace_36",
    name: "Vay 70% HTLS 24th · Ân hạn gốc 36th",
    category: "HTLS_LOAN",
    kpbtPercent: 2,
    kpbtBase: "BEFORE_VAT_LIST",
    loanConfig: {
      maxLtvPercent: 70,
      htlsLtvPercent: 70,
      htlsMonths: 24,
      principalGraceMonths: 36,
      htlsRate: 0,
      floatingInterestRate: 12,
      loanTermYears: 20,
      prepaymentFeePercent: 0,
    },
    installments: [
      {
        order: 1,
        label: "Đợt 1 — Ký HĐMB",
        timing: { kind: "MILESTONE_EVENT", monthOffset: 0 },
        buyerPercent: 20,
        isContractSigningMilestone: true,
      },
      {
        order: 2,
        label: "Đợt 2 — NH giải ngân",
        timing: { kind: "MILESTONE_EVENT", monthOffset: 1 },
        buyerPercent: 0,
        bankPercent: 70,
      },
      {
        order: 3,
        label: "Đợt 3 — Bàn giao",
        timing: { kind: "MILESTONE_EVENT", monthOffset: 24 },
        buyerPercent: 5,
        includeKpbt: true,
        isHandoverMilestone: true,
      },
      {
        order: 4,
        label: "Đợt 4 — Sổ hồng",
        timing: { kind: "MILESTONE_EVENT", monthOffset: 30 },
        buyerPercent: 5,
      },
    ],
  });

  const threePhase = evaluatePaymentScheme({
    scheme: threePhaseScheme,
    listedPriceWithVat: 10_000_000_000,
    opportunityRatePercent: 6,
  });

  assert.ok(threePhase.loan !== null);
  assert.equal(threePhase.loan.htlsMonths, 24);
  assert.equal(threePhase.loan.principalGraceMonths, 36);
  assert.equal(threePhase.loan.postHtlsGraceMonths, 12);
  assert.equal(threePhase.loan.amortizingStartMonthOffset, 37);

  // Phase 2: interest-only at 12%/yr on 7B principal = 70,000,000/month
  const expectedPhase2Monthly = 7_000_000_000 * (12 / 100 / 12);
  assert.ok(
    Math.abs(
      (threePhase.loan.postHtlsGraceMonthlyPayment ?? 0) -
        expectedPhase2Monthly,
    ) < 1,
  );

  // Phase 3: amortizing over 240 - 36 = 204 months
  const expectedPhase3Monthly = calculateMonthlyAmortizingPayment(
    7_000_000_000,
    12,
    204,
  );
  assert.ok(
    Math.abs(threePhase.loan.postGraceBase.monthlyPayment - expectedPhase3Monthly) < 1,
  );

  // EARLY_PAYOFF still settles at htlsEndMonthOffset (1 + 24 = 25)
  const earlyPayoffPoint = threePhase.earlyPayoffCashflows?.find(
    (cf) => cf.label === "Tất toán gốc cuối HTLS",
  );
  assert.ok(earlyPayoffPoint);
  assert.equal(earlyPayoffPoint.monthOffset, 25);
  assert.equal(
    threePhase.earlyPayoffCashflows?.some((cf) =>
      cf.label?.includes("còn ân hạn gốc"),
    ),
    false,
  );

  // fullTermCashflows contains exactly 12 Phase-2 cashflow points (months 26..37)
  const phase2Points =
    threePhase.fullTermCashflows?.filter((cf) =>
      cf.label?.includes("còn ân hạn gốc"),
    ) ?? [];
  assert.equal(phase2Points.length, 12);
  assert.equal(phase2Points[0]?.monthOffset, 26);
  assert.equal(phase2Points[11]?.monthOffset, 37);

  // 2) Backward compatibility when principalGraceMonths <= htlsMonths
  const standardScheme = paymentSchemeSchema.parse({
    ...threePhaseScheme,
    code: "htls_24_grace_24",
    loanConfig: {
      ...threePhaseScheme.loanConfig!,
      principalGraceMonths: 24,
    },
  });
  const standard = evaluatePaymentScheme({
    scheme: standardScheme,
    listedPriceWithVat: 10_000_000_000,
    opportunityRatePercent: 6,
  });
  assert.ok(standard.loan !== null);
  assert.equal(standard.loan.postHtlsGraceMonths, 0);
  assert.equal(standard.loan.postHtlsGraceMonthlyPayment, 0);
  assert.equal(standard.loan.amortizingStartMonthOffset, standard.loan.htlsEndMonthOffset);

  // 3) Refined Feasibility Gate
  const installmentWith5PctBook = paymentSchemeSchema.parse({
    code: "td_5pct_book",
    name: "Tiến độ 95% + 5% sổ",
    category: "INSTALLMENT",
    kpbtPercent: 0,
    installments: [
      {
        order: 1,
        label: "Đợt 1 — Ký HĐMB",
        timing: { kind: "MILESTONE_EVENT", monthOffset: 0 },
        buyerPercent: 20,
        isContractSigningMilestone: true,
      },
      {
        order: 2,
        label: "Đợt 2 — Bàn giao",
        timing: { kind: "MILESTONE_EVENT", monthOffset: 24 },
        buyerPercent: 75,
        isHandoverMilestone: true,
      },
      {
        order: 3,
        label: "Đợt 3 — Nhận Sổ hồng",
        timing: { kind: "MILESTONE_EVENT", monthOffset: 30 },
        buyerPercent: 5,
      },
    ],
  });

  // Enough for handover (9.5B) even though totalBuyerEquity is 10B (5% book after handover)
  const feasibleIgnoringBook = evaluatePaymentScheme({
    scheme: installmentWith5PctBook,
    listedPriceWithVat: 10_000_000_000,
    maxEquityBudget: 9_600_000_000,
  });
  assert.equal(feasibleIgnoringBook.isFeasible, true);
  assert.deepEqual(feasibleIgnoringBook.infeasibleReasons, []);

  // Exceeds contract signing equity (2B) -> contract message
  const exceedsContract = evaluatePaymentScheme({
    scheme: installmentWith5PctBook,
    listedPriceWithVat: 10_000_000_000,
    maxEquityBudget: 1_500_000_000,
  });
  assert.equal(exceedsContract.isFeasible, false);
  assert.ok(
    exceedsContract.infeasibleReasons.includes(
      "Vốn đến ký HĐMB vượt ngân sách vốn sẵn có.",
    ),
  );

  // Enough for contract signing (2B) but exceeds handover (9.5B) -> accumulation message
  const exceedsHandoverOnly = evaluatePaymentScheme({
    scheme: installmentWith5PctBook,
    listedPriceWithVat: 10_000_000_000,
    maxEquityBudget: 5_000_000_000,
  });
  assert.equal(exceedsHandoverOnly.isFeasible, false);
  assert.ok(
    exceedsHandoverOnly.infeasibleReasons.includes(
      "Tổng vốn tự có đến bàn giao vượt ngân sách hiện có (cần tích lũy thêm).",
    ),
  );

  // EARLY_PAYMENT checks against earlyPaymentUpfrontEquity (6B <= 7B even though handover is 10B)
  const earlySplitScheme = paymentSchemeSchema.parse({
    code: "early_split_60",
    name: "TTS 60%",
    category: "EARLY_PAYMENT",
    kpbtPercent: 0,
    installments: [
      {
        order: 1,
        label: "Đợt 1 — Ký HĐMB",
        timing: { kind: "MILESTONE_EVENT", monthOffset: 0 },
        buyerPercent: 60,
        isContractSigningMilestone: true,
      },
      {
        order: 2,
        label: "Đợt 2 — Bàn giao",
        timing: { kind: "MILESTONE_EVENT", monthOffset: 18 },
        buyerPercent: 40,
        isHandoverMilestone: true,
      },
    ],
  });
  const earlyPass = evaluatePaymentScheme({
    scheme: earlySplitScheme,
    listedPriceWithVat: 10_000_000_000,
    maxEquityBudget: 7_000_000_000,
  });
  assert.equal(earlyPass.isFeasible, true);
  const earlyFail = evaluatePaymentScheme({
    scheme: earlySplitScheme,
    listedPriceWithVat: 10_000_000_000,
    maxEquityBudget: 5_000_000_000,
  });
  assert.equal(earlyFail.isFeasible, false);
  assert.ok(
    earlyFail.infeasibleReasons.includes(
      "Vốn TTS cần sẵn (≤ 60 ngày) vượt ngân sách vốn sẵn có.",
    ),
  );
});

test("SPEC financial-p0-golive-fixes: default loanEvaluationMode is FULL_TERM and owner-occupier stress uses maxMonthlyPaymentBudget", () => {
  const loanScheme = paymentSchemeSchema.parse({
    code: "htls_p0",
    name: "Vay 70% HTLS 24 tháng",
    category: "HTLS_LOAN",
    kpbtPercent: 2,
    kpbtBase: "BEFORE_VAT_LIST",
    loanConfig: {
      maxLtvPercent: 70,
      htlsLtvPercent: 70,
      htlsMonths: 24,
      htlsRate: 0,
      floatingInterestRate: 10.5,
      loanTermYears: 20,
      prepaymentFeePercent: 0,
    },
    installments: [
      {
        order: 1,
        label: "Đợt 1 — Ký HĐMB",
        timing: { kind: "MILESTONE_EVENT", monthOffset: 0 },
        buyerPercent: 20,
        isContractSigningMilestone: true,
      },
      {
        order: 2,
        label: "Đợt 2 — Giải ngân",
        timing: { kind: "MILESTONE_EVENT", monthOffset: 1 },
        buyerPercent: 0,
        bankPercent: 70,
      },
      {
        order: 3,
        label: "Đợt 3 — Bàn giao",
        timing: { kind: "MILESTONE_EVENT", monthOffset: 24 },
        buyerPercent: 5,
        includeKpbt: true,
        isHandoverMilestone: true,
      },
      {
        order: 4,
        label: "Đợt 4 — Sổ hồng",
        timing: { kind: "MILESTONE_EVENT", monthOffset: 30 },
        buyerPercent: 5,
      },
    ],
  });

  // 1) Default loanEvaluationMode === "FULL_TERM"
  const defaultEval = evaluatePaymentScheme({
    scheme: loanScheme,
    listedPriceWithVat: 6_000_000_000,
    opportunityRatePercent: 6,
  });
  assert.ok(defaultEval.pvCostFullTerm !== null);
  assert.ok(defaultEval.pvCostEarlyPayoff !== null);
  assert.equal(defaultEval.pvCost, defaultEval.pvCostFullTerm);
  assert.notEqual(defaultEval.pvCost, defaultEval.pvCostEarlyPayoff);

  // 2) Owner-occupier with maxMonthlyPaymentBudget reflects thresholds instead of always "high"
  const basePayment = defaultEval.loan!.postGraceBase.monthlyPayment;
  assert.ok(basePayment > 0);

  const comfortableBudgetEval = evaluatePaymentScheme({
    scheme: loanScheme,
    listedPriceWithVat: 6_000_000_000,
    monthlyRent: 0,
    maxMonthlyPaymentBudget: basePayment / 0.8,
  });
  assert.equal(
    comfortableBudgetEval.loan?.postGraceBase.pressureLevel,
    "positive",
  );

  const tightBudgetEval = evaluatePaymentScheme({
    scheme: loanScheme,
    listedPriceWithVat: 6_000_000_000,
    monthlyRent: 0,
    maxMonthlyPaymentBudget: basePayment / 0.9,
  });
  assert.equal(tightBudgetEval.loan?.postGraceBase.pressureLevel, "moderate");

  const overBudgetEval = evaluatePaymentScheme({
    scheme: loanScheme,
    listedPriceWithVat: 6_000_000_000,
    monthlyRent: 0,
    maxMonthlyPaymentBudget: basePayment * 0.7,
  });
  assert.equal(overBudgetEval.loan?.postGraceBase.pressureLevel, "high");
});
