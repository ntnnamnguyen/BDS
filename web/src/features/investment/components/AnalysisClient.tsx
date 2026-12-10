"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { MockDataBadge } from "@/components/ui/mock-data-badge";
import { SectionHeading } from "@/components/ui/section-heading";
import { Slider } from "@/components/ui/slider";
import { Label } from "@/components/ui/label";
import {
  calculateInvestment,
  createInvestmentReportData,
  formatVND,
  type InvestmentCalculatorInput,
} from "@/features/investment/calculator";
import { LazyReportDownloadButton } from "@/features/investment/components/LazyReportDownloadButton";
import { PrivateContactFormClient } from "@/features/leads/components/PrivateContactFormClient";
import { trackAnalyticsEvent } from "@/lib/analytics/events";
import type { LeadMockUiConfig } from "@/lib/mocks/leads";
import {
  findMatchingMockInvestmentScenario,
  mockInvestmentScenarios,
} from "@/lib/mocks/investment";

const sliderValue = (values: number[], fallback: number) =>
  values[0] ?? fallback;

interface AnalysisClientProps {
  mockModeEnabled: boolean;
  leadMockConfig: LeadMockUiConfig;
}

export function AnalysisClient({
  mockModeEnabled,
  leadMockConfig,
}: AnalysisClientProps) {
  const hasTrackedInteraction = useRef(false);

  const trackCalculatorInteraction = () => {
    if (hasTrackedInteraction.current) return;
    hasTrackedInteraction.current = true;
    trackAnalyticsEvent("use_calculator", { scenario_bucket: "custom" });
    trackAnalyticsEvent("complete_calculation", {
      scenario_category: "investment_cashflow",
    });
  };

  const [price, setPrice] = useState(10000000000);
  const [loanPcnt, setLoanPcnt] = useState(50);
  const [interest, setInterest] = useState(8.5);
  const [loanTerm, setLoanTerm] = useState(20);
  const [rent, setRent] = useState(40000000);
  const [appreciation, setAppreciation] = useState(6);
  const [opexPcnt, setOpexPcnt] = useState(10);
  const [forecastYears, setForecastYears] = useState(5);

  const investmentInput: InvestmentCalculatorInput = {
    price,
    loanPcnt,
    interest,
    loanTerm,
    rent,
    appreciation,
    opexPcnt,
    forecastYears,
  };
  const activeMockScenario = mockModeEnabled
    ? findMatchingMockInvestmentScenario(investmentInput)
    : undefined;

  const applyMockScenario = (input: Readonly<InvestmentCalculatorInput>) => {
    trackCalculatorInteraction();
    setPrice(input.price);
    setLoanPcnt(input.loanPcnt);
    setInterest(input.interest);
    setLoanTerm(input.loanTerm);
    setRent(input.rent);
    setAppreciation(input.appreciation);
    setOpexPcnt(input.opexPcnt);
    setForecastYears(input.forecastYears);
  };

  const results = calculateInvestment(investmentInput);
  const reportData = createInvestmentReportData(investmentInput, results);

  const interestData = {
    kind: "investment_cashflow_scenario",
    price,
    loanPcnt,
    interest,
    loanTerm,
    rent,
    appreciation,
    opexPcnt,
    forecastYears,
    equity: Math.round(results.equity),
    totalMonthlyPayment: Math.round(results.totalMonthlyPayment),
    netCashflow: Math.round(results.netCashflow),
    annualYield: Number(results.annualYield.toFixed(2)),
    roe: Number(results.roe.toFixed(2)),
    futureValue: Math.round(results.futureValue),
    totalProfit: Math.round(results.totalProfit),
  };

  const scenarioSummary = `Tài sản ${formatVND(price)} · Vay ${loanPcnt}% (${interest}%/${loanTerm} năm) · Thuê ${formatVND(rent)}/tháng · Dòng tiền ${formatVND(results.netCashflow)}/tháng · ROE ${results.roe.toFixed(1)}%/năm (${forecastYears} năm).`;

  return (
    <section
      className="bg-luxury-base pb-20 pt-16"
      aria-labelledby="calculator-controls-heading"
    >
      <div className="container mx-auto px-6">
        <div id="calculator-controls-heading">
          <SectionHeading
            subtitle="Mô hình tương tác"
            title="Điều chỉnh kịch bản đầu tư"
          />
        </div>

        {mockModeEnabled && (
          <div className="mt-8 flex flex-col gap-4 border border-dashed border-luxury-bronze/40 bg-white/70 p-5 md:flex-row md:items-end md:justify-between">
            <div className="space-y-2">
              <MockDataBadge />
              <p className="max-w-xl text-xs leading-relaxed text-luxury-stone">
                Chọn một kịch bản để cập nhật đồng thời toàn bộ thông số, kết
                quả dòng tiền và dữ liệu báo cáo PDF.
              </p>
            </div>
            <div className="w-full space-y-2 md:w-80">
              <Label
                htmlFor="mock-investment-scenario"
                className="text-[9px] uppercase tracking-widest text-luxury-stone"
              >
                Kịch bản kiểm thử
              </Label>
              <select
                id="mock-investment-scenario"
                value={activeMockScenario?.id ?? ""}
                onChange={(event) => {
                  const scenario = mockInvestmentScenarios.find(
                    (candidate) => candidate.id === event.target.value,
                  );
                  if (scenario) applyMockScenario(scenario.input);
                }}
                className="h-10 w-full border border-luxury-taupe/30 bg-white px-3 text-sm text-luxury-ink outline-none focus:border-luxury-bronze"
              >
                <option value="">Thông số tùy chỉnh hiện tại</option>
                {mockInvestmentScenarios.map((scenario) => (
                  <option key={scenario.id} value={scenario.id}>
                    {scenario.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-16 mt-12">
          {/* CỘT TRÁI: ĐIỀU CHỈNH BIẾN SỐ */}
          <div className="lg:col-span-5 space-y-10 bg-white/40 p-10 border border-luxury-taupe/20 backdrop-blur-sm">
            <h2 className="font-serif text-2xl text-luxury-ink border-b border-luxury-taupe/30 pb-4">
              Thông số giả định
            </h2>

            <div className="space-y-8">
              <div className="space-y-6">
                <div className="space-y-4">
                  <div className="flex justify-between items-end text-luxury-stone text-[10px] uppercase tracking-widest">
                    <Label>Giá trị tài sản</Label>
                    <span className="font-serif text-lg text-luxury-bronze">
                      {formatVND(price)}
                    </span>
                  </div>
                  <Slider
                    aria-label="Giá trị tài sản"
                    value={[price]}
                    min={2000000000}
                    max={150000000000}
                    step={500000000}
                    onValueChange={(values) => {
                      trackCalculatorInteraction();
                      setPrice(sliderValue(values, price));
                    }}
                  />
                </div>

                <div className="space-y-4">
                  <div className="flex justify-between items-end text-luxury-stone text-[10px] uppercase tracking-widest">
                    <Label>Tỷ lệ vay ({loanPcnt}%)</Label>
                    <span className="font-serif text-lg text-luxury-ink">
                      {formatVND(results.loanAmount)}
                    </span>
                  </div>
                  <Slider
                    aria-label="Tỷ lệ vay"
                    value={[loanPcnt]}
                    min={0}
                    max={80}
                    step={5}
                    onValueChange={(values) => {
                      trackCalculatorInteraction();
                      setLoanPcnt(sliderValue(values, loanPcnt));
                    }}
                  />
                </div>
              </div>

              {loanPcnt > 0 && (
                <div className="grid grid-cols-2 gap-6 p-6 bg-luxury-ink/[0.02] border border-luxury-taupe/10">
                  <div className="space-y-3">
                    <Label className="text-xs uppercase tracking-widest text-luxury-stone">
                      Lãi suất ({interest}%)
                    </Label>
                    <Slider
                      aria-label="Lãi suất năm"
                      value={[interest]}
                      min={5}
                      max={15}
                      step={0.1}
                      onValueChange={(values) => {
                        trackCalculatorInteraction();
                        setInterest(sliderValue(values, interest));
                      }}
                    />
                  </div>
                  <div className="space-y-3">
                    <Label className="text-xs uppercase tracking-widest text-luxury-stone">
                      Thời hạn ({loanTerm} năm)
                    </Label>
                    <Slider
                      aria-label="Thời hạn vay"
                      value={[loanTerm]}
                      min={5}
                      max={35}
                      step={1}
                      onValueChange={(values) => {
                        trackCalculatorInteraction();
                        setLoanTerm(sliderValue(values, loanTerm));
                      }}
                    />
                  </div>
                </div>
              )}

              <div className="space-y-6 pt-6 border-t border-luxury-taupe/10">
                <div className="grid grid-cols-2 gap-6 text-[10px] uppercase tracking-widest font-bold">
                  <div className="space-y-3 text-luxury-bronze">
                    <Label>Tăng giá ({appreciation}%/năm)</Label>
                    <Slider
                      aria-label="Tỷ lệ tăng giá mỗi năm"
                      value={[appreciation]}
                      min={0}
                      max={15}
                      step={0.5}
                      onValueChange={(values) => {
                        trackCalculatorInteraction();
                        setAppreciation(sliderValue(values, appreciation));
                      }}
                    />
                  </div>
                  <div className="space-y-3 text-luxury-ink">
                    <Label>Thuế & Phí ({opexPcnt}%)</Label>
                    <Slider
                      aria-label="Tỷ lệ thuế và chi phí vận hành"
                      value={[opexPcnt]}
                      min={0}
                      max={20}
                      step={0.1}
                      onValueChange={(values) => {
                        trackCalculatorInteraction();
                        setOpexPcnt(sliderValue(values, opexPcnt));
                      }}
                    />
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="flex justify-between items-end text-luxury-stone text-[10px] uppercase tracking-widest">
                    <Label>Giá thuê / tháng</Label>
                    <span className="font-serif text-lg text-luxury-bronze">
                      {formatVND(rent)}
                    </span>
                  </div>
                  <Slider
                    aria-label="Giá thuê mỗi tháng"
                    value={[rent]}
                    min={0}
                    max={200000000}
                    step={1000000}
                    onValueChange={(values) => {
                      trackCalculatorInteraction();
                      setRent(sliderValue(values, rent));
                    }}
                  />
                </div>

                <div className="space-y-4 pt-2">
                  <Label className="text-xs uppercase tracking-widest text-luxury-stone italic">
                    Dự báo trong vòng {forecastYears} năm
                  </Label>
                  <Slider
                    aria-label="Số năm dự báo"
                    value={[forecastYears]}
                    min={1}
                    max={20}
                    step={1}
                    onValueChange={(values) => {
                      trackCalculatorInteraction();
                      setForecastYears(sliderValue(values, forecastYears));
                    }}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* CỘT PHẢI: KẾT QUẢ */}
          <div
            className="lg:col-span-7 space-y-8"
            aria-live="polite"
            aria-atomic="true"
          >
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="p-4 border border-luxury-taupe/20 bg-white/60">
                <p className="text-[8px] uppercase tracking-widest text-luxury-stone mb-1 font-bold">
                  Vốn tự có
                </p>
                <p className="font-serif text-sm truncate">
                  {formatVND(results.equity)}
                </p>
              </div>
              <div className="p-4 border border-luxury-taupe/20 bg-white/60">
                <p className="text-[8px] uppercase tracking-widest text-luxury-stone mb-1 font-bold">
                  Gốc + Lãi/tháng
                </p>
                <p className="font-serif text-sm truncate">
                  {formatVND(results.totalMonthlyPayment)}
                </p>
              </div>
              <div className="p-4 border border-luxury-taupe/20 bg-white/60">
                <p className="text-[8px] uppercase tracking-widest text-luxury-bronze mb-1 font-bold">
                  Thuế & Phí/tháng
                </p>
                <p className="font-serif text-sm truncate">
                  {formatVND(results.monthlyOpex)}
                </p>
              </div>
              <div className="p-4 border border-luxury-taupe/20 bg-white/60">
                <p className="text-[8px] uppercase tracking-widest text-luxury-stone mb-1 font-bold">
                  Lợi suất thuê
                </p>
                <p className="font-serif text-sm">
                  {results.annualYield.toFixed(2)}%
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="p-8 bg-luxury-ink text-white shadow-2xl">
                <p className="font-sans text-xs uppercase tracking-[0.2em] text-[#C7AA88] font-bold mb-4">
                  ROE trung bình hàng năm
                </p>
                <p className="font-serif text-6xl">{results.roe.toFixed(1)}%</p>
                <p className="text-xs text-white/70 uppercase tracking-widest mt-2 italic">
                  Sau khi đã trừ thuế, phí & lãi vay
                </p>
              </div>

              <div
                className={`p-8 border border-luxury-bronze/20 flex flex-col justify-center ${
                  results.netCashflow >= 0 ? "bg-white" : "bg-rose-50"
                }`}
              >
                <p className="font-sans text-[10px] uppercase tracking-[0.2em] text-luxury-stone font-bold mb-2">
                  Dòng tiền thuần thực tế
                </p>
                <p
                  className={`font-serif text-3xl ${
                    results.netCashflow >= 0
                      ? "text-luxury-ink"
                      : "text-rose-900"
                  }`}
                >
                  {formatVND(results.netCashflow)}{" "}
                  <span className="text-xs font-sans text-luxury-stone italic">
                    /tháng
                  </span>
                </p>
                <p className="text-xs uppercase tracking-widest mt-2 text-luxury-stone">
                  Lợi nhuận cuối cùng bỏ túi
                </p>
              </div>
            </div>

            <div className="p-10 border border-luxury-taupe/30 space-y-8 bg-white/20 backdrop-blur-sm">
              <div className="flex justify-between items-end border-b border-luxury-taupe/20 pb-6">
                <div>
                  <h2 className="font-serif text-2xl uppercase tracking-tighter">
                    Báo cáo dự phóng tài sản
                  </h2>
                  <p className="text-[9px] text-luxury-stone uppercase tracking-widest mt-1">
                    Dựa trên kịch bản {forecastYears} năm
                  </p>
                </div>
                <div className="text-right text-luxury-bronze font-serif text-3xl">
                  {formatVND(results.futureValue)}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                <div className="space-y-4 font-sans text-xs">
                  <div className="flex justify-between pb-2 border-b border-luxury-taupe/10">
                    <span className="uppercase text-luxury-stone">
                      Lợi nhuận tăng giá nhà
                    </span>
                    <span className="font-bold">
                      {formatVND(results.totalCapitalGain)}
                    </span>
                  </div>
                  <div className="flex justify-between pb-2 border-b border-luxury-taupe/10">
                    <span className="uppercase text-luxury-stone">
                      Dòng tiền thuê tích lũy (Sau thuế/phí)
                    </span>
                    <span className="font-bold">
                      {formatVND(results.totalNetRentAccumulated)}
                    </span>
                  </div>
                  <div className="flex justify-between pt-2">
                    <span className="uppercase font-bold text-luxury-bronze">
                      Tổng lợi nhuận ròng
                    </span>
                    <span className="font-serif text-2xl text-luxury-ink">
                      {formatVND(results.totalProfit)}
                    </span>
                  </div>
                </div>

                <div className="bg-luxury-taupe/5 p-6 border-l-2 border-luxury-bronze">
                  <p className="text-xs text-luxury-stone leading-relaxed italic">
                    Bản tính toán này đã bao gồm mức thuế TNCN và phí quản lý
                    vận hành dự kiến là <strong>{opexPcnt}%</strong>. Dòng tiền{" "}
                    <strong>{formatVND(results.netCashflow)}/tháng</strong> là
                    con số ước tính sau các nghĩa vụ tài chính đã nhập.
                  </p>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-4 pt-2">
                <LazyReportDownloadButton
                  data={reportData}
                  fileName={`Bao-cao-dau-tu-${forecastYears}-nam.pdf`}
                />
                <PrivateContactFormClient
                  mockConfig={leadMockConfig}
                  sourcePath="/analysis"
                  interestData={interestData}
                  scenarioSummary={scenarioSummary}
                  defaultMessage="Tôi muốn đối chiếu kịch bản dòng tiền này với các dự án thực tế tại Hà Nội."
                  triggerLabel="Gửi kịch bản này cho cố vấn"
                  triggerVariant="outline"
                />
              </div>
            </div>
          </div>
        </div>

        <section
          className="mt-16 border-t border-luxury-taupe/30 pt-10"
          aria-labelledby="calculator-next-heading"
        >
          <h2
            id="calculator-next-heading"
            className="font-serif text-3xl text-luxury-ink"
          >
            Kiểm tra giả định trước khi áp dụng
          </h2>
          <p className="mt-4 max-w-3xl text-sm leading-relaxed text-luxury-stone">
            Kết quả phụ thuộc hoàn toàn vào giá mua, lãi suất, tỷ lệ trống, chi
            phí và mức tăng giá do người dùng nhập. Hãy đối chiếu với dữ liệu
            của dự án cụ thể.
          </p>
          <nav
            className="mt-6 flex flex-wrap gap-6 text-sm"
            aria-label="Bước tiếp theo sau khi tính dòng tiền"
          >
            <Link href="/methodology" className="border-b border-luxury-bronze">
              Xem phương pháp thẩm định
            </Link>
            <Link href="/projects" className="border-b border-luxury-bronze">
              Đối chiếu dự án
            </Link>
            <Link href="/contact" className="border-b border-luxury-bronze">
              Gửi kịch bản cần làm rõ
            </Link>
          </nav>
        </section>
      </div>
    </section>
  );
}
