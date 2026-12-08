"use client";

import { useEffect } from "react";

import { trackAnalyticsEventOnce } from "@/lib/analytics/events";

interface ProjectViewTrackerProps {
  projectId: string;
  projectSlug: string;
}

export function ProjectViewTracker({
  projectId,
  projectSlug,
}: ProjectViewTrackerProps) {
  useEffect(() => {
    trackAnalyticsEventOnce(`project:${projectId}`, "view_project", {
      project_id: projectId,
      project_slug: projectSlug,
    });
  }, [projectId, projectSlug]);

  return null;
}
