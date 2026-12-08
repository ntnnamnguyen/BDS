import { ContactPageClient } from "@/features/leads/components/ContactPageClient";
import {
  getMockLeadResult,
  isApiMockFallbackEnabled,
} from "@/lib/env.server";
import type { LeadMockUiConfig } from "@/lib/mocks/leads";
import { createPageMetadata } from "@/lib/seo/metadata";

export const metadata = createPageMetadata({
  title: "Liên hệ trao đổi nhu cầu đầu tư",
  description:
    "Gửi nhu cầu về dự án, dòng tiền hoặc pháp lý để Hanoi Estate xác định phạm vi phân tích bất động sản phù hợp tại Hà Nội.",
  path: "/contact",
});

export default function ContactPage() {
  const mockConfig: LeadMockUiConfig = {
    enabled: isApiMockFallbackEnabled(),
    defaultOutcome: getMockLeadResult(),
  };

  return <ContactPageClient mockConfig={mockConfig} />;
}
