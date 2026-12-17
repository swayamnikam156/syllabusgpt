import type { MetadataRoute } from "next";

const base = "https://syllabusgpt-drab.vercel.app";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: base, lastModified: new Date() },
    { url: `${base}/login`, lastModified: new Date() },
  ];
}
