import React from "react";
import {
  BadgePercent,
  Building2,
  Calculator,
  Clock,
  FileText,
  Image as ImageIcon,
  LayoutGrid,
  ListOrdered,
  MapPin,
  Settings2,
  Type,
} from "lucide-react";

const BLOCK_ICONS: Record<string, React.ReactNode> = {
  HERO: <ImageIcon size={18} aria-hidden="true" />,
  PROJECT_OVERVIEW: <Building2 size={18} aria-hidden="true" />,
  LOCATION: <MapPin size={18} aria-hidden="true" />,
  LOCATION_MAP: <MapPin size={18} aria-hidden="true" />,
  FACILITIES_GRID: <LayoutGrid size={18} aria-hidden="true" />,
  IMAGE_GALLERY: <ImageIcon size={18} aria-hidden="true" />,
  RICH_TEXT: <Type size={18} aria-hidden="true" />,
  PRICING_TABLE: <ListOrdered size={18} aria-hidden="true" />,
  FLOOR_PLAN: <FileText size={18} aria-hidden="true" />,
  TIMELINE_PROGRESS: <Clock size={18} aria-hidden="true" />,
  FINANCIAL_LAB: <Calculator size={18} aria-hidden="true" />,
  SALES_POLICY: <BadgePercent size={18} aria-hidden="true" />,
};

export function getBlockIcon(blockType: string): React.ReactNode {
  return BLOCK_ICONS[blockType] ?? <Settings2 size={18} aria-hidden="true" />;
}
