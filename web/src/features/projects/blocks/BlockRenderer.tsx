'use client';

import type { ProjectSalesPolicyVersion } from '@/features/investment/policy-schema';
import type { FloorPlanSelectableUnit } from '@/features/projects/floor-plan';
import type { ProjectBlock } from '@/features/projects/schemas';
import { FacilitiesBlock } from './FacilitiesBlock';
import { FinancialLabBlock } from './FinancialLabBlock';
import { FloorPlanBlock } from './FloorPlanBlock';
import { GalleryBlock } from './GalleryBlock';
import { LocationBlock } from './LocationBlock';
import { PricingBlock } from './PricingBlock';
import { ProjectOverviewBlock } from './ProjectOverviewBlock';
import { SalesPolicyBlock } from './SalesPolicyBlock';
import { TimelineBlock } from './TimelineBlock';
import type { ProjectBlockLeadContext } from './types';

interface BlockRendererProps {
  blocks: readonly ProjectBlock[];
  floorPlanUnits?: readonly FloorPlanSelectableUnit[];
  selectedUnitId?: string;
  unitSelectionNonce?: number;
  onSelectUnitForFinancialLab?: (unit: FloorPlanSelectableUnit) => void;
  leadContext?: ProjectBlockLeadContext;
  salesPolicy?: ProjectSalesPolicyVersion | null;
  activePolicyVersionCode?: string | null;
}

export default function BlockRenderer({
  blocks,
  floorPlanUnits = [],
  selectedUnitId,
  unitSelectionNonce = 0,
  onSelectUnitForFinancialLab,
  leadContext,
  salesPolicy = null,
  activePolicyVersionCode = null,
}: BlockRendererProps) {
  if (!blocks || blocks.length === 0) return null;

  return (
    <div className="flex flex-col">
      {blocks.map((block, index) => {
        const key = block.id || `${block.type}-${index}`;

        switch (block.type) {
          case 'PROJECT_OVERVIEW':
            return <ProjectOverviewBlock key={key} data={block.data} />;

          case 'IMAGE_GALLERY':
            return <GalleryBlock key={key} data={block.data} />;

          case 'FACILITIES_GRID':
            return <FacilitiesBlock key={key} data={block.data} />;

          case 'LOCATION':
          case 'LOCATION_MAP':
            return <LocationBlock key={key} data={block.data} />;

          case 'FLOOR_PLAN':
            return (
              <FloorPlanBlock
                key={key}
                data={block.data}
                selectedUnitId={selectedUnitId}
                unitSelectionNonce={unitSelectionNonce}
                onSelectUnitForFinancialLab={onSelectUnitForFinancialLab}
                leadContext={leadContext}
              />
            );

          case 'PRICING_TABLE':
            return <PricingBlock key={key} data={block.data} />;

          case 'FINANCIAL_LAB':
            return (
              <FinancialLabBlock
                key={key}
                data={block.data}
                units={floorPlanUnits}
                initialUnitId={selectedUnitId}
                unitSelectionNonce={unitSelectionNonce}
                leadContext={leadContext}
                salesPolicy={salesPolicy}
                activePolicyVersionCode={activePolicyVersionCode}
              />
            );

          case 'SALES_POLICY':
            return <SalesPolicyBlock key={key} data={block.data} />;

          case 'TIMELINE_PROGRESS':
            return <TimelineBlock key={key} data={block.data} />;

          default:
            return null;
        }
      })}
    </div>
  );
}
