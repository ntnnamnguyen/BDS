"use client";

import React, { createContext, useContext } from "react";

import type { MediaEntityType } from "@/features/media/schemas";

export interface MediaScopeValue {
  entityType: MediaEntityType;
  entityId: string;
  label?: string;
}

const MediaScopeContext = createContext<MediaScopeValue | null>(null);

/**
 * Provides the active Project/Article/Area media scope to nested MediaPickerInput components.
 */
export function MediaScopeProvider({
  value,
  children,
}: {
  value: MediaScopeValue | null;
  children: React.ReactNode;
}) {
  return (
    <MediaScopeContext.Provider value={value}>
      {children}
    </MediaScopeContext.Provider>
  );
}

export function useMediaScope(): MediaScopeValue | null {
  return useContext(MediaScopeContext);
}
