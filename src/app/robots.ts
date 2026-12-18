import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/api/", "/admin", "/dashboard", "/account", "/unsubscribe"] }],
    sitemap: "https://renewmere.com/sitemap.xml",
  };
}
