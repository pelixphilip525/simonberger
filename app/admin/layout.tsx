import { AdminTheme, ADMIN_THEME_BOOT } from "@/components/admin/admin-theme";
import "../admin-theme.css";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: ADMIN_THEME_BOOT }} />
      <AdminTheme>{children}</AdminTheme>
    </>
  );
}
