import type { NavItem } from "@/components/layout/LuxuryNavigation";

export const PUBLIC_NAVIGATION_ITEMS = [
  {
    id: "projects",
    name: "Dự án thực địa",
    link: "/projects",
    slug: "projects",
  },
  {
    id: "compare",
    name: "So sánh giá",
    link: "/projects/compare",
    slug: "compare",
  },
  {
    id: "analysis",
    name: "Tính dòng tiền",
    link: "/analysis",
    slug: "analysis",
  },
  {
    id: "insights",
    name: "Báo cáo thực địa",
    link: "/expert-insights",
    slug: "expert-insights",
  },
  {
    id: "methodology",
    name: "Phương pháp thẩm định",
    link: "/methodology",
    slug: "methodology",
  },
] satisfies readonly NavItem[];
