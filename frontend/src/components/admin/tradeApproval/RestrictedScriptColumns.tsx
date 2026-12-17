import type { ColumnDef } from "@tanstack/react-table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { MoreHorizontal, Pencil, Power, Trash2 } from "lucide-react";
import type { RestrictedScriptApi } from "@/http/api";
import { useAuth } from "@/auth/AuthContext";
import { can } from "@/auth/can";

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

function RestrictedScriptActions({
  script,
  onAction,
}: {
  script: RestrictedScriptApi;
  onAction: (
    type: "edit" | "toggleStatus" | "delete",
    row: RestrictedScriptApi
  ) => void;
}) {
  const { user } = useAuth();
  const canEdit = can(user, "tradeApproval.restrictedScripts.update");
  const canDelete = can(user, "tradeApproval.restrictedScripts.delete");

  if (!canEdit && !canDelete) return null;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="h-8 w-8">
          <MoreHorizontal className="h-4 w-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-44 rounded-xl">
        {canEdit && (
          <DropdownMenuItem
            onClick={() => onAction("edit", script)}
            className="gap-2 cursor-pointer"
          >
            <Pencil className="h-3.5 w-3.5 text-blue-600" />
            Edit Script
          </DropdownMenuItem>
        )}
        {canEdit && (
          <DropdownMenuItem
            onClick={() => onAction("toggleStatus", script)}
            className={`gap-2 cursor-pointer ${
              script.isActive
                ? "text-amber-600 focus:text-amber-600"
                : "text-emerald-600 focus:text-emerald-600"
            }`}
          >
            <Power className="h-3.5 w-3.5" />
            {script.isActive ? "Deactivate" : "Activate"}
          </DropdownMenuItem>
        )}
        {canEdit && canDelete && <DropdownMenuSeparator />}
        {canDelete && (
          <DropdownMenuItem
            onClick={() => onAction("delete", script)}
            className="gap-2 cursor-pointer text-rose-600 focus:text-rose-600 focus:bg-rose-50 dark:focus:bg-rose-950/30"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Delete
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export const getRestrictedScriptColumns = (
  onAction: (
    type: "edit" | "toggleStatus" | "delete",
    row: RestrictedScriptApi
  ) => void
): ColumnDef<RestrictedScriptApi>[] => [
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
    accessorKey: "isActive",
    header: "Status",
    cell: ({ row }) => {
      const isActive = row.original.isActive;
      return (
        <Badge
          className={
            isActive
              ? "bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-50/80 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/20 min-w-20 justify-center shadow-none"
              : "bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-50/80 dark:bg-rose-500/10 dark:text-rose-400 dark:border-rose-500/20 min-w-20 justify-center shadow-none"
          }
        >
          {isActive ? "Active" : "Inactive"}
        </Badge>
      );
    },
  },
  {
    id: "createdBy",
    header: "Created By",
    cell: ({ row }) => {
      const actor = row.original.createdBy;
      return actor ? (
        <div className="flex flex-col">
          <span className="text-xs font-semibold">{actor.name}</span>
          <span className="text-[11px] text-muted-foreground">
            {actor.usr_id || actor.email}
          </span>
        </div>
      ) : (
        <span className="text-xs text-muted-foreground">-</span>
      );
    },
  },
  {
    id: "updatedBy",
    header: "Updated By",
    cell: ({ row }) => {
      const actor = row.original.updatedBy;
      return actor ? (
        <div className="flex flex-col">
          <span className="text-xs font-semibold">{actor.name}</span>
          <span className="text-[11px] text-muted-foreground">
            {actor.usr_id || actor.email}
          </span>
        </div>
      ) : (
        <span className="text-xs text-muted-foreground">-</span>
      );
    },
  },
  {
    accessorKey: "createdAt",
    header: "Created At",
    cell: ({ row }) => (
      <span className="text-xs text-muted-foreground tabular-nums">
        {formatDateTime(row.original.createdAt)}
      </span>
    ),
  },
  {
    accessorKey: "updatedAt",
    header: "Updated At",
    cell: ({ row }) => (
      <span className="text-xs text-muted-foreground tabular-nums">
        {formatDateTime(row.original.updatedAt)}
      </span>
    ),
  },
  {
    id: "actions",
    header: "Actions",
    cell: ({ row }) => (
      <RestrictedScriptActions script={row.original} onAction={onAction} />
    ),
  },
];
