import type { MetadataRoute } from "next";
import { getBusinessConfig } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const config = await getBusinessConfig();
  const baseUrl = config.siteUrl.replace(/\/$/, "");
  const now = new Date();

  const routes = [
    { path: "/", priority: 1.0, changeFrequency: "weekly" as const },
    { path: "/book", priority: 0.95, changeFrequency: "weekly" as const },
    { path: "/mot-testing", priority: 0.9, changeFrequency: "monthly" as const },
    { path: "/servicing", priority: 0.9, changeFrequency: "weekly" as const },
    { path: "/repairs", priority: 0.9, changeFrequency: "weekly" as const },
    { path: "/why-choose-us", priority: 0.75, changeFrequency: "monthly" as const },
    { path: "/about", priority: 0.75, changeFrequency: "monthly" as const },
    { path: "/faq", priority: 0.8, changeFrequency: "weekly" as const },
    { path: "/contact", priority: 0.85, changeFrequency: "monthly" as const },
    { path: "/privacy-policy", priority: 0.3, changeFrequency: "yearly" as const },
    { path: "/cookie-policy", priority: 0.3, changeFrequency: "yearly" as const },
    { path: "/terms-and-conditions", priority: 0.3, changeFrequency: "yearly" as const },
    { path: "/booking-policy", priority: 0.3, changeFrequency: "yearly" as const },
    { path: "/accessibility", priority: 0.3, changeFrequency: "yearly" as const },
  ];

  return routes.map((r) => ({
    url: `${baseUrl}${r.path}`,
    lastModified: now,
    changeFrequency: r.changeFrequency,
    priority: r.priority,
  }));
}
