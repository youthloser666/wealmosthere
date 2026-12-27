import { isAdminAuthenticated } from "@/lib/admin-auth";
import { AdminDashboard } from "@/components/admin/AdminDashboard";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const authed = await isAdminAuthenticated();
  return (
    <div className="mx-auto h-full w-full max-w-[480px] overflow-y-auto overflow-x-clip bg-[#070807] shadow-[0_0_80px_rgba(0,0,0,0.9)]">
      <AdminDashboard initiallyAuthenticated={authed} />
    </div>
  );
}
