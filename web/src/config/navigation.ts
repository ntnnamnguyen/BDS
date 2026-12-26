import type { NavItem } from "@/components/layout/LuxuryNavigation";

export const PUBLIC_NAVIGATION_ITEMS = [
  {
    id: "projects",
    name: "Danh mục dự án",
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
    name: "Phân tích & Thị trường",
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
