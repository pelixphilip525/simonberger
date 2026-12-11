import { redirect } from "next/navigation";

export default function LegacyOptionsRedirect() {
  redirect("/admin/pricing?tab=options");
}
