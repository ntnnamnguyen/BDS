import { mediaItemSchema, type MediaItem } from "@/features/media/schemas";

const RAW_MOCK_MEDIA_ITEMS = [
  {
    id: "a1111111-1111-4111-8111-111111111111",
    publicId: "ho-so-chung-cu/projects/heritage-west-lake-hero",
    url: "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?q=80&w=1600&auto=format&fit=crop",
    fileName: "heritage-west-lake-hero.jpg",
    folder: "ho-so-chung-cu/projects",
    size: 1_450_200,
    createdAt: "2026-10-22T09:15:00.000Z",
  },
  {
    id: "a2222222-2222-4222-8222-222222222222",
    publicId: "ho-so-chung-cu/projects/sky-villa-living-room",
    url: "https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?q=80&w=1600&auto=format&fit=crop",
    fileName: "sky-villa-living-room.jpg",
    folder: "ho-so-chung-cu/projects",
    size: 980_400,
    createdAt: "2026-10-21T15:30:00.000Z",
  },
  {
    id: "a3333333-3333-4333-8333-333333333333",
    publicId: "ho-so-chung-cu/facilities/infinity-pool-panorama",
    url: "https://images.unsplash.com/photo-1576013551627-0cc20b96c2a7?q=80&w=1600&auto=format&fit=crop",
    fileName: "infinity-pool-panorama.jpg",
    folder: "ho-so-chung-cu/facilities",
    size: 1_120_800,
    createdAt: "2026-10-20T11:20:00.000Z",
  },
  {
    id: "a4444444-4444-4444-8444-444444444444",
    publicId: "ho-so-chung-cu/floor-plans/deluxe-2br-layout",
    url: "https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?q=80&w=1600&auto=format&fit=crop",
    fileName: "deluxe-2br-layout.png",
    folder: "ho-so-chung-cu/floor-plans",
    size: 840_500,
    createdAt: "2026-10-19T08:45:00.000Z",
  },
] as const;

export const MOCK_MEDIA_ITEMS: readonly MediaItem[] = RAW_MOCK_MEDIA_ITEMS.map(
  (item) => mediaItemSchema.parse(item),
);

