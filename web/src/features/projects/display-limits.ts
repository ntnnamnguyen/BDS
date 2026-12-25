import { HANOI_AREA_NAMES } from "@/features/projects/areas";
import { MAX_COMPARE_PROJECTS } from "@/features/projects/compare";
import {
  MAX_PROJECT_TAGS,
  PRESET_PROJECT_LIFESTYLE_TAGS,
} from "@/features/projects/tags";

/** Single source of truth for tag visibility caps across public surfaces and query validation. */
export const TAG_DISPLAY_LIMITS = {
  maxPerProject: MAX_PROJECT_TAGS,
  projectCard: 2,
  compareRowMobile: 4,
  compareRowDesktop: MAX_PROJECT_TAGS,
  detailHeader: MAX_PROJECT_TAGS,
  explorerQuickChips: 8,
  queryMaxTags: PRESET_PROJECT_LIFESTYLE_TAGS.length,
  queryMaxAreas: HANOI_AREA_NAMES.length,
} as const;

/** Single source of truth for project card counts, page sizes, and selector dropdown limits. */
export const CATALOG_DISPLAY_LIMITS = {
  homeShowcaseFetch: 24,
  homeHeroSlides: 4,
  homeRecentIndex: 3,
  projectsListPageSize: 12,
  projectsMapPageSize: 50,
  compareMaxProjects: MAX_COMPARE_PROJECTS,
  compareSuggestedPairs: 3,
  compareEmptyQuickAdd: 5,
  selectorDropdownMax: 100,
} as const;
