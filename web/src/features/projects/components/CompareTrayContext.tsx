"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { toast } from "sonner";

import { MAX_COMPARE_PROJECTS } from "@/features/projects/compare";

export interface CompareProjectRef {
  id: string;
  slug: string;
  name: string;
  location: string;
  priceRange: string;
  thumbnailUrl: string;
}

interface CompareTrayContextValue {
  items: readonly CompareProjectRef[];
  isSelected: (slug: string) => boolean;
  toggleItem: (item: CompareProjectRef) => void;
  removeItem: (slug: string) => void;
  replaceAll: (next: readonly CompareProjectRef[]) => void;
  clearAll: () => void;
  canAddMore: boolean;
}

const STORAGE_KEY = "ho-so-chung-cu:compare-tray:v1";
const EMPTY_ITEMS: readonly CompareProjectRef[] = [];

const listeners = new Set<() => void>();
let cachedRaw: string | null = null;
let cachedItems: readonly CompareProjectRef[] = EMPTY_ITEMS;

function readStorageSnapshot(): readonly CompareProjectRef[] {
  if (typeof window === "undefined") return EMPTY_ITEMS;
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (raw === cachedRaw) return cachedItems;
    cachedRaw = raw;
    if (!raw) {
      cachedItems = EMPTY_ITEMS;
      return cachedItems;
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      cachedItems = EMPTY_ITEMS;
      return cachedItems;
    }
    cachedItems = parsed
      .filter(
        (entry): entry is CompareProjectRef =>
          Boolean(entry) &&
          typeof entry === "object" &&
          typeof entry.slug === "string" &&
          typeof entry.name === "string",
      )
      .slice(0, MAX_COMPARE_PROJECTS);
    return cachedItems;
  } catch {
    cachedItems = EMPTY_ITEMS;
    return cachedItems;
  }
}

function writeStorageSnapshot(next: readonly CompareProjectRef[]) {
  if (typeof window === "undefined") return;
  try {
    const serialized = JSON.stringify(next);
    cachedRaw = serialized;
    cachedItems = next;
    window.sessionStorage.setItem(STORAGE_KEY, serialized);
  } catch {
    cachedItems = next;
  }
  for (const listener of listeners) {
    listener();
  }
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  if (typeof window !== "undefined") {
    const handleStorage = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY) listener();
    };
    window.addEventListener("storage", handleStorage);
    return () => {
      listeners.delete(listener);
      window.removeEventListener("storage", handleStorage);
    };
  }
  return () => {
    listeners.delete(listener);
  };
}

function getServerSnapshot(): readonly CompareProjectRef[] {
  return EMPTY_ITEMS;
}

const CompareTrayContext = createContext<CompareTrayContextValue | null>(null);

export function CompareTrayProvider({ children }: { children: ReactNode }) {
  const items = useSyncExternalStore(
    subscribe,
    readStorageSnapshot,
    getServerSnapshot,
  );

  const isSelected = useCallback(
    (slug: string) => items.some((item) => item.slug === slug),
    [items],
  );

  const toggleItem = useCallback((candidate: CompareProjectRef) => {
    const current = readStorageSnapshot();
    const exists = current.some((item) => item.slug === candidate.slug);
    if (exists) {
      writeStorageSnapshot(
        current.filter((item) => item.slug !== candidate.slug),
      );
      return;
    }
    if (current.length >= MAX_COMPARE_PROJECTS) {
      toast.info(
        `Chỉ có thể chọn tối đa ${MAX_COMPARE_PROJECTS} dự án để đối chiếu cùng lúc.`,
      );
      return;
    }
    writeStorageSnapshot([...current, candidate]);
  }, []);

  const removeItem = useCallback((slug: string) => {
    const current = readStorageSnapshot();
    writeStorageSnapshot(current.filter((item) => item.slug !== slug));
  }, []);

  const replaceAll = useCallback((next: readonly CompareProjectRef[]) => {
    const seen = new Set<string>();
    const deduped: CompareProjectRef[] = [];
    for (const candidate of next) {
      if (!candidate.slug || seen.has(candidate.slug)) continue;
      seen.add(candidate.slug);
      deduped.push(candidate);
      if (deduped.length >= MAX_COMPARE_PROJECTS) break;
    }

    const current = readStorageSnapshot();
    const currentSlugs = current.map((item) => item.slug).join(",");
    const nextSlugs = deduped.map((item) => item.slug).join(",");
    if (currentSlugs === nextSlugs) return;

    writeStorageSnapshot(deduped);
  }, []);

  const clearAll = useCallback(() => {
    writeStorageSnapshot([]);
  }, []);

  const value = useMemo<CompareTrayContextValue>(
    () => ({
      items,
      isSelected,
      toggleItem,
      removeItem,
      replaceAll,
      clearAll,
      canAddMore: items.length < MAX_COMPARE_PROJECTS,
    }),
    [items, isSelected, toggleItem, removeItem, replaceAll, clearAll],
  );

  return (
    <CompareTrayContext.Provider value={value}>
      {children}
    </CompareTrayContext.Provider>
  );
}

export function useOptionalCompareTray(): CompareTrayContextValue | null {
  return useContext(CompareTrayContext);
}

/** Normalizes partial project data into a valid `CompareProjectRef` tray entry. */
export function toCompareProjectRef(input: {
  id: string;
  slug: string;
  name: string;
  location?: string | null;
  priceRange?: string | null;
  thumbnailUrl?: string | null;
}): CompareProjectRef {
  return {
    id: input.id,
    slug: input.slug,
    name: input.name,
    location: input.location?.trim() || "Hà Nội",
    priceRange: input.priceRange?.trim() || "Đang cập nhật",
    thumbnailUrl: input.thumbnailUrl?.trim() || "/images/project-fallback.svg",
  };
}
