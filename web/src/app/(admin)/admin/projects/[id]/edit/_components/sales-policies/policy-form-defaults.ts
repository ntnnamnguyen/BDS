import type {
  PaymentInstallment,
  PaymentScheme,
  PaymentSchemeCategory,
} from "@/features/investment/policy-schema";

export interface GenerateRepeatedInstallmentsInput {
  count: number;
  percentPerInstallment: number;
  daysInterval: number;
  labelPrefix?: string;
  startOrder: number;
  startDaysAfterPrev?: number;
}

export function generateRepeatedInstallments(
  input: Readonly<GenerateRepeatedInstallmentsInput>,
): PaymentInstallment[] {
  const safeCount = Math.max(1, Math.min(60, Math.floor(input.count)));
  const safePercent = Math.max(
    0,
    Math.min(100, Number.isFinite(input.percentPerInstallment) ? input.percentPerInstallment : 0),
  );
  const safeDaysInterval = Math.max(
    0,
    Math.min(3650, Number.isFinite(input.daysInterval) ? input.daysInterval : 0),
  );
  const safeStartOrder = Math.max(1, Math.floor(input.startOrder));
  const firstDaysAfterPrev =
    input.startDaysAfterPrev !== undefined &&
    Number.isFinite(input.startDaysAfterPrev)
      ? Math.max(0, Math.min(3650, input.startDaysAfterPrev))
      : safeDaysInterval;
  const trimmedPrefix = (input.labelPrefix ?? "").trim();

  return Array.from({ length: safeCount }, (_, index) => {
    const order = safeStartOrder + index;
    const label = trimmedPrefix ? `${trimmedPrefix} ${index + 1}` : `Đợt ${order}`;
    const daysAfterPrev = index === 0 ? firstDaysAfterPrev : safeDaysInterval;

    return {
      order,
      label,
      timing: {
        kind: "DAYS_AFTER_PREV",
        daysAfterPrev,
      },
      buyerPercent: safePercent,
      bankPercent: 0,
      includeKpbt: false,
    };
  });
}

export function reindexInstallments(
  installments: ReadonlyArray<PaymentInstallment>,
): PaymentInstallment[] {
  return installments.map((item, idx) => ({
    ...item,
    order: idx + 1,
  }));
}

export function createDefaultPaymentScheme(
  category: PaymentSchemeCategory = "INSTALLMENT",
  index = 1,
): PaymentScheme {
  const suffix = index > 1 ? `_${index}` : "";

  if (category === "EARLY_PAYMENT") {
    return {
      code: `early_payment${suffix}`,
      name: "Thanh toán sớm 95%",
      category: "EARLY_PAYMENT",
      applicableUnitTypes: [],
      depositAmount: 100_000_000,
      deductDepositFromFirstInstallment: true,
      vatRate: 0.1,
      kpbtPercent: 2,
      kpbtBase: "BEFORE_VAT_LIST",
      discounts: [
        {
          order: 1,
          label: "Chiết khấu thanh toán sớm",
          kind: "PERCENT",
          value: 8,
          base: "WITH_VAT",
        },
      ],
      loanConfig: null,
      installments: [
        {
          order: 1,
          label: "Đợt 1 — Ký HĐMB",
          timing: { kind: "MILESTONE_EVENT", monthOffset: 0, milestoneEvent: "Ký HĐMB" },
          buyerPercent: 25,
          bankPercent: 0,
          includeKpbt: false,
          isContractSigningMilestone: true,
        },
        {
          order: 2,
          label: "Đợt 2 — Thanh toán sớm",
          timing: { kind: "DAYS_AFTER_PREV", daysAfterPrev: 30 },
          buyerPercent: 70,
          bankPercent: 0,
          includeKpbt: true,
          isHandoverMilestone: true,
        },
        {
          order: 3,
          label: "Đợt 3 — Nhận sổ hồng",
          timing: { kind: "MILESTONE_EVENT", monthOffset: 24, milestoneEvent: "Nhận sổ hồng" },
          buyerPercent: 5,
          bankPercent: 0,
          includeKpbt: false,
        },
      ],
      notes: [],
    };
  }

  if (category === "HTLS_LOAN") {
    return {
      code: `htls_loan${suffix}`,
      name: "Vay HTLS 70%",
      category: "HTLS_LOAN",
      applicableUnitTypes: [],
      depositAmount: 100_000_000,
      deductDepositFromFirstInstallment: true,
      vatRate: 0.1,
      kpbtPercent: 2,
      kpbtBase: "BEFORE_VAT_LIST",
      discounts: [],
      loanConfig: {
        maxLtvPercent: 70,
        htlsLtvPercent: 70,
        htlsMonths: 24,
        htlsRate: 0,
        principalGraceMonths: 24,
        floatingInterestRate: 10.5,
        loanTermYears: 20,
        prepaymentFeePercent: 0,
      },
      installments: [
        {
          order: 1,
          label: "Đợt 1 — Ký HĐMB",
          timing: { kind: "MILESTONE_EVENT", monthOffset: 0, milestoneEvent: "Ký HĐMB" },
          buyerPercent: 15,
          bankPercent: 0,
          includeKpbt: false,
          isContractSigningMilestone: true,
        },
        {
          order: 2,
          label: "Đợt 2 — Ngân hàng giải ngân",
          timing: { kind: "DAYS_AFTER_PREV", daysAfterPrev: 30 },
          buyerPercent: 0,
          bankPercent: 70,
          includeKpbt: false,
        },
        {
          order: 3,
          label: "Đợt 3 — Bàn giao & KPBT",
          timing: { kind: "MILESTONE_EVENT", monthOffset: 18, milestoneEvent: "Bàn giao" },
          buyerPercent: 10,
          bankPercent: 0,
          includeKpbt: true,
          isHandoverMilestone: true,
        },
        {
          order: 4,
          label: "Đợt 4 — Nhận sổ hồng",
          timing: { kind: "MILESTONE_EVENT", monthOffset: 24, milestoneEvent: "Nhận sổ hồng" },
          buyerPercent: 5,
          bankPercent: 0,
          includeKpbt: false,
        },
      ],
      notes: [],
    };
  }

  return {
    code: category === "CUSTOM" ? `custom_scheme${suffix}` : `installment${suffix}`,
    name: category === "CUSTOM" ? `Phương án tùy chỉnh ${index}` : "Tiến độ chuẩn",
    category,
    applicableUnitTypes: [],
    depositAmount: 100_000_000,
    deductDepositFromFirstInstallment: true,
    vatRate: 0.1,
    kpbtPercent: 2,
    kpbtBase: "BEFORE_VAT_LIST",
    discounts: [],
    loanConfig: null,
    installments: [
      {
        order: 1,
        label: "Đợt 1 — Ký HĐMB",
        timing: { kind: "MILESTONE_EVENT", monthOffset: 0, milestoneEvent: "Ký HĐMB" },
        buyerPercent: 20,
        bankPercent: 0,
        includeKpbt: false,
        isContractSigningMilestone: true,
      },
      ...generateRepeatedInstallments({
        count: 5,
        percentPerInstallment: 10,
        daysInterval: 90,
        labelPrefix: "Đợt tiến độ",
        startOrder: 2,
      }),
      {
        order: 7,
        label: "Đợt 7 — Bàn giao & KPBT",
        timing: { kind: "DAYS_AFTER_PREV", daysAfterPrev: 90 },
        buyerPercent: 25,
        bankPercent: 0,
        includeKpbt: true,
        isHandoverMilestone: true,
      },
      {
        order: 8,
        label: "Đợt 8 — Nhận sổ hồng",
        timing: { kind: "DAYS_AFTER_PREV", daysAfterPrev: 180 },
        buyerPercent: 5,
        bankPercent: 0,
        includeKpbt: false,
      },
    ],
    notes: [],
  };
}

export function buildStarterSalesPolicyDraftSchemes(): PaymentScheme[] {
  return [
    createDefaultPaymentScheme("EARLY_PAYMENT", 1),
    createDefaultPaymentScheme("INSTALLMENT", 1),
    createDefaultPaymentScheme("HTLS_LOAN", 1),
  ];
}

export function buildBlankSalesPolicyDraftSchemes(): PaymentScheme[] {
  return [
    {
      code: "standard_1",
      name: "Phương án thanh toán chuẩn",
      category: "INSTALLMENT",
      applicableUnitTypes: [],
      depositAmount: 0,
      deductDepositFromFirstInstallment: true,
      vatRate: 0.1,
      kpbtPercent: 2,
      kpbtBase: "BEFORE_VAT_LIST",
      discounts: [],
      loanConfig: null,
      installments: [
        {
          order: 1,
          label: "Đợt 1 — Ký HĐMB",
          timing: { kind: "MILESTONE_EVENT", monthOffset: 0, milestoneEvent: "Ký HĐMB" },
          buyerPercent: 30,
          bankPercent: 0,
          includeKpbt: false,
          isContractSigningMilestone: true,
        },
        {
          order: 2,
          label: "Đợt 2 — Bàn giao & KPBT",
          timing: { kind: "MILESTONE_EVENT", monthOffset: 12, milestoneEvent: "Bàn giao" },
          buyerPercent: 65,
          bankPercent: 0,
          includeKpbt: true,
          isHandoverMilestone: true,
        },
        {
          order: 3,
          label: "Đợt 3 — Nhận sổ hồng",
          timing: { kind: "MILESTONE_EVENT", monthOffset: 18, milestoneEvent: "Nhận sổ hồng" },
          buyerPercent: 5,
          bankPercent: 0,
          includeKpbt: false,
        },
      ],
      notes: [],
    },
  ];
}

export function suggestNextVersionCode(
  existing: ReadonlyArray<{ versionCode: string }>,
  prefix = "CSBH",
): string {
  const now = new Date();
  const year = now.getUTCFullYear();
  const month = String(now.getUTCMonth() + 1).padStart(2, "0");
  const base = `${prefix}-${year}-${month}`;
  const used = new Set(existing.map((item) => item.versionCode.toLowerCase()));

  for (let i = 1; i <= 99; i += 1) {
    const candidate = `${base}-v${i}`;
    if (!used.has(candidate.toLowerCase())) return candidate;
  }
  return `${base}-${Date.now().toString().slice(-4)}`;
}

export function formatPolicyVnd(amount: number): string {
  if (!Number.isFinite(amount)) return "—";
  return `${new Intl.NumberFormat("vi-VN").format(Math.round(amount))} đ`;
}

export function toDateInputValue(value?: string | null): string {
  if (!value) return "";
  return value.slice(0, 10);
}
