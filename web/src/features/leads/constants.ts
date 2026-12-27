export const PREFERRED_CALL_WINDOWS = [
  "Sáng 9–11h",
  "Chiều 14–17h",
  "Tối 19–21h",
] as const;

export const WATCHLIST_TOPICS = [
  "PRICE_UPDATE",
  "LEGAL_MILESTONE",
  "CONSTRUCTION_PROGRESS",
] as const;

export type WatchlistTopic = (typeof WATCHLIST_TOPICS)[number];

export const WATCHLIST_TOPIC_LABELS: Record<WatchlistTopic, string> = {
  PRICE_UPDATE: "Bảng giá & Quỹ căn mới",
  LEGAL_MILESTONE: "Cập nhật văn bản pháp lý",
  CONSTRUCTION_PROGRESS: "Tiến độ xây dựng định kỳ",
};
