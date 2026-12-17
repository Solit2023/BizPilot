import type { MetadataRoute } from "next";
import fs from "fs";
import path from "path";

function siteUrl(): string {
  return (process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000").replace(/\/$/, "");
}

const STATIC_ROUTES = [
  "",
  "/features",
  "/pricing",
  "/demo",
  "/solutions/retail",
  "/solutions/wholesale",
  "/solutions/fashion",
  "/solutions/electronics",
  "/solutions/online-businesses",
  "/integrations",
  "/security",
  "/help",
  "/compare",
  "/calculator",
  "/stories",
  "/blog",
  "/about",
  "/contact",
  "/privacy",
  "/terms",
];

function contentSlugs(dir: string): string[] {
  const full = path.join(process.cwd(), dir);
  if (!fs.existsSync(full)) return [];
  return fs
    .readdirSync(full)
    .filter((f) => f.endsWith(".mdx"))
    .map((f) => f.replace(/\.mdx$/, ""));
}

export default function sitemap(): MetadataRoute.Sitemap {
  const base = siteUrl();
  const now = new Date();
  const entries: MetadataRoute.Sitemap = STATIC_ROUTES.map((route) => ({
    url: `${base}${route}`,
    lastModified: now,
    changeFrequency: route === "" ? "weekly" : "monthly",
    priority: route === "" ? 1 : route === "/pricing" || route === "/demo" ? 0.9 : 0.7,
  }));

  for (const slug of contentSlugs("content/blog")) {
    entries.push({ url: `${base}/blog/${slug}`, lastModified: now, changeFrequency: "monthly", priority: 0.6 });
  }
  for (const slug of contentSlugs("content/help")) {
    entries.push({ url: `${base}/help/${slug}`, lastModified: now, changeFrequency: "monthly", priority: 0.6 });
  }
  return entries;
}
