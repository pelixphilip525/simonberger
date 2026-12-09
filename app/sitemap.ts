import type { MetadataRoute } from "next";
import { prisma } from "@/lib/db";
import { getArchive } from "@/lib/archive";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  const products = await prisma.product.findMany({ where: { published: true }, select: { slug: true, updatedAt: true } });
  const collections = await prisma.collection.findMany({ where: { published: true }, select: { slug: true } });
  const staticRoutes = ["", "/works", "/collections", "/commissions", "/process", "/about", "/contact", "/exhibitions", "/faq", "/shipping", "/returns", "/privacy", "/terms", "/payment-policy"];
  return [
    ...staticRoutes.map((path) => ({ url: `${base}${path || "/"}` })),
    ...products.map((product) => ({ url: `${base}/works/${product.slug}`, lastModified: product.updatedAt })),
    ...collections.map((collection) => ({ url: `${base}/collections/${collection.slug}` })),
    ...getArchive().map((entry) => ({ url: `${base}${entry.kind === "exhibition" ? "/exhibitions" : "/projects"}/${entry.slug}` })),
  ];
}
