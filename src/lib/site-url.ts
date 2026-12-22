/** Public address of the site, used for share previews, the sitemap and robots.txt. */
export function siteUrl() {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (explicit) return explicit.replace(/\/+$/, "");
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  if (vercel) return `https://${vercel}`;
  return "https://eleni-tadese.vercel.app";
}

/**
 * A 1200x630 JPEG of a project picture for link previews. Cloudinary pictures
 * are cut to that shape from the top; anything else is used as it is.
 */
export function shareImage(src: string) {
  if (!src.includes("res.cloudinary.com") || !src.includes("/upload/")) return src;
  const cut = "c_fill,g_north,w_1200,h_630/f_jpg,q_auto/";
  const withoutFormat = src.replace("/f_webp,q_auto/", "/");
  if (/\/v\d+\//.test(withoutFormat)) return withoutFormat.replace(/\/(v\d+\/)/, `/${cut}$1`);
  return withoutFormat.replace("/upload/", `/upload/${cut}`);
}
