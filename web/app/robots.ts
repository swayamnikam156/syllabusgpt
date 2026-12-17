import type { MetadataRoute } from "next";

const base = "https://syllabusgpt-drab.vercel.app";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/ask", "/quiz", "/flashcards", "/summary", "/assignment", "/files", "/history", "/progress"],
    },
    sitemap: `${base}/sitemap.xml`,
  };
}
