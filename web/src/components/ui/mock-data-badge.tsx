import { FlaskConical } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface MockDataBadgeProps {
  className?: string;
}

/** Shared visual marker for development-only fixtures. */
export function MockDataBadge({ className }: MockDataBadgeProps) {
  return (
    <Badge
      role="status"
      variant="outline"
      className={cn("border-tlc-warn-border bg-tlc-warn-bg text-tlc-warn", className)}
      title="Nội dung này được lấy từ mock data để kiểm tra giao diện"
    >
      <FlaskConical aria-hidden="true" data-icon="inline-start" />
      Dữ liệu mô phỏng
    </Badge>
  );
}
