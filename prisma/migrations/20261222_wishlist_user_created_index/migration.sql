-- Prepared for review. Do not apply to production without explicit approval.
-- Supports ordered per-user wishlist reads: WHERE userId = ? ORDER BY createdAt.
CREATE INDEX IF NOT EXISTS "WishlistItem_userId_createdAt_idx" ON "WishlistItem"("userId", "createdAt");
