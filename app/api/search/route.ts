import { NextResponse } from "next/server";
import { searchProducts } from "@/lib/catalog";
import { getArchive } from "@/lib/archive";

export async function GET(request: Request) {
  const q = new URL(request.url).searchParams.get("q") || "";
  const products = await searchProducts(q, 8);
  const needle = q.trim().toLowerCase();
  const archive = needle.length < 2
    ? []
    : getArchive()
        .filter((entry) => `${entry.title} ${entry.credit || ""}`.toLowerCase().includes(needle))
        .slice(0, 6)
        .map((entry) => ({
          title: entry.title,
          href: entry.kind === "exhibition" ? `/exhibitions/${entry.slug}` : `/projects/${entry.slug}`,
        }));
  return NextResponse.json({ products, archive });
}
