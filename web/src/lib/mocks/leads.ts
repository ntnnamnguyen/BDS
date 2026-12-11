import type { ActionResult } from "@/lib/api/schemas";
import {
  adminLeadSchema,
  createLeadInputSchema,
  LEAD_STATUS_LABELS,
  leadCreatedSchema,
  leadStatusSchema,
  type AdminLead,
} from "@/features/leads/schemas";

export type LeadActionFixtureName =
  | "success"
  | "conflict"
  | "validation"
  | "error";

export type LeadMockOutcome = Exclude<
  LeadActionFixtureName,
  "validation"
>;

export interface LeadMockUiConfig {
  enabled: boolean;
  defaultOutcome: LeadMockOutcome;
}

export const leadStatusFixtures = leadStatusSchema.options.map((status) => ({
  value: status,
  label: LEAD_STATUS_LABELS[status],
}));

export const createLeadInputFixture = createLeadInputSchema.parse({
  fullName: "Nguyễn Minh Anh",
  phone: "+84901234567",
  email: "minh.anh@example.com",
  message: "Tôi muốn nhận tư vấn về căn hộ ba phòng ngủ.",
  projectId: "8ca7965c-47ef-4e99-895d-5da7e05e9f19",
  sourcePath: "/projects/hanoi-signature",
  clientRequestId: "8a7ab1af-5ad1-4cdd-aec9-c1a558b1b78d",
});

export const leadCreatedFixture = leadCreatedSchema.parse({
  id: "92c88ec3-0f14-4706-9a86-36cbf68e1cdb",
  status: "NEW",
  createdAt: "2026-08-02T09:30:00.000Z",
});

export const leadActionResultFixtures = {
  success: { success: true },
  conflict: {
    success: false,
    error: "Thông tin này đã tồn tại trong hệ thống ưu tiên.",
  },
  validation: {
    success: false,
    error: "Số điện thoại chưa đúng định dạng, vui lòng kiểm tra lại.",
  },
  error: {
    success: false,
    error: "Hệ thống đang bận, Quý khách vui lòng thử lại sau ít phút.",
  },
} as const satisfies Record<LeadActionFixtureName, ActionResult>;

const RAW_MOCK_ADMIN_LEADS = [
  {
    id: "92c88ec3-0f14-4706-9a86-36cbf68e1cdb",
    fullName: "Nguyễn Minh Anh",
    phone: "+84901234567",
    email: "minh.anh@example.com",
    message: "Tôi muốn nhận tư vấn riêng tư về căn hộ Sky Villa tầm nhìn Hồ Tây.",
    projectId: "11111111-1111-4111-8111-111111111111",
    project: {
      id: "11111111-1111-4111-8111-111111111111",
      name: "The Heritage West Lake",
      slug: "heritage-west-lake",
    },
    sourcePath: "/projects/heritage-west-lake",
    status: "NEW",
    createdAt: "2026-10-23T01:45:00.000Z",
    updatedAt: "2026-10-23T01:45:00.000Z",
  },
  {
    id: "7a1d5b20-6f42-4812-901a-8e3341bc9012",
    fullName: "Trần Quốc Bảo",
    phone: "0912345888",
    email: "quocbao.invest@gmail.com",
    message: "Quan tâm chính sách thanh toán sớm và suất ngoại giao tầng cao.",
    projectId: "22222222-2222-4222-8222-222222222222",
    project: {
      id: "22222222-2222-4222-8222-222222222222",
      name: "Grand Marina Hanoi",
      slug: "grand-marina-hanoi",
    },
    sourcePath: "/projects/grand-marina-hanoi",
    status: "CONTACTED",
    createdAt: "2026-10-22T14:20:00.000Z",
    updatedAt: "2026-10-22T16:05:00.000Z",
  },
  {
    id: "5c9e1a34-2b78-4d91-8123-4f6789abcdef",
    fullName: "Lê Hoàng Lan",
    phone: "0988777666",
    email: "hoanglan.le@luxuryhomes.vn",
    message: "Mong muốn đặt lịch tham quan thực tế căn hộ mẫu vào cuối tuần.",
    projectId: "33333333-3333-4333-8333-333333333333",
    project: {
      id: "33333333-3333-4333-8333-333333333333",
      name: "The Metropole Thanh Xuân",
      slug: "the-metropole-thanh-xuan",
    },
    sourcePath: "/projects/the-metropole-thanh-xuan",
    status: "FOLLOWING",
    createdAt: "2026-10-21T09:10:00.000Z",
    updatedAt: "2026-10-22T10:30:00.000Z",
  },
  {
    id: "3b4d5f60-1a2b-4c3d-9e8f-7a6b5c4d3e2f",
    fullName: "Phạm Đức Huy",
    phone: "0903111222",
    email: null,
    message: "Cần tư vấn danh mục đầu tư tích sản ngân sách 25 - 30 tỷ tại khu vực Tây Hồ.",
    projectId: null,
    project: null,
    interestData: {
      kind: "investment_cashflow_scenario",
      price: 28000000000,
      loanPcnt: 40,
      interest: 8.5,
      loanTerm: 20,
      rent: 95000000,
      appreciation: 6.5,
      opexPcnt: 10,
      forecastYears: 5,
      equity: 16800000000,
      totalMonthlyPayment: 97196845,
      netCashflow: -11696845,
      annualYield: 3.66,
      roe: 10.9,
      futureValue: 38362426000,
      totalProfit: 13842426000,
    },
    sourcePath: "/analysis",
    intent: "FINANCIAL_SCENARIO",
    status: "CLOSED",
    createdAt: "2026-10-18T08:00:00.000Z",
    updatedAt: "2026-10-20T17:45:00.000Z",
  },
  {
    id: "1f2e3d4c-5b6a-4789-8012-3456789abcde",
    fullName: "Vũ Thanh Tùng",
    phone: "0945666999",
    email: "tung.vu@example.com",
    message: "Khách hàng tạm hoãn kế hoạch giải ngân sang quý sau.",
    projectId: "11111111-1111-4111-8111-111111111111",
    project: {
      id: "11111111-1111-4111-8111-111111111111",
      name: "The Heritage West Lake",
      slug: "heritage-west-lake",
    },
    sourcePath: "/contact",
    status: "CANCELLED",
    createdAt: "2026-10-15T11:15:00.000Z",
    updatedAt: "2026-10-16T09:00:00.000Z",
  },
  {
    id: "6d7e8f90-1a2b-4c3d-8e9f-0a1b2c3d4e5f",
    fullName: "Nguyễn Thu Hà",
    phone: "",
    email: "thuha.research@example.com",
    message:
      "Đăng ký nhận cập nhật: Bảng giá & Quỹ căn mới, Cập nhật văn bản pháp lý. (Không gọi điện sales)",
    projectId: "11111111-1111-4111-8111-111111111111",
    project: {
      id: "11111111-1111-4111-8111-111111111111",
      name: "The Heritage West Lake",
      slug: "heritage-west-lake",
    },
    intent: "WATCHLIST",
    watchlistTopics: ["PRICE_UPDATE", "LEGAL_MILESTONE"],
    interestData: {
      kind: "project_watchlist",
      noSalesCallPreferred: true,
    },
    sourcePath: "/projects/heritage-west-lake",
    status: "NEW",
    createdAt: "2026-10-24T04:00:00.000Z",
    updatedAt: "2026-10-24T04:00:00.000Z",
  },
] as const;

export const MOCK_ADMIN_LEADS: readonly AdminLead[] = RAW_MOCK_ADMIN_LEADS.map(
  (lead) => adminLeadSchema.parse(lead),
);

