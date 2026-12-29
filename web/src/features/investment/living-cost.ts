export type InteriorFinishTier = "basic" | "standard" | "premium";

export const INTERIOR_FINISH_COST_PER_SQM: Record<InteriorFinishTier, number> = {
  basic: 4_000_000,
  standard: 7_000_000,
  premium: 12_000_000,
};

export const DEFAULT_REGISTRATION_FEE_RATE_PERCENT = 0.5;
export const MAX_REGISTRATION_FEE_VND = 500_000_000;
export const DEFAULT_MANAGEMENT_FEE_PER_SQM = 18_000;
export const DEFAULT_CAR_SLOTS = 1;
export const DEFAULT_MOTORBIKE_SLOTS = 2;
export const DEFAULT_CAR_PARKING_FEE_MONTHLY = 1_500_000;
export const DEFAULT_MOTORBIKE_PARKING_FEE_MONTHLY = 120_000;

export interface LivingCostInput {
  propertyPrice: number;
  areaSqm: number;
  equityUntilHandover: number;
  kpbtAmount: number;
  equityIncludesKpbt?: boolean;
  postGraceMonthlyPayment: number;
  finishTier: InteriorFinishTier;
  customFinishCostPerSqm?: number | null;
  managementFeePerSqm?: number;
  carSlots?: number;
  motorbikeSlots?: number;
  registrationFeeRatePercent?: number;
}

export interface LivingCostBreakdown {
  moveInOneTime: {
    kpbtAmount: number;
    registrationAndTitleFee: number;
    isRegistrationFeeCapped: boolean;
    interiorFinishCost: number;
    totalMoveInExtra: number;
    totalAllInCashUntilMoveIn: number;
  };
  monthlyOngoing: {
    loanPayment: number;
    managementFee: number;
    parkingFee: number;
    totalMonthlyLivingCost: number;
    totalMonthlyWithLoan: number;
  };
}

function nonNegativeFinite(value: number | undefined | null, fallback: number): number {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) {
    return fallback;
  }
  return value;
}

/**
 * Pure calculator for move-in one-time costs and recurring monthly living expenses.
 * Avoids double-counting KPBT when `equityUntilHandover` already includes KPBT (default `true`).
 */
export function calculateLivingCostBreakdown(
  input: Readonly<LivingCostInput>,
): LivingCostBreakdown {
  const propertyPrice = nonNegativeFinite(input.propertyPrice, 0);
  const areaSqm = nonNegativeFinite(input.areaSqm, 0);
  const equityUntilHandover = Math.round(nonNegativeFinite(input.equityUntilHandover, 0));
  const kpbtAmount = Math.round(nonNegativeFinite(input.kpbtAmount, 0));
  const equityIncludesKpbt = input.equityIncludesKpbt ?? true;
  const loanPayment = Math.round(nonNegativeFinite(input.postGraceMonthlyPayment, 0));
  const registrationFeeRatePercent = nonNegativeFinite(
    input.registrationFeeRatePercent,
    DEFAULT_REGISTRATION_FEE_RATE_PERCENT,
  );
  const managementFeePerSqm = nonNegativeFinite(
    input.managementFeePerSqm,
    DEFAULT_MANAGEMENT_FEE_PER_SQM,
  );
  const carSlots = nonNegativeFinite(input.carSlots, DEFAULT_CAR_SLOTS);
  const motorbikeSlots = nonNegativeFinite(input.motorbikeSlots, DEFAULT_MOTORBIKE_SLOTS);

  const finishCostPerSqm =
    typeof input.customFinishCostPerSqm === "number" &&
    Number.isFinite(input.customFinishCostPerSqm) &&
    input.customFinishCostPerSqm >= 0
      ? input.customFinishCostPerSqm
      : INTERIOR_FINISH_COST_PER_SQM[input.finishTier];

  const rawRegistrationFee = Math.round(
    propertyPrice * (registrationFeeRatePercent / 100),
  );
  const isRegistrationFeeCapped =
    rawRegistrationFee > MAX_REGISTRATION_FEE_VND;
  const registrationAndTitleFee = Math.min(
    MAX_REGISTRATION_FEE_VND,
    rawRegistrationFee,
  );
  const interiorFinishCost = Math.round(areaSqm * finishCostPerSqm);
  const totalMoveInExtra = kpbtAmount + registrationAndTitleFee + interiorFinishCost;
  const totalAllInCashUntilMoveIn =
    equityUntilHandover +
    registrationAndTitleFee +
    interiorFinishCost +
    (equityIncludesKpbt ? 0 : kpbtAmount);

  const managementFee = Math.round(areaSqm * managementFeePerSqm);
  const parkingFee = Math.round(
    carSlots * DEFAULT_CAR_PARKING_FEE_MONTHLY +
      motorbikeSlots * DEFAULT_MOTORBIKE_PARKING_FEE_MONTHLY,
  );
  const totalMonthlyLivingCost = managementFee + parkingFee;
  const totalMonthlyWithLoan = loanPayment + totalMonthlyLivingCost;

  return {
    moveInOneTime: {
      kpbtAmount,
      registrationAndTitleFee,
      isRegistrationFeeCapped,
      interiorFinishCost,
      totalMoveInExtra,
      totalAllInCashUntilMoveIn,
    },
    monthlyOngoing: {
      loanPayment,
      managementFee,
      parkingFee,
      totalMonthlyLivingCost,
      totalMonthlyWithLoan,
    },
  };
}
