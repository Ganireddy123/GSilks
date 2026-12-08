import { resolveAssetUrl } from "../API";

function parseImages(images) {
  if (Array.isArray(images)) return images;
  if (typeof images !== "string" || !images.trim()) return [];
  try {
    const parsed = JSON.parse(images);
    if (Array.isArray(parsed)) return parsed;
  } catch {
    return [images];
  }
  return [];
}

function imageUrl(image) {
  if (typeof image === "string") return image.trim();
  return String(image?.url || image?.image_url || "").trim();
}

export function getProductImages(product) {
  const sources = [
    product?.image_url,
    product?.image,
    ...parseImages(product?.images),
  ].map(imageUrl).filter((url) => url && !url.includes("example.com"));
  const unique = [...new Set(sources)];
  return unique.map(resolveAssetUrl);
}

export function optimizeProductImage(url, width = 720) {
  if (!url || !/^https?:\/\//i.test(url) || !url.includes("res.cloudinary.com/") || url.includes("?")) {
    return url || "";
  }
  const uploadPath = "/image/upload/";
  const uploadIndex = url.indexOf(uploadPath);
  if (uploadIndex < 0) return url;
  const pathAfterUpload = url.slice(uploadIndex + uploadPath.length);
  const firstPathSegment = pathAfterUpload.split("/")[0];
  if (/^(?:f_|q_|w_|h_|c_|g_|ar_|dpr_|e_|bo_|br_|fl_|t_)/.test(firstPathSegment)) {
    return url;
  }
  const transform = `f_auto,q_auto,w_${Math.max(1, Math.floor(width))},c_limit`;
  return `${url.slice(0, uploadIndex + uploadPath.length)}${transform}/${pathAfterUpload}`;
}
