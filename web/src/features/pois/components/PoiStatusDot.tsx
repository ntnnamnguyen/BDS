import {
  POI_STATUS_META,
  type PoiOperationalStatus,
} from "@/features/pois/visuals";
import { cn } from "@/lib/utils";

export interface PoiStatusDotProps {
  status: PoiOperationalStatus;
  color: string;
  size?: number;
  isDarkSurface?: boolean;
  className?: string;
  decorative?: boolean;
}

/**
 * Renders the 2-channel POI dot symbol:
 * - OPERATIONAL: solid filled circle (●)
 * - UNDER_CONSTRUCTION: bullseye double-ring (◎)
 * - PLANNED: hollow ring with tinted center (○)
 */
export function PoiStatusDot({
  status,
  color,
  size = 12,
  isDarkSurface = false,
  className,
  decorative = true,
}: PoiStatusDotProps) {
  const meta = POI_STATUS_META[status];
  const innerCutColor = isDarkSurface ? "#171A19" : "#FFFFFF";

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 14 14"
      fill="none"
      aria-hidden={decorative ? "true" : undefined}
      role={decorative ? undefined : "img"}
      aria-label={decorative ? undefined : meta.label}
      className={cn("shrink-0", className)}
    >
      {status === "OPERATIONAL" && (
        <circle
          cx="7"
          cy="7"
          r="5"
          fill={color}
          stroke={innerCutColor}
          strokeWidth="1.25"
        />
      )}
      {status === "UNDER_CONSTRUCTION" && (
        <>
          <circle
            cx="7"
            cy="7"
            r="5.6"
            fill={innerCutColor}
            stroke={color}
            strokeWidth="1.5"
          />
          <circle cx="7" cy="7" r="2.7" fill={color} />
        </>
      )}
      {status === "PLANNED" && (
        <circle
          cx="7"
          cy="7"
          r="4.8"
          fill={color}
          fillOpacity="0.14"
          stroke={color}
          strokeWidth="2"
        />
      )}
    </svg>
  );
}
