"use client";

import { useEffect } from "react";

import { trackAnalyticsEventOnce } from "@/lib/analytics/events";

interface ProjectViewObserverProps {
  projectId: string;
  projectSlug: string;
}

export function ProjectViewObserver({
  projectId,
  projectSlug,
}: ProjectViewObserverProps) {
  useEffect(() => {
    trackAnalyticsEventOnce(`project:${projectId}`, "view_project", {
      project_id: projectId,
      project_slug: projectSlug,
    });
  }, [projectId, projectSlug]);

  return null;
}
