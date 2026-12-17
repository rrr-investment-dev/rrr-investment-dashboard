import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import {
  ArrowRight,
  CheckCircle2,
  Loader2,
  Send,
  XCircle,
} from "lucide-react";

import {
  submitTradeApprovalRequest,
  type TradeApprovalRequestApi,
} from "@/http/api";
import { useAuth } from "@/auth/AuthContext";
import { can } from "@/auth/can";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import ScriptAutocompleteInput from "./ScriptAutocompleteInput";

const requestSchema = z.object({
  scriptName: z
    .string()
    .trim()
    .min(1, "Script name is required")
    .refine((val) => /[a-zA-Z0-9]/.test(val), {
      message: "Script name must contain at least one letter or number",
    }),
  remarks: z.string().trim().optional(),
});

type RequestFormValues = z.infer<typeof requestSchema>;

export default function StockApprovalRequestForm() {
  const { user } = useAuth();
  const canReadAll = can(user, "tradeApproval.requests.readAll");
  const queryClient = useQueryClient();
  const [latestDecision, setLatestDecision] =
    useState<TradeApprovalRequestApi | null>(null);

  const form = useForm<RequestFormValues>({
    resolver: zodResolver(requestSchema),
    defaultValues: {
      scriptName: "",
      remarks: "",
    },
  });

  const mutation = useMutation({
    mutationFn: submitTradeApprovalRequest,
    onSuccess: (res) => {
      setLatestDecision(res.data);
      form.reset({ scriptName: "", remarks: "" });
      queryClient.invalidateQueries({ queryKey: ["myTradeApprovalRequests"] });
      queryClient.invalidateQueries({ queryKey: ["allTradeApprovalRequests"] });
      queryClient.invalidateQueries({ queryKey: ["tradeApprovalSummary"] });

      if (res.data.status === "approved") {
        toast.success(`Approved (${res.data.requestId}): ${res.data.scriptName}`);
      } else {
        toast.error(`Rejected (${res.data.requestId}): ${res.data.scriptName}`);
      }
    },
    onError: (err: any) => {
      toast.error(
        err?.response?.data?.message || "Failed to submit trade approval request"
      );
    },
  });

  const onSubmit = (values: RequestFormValues) => {
    mutation.mutate({
      scriptName: values.scriptName,
      remarks: values.remarks || "",
    });
  };

  return (
    <div className="space-y-4">
      <Card className="rounded-2xl border border-slate-200/70 dark:border-zinc-800 shadow-xs">
        <CardHeader className="pb-3">
          <CardTitle className="text-lg font-black text-slate-900 dark:text-slate-100">
            Request Stock Buy Approval
          </CardTitle>
          <CardDescription className="text-xs">
            Enter the script / stock name you plan to buy. Requests matching an
            active script in the Restricted Master List are rejected
            immediately; absent scripts are approved.
          </CardDescription>
        </CardHeader>

        <CardContent>
          <Form {...form}>
            <form
              onSubmit={form.handleSubmit(onSubmit)}
              className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start"
            >
              <FormField
                control={form.control}
                name="scriptName"
                render={({ field }) => (
                  <FormItem className="md:col-span-5">
                    <FormLabel className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                      Script Name <span className="text-rose-500">*</span>
                    </FormLabel>
                    <FormControl>
                      <ScriptAutocompleteInput
                        value={field.value}
                        onChange={field.onChange}
                        placeholder="Search or type script name (e.g., INFY, TCS)..."
                        className="rounded-xl"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="remarks"
                render={({ field }) => (
                  <FormItem className="md:col-span-5">
                    <FormLabel className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                      Remarks (Optional)
                    </FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Optional personal trade note..."
                        className="rounded-xl min-h-[38px] h-[38px] resize-none py-2"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="md:col-span-2 md:pt-6">
                <Button
                  type="submit"
                  disabled={mutation.isPending}
                  className="w-full rounded-xl bg-[#00338D] hover:bg-[#00338D]/90 text-white font-bold text-xs h-10 gap-2 cursor-pointer"
                >
                  {mutation.isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4" />
                  )}
                  Request Approval
                </Button>
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>

      {latestDecision && (
        <Card
          className={`rounded-2xl border shadow-sm transition-all ${
            latestDecision.status === "approved"
              ? "border-emerald-200 bg-emerald-50/70 dark:border-emerald-900/60 dark:bg-emerald-950/20"
              : "border-rose-200 bg-rose-50/70 dark:border-rose-900/60 dark:bg-rose-950/20"
          }`}
        >
          <CardContent className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3.5">
              {latestDecision.status === "approved" ? (
                <CheckCircle2 className="h-6 w-6 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
              ) : (
                <XCircle className="h-6 w-6 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
              )}
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge
                    className={
                      latestDecision.status === "approved"
                        ? "bg-emerald-600 text-white hover:bg-emerald-600"
                        : "bg-rose-600 text-white hover:bg-rose-600"
                    }
                  >
                    {latestDecision.status.toUpperCase()}
                  </Badge>
                  <span className="text-xs font-bold text-muted-foreground">
                    {latestDecision.requestId}
                  </span>
                  <span className="text-sm font-black text-slate-900 dark:text-slate-100">
                    {latestDecision.scriptName}
                  </span>
                </div>
                <p className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  {canReadAll && latestDecision.decisionReason
                    ? latestDecision.decisionReason
                    : latestDecision.status === "approved"
                    ? "Your stock buy approval request has been approved."
                    : "Your stock buy approval request has been rejected."}
                </p>
                <p className="text-[11px] text-muted-foreground">
                  Decided on{" "}
                  {new Date(latestDecision.decidedAt).toLocaleString("en-IN")}
                </p>
                {latestDecision.status === "approved" && (
                  <p className="mt-2 rounded-lg border border-amber-200 bg-amber-50/80 dark:border-amber-900/50 dark:bg-amber-950/30 px-3 py-2 text-xs font-medium text-amber-800 dark:text-amber-300">
                    <span className="font-bold">Note:</span> Please execute the
                    trade within 7 days of approval. If the trade is not executed
                    within 7 days, please send the reason.
                  </p>
                )}
              </div>
            </div>

            <Link
              to={`/dashboard/trade-approval/requests/${latestDecision._id}`}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#00338D] dark:text-[#4d7cc7] hover:underline shrink-0"
            >
              View Receipt
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
