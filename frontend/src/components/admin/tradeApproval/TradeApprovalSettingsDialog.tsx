import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Loader2, Mail } from "lucide-react";

import {
  fetchTradeApprovalSettings,
  updateTradeApprovalSettings,
} from "@/http/api";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const settingsSchema = z.object({
  emailsInput: z
    .string()
    .trim()
    .refine(
      (val) => {
        if (!val) return true;
        return val
          .split(",")
          .map((e) => e.trim())
          .filter(Boolean)
          .every((email) => EMAIL_REGEX.test(email));
      },
      {
        message:
          "Please enter valid email address(es), separated by commas if multiple",
      }
    ),
  fallbackToSuperAdmins: z.boolean(),
});

type SettingsFormValues = z.infer<typeof settingsSchema>;

interface TradeApprovalSettingsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function TradeApprovalSettingsDialog({
  open,
  onOpenChange,
}: TradeApprovalSettingsDialogProps) {
  const queryClient = useQueryClient();

  const { data: settings, isLoading } = useQuery({
    queryKey: ["tradeApprovalSettings"],
    queryFn: fetchTradeApprovalSettings,
    enabled: open,
  });

  const form = useForm<SettingsFormValues>({
    resolver: zodResolver(settingsSchema),
    defaultValues: {
      emailsInput: "",
      fallbackToSuperAdmins: true,
    },
  });

  useEffect(() => {
    if (open && settings) {
      form.reset({
        emailsInput: (settings.notificationEmails || []).join(", "),
        fallbackToSuperAdmins: settings.fallbackToSuperAdmins ?? true,
      });
    }
  }, [open, settings, form]);

  const mutation = useMutation({
    mutationFn: updateTradeApprovalSettings,
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ["tradeApprovalSettings"] });
      toast.success(
        res?.message || "Notification email settings updated successfully"
      );
      onOpenChange(false);
    },
    onError: (err: any) => {
      toast.error(
        err?.response?.data?.message || "Failed to update email settings"
      );
    },
  });

  const onSubmit = (values: SettingsFormValues) => {
    mutation.mutate({
      notificationEmails: values.emailsInput,
      fallbackToSuperAdmins: values.fallbackToSuperAdmins,
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg rounded-2xl">
        <DialogHeader>
          <div className="flex items-center gap-2 text-[#00338D] dark:text-[#4d7cc7] mb-1">
            <Mail className="h-5 w-5" />
            <span className="text-xs font-bold uppercase tracking-wider">
              Notification Settings
            </span>
          </div>
          <DialogTitle className="text-lg font-black">
            Admin / Compliance Recipient Email
          </DialogTitle>
          <DialogDescription className="text-xs">
            Configure who receives the admin alert email (Recipient 2) whenever
            an employee submits a Trade Approval request (both Approved and
            Rejected). Leave blank to automatically send to all active Super
            Admin users.
          </DialogDescription>
        </DialogHeader>

        {isLoading ? (
          <div className="flex h-32 items-center justify-center">
            <Loader2 className="h-6 w-6 animate-spin text-[#00338D] dark:text-[#4d7cc7]" />
          </div>
        ) : (
          <Form {...form}>
            <form
              onSubmit={form.handleSubmit(onSubmit)}
              className="space-y-4 pt-2"
            >
              <FormField
                control={form.control}
                name="emailsInput"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                      Recipient Email ID(s)
                    </FormLabel>
                    <FormControl>
                      <Input
                        placeholder="e.g., compliance@rrrinvestments.in (comma-separated for multiple)"
                        className="rounded-xl"
                        {...field}
                      />
                    </FormControl>
                    <p className="text-[11px] text-muted-foreground">
                      Enter one email or multiple comma-separated emails. Clear
                      this field to revert to Super Admin default.
                    </p>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="fallbackToSuperAdmins"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-center space-x-3 space-y-0 rounded-xl border border-border/70 bg-muted/30 p-3">
                    <FormControl>
                      <Checkbox
                        checked={field.value}
                        onCheckedChange={(checked) =>
                          field.onChange(Boolean(checked))
                        }
                      />
                    </FormControl>
                    <div className="space-y-0.5 leading-none">
                      <FormLabel className="text-sm font-semibold cursor-pointer">
                        Fallback to Active Super Admin Users
                      </FormLabel>
                      <p className="text-xs text-muted-foreground">
                        Used only when custom Recipient Email ID(s) above are
                        empty.
                      </p>
                    </div>
                  </FormItem>
                )}
              />

              {settings?.updatedBy && (
                <p className="text-[11px] text-muted-foreground">
                  Last updated by{" "}
                  <span className="font-semibold text-foreground">
                    {settings.updatedBy.name}
                  </span>
                  {settings.updatedAt
                    ? ` on ${new Date(settings.updatedAt).toLocaleString("en-IN")}`
                    : ""}
                </p>
              )}

              <DialogFooter className="pt-2 gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => onOpenChange(false)}
                  className="rounded-xl text-xs font-bold"
                  disabled={mutation.isPending}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={mutation.isPending}
                  className="rounded-xl bg-[#00338D] hover:bg-[#00338D]/90 text-white text-xs font-bold gap-2"
                >
                  {mutation.isPending && (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  )}
                  Save Email Settings
                </Button>
              </DialogFooter>
            </form>
          </Form>
        )}
      </DialogContent>
    </Dialog>
  );
}
