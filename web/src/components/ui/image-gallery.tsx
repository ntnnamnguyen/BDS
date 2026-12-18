import { SafeImage } from "@/components/ui/safe-image";
import { cn } from "@/lib/utils";

interface ImageGalleryProps {
  images: { src: string; alt: string; caption?: string }[];
  columns?: 2 | 3;
}

export const ImageGallery = ({ images, columns = 2 }: ImageGalleryProps) => {
  return (
    <div
      className={cn(
        "my-10 grid gap-4",
        columns === 2 ? "grid-cols-1 md:grid-cols-2" : "grid-cols-1 md:grid-cols-3",
      )}
    >
      {images.map((img, index) => (
        <SafeImage
          key={`${img.src}-${index}`}
          src={img.src}
          alt={img.alt}
          caption={img.caption}
          className="my-0"
        />
      ))}
    </div>
  );
};
