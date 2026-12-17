import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  ClipboardList,
  Loader2,
  Search,
  UserCheck,
  Users,
} from "lucide-react";

import {
  fetchAllTradeApprovalRequests,
  fetchMyTradeApprovalRequests,
  type TradeApprovalRequestApi,
} from "@/http/api";
import { useAuth } from "@/auth/AuthContext";
import { can } from "@/auth/can";
import StockApprovalRequestForm from "@/components/admin/tradeApproval/StockApprovalRequestForm";
import { getTradeApprovalColumns } from "@/components/admin/tradeApproval/TradeApprovalColumns";
import { DataTable } from "@/components/data-table/data-table";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";

export default function TradeApprovalRequestMaster() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const canCreate = can(user, "tradeApproval.requests.create");
  const canReadAll = can(user, "tradeApproval.requests.readAll");

  const [activeTab, setActiveTab] = useState<"all" | "my">(
    canReadAll ? "all" : "my"
  );
  const [statusFilter, setStatusFilter] = useState<"all" | "approved" | "rejected">("all");
  const [searchQuery, setSearchQuery] = useState("");

  const { data: myRequests = [], isLoading: isLoadingMy } = useQuery<
    TradeApprovalRequestApi[]
  >({
    queryKey: ["myTradeApprovalRequests"],
    queryFn: () => fetchMyTradeApprovalRequests(),
  });

  const { data: allRequests = [], isLoading: isLoadingAll } = useQuery<
    TradeApprovalRequestApi[]
  >({
    queryKey: ["allTradeApprovalRequests"],
    queryFn: () => fetchAllTradeApprovalRequests(),
    enabled: canReadAll,
  });

  const filterList = (list: TradeApprovalRequestApi[]) => {
    const term = searchQuery.trim().toLowerCase();
    const normalizedTerm = term.replace(/[^a-z0-9]/g, "");

    return list.filter((item) => {
      if (statusFilter !== "all" && item.status !== statusFilter) return false;
      if (!term) return true;

      const matchScript = item.scriptName?.toLowerCase().includes(term);
      const matchNormalized =
        normalizedTerm && item.normalizedScriptName?.includes(normalizedTerm);
      const matchReqId = item.requestId?.toLowerCase().includes(term);
      const matchEmpName = item.employee?.name?.toLowerCase().includes(term);
      const matchEmpEmail = item.employee?.email?.toLowerCase().includes(term);

      return (
        matchScript ||
        matchNormalized ||
        matchReqId ||
        matchEmpName ||
        matchEmpEmail
      );
    });
  };

  const filteredMyRequests = useMemo(
    () => filterList(myRequests),
    [myRequests, statusFilter, searchQuery]
  );

  const filteredAllRequests = useMemo(
    () => filterList(allRequests),
    [allRequests, statusFilter, searchQuery]
  );

  const handleViewDetails = (row: TradeApprovalRequestApi) => {
    navigate(`/dashboard/trade-approval/requests/${row._id}`);
  };

  const myColumns = useMemo(
    () =>
      getTradeApprovalColumns({
        showEmployee: false,
        showDecisionReason: canReadAll,
        onView: handleViewDetails,
      }),
    [canReadAll]
  );

  const allColumns = useMemo(
    () =>
      getTradeApprovalColumns({
        showEmployee: true,
        showDecisionReason: canReadAll,
        onView: handleViewDetails,
      }),
    [canReadAll]
  );

  const renderFilterToolbar = () => (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
      <div className="relative max-w-sm w-full">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder={
            activeTab === "all" && canReadAll
              ? "Search script, request ID, or employee..."
              : "Search script or request ID..."
          }
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pl-9 rounded-xl h-9 text-sm"
        />
      </div>

      <Select
        value={statusFilter}
        onValueChange={(val: "all" | "approved" | "rejected") =>
          setStatusFilter(val)
        }
      >
        <SelectTrigger className="w-[160px] h-9 rounded-xl text-xs font-semibold">
          <SelectValue placeholder="Filter decision" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All Decisions</SelectItem>
          <SelectItem value="approved">Approved Only</SelectItem>
          <SelectItem value="rejected">Rejected Only</SelectItem>
        </SelectContent>
      </Select>
    </div>
  );

  return (
    <div className="p-6 lg:p-8 space-y-6 bg-slate-50/50 dark:bg-zinc-950/30 min-h-screen">
      {/* Page Header */}
      <div className="space-y-1">
        <div className="flex items-center gap-2 mb-1">
          <ClipboardList className="w-4 h-4 text-[#00338D] dark:text-[#4d7cc7]" />
          <span className="text-xs font-bold text-[#00338D] dark:text-[#4d7cc7] uppercase tracking-widest">
            Trade Approval
          </span>
        </div>
        <h1 className="text-2xl font-black tracking-tight text-slate-900 dark:text-slate-100">
          Stock Buy Approval Requests
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Submit pre-trade approval requests for shares/stocks and review instant compliance decisions.
        </p>
      </div>

      {/* Request Form (shown to users with create permission) */}
      {canCreate && <StockApprovalRequestForm />}

      {/* Requests History */}
      <Card className="rounded-2xl border border-slate-200/70 dark:border-zinc-800 shadow-xs">
        <CardContent className="p-6">
          {canReadAll ? (
            <Tabs
              value={activeTab}
              onValueChange={(v) => setActiveTab(v as "all" | "my")}
            >
              <div className="border-b border-border mb-5">
                <TabsList className="bg-transparent h-auto p-0 gap-8">
                  <TabsTrigger
                    value="all"
                    className="data-[state=active]:bg-transparent dark:data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:text-[#00338D] dark:data-[state=active]:text-[#4d7cc7] data-[state=active]:border-b-2 data-[state=active]:border-b-[#00338D] dark:data-[state=active]:border-b-[#4d7cc7] border-0 rounded-none px-1 pb-3 text-sm font-bold text-muted-foreground hover:text-foreground transition-all gap-2"
                  >
                    <Users className="h-4 w-4" />
                    All Employee Requests ({allRequests.length})
                  </TabsTrigger>
                  <TabsTrigger
                    value="my"
                    className="data-[state=active]:bg-transparent dark:data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:text-[#00338D] dark:data-[state=active]:text-[#4d7cc7] data-[state=active]:border-b-2 data-[state=active]:border-b-[#00338D] dark:data-[state=active]:border-b-[#4d7cc7] border-0 rounded-none px-1 pb-3 text-sm font-bold text-muted-foreground hover:text-foreground transition-all gap-2"
                  >
                    <UserCheck className="h-4 w-4" />
                    My Requests ({myRequests.length})
                  </TabsTrigger>
                </TabsList>
              </div>

              {renderFilterToolbar()}

              <TabsContent value="all" className="mt-0">
                {isLoadingAll ? (
                  <div className="flex h-44 items-center justify-center">
                    <Loader2 className="h-8 w-8 animate-spin text-[#00338D] dark:text-[#4d7cc7]" />
                  </div>
                ) : (
                  <DataTable
                    columns={allColumns}
                    data={filteredAllRequests}
                    enableSearch={false}
                    enablePagination
                  />
                )}
              </TabsContent>

              <TabsContent value="my" className="mt-0">
                {isLoadingMy ? (
                  <div className="flex h-44 items-center justify-center">
                    <Loader2 className="h-8 w-8 animate-spin text-[#00338D] dark:text-[#4d7cc7]" />
                  </div>
                ) : (
                  <DataTable
                    columns={myColumns}
                    data={filteredMyRequests}
                    enableSearch={false}
                    enablePagination
                  />
                )}
              </TabsContent>
            </Tabs>
          ) : (
            <div>
              <div className="mb-4">
                <h2 className="text-base font-black text-slate-900 dark:text-slate-100">
                  My Requests ({myRequests.length})
                </h2>
              </div>
              {renderFilterToolbar()}
              {isLoadingMy ? (
                <div className="flex h-44 items-center justify-center">
                  <Loader2 className="h-8 w-8 animate-spin text-[#00338D] dark:text-[#4d7cc7]" />
                </div>
              ) : (
                <DataTable
                  columns={myColumns}
                  data={filteredMyRequests}
                  enableSearch={false}
                  enablePagination
                />
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
