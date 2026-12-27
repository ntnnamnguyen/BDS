"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

import { ScrollRail } from "@/components/ui/layout-primitives";
import { HOME_HANOI_AREA_TABS } from "@/features/projects/areas";
import { ProjectMapLocator } from "@/features/projects/components/ProjectMapLocator";
import { matchesProjectQueryFilters } from "@/features/projects/filters";
import {
  resolveAreaFocusViewport,
  type MapViewport,
} from "@/features/projects/location";
import type { ProjectSummary } from "@/features/projects/schemas";
import { cn } from "@/lib/utils";

interface HomeMapPreviewProps {
  projects: ProjectSummary[];
}

export function HomeMapPreview({ projects }: HomeMapPreviewProps) {
  const [selectedArea, setSelectedArea] = useState<string>("");
  const [focusViewport, setFocusViewport] = useState<MapViewport | null>(null);
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const [isMapVisible, setIsMapVisible] = useState(
    () =>
      typeof window !== "undefined" &&
      typeof IntersectionObserver === "undefined",
  );

  useEffect(() => {
    if (isMapVisible) return;
    const node = mapContainerRef.current;
    if (!node || typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setIsMapVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: "320px 0px" },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [isMapVisible]);

  const filteredProjects = useMemo(() => {
    if (!selectedArea) return projects;
    return projects.filter((project) =>
      matchesProjectQueryFilters(project, { area: selectedArea }),
    );
  }, [projects, selectedArea]);

  const expandMapHref = useMemo(() => {
    const params = new URLSearchParams();
    params.set("view", "map");
    if (selectedArea) {
      params.set("area", selectedArea);
    }
    return `/projects?${params.toString()}`;
  }, [selectedArea]);

  const handleChipClick = (area: string) => {
    if (!area || area === selectedArea) {
      setSelectedArea("");
      setFocusViewport(null);
      return;
    }
    setSelectedArea(area);
    setFocusViewport(resolveAreaFocusViewport(area));
  };

  return (
    <section
      className="border-b border-tlc-border bg-tlc-canvas pb-10 pt-2 sm:pb-14 lg:pb-16"
      aria-labelledby="home-map-heading"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-4 flex flex-col gap-2 sm:mb-5 md:flex-row md:items-end md:justify-between">
          <h2
            id="home-map-heading"
            className="font-heading text-[length:var(--text-fluid-h2)] font-medium leading-[1.25] tracking-[-0.01em] text-tlc-ink"
          >
            Bản đồ giá &amp; pháp lý dự án
          </h2>

          <div className="flex items-center justify-between gap-3 md:justify-end md:gap-4">
            <Link
              href={expandMapHref}
              className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap text-sm font-medium text-tlc-pine hover:underline md:order-2"
            >
              <span>Bản đồ đầy đủ &amp; bộ lọc</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>

            <span className="metric-value font-sans text-xs font-normal text-tlc-muted md:order-1">
              {filteredProjects.length} dự án hiển thị
            </span>
          </div>
        </div>

        {/* 5 Quick Area Jump Tabs — Editorial Tabs đồng bộ /projects */}
        <ScrollRail
          wrapFrom="sm"
          fadeBgClassName="from-tlc-canvas"
          role="group"
          aria-label="Chuyển nhanh khu vực trên bản đồ"
          className="mb-3.5"
          railClassName="gap-x-4 border-b border-tlc-border pb-0"
        >
          {HOME_HANOI_AREA_TABS.map((chip) => {
            const isActive = selectedArea === chip.area;
            return (
              <button
                key={chip.label}
                type="button"
                onClick={() => handleChipClick(chip.area)}
                aria-pressed={isActive}
                className={cn(
                  "-mb-px inline-flex h-8 shrink-0 cursor-pointer items-center whitespace-nowrap border-b-[1.5px] text-xs transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tlc-pine",
                  isActive
                    ? "border-tlc-pine font-semibold text-tlc-pine"
                    : "border-transparent font-normal text-tlc-muted hover:text-tlc-ink",
                )}
              >
                {chip.label}
              </button>
            );
          })}
        </ScrollRail>

        <div ref={mapContainerRef}>
          <ProjectMapLocator
            enabled={isMapVisible}
            projects={filteredProjects}
            mode="hero"
            focusViewport={focusViewport}
            expandMapHref={expandMapHref}
            hideExpandButton
            hasActiveFilters={Boolean(selectedArea)}
            onClearAllFilters={() => {
              setSelectedArea("");
              setFocusViewport(null);
            }}
            className="h-[340px] rounded-none sm:h-[440px] lg:h-[500px]"
          />
        </div>
      </div>
    </section>
  );
}
