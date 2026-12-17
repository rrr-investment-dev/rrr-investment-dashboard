import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  Clock,
  Info,
  LayoutDashboard,
  Loader2,
  Send,
  ShieldCheck,
  XCircle,
} from "lucide-react";

import { fetchTradeApprovalSummary } from "@/http/api";
import { useAuth } from "@/auth/AuthContext";
import { can } from "@/auth/can";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export default function EmployeeDashboardView({ greeting }: { greeting: string }) {
  const { user } = useAuth();
  const canReadRequests = can(user, "tradeApproval.requests.read");
  const canCreateRequest = can(user, "tradeApproval.requests.create");

  const { data, isLoading } = useQuery({
    queryKey: ["tradeApprovalSummary"],
    queryFn: fetchTradeApprovalSummary,
    staleTime: 0,
    refetchOnMount: "always",
  });

  const stats = data?.stats;
  const recentRequests = data?.recentRequests || [];

  const statCards = [
    {
      title: "My Total Requests",
      value: stats?.totalRequests ?? 0,
      subtitle: "All stock buy clearance checks",
      icon: ClipboardList,
      color: "text-[#00338D] dark:text-[#4d7cc7]",
      bg: "bg-[#00338D]/10 dark:bg-[#00338D]/20",
    },
    {
      title: "Approved Requests",
      value: stats?.approvedRequests ?? 0,
      subtitle: "Cleared for execution",
      icon: CheckCircle2,
      color: "text-emerald-600 dark:text-emerald-400",
      bg: "bg-emerald-50 dark:bg-emerald-950/30",
    },
    {
      title: "Rejected Requests",
      value: stats?.rejectedRequests ?? 0,
      subtitle: "Not permitted for trade",
      icon: XCircle,
      color: "text-rose-600 dark:text-rose-400",
      bg: "bg-rose-50 dark:bg-rose-950/30",
    },
  ];

  return (
    <div className="p-6 lg:p-8 space-y-8 bg-slate-50/50 dark:bg-zinc-950/30 min-h-screen">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 mb-1">
            <LayoutDashboard className="w-4 h-4 text-[#00338D] dark:text-[#4d7cc7]" />
            <span className="text-xs font-bold text-[#00338D] dark:text-[#4d7cc7] uppercase tracking-widest">
              Employee Portal
            </span>
          </div>
          <h1 className="text-2xl font-black tracking-tight text-slate-900 dark:text-slate-100">
            {greeting},{" "}
            <span className="text-[#00338D] dark:text-[#4d7cc7]">
              {user?.name?.split(" ")[0] || "Employee"}!
            </span>
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Track your personal stock buy approval requests and clearance history.
          </p>
        </div>

        {canReadRequests && (
          <Button
            asChild
            className="rounded-xl bg-[#00338D] hover:bg-[#00338D]/90 text-white text-xs font-bold gap-2 self-start sm:self-auto shadow-md"
          >
            <Link to="/dashboard/trade-approval/requests">
              <Send className="h-3.5 w-3.5" />
              {canCreateRequest ? "Request Stock Approval" : "My Requests"}
            </Link>
          </Button>
        )}
      </div>

      {/* Personal Stat Cards */}
      {isLoading ? (
        <div className="flex h-40 items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-[#00338D] dark:text-[#4d7cc7]" />
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            {statCards.map((card) => {
              const Icon = card.icon;
              return (
                <Card
                  key={card.title}
                  className="rounded-2xl border border-slate-200/70 dark:border-zinc-800 shadow-xs"
                >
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
              );
            })}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* My Recent Requests */}
            <Card className="lg:col-span-8 rounded-2xl border border-slate-200/70 dark:border-zinc-800 shadow-xs">
              <CardHeader className="flex flex-row items-center justify-between pb-3">
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-[#00338D] dark:text-[#4d7cc7]" />
                  <CardTitle className="text-base font-black">
                    My Recent Trade Requests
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
                  <div className="py-8 text-center space-y-3">
                    <p className="text-sm text-muted-foreground">
                      You haven't submitted any stock buy approval requests yet.
                    </p>
                    {canReadRequests && canCreateRequest && (
                      <Button
                        asChild
                        size="sm"
                        className="rounded-xl bg-[#00338D] hover:bg-[#00338D]/90 text-white text-xs font-bold gap-1.5"
                      >
                        <Link to="/dashboard/trade-approval/requests">
                          Submit Your First Request
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      </Button>
                    )}
                  </div>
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
                              {isApproved
                                ? "Your stock buy approval request has been approved."
                                : "Your stock buy approval request has been rejected."}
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

            {/* Trade Guidelines Card */}
            <Card className="lg:col-span-4 rounded-2xl border border-slate-200/70 dark:border-zinc-800 shadow-xs">
              <CardHeader className="pb-3">
                <CardTitle className="text-base font-black flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-[#00338D] dark:text-[#4d7cc7]" />
                  Pre-Trade Guidelines
                </CardTitle>
                <CardDescription className="text-xs">
                  Key rules for personal equity purchases
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 text-xs text-muted-foreground leading-relaxed">
                <div className="rounded-xl border border-border/70 bg-muted/30 p-3 flex items-start gap-2.5">
                  <Info className="h-4 w-4 text-[#00338D] dark:text-[#4d7cc7] shrink-0 mt-0.5" />
                  <p>
                    Always submit a Trade Approval request before purchasing any
                    share or stock. Decisions are issued instantly and emailed to
                    you.
                  </p>
                </div>
                <div className="rounded-xl border border-amber-200/80 bg-amber-50/70 dark:border-amber-900/50 dark:bg-amber-950/25 p-3 text-amber-800 dark:text-amber-300">
                  <span className="font-bold">7-Day Execution Rule:</span> Once
                  approved, execute the trade within 7 days. If not executed
                  within 7 days, send the reason to Compliance.
                </div>
                {canReadRequests && (
                  <Button
                    asChild
                    variant="outline"
                    className="w-full rounded-xl text-xs font-bold mt-2"
                  >
                    <Link to="/dashboard/trade-approval/requests">
                      Open Trade Approval Requests
                      <ArrowRight className="h-3.5 w-3.5 ml-1.5" />
                    </Link>
                  </Button>
                )}
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
