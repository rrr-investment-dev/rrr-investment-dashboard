import { useNavigate, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  FileText,
  Hash,
  Loader2,
  ShieldAlert,
  User,
  XCircle,
} from "lucide-react";

import {
  fetchTradeApprovalRequestById,
  type TradeApprovalRequestApi,
} from "@/http/api";
import { useAuth } from "@/auth/AuthContext";
import { can } from "@/auth/can";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";

export default function ViewTradeApprovalDetails() {
  const { requestId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const canReadAll = can(user, "tradeApproval.requests.readAll");

  const {
    data: request,
    isLoading,
    isError,
  } = useQuery<TradeApprovalRequestApi>({
    queryKey: ["tradeApprovalRequest", requestId],
    queryFn: () => fetchTradeApprovalRequestById(requestId!),
    enabled: Boolean(requestId),
  });

  if (isLoading) {
    return (
      <div className="flex h-[70vh] items-center justify-center">
        <Loader2 className="h-9 w-9 animate-spin text-[#00338D] dark:text-[#4d7cc7]" />
      </div>
    );
  }

  if (isError || !request) {
    return (
      <div className="p-8 text-center space-y-4">
        <p className="text-sm font-semibold text-rose-600">
          Trade approval request not found or you do not have access to view it.
        </p>
        <Button
          variant="outline"
          onClick={() => navigate("/dashboard/trade-approval/requests")}
          className="rounded-xl gap-2 text-xs font-bold"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Requests
        </Button>
      </div>
    );
  }

  const isApproved = request.status === "approved";

  return (
    <div className="w-full p-6 lg:p-8 space-y-6 bg-slate-50/50 dark:bg-zinc-950/30 min-h-screen">
      <div className="flex items-center justify-between gap-4">
        <Button
          variant="outline"
          onClick={() => navigate("/dashboard/trade-approval/requests")}
          className="rounded-xl gap-2 text-xs font-bold"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Requests
        </Button>

        <Badge
          className={
            isApproved
              ? "bg-emerald-100 text-emerald-800 border border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-900 px-3 py-1 text-xs font-bold"
              : "bg-rose-100 text-rose-800 border border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-900 px-3 py-1 text-xs font-bold"
          }
        >
          {isApproved ? "APPROVED" : "REJECTED"}
        </Badge>
      </div>

      {/* Decision Summary Card */}
      <Card
        className={`rounded-2xl border shadow-sm ${
          isApproved
            ? "border-emerald-200 bg-emerald-50/40 dark:border-emerald-900/50 dark:bg-emerald-950/15"
            : "border-rose-200 bg-rose-50/40 dark:border-rose-900/50 dark:bg-rose-950/15"
        }`}
      >
        <CardContent className="p-6 flex items-start gap-4">
          {isApproved ? (
            <CheckCircle2 className="h-8 w-8 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
          ) : (
            <XCircle className="h-8 w-8 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
          )}
          <div className="space-y-1">
            <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Clearance Receipt • {request.requestId}
            </p>
            <h1 className="text-2xl font-black text-slate-900 dark:text-slate-100">
              {request.scriptName}
            </h1>
            <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
              {canReadAll && request.decisionReason
                ? request.decisionReason
                : isApproved
                ? "Your stock buy approval request has been approved."
                : "Your stock buy approval request has been rejected."}
            </p>
            {isApproved && (
              <p className="mt-2 rounded-lg border border-amber-200 bg-amber-50/80 dark:border-amber-900/50 dark:bg-amber-950/30 px-3 py-2 text-xs font-medium text-amber-800 dark:text-amber-300">
                <span className="font-bold">Note:</span> Please execute the
                trade within 7 days of approval. If the trade is not executed
                within 7 days, please send the reason.
              </p>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Audit Metadata Card */}
      <Card className="rounded-2xl border border-slate-200/70 dark:border-zinc-800 shadow-xs">
        <CardHeader>
          <CardTitle className="text-base font-black">
            Request Audit Details
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 text-sm">
            <div className="flex items-start gap-3">
              <Hash className="h-4 w-4 text-muted-foreground mt-0.5" />
              <div>
                <p className="text-xs text-muted-foreground font-semibold">
                  Request ID
                </p>
                <p className="font-mono font-bold">{request.requestId}</p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <User className="h-4 w-4 text-muted-foreground mt-0.5" />
              <div>
                <p className="text-xs text-muted-foreground font-semibold">
                  Requested By
                </p>
                <p className="font-bold">{request.employee?.name || "-"}</p>
                <p className="text-xs text-muted-foreground">
                  {request.employee?.usr_id ? `${request.employee.usr_id} • ` : ""}
                  {request.employee?.email || ""}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Calendar className="h-4 w-4 text-muted-foreground mt-0.5" />
              <div>
                <p className="text-xs text-muted-foreground font-semibold">
                  Requested & Decided At
                </p>
                <p className="font-semibold">
                  {new Date(request.decidedAt || request.createdAt).toLocaleString("en-IN")}
                </p>
              </div>
            </div>

            {canReadAll && !isApproved && (
              <div className="flex items-start gap-3">
                <ShieldAlert className="h-4 w-4 text-rose-500 mt-0.5" />
                <div>
                  <p className="text-xs text-muted-foreground font-semibold">
                    Matched Master Script
                  </p>
                  <p className="font-bold text-rose-600 dark:text-rose-400">
                    {request.matchedStockSnapshot?.scriptName ||
                      request.matchedRestrictedStock?.scriptName ||
                      request.scriptName}
                  </p>
                </div>
              </div>
            )}
          </div>

          <Separator />

          <div className="flex items-start gap-3">
            <FileText className="h-4 w-4 text-muted-foreground mt-0.5" />
            <div className="space-y-1">
              <p className="text-xs text-muted-foreground font-semibold">
                Employee Remarks
              </p>
              <p className="text-sm text-slate-700 dark:text-slate-300">
                {request.remarks ? request.remarks : "No remarks provided."}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
