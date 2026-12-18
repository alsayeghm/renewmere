import type { MetadataRoute } from "next";
import { SECTOR_PAGES } from "@/lib/sectorPages";

const BASE = "https://renewmere.com";

export default function sitemap(): MetadataRoute.Sitemap {
  const paths = [
    "", "/pre-check", "/check", "/simpler-recycling", "/pricing", "/how-it-works", "/regulations", "/coming-soon",
    "/methodology", "/sample-report", "/faq", "/about", "/contact", "/privacy", "/terms",
    ...SECTOR_PAGES.map((s) => `/simpler-recycling/${s.slug}`),
  ];
  return paths.map((p) => ({ url: `${BASE}${p}`, lastModified: new Date("2026-12-18") }));
}
