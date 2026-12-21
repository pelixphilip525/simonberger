-- Prepared for review. Do not apply to production until explicitly approved.
-- Query plans on 22 Dec 2026 showed catalogue SELECTs already completing in 0.04–5.6 ms
-- via Product_slug_key, Product_published_featured_idx, and Product_categoryId_idx.
-- This index matches the Prisma schema declaration and may help availability-filtered sorts
-- if the catalogue grows; it is not the current latency bottleneck.

CREATE INDEX IF NOT EXISTS "Product_published_availability_sortOrder_idx"
ON "Product" ("published", "availability", "sortOrder");
