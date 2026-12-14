import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function parseData<T = unknown>(input: unknown): T[] {
  if (Array.isArray(input)) return input as T[];
  if (typeof input !== "string") return [];

  try {
    const decoded = input
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .trim();

    const parsed: unknown = JSON.parse(decoded);
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch (error) {
    if (process.env.NODE_ENV === "development") {
      console.error("[parseData] Invalid JSON payload:", error);
    }
    return [];
  }
}
