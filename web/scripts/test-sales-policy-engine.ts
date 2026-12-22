import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";

import {
  buildLegacySalesPolicyFromFinancialLab,
  calculateBreakEvenRatePercent,
  calculatePresentValueCost,
  comparePolicySchemes,
  evaluatePaymentScheme,
  paymentSchemeSchema,
} from "@/features/investment/calculator";
import { financialLabBlockDataSchema } from "@/features/projects/schemas";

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
