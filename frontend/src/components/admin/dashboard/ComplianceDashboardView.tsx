import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  Clock,
  LayoutDashboard,
  Loader2,
  ShieldAlert,
  ShieldCheck,
  XCircle,
} from "lucide-react";

import { fetchTradeApprovalSummary } from "@/http/api";
import { useAuth } from "@/auth/AuthContext";
import { can } from "@/auth/can";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export default function ComplianceDashboardView({ greeting }: { greeting: string }) {
  const { user } = useAuth();
  const canReadRestricted = can(user, "tradeApproval.restrictedScripts.read");
  const canReadRequests = can(user, "tradeApproval.requests.read");

  const { data, isLoading } = useQuery({
    queryKey: ["tradeApprovalSummary"],
    queryFn: fetchTradeApprovalSummary,
    staleTime: 0,
    refetchOnMount: "always",
  });

  const stats = data?.stats;
  const recentRequests = data?.recentRequests || [];

  const statCards = [
    ...(canReadRestricted
      ? [
          {
            title: "Active Restricted Scripts",
            value: stats?.activeRestrictedScripts ?? 0,
            subtitle: `${stats?.totalRestrictedScripts ?? 0} total in master list`,
            icon: ShieldAlert,
            color: "text-amber-600 dark:text-amber-400",
            bg: "bg-amber-50 dark:bg-amber-950/30",
            link: "/dashboard/trade-approval/restricted-scripts",
          },
        ]
      : []),
    {
      title: "Total Employee Requests",
      value: stats?.totalRequests ?? 0,
      subtitle: "All submitted clearance checks",
      icon: ClipboardList,
      color: "text-[#00338D] dark:text-[#4d7cc7]",
      bg: "bg-[#00338D]/10 dark:bg-[#00338D]/20",
      link: "/dashboard/trade-approval/requests",
    },
    {
      title: "Approved Requests",
      value: stats?.approvedRequests ?? 0,
      subtitle: "Absent from restricted list",
      icon: CheckCircle2,
      color: "text-emerald-600 dark:text-emerald-400",
      bg: "bg-emerald-50 dark:bg-emerald-950/30",
      link: "/dashboard/trade-approval/requests",
    },
    {
      title: "Rejected Requests",
      value: stats?.rejectedRequests ?? 0,
      subtitle: "Matched restricted list",
      icon: XCircle,
      color: "text-rose-600 dark:text-rose-400",
      bg: "bg-rose-50 dark:bg-rose-950/30",
      link: "/dashboard/trade-approval/requests",
    },
  ];

  return (
    <div className="p-6 lg:p-8 space-y-8 bg-slate-50/50 dark:bg-zinc-950/30 min-h-screen">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 mb-1">
            <LayoutDashboard className="w-4 h-4 text-[#00338D] dark:text-[#4d7cc7]" />
            <span className="text-xs font-bold text-[#00338D] dark:text-[#4d7cc7] uppercase tracking-widest">
              Compliance Dashboard
            </span>
          </div>
          <h1 className="text-2xl font-black tracking-tight text-slate-900 dark:text-slate-100">
            {greeting},{" "}
            <span className="text-[#00338D] dark:text-[#4d7cc7]">
              {user?.name?.split(" ")[0] || "Compliance"}!
            </span>
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Monitor employee stock buy clearance requests and manage the restricted script master list.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {canReadRestricted && (
            <Button
              asChild
              variant="outline"
              className="rounded-xl text-xs font-bold whitespace-nowrap"
            >
              <Link to="/dashboard/trade-approval/restricted-scripts">
                <ShieldAlert className="h-3.5 w-3.5 mr-1.5" />
                Restricted Scripts
              </Link>
            </Button>
          )}
          {canReadRequests && (
            <Button
              asChild
              className="rounded-xl bg-[#00338D] hover:bg-[#00338D]/90 text-white text-xs font-bold gap-1.5 whitespace-nowrap"
            >
              <Link to="/dashboard/trade-approval/requests">
                Audit All Requests
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          )}
        </div>
      </div>

      {/* Stat Cards */}
      {isLoading ? (
        <div className="flex h-40 items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-[#00338D] dark:text-[#4d7cc7]" />
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
            {statCards.map((card) => {
              const Icon = card.icon;
              return (
                <Link key={card.title} to={card.link} className="block group">
                  <Card className="rounded-2xl border border-slate-200/70 dark:border-zinc-800 hover:shadow-md transition-all h-full">
                    <CardContent className="p-6 flex items-start justify-between gap-4">
                      <div className="space-y-1">
                        <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                          {card.title}
                        </p>
                        <p className="text-3xl font-black text-slate-900 dark:text-slate-100 tabular-nums">
                          {card.value}
                        </p>
                        <p className="text-xs text-muted-foreground">{card.subtitle}</p>
                      </div>
                      <div className={`p-3 rounded-xl ${card.bg} ${card.color}`}>
                        <Icon className="h-5 w-5" />
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              );
            })}
          </div>

          {/* Recent Firm-Wide Requests */}
          <Card className="rounded-2xl border border-slate-200/70 dark:border-zinc-800 shadow-xs">
            <CardHeader className="flex flex-row items-center justify-between pb-3">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-[#00338D] dark:text-[#4d7cc7]" />
                <CardTitle className="text-base font-black">
                  Recent Employee Trade Requests
                </CardTitle>
              </div>
              {canReadRequests && (
                <Link
                  to="/dashboard/trade-approval/requests"
                  className="text-xs font-bold text-[#00338D] dark:text-[#4d7cc7] hover:underline"
                >
                  View all
                </Link>
              )}
            </CardHeader>
            <CardContent>
              {recentRequests.length === 0 ? (
                <p className="text-sm text-muted-foreground py-6 text-center">
                  No trade approval requests submitted yet.
                </p>
              ) : (
                <div className="divide-y divide-border">
                  {recentRequests.map((reqItem) => {
                    const isApproved = reqItem.status === "approved";
                    return (
                      <Link
                        key={reqItem._id}
                        to={`/dashboard/trade-approval/requests/${reqItem._id}`}
                        className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-muted/30 px-2 rounded-lg transition-colors"
                      >
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs font-bold text-[#00338D] dark:text-[#4d7cc7]">
                              {reqItem.requestId}
                            </span>
                            <span className="font-bold text-sm text-slate-900 dark:text-slate-100">
                              {reqItem.scriptName}
                            </span>
                          </div>
                          <p className="text-xs text-muted-foreground">
                            {reqItem.employee?.name ? `${reqItem.employee.name} • ` : ""}
                            {reqItem.decisionReason || (isApproved ? "Approved" : "Rejected")}
                          </p>
                        </div>
                        <div className="flex items-center gap-3">
                          <Badge
                            className={
                              isApproved
                                ? "bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/20 shadow-none"
                                : "bg-rose-50 text-rose-700 border border-rose-200 dark:bg-rose-500/10 dark:text-rose-400 dark:border-rose-500/20 shadow-none"
                            }
                          >
                            {isApproved ? "Approved" : "Rejected"}
                          </Badge>
                          <span className="text-xs text-muted-foreground tabular-nums">
                            {new Date(reqItem.decidedAt || reqItem.createdAt).toLocaleDateString("en-IN", {
                              day: "2-digit",
                              month: "short",
                            })}
                          </span>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
