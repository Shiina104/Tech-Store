export const CLOUDINARY_BASE = "https://res.cloudinary.com/dzdabf1q3/";

export const getImageUrl = (raw?: string): string => {
  if (!raw) return `${CLOUDINARY_BASE}image/upload/v1778478087/product-placeholder_mumbvr.webp`;
  if (raw.startsWith("http")) return raw;
  return `${CLOUDINARY_BASE}${raw}`;
};