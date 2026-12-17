import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Loader2, Mail, Plus, RefreshCw, ShieldAlert } from "lucide-react";

import {
  deleteRestrictedScript,
  fetchListedScriptsStatus,
  fetchRestrictedScripts,
  syncListedScripts,
  toggleRestrictedScriptStatus,
  type RestrictedScriptApi,
} from "@/http/api";
import { useAuth } from "@/auth/AuthContext";
import { can } from "@/auth/can";
import { DataTable } from "@/components/data-table/data-table";
import { getRestrictedScriptColumns } from "@/components/admin/tradeApproval/RestrictedScriptColumns";
import RestrictedScriptDialog from "@/components/admin/tradeApproval/RestrictedScriptDialog";
import TradeApprovalSettingsDialog from "@/components/admin/tradeApproval/TradeApprovalSettingsDialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

export default function RestrictedScriptMaster() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const canCreate = can(user, "tradeApproval.restrictedScripts.create");
  const canUpdate = can(user, "tradeApproval.restrictedScripts.update");

  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive">("all");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [editingScript, setEditingScript] = useState<RestrictedScriptApi | null>(null);
  const [scriptToDelete, setScriptToDelete] = useState<RestrictedScriptApi | null>(null);

  const { data: scripts = [], isLoading } = useQuery<RestrictedScriptApi[]>({
    queryKey: ["restrictedScripts"],
    queryFn: () => fetchRestrictedScripts(),
  });

  const { data: listedStatus } = useQuery({
    queryKey: ["listedScriptsStatus"],
    queryFn: fetchListedScriptsStatus,
  });

  const syncMutation = useMutation({
    mutationFn: syncListedScripts,
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ["listedScriptsStatus"] });
      queryClient.invalidateQueries({ queryKey: ["listedScriptSuggestions"] });
      toast.success(res?.message || "Listed scripts synced successfully");
    },
    onError: (err: any) => {
      toast.error(
        err?.response?.data?.message || "Failed to sync NSE equity scripts"
      );
    },
  });

  const toggleMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      toggleRestrictedScriptStatus(id, isActive),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ["restrictedScripts"] });
      queryClient.invalidateQueries({ queryKey: ["tradeApprovalSummary"] });
      toast.success(res?.message || "Status updated successfully");
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || "Failed to update status");
    },
  });

  const deleteMutation = useMutation({
    mutationFn: deleteRestrictedScript,
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ["restrictedScripts"] });
      queryClient.invalidateQueries({ queryKey: ["tradeApprovalSummary"] });
      toast.success(res?.message || "Restricted script deleted successfully");
      setScriptToDelete(null);
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || "Failed to delete script");
    },
  });

  const filteredScripts = useMemo(() => {
    return scripts.filter((item) => {
      if (statusFilter === "active") return item.isActive;
      if (statusFilter === "inactive") return !item.isActive;
      return true;
    });
  }, [scripts, statusFilter]);

  const handleAction = (
    type: "edit" | "toggleStatus" | "delete",
    row: RestrictedScriptApi
  ) => {
    if (type === "edit") {
      setEditingScript(row);
      setDialogOpen(true);
    } else if (type === "toggleStatus") {
      toggleMutation.mutate({ id: row._id, isActive: !row.isActive });
    } else if (type === "delete") {
      setScriptToDelete(row);
    }
  };

  const columns = useMemo(() => getRestrictedScriptColumns(handleAction), []);

  const handleOpenCreate = () => {
    setEditingScript(null);
    setDialogOpen(true);
  };

  return (
    <div className="p-6 lg:p-8 space-y-6 bg-slate-50/50 dark:bg-zinc-950/30 min-h-screen">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1 min-w-0 flex-1">
          <div className="flex items-center gap-2 mb-1">
            <ShieldAlert className="w-4 h-4 text-[#00338D] dark:text-[#4d7cc7]" />
            <span className="text-xs font-bold text-[#00338D] dark:text-[#4d7cc7] uppercase tracking-widest">
              Trade Approval Master
            </span>
          </div>
          <h1 className="text-2xl font-black tracking-tight text-slate-900 dark:text-slate-100">
            Restricted Scripts
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 max-w-2xl">
            Manage the master list of restricted stock/script names. Any active script on this list is automatically rejected for employee purchases; scripts absent from this list are approved.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0 self-start md:self-auto">
          {canUpdate && (
            <Button
              variant="outline"
              onClick={() => syncMutation.mutate()}
              disabled={syncMutation.isPending}
              title={
                listedStatus?.lastSyncedAt
                  ? `${listedStatus.nseCount} NSE + ${listedStatus.bseCount} BSE scripts • Last synced: ${new Date(listedStatus.lastSyncedAt).toLocaleString("en-IN")}`
                  : "Sync latest NSE & BSE script list for autocomplete"
              }
              className="rounded-xl font-bold text-xs cursor-pointer gap-2 whitespace-nowrap h-9 px-4"
            >
              <RefreshCw
                className={`w-4 h-4 ${syncMutation.isPending ? "animate-spin" : ""}`}
              />
              {syncMutation.isPending ? "Syncing..." : "Sync Scripts"}
            </Button>
          )}
          {canUpdate && (
            <Button
              variant="outline"
              onClick={() => setSettingsOpen(true)}
              className="rounded-xl font-bold text-xs cursor-pointer gap-2 whitespace-nowrap h-9 px-4"
            >
              <Mail className="w-4 h-4" />
              Notification Email
            </Button>
          )}
          {canCreate && (
            <Button
              onClick={handleOpenCreate}
              className="rounded-xl bg-[#00338D] hover:bg-[#00338D]/90 text-white font-bold text-xs cursor-pointer shadow-md gap-2 whitespace-nowrap h-9 px-4"
            >
              <Plus className="w-4 h-4" />
              Add Script
            </Button>
          )}
        </div>
      </div>

      {/* Table Card */}
      <Card className="rounded-2xl border border-slate-200/70 dark:border-zinc-800 shadow-xs">
        <CardContent className="p-6">
          {isLoading ? (
            <div className="flex h-48 items-center justify-center">
              <Loader2 className="h-8 w-8 animate-spin text-[#00338D] dark:text-[#4d7cc7]" />
            </div>
          ) : (
            <DataTable
              columns={columns}
              data={filteredScripts}
              enableSearch
              searchKey="scriptName"
              searchPlaceholder="Search by script name..."
              enablePagination
              extraFilters={
                <Select
                  value={statusFilter}
                  onValueChange={(val: "all" | "active" | "inactive") =>
                    setStatusFilter(val)
                  }
                >
                  <SelectTrigger className="w-[150px] h-9 rounded-xl text-xs font-semibold">
                    <SelectValue placeholder="Filter status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Statuses</SelectItem>
                    <SelectItem value="active">Active Only</SelectItem>
                    <SelectItem value="inactive">Inactive Only</SelectItem>
                  </SelectContent>
                </Select>
              }
            />
          )}
        </CardContent>
      </Card>

      {/* Add / Edit Dialog */}
      <RestrictedScriptDialog
        open={dialogOpen}
        onOpenChange={(open) => {
          setDialogOpen(open);
          if (!open) setEditingScript(null);
        }}
        editingScript={editingScript}
      />

      {/* Notification Email Settings Dialog */}
      <TradeApprovalSettingsDialog
        open={settingsOpen}
        onOpenChange={setSettingsOpen}
      />

      {/* Delete Confirmation */}
      <AlertDialog
        open={Boolean(scriptToDelete)}
        onOpenChange={(open) => {
          if (!open) setScriptToDelete(null);
        }}
      >
        <AlertDialogContent className="rounded-xl max-w-sm">
          <AlertDialogHeader>
            <AlertDialogTitle className="font-bold">
              Delete Restricted Script?
            </AlertDialogTitle>
            <AlertDialogDescription className="text-xs">
              Are you sure you want to remove{" "}
              <span className="font-bold text-foreground">
                {scriptToDelete?.scriptName}
              </span>{" "}
              from the Restricted Master List? Past audit requests will remain
              preserved.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="mt-4 gap-2">
            <AlertDialogCancel className="rounded-xl text-xs font-bold">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={() =>
                scriptToDelete && deleteMutation.mutate(scriptToDelete._id)
              }
              className="rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white cursor-pointer"
            >
              Delete Script
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
