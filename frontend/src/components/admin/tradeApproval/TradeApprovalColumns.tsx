import type { ColumnDef } from "@tanstack/react-table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Eye } from "lucide-react";
import type { TradeApprovalRequestApi } from "@/http/api";

const formatDateTime = (value?: string) => {
  if (!value) return "-";
  return new Date(value).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

export const getTradeApprovalColumns = ({
  showEmployee,
  showDecisionReason = false,
  onView,
}: {
  showEmployee: boolean;
  showDecisionReason?: boolean;
  onView: (row: TradeApprovalRequestApi) => void;
}): ColumnDef<TradeApprovalRequestApi>[] => {
  const columns: ColumnDef<TradeApprovalRequestApi>[] = [
    {
      accessorKey: "requestId",
      header: "Request ID",
      cell: ({ row }) => (
        <span className="font-mono text-xs font-bold text-[#00338D] dark:text-[#4d7cc7]">
          {row.original.requestId}
        </span>
      ),
    },
  ];

  if (showEmployee) {
    columns.push({
      id: "employee",
      header: "Employee",
      cell: ({ row }) => {
        const emp = row.original.employee;
        return emp ? (
          <div className="flex flex-col">
            <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
              {emp.name}
            </span>
            <span className="text-[11px] text-muted-foreground">
              {emp.usr_id ? `${emp.usr_id} • ` : ""}
              {emp.email}
            </span>
          </div>
        ) : (
          <span className="text-xs text-muted-foreground">-</span>
        );
      },
    });
  }

  columns.push(
    {
      accessorKey: "scriptName",
      header: "Script Name",
      cell: ({ row }) => (
        <span className="font-bold text-slate-900 dark:text-slate-100">
          {row.original.scriptName}
        </span>
      ),
    },
    {
      accessorKey: "status",
      header: "Decision",
      cell: ({ row }) => {
        const isApproved = row.original.status === "approved";
        return (
          <Badge
            className={
              isApproved
                ? "bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-50/80 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/20 min-w-22 justify-center shadow-none"
                : "bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-50/80 dark:bg-rose-500/10 dark:text-rose-400 dark:border-rose-500/20 min-w-22 justify-center shadow-none"
            }
          >
            {isApproved ? "Approved" : "Rejected"}
          </Badge>
        );
      },
    },
    ...(showDecisionReason
      ? [
          {
            accessorKey: "decisionReason",
            header: "Decision Reason",
            cell: ({ row }: { row: { original: TradeApprovalRequestApi } }) => (
              <span
                className="text-xs text-muted-foreground max-w-[280px] block truncate"
                title={row.original.decisionReason || ""}
              >
                {row.original.decisionReason || "-"}
              </span>
            ),
          } satisfies ColumnDef<TradeApprovalRequestApi>,
        ]
      : []),
    {
      accessorKey: "decidedAt",
      header: "Requested At",
      cell: ({ row }) => (
        <span className="text-xs text-muted-foreground tabular-nums">
          {formatDateTime(row.original.decidedAt || row.original.createdAt)}
        </span>
      ),
    },
    {
      id: "actions",
      header: "Details",
      cell: ({ row }) => (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => onView(row.original)}
          className="h-8 gap-1.5 text-xs font-semibold text-[#00338D] dark:text-[#4d7cc7]"
        >
          <Eye className="h-3.5 w-3.5" />
          View
        </Button>
      ),
    }
  );

  return columns;
};
