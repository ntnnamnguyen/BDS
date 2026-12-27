'use client';

import dynamic from 'next/dynamic';

import type { ProjectSalesPolicyVersion } from '@/features/investment/policy-schema';
import type { FloorPlanSelectableUnit } from '@/features/projects/floor-plan';
import type { ProjectBlock } from '@/features/projects/schemas';
import { ProjectOverviewBlock } from './ProjectOverviewBlock';
import type { ProjectBlockLeadContext } from './types';

const FacilitiesBlock = dynamic(() =>
  import('./FacilitiesBlock').then((mod) => mod.FacilitiesBlock),
);
const FinancialLabBlock = dynamic(() =>
  import('./FinancialLabBlock').then((mod) => mod.FinancialLabBlock),
);
const FloorPlanBlock = dynamic(() =>
  import('./FloorPlanBlock').then((mod) => mod.FloorPlanBlock),
);
const GalleryBlock = dynamic(() =>
  import('./GalleryBlock').then((mod) => mod.GalleryBlock),
);
const LocationBlock = dynamic(() =>
  import('./LocationBlock').then((mod) => mod.LocationBlock),
);
const PricingBlock = dynamic(() =>
  import('./PricingBlock').then((mod) => mod.PricingBlock),
);
const SalesPolicyBlock = dynamic(() =>
  import('./SalesPolicyBlock').then((mod) => mod.SalesPolicyBlock),
);
const TimelineBlock = dynamic(() =>
  import('./TimelineBlock').then((mod) => mod.TimelineBlock),
);

interface BlockRendererProps {
  blocks: readonly ProjectBlock[];
  isTabActive?: boolean;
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
  isTabActive = true,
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
            return (
              <LocationBlock
                key={key}
                data={block.data}
                isActive={isTabActive}
              />
            );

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
