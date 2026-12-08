import Image from "next/image"
import Link from "next/link"

import { getProjectImageSource } from "@/features/projects/image";
import { getSalesStatusLabel, type SalesStatus } from "@/features/projects/schemas";

interface ProjectProps {
  title: string
  location: string
  price: string
  image: string
  slug: string
  salesStatus?: SalesStatus | null
}

const STATUS_STYLES: Record<string, string> = {
  OPEN_FOR_SALE: "bg-luxury-bronze text-white",
  COMING_SOON:   "bg-luxury-ink text-white",
  HANDED_OVER:   "bg-luxury-stone/60 text-white",
};

export function ProjectCard({ title, location, price, image, slug, salesStatus }: ProjectProps) {
  const statusLabel = getSalesStatusLabel(salesStatus ?? null);
  const statusStyle = salesStatus ? STATUS_STYLES[salesStatus] ?? "bg-luxury-stone/60 text-white" : null;

  return (
    <Link
      href={`/projects/${slug}`}
      className="block group cursor-pointer"
      aria-label={`Xem chi tiết: ${title}`}
    >
      <div className="relative aspect-[4/5] overflow-hidden bg-luxury-taupe">
        <Image
          src={getProjectImageSource(image)}
          alt={title}
          fill
          sizes="(min-width: 1024px) 33vw, (min-width: 768px) 50vw, 100vw"
          className="object-cover transition-transform duration-1000 group-hover:scale-110 grayscale-[20%] group-hover:grayscale-0"
        />
        <div className="absolute inset-0 bg-black/10 group-hover:bg-transparent transition-colors duration-500" />

        {/* Status badge góc trên trái */}
        {statusStyle && (
          <span className={`absolute top-4 left-4 px-3 py-1 font-sans text-[9px] uppercase tracking-widest ${statusStyle}`}>
            {statusLabel}
          </span>
        )}
      </div>

      <div className="mt-6 space-y-2">
        <p className="font-sans text-[10px] uppercase tracking-widest text-luxury-stone">
          {location}
        </p>
        <h3 className="font-serif text-2xl text-luxury-ink group-hover:text-luxury-bronze transition-colors">
          {title}
        </h3>
        <p className="font-sans text-xs italic text-luxury-stone">
          {price}
        </p>
      </div>
    </Link>
  )
}
