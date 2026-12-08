import {
  createSocialImage,
  socialImageAlt,
  socialImageSize,
} from "@/lib/seo/social-image";

export const alt = socialImageAlt;
export const size = socialImageSize;
export const contentType = "image/png";

export default function OpenGraphImage() {
  return createSocialImage();
}
