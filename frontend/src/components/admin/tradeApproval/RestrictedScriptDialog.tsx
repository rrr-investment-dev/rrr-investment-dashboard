import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Loader2, ShieldAlert } from "lucide-react";

import {
  createRestrictedScript,
  updateRestrictedScript,
  type RestrictedScriptApi,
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
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import ScriptAutocompleteInput from "./ScriptAutocompleteInput";

const restrictedScriptSchema = z.object({
  scriptName: z
    .string()
    .trim()
    .min(1, "Script name is required")
    .refine((val) => /[a-zA-Z0-9]/.test(val), {
      message: "Script name must contain at least one letter or number",
    }),
  isActive: z.boolean(),
});

type RestrictedScriptFormValues = z.infer<typeof restrictedScriptSchema>;

interface RestrictedScriptDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingScript: RestrictedScriptApi | null;
}

export default function RestrictedScriptDialog({
  open,
  onOpenChange,
  editingScript,
}: RestrictedScriptDialogProps) {
  const queryClient = useQueryClient();
  const isEditMode = Boolean(editingScript);

  const form = useForm<RestrictedScriptFormValues>({
    resolver: zodResolver(restrictedScriptSchema),
    defaultValues: {
      scriptName: "",
      isActive: true,
    },
  });

  useEffect(() => {
    if (open) {
      form.reset({
        scriptName: editingScript?.scriptName || "",
        isActive: editingScript ? editingScript.isActive : true,
      });
    }
  }, [open, editingScript, form]);

  const mutation = useMutation({
    mutationFn: (values: RestrictedScriptFormValues) => {
      if (isEditMode && editingScript) {
        return updateRestrictedScript(editingScript._id, values);
      }
      return createRestrictedScript(values);
    },
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ["restrictedScripts"] });
      queryClient.invalidateQueries({ queryKey: ["tradeApprovalSummary"] });
      toast.success(
        res?.message ||
          (isEditMode
            ? "Restricted script updated successfully"
            : "Restricted script added successfully")
      );
      onOpenChange(false);
    },
    onError: (err: any) => {
      toast.error(
        err?.response?.data?.message || "Failed to save restricted script"
      );
    },
  });

  const onSubmit = (values: RestrictedScriptFormValues) => {
    mutation.mutate(values);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md rounded-2xl">
        <DialogHeader>
          <div className="flex items-center gap-2 text-[#00338D] dark:text-[#4d7cc7] mb-1">
            <ShieldAlert className="h-5 w-5" />
            <span className="text-xs font-bold uppercase tracking-wider">
              Restricted Master List
            </span>
          </div>
          <DialogTitle className="text-lg font-black">
            {isEditMode ? "Edit Restricted Script" : "Add Restricted Script"}
          </DialogTitle>
          <DialogDescription className="text-xs">
            Employees requesting to buy an active script on this list will be
            automatically rejected; scripts absent from this list will be
            approved. Matching ignores case, spaces, and special characters.
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 pt-2">
            <FormField
              control={form.control}
              name="scriptName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    Script Name <span className="text-rose-500">*</span>
                  </FormLabel>
                  <FormControl>
                    <ScriptAutocompleteInput
                      value={field.value}
                      onChange={field.onChange}
                      placeholder="Search or type script name (e.g., INFY, TCS)..."
                      className="rounded-xl"
                      autoFocus
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="isActive"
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
                      Active Restriction
                    </FormLabel>
                    <p className="text-xs text-muted-foreground">
                      Only active scripts trigger automatic buy request rejection.
                    </p>
                  </div>
                </FormItem>
              )}
            />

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
                {isEditMode ? "Save Changes" : "Add Script"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
