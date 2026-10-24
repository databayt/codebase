"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Loader } from "lucide-react";
import * as React from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import type { TablecnTask } from "@/generated/prisma/client";

import { updateTask } from "@/components/tablecn/actions/actions";
import {
  type UpdateTaskSchema,
  updateTaskSchema,
} from "@/components/tablecn/lib/validations";
import { TaskForm } from "./task-form";

interface UpdateTaskSheetProps {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  task: TablecnTask | null;
}

export function UpdateTaskSheet({
  task,
  open,
  onOpenChange,
}: UpdateTaskSheetProps) {
  const [isPending, startTransition] = React.useTransition();

  const form = useForm<UpdateTaskSchema>({
    resolver: zodResolver(updateTaskSchema),
    defaultValues: {
      title: task?.title ?? "",
      label: task?.label,
      status: task?.status,
      priority: task?.priority,
    },
  });

  // Reset form when task changes
  React.useEffect(() => {
    if (task) {
      form.reset({
        title: task.title,
        label: task.label,
        status: task.status,
        priority: task.priority,
      });
    }
  }, [task, form]);

  function onSubmit(input: UpdateTaskSchema) {
    startTransition(async () => {
      if (!task) return;

      const { error } = await updateTask({
        id: task.id,
        ...input,
      });

      if (error) {
        toast.error(error);
        return;
      }

      form.reset(input);
      onOpenChange?.(false);
      toast.success("Task updated");
    });
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="flex flex-col gap-6 sm:max-w-md">
        <SheetHeader className="text-left">
          <SheetTitle>Update task</SheetTitle>
          <SheetDescription>
            Update the task details and save the changes
          </SheetDescription>
        </SheetHeader>
        <TaskForm<UpdateTaskSchema> form={form} onSubmit={onSubmit}>
          <SheetFooter className="gap-2 pt-2 sm:space-x-0">
            <SheetClose render={<Button type="button" variant="outline" />}>
              Cancel
            </SheetClose>
            <Button disabled={isPending}>
              {isPending && (
                <Loader
                  className="mr-2 size-4 animate-spin"
                  aria-hidden="true"
                />
              )}
              Save
            </Button>
          </SheetFooter>
        </TaskForm>
      </SheetContent>
    </Sheet>
  );
}
