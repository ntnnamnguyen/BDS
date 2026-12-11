import type { SalesStatus } from "@/features/projects/schemas";
import type { LeadMockUiConfig } from "@/lib/mocks/leads";

export interface ProjectBlockLeadContext {
  projectId?: string;
  projectName?: string;
  sourcePath?: string;
  preview?: boolean;
  leadMockConfig?: LeadMockUiConfig;
  salesStatus?: SalesStatus | null;
}
