import { useMemo } from "react";
import { LayoutDashboard } from "lucide-react";

import { useAuth } from "@/auth/AuthContext";
import { can } from "@/auth/can";
import AdminDashboardView from "@/components/admin/dashboard/AdminDashboardView";
import ComplianceDashboardView from "@/components/admin/dashboard/ComplianceDashboardView";
import EmployeeDashboardView from "@/components/admin/dashboard/EmployeeDashboardView";
import { Card, CardContent } from "@/components/ui/card";

const Dashboard = () => {
  const { user } = useAuth();

  const greeting = useMemo(() => {
    const hour = new Date().getHours();
    if (hour < 12) return "Good Morning";
    if (hour < 17) return "Good Afternoon";
    return "Good Evening";
  }, []);

  const hasAdminOrWebsite =
    can(user, "admin.access") || can(user, "website.access");

  const isComplianceOfficer =
    can(user, "tradeApproval.restrictedScripts.read") ||
    can(user, "tradeApproval.requests.readAll");

  const hasTradeApproval =
    can(user, "tradeApproval.access") ||
    can(user, "tradeApproval.requests.read") ||
    can(user, "tradeApproval.requests.create");

  if (hasAdminOrWebsite) {
    return <AdminDashboardView greeting={greeting} />;
  }

  if (isComplianceOfficer) {
    return <ComplianceDashboardView greeting={greeting} />;
  }

  if (hasTradeApproval) {
    return <EmployeeDashboardView greeting={greeting} />;
  }

  return (
    <div className="p-6 lg:p-8 bg-slate-50/50 dark:bg-zinc-950/30 min-h-screen">
      <Card className="rounded-2xl border border-slate-200/70 dark:border-zinc-800 shadow-xs">
        <CardContent className="p-8 space-y-2">
          <div className="flex items-center gap-2 text-[#00338D] dark:text-[#4d7cc7]">
            <LayoutDashboard className="w-4 h-4" />
            <span className="text-xs font-bold uppercase tracking-widest">
              Workspace
            </span>
          </div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-slate-100">
            {greeting}, {user?.name?.split(" ")[0] || "User"}!
          </h1>
          <p className="text-sm text-muted-foreground">
            No modules are assigned to your role yet. Please contact your administrator.
          </p>
        </CardContent>
      </Card>
    </div>
  );
};

export default Dashboard;
