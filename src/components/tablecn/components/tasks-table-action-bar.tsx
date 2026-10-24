"use client";

import { Select as SelectPrimitive } from "@base-ui/react/select";
import type { Table } from "@tanstack/react-table";
import { ArrowUp, CheckCircle2, Download, Trash2 } from "lucide-react";
import * as React from "react";
import { toast } from "sonner";
import {
  DataTableActionBar,
  DataTableActionBarAction,
  DataTableActionBarSelection,
} from "@/components/tablecn/data-table/data-table-action-bar";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import type { TablecnTask, TablecnTaskStatus, TablecnTaskPriority } from "@/generated/prisma/client";
import { exportTableToCSV } from "@/components/tablecn/lib/export";
import { deleteTasks, updateTasks } from "@/components/tablecn/actions/actions";
import {
  TASK_STATUS_VALUES,
  TASK_PRIORITY_VALUES,
  getStatusLabel,
  getPriorityLabel,
} from "@/components/tablecn/lib/utils";

const actions = [
  "update-status",
  "update-priority",
  "export",
  "delete",
] as const;

type Action = (typeof actions)[number];

interface TasksTableActionBarProps {
  table: Table<TablecnTask>;
}

export function TasksTableActionBar({ table }: TasksTableActionBarProps) {
  const rows = table.getFilteredSelectedRowModel().rows;
  const [isPending, startTransition] = React.useTransition();
  const [currentAction, setCurrentAction] = React.useState<Action | null>(null);

  const getIsActionPending = React.useCallback(
    (action: Action) => isPending && currentAction === action,
    [isPending, currentAction],
  );

  const onTaskUpdate = React.useCallback(
    ({
      field,
      value,
    }: {
      field: "status" | "priority";
      value: TablecnTaskStatus | TablecnTaskPriority;
    }) => {
      setCurrentAction(
        field === "status" ? "update-status" : "update-priority",
      );
      startTransition(async () => {
        const { error } = await updateTasks({
          ids: rows.map((row) => row.original.id),
          [field]: value,
        });

        if (error) {
          toast.error(error);
          return;
        }
        toast.success("Tasks updated");
      });
    },
    [rows],
  );

  const onTaskExport = React.useCallback(() => {
    setCurrentAction("export");
    startTransition(() => {
      exportTableToCSV(table, {
        excludeColumns: ["select", "actions"],
        onlySelected: true,
      });
    });
  }, [table]);

  const onTaskDelete = React.useCallback(() => {
    setCurrentAction("delete");
    startTransition(async () => {
      const { error } = await deleteTasks({
        ids: rows.map((row) => row.original.id),
      });

      if (error) {
        toast.error(error);
        return;
      }
      table.toggleAllRowsSelected(false);
    });
  }, [rows, table]);

  return (
    <DataTableActionBar table={table} visible={rows.length > 0}>
      <DataTableActionBarSelection table={table} />
      <Separator
        orientation="vertical"
        className="hidden data-[orientation=vertical]:h-5 sm:block"
      />
      <div className="flex items-center gap-1.5">
        <Select
          onValueChange={(value: TablecnTaskStatus | null) => {
            if (value) onTaskUpdate({ field: "status", value });
          }}
        >
          <SelectPrimitive.Trigger
            render={
              <DataTableActionBarAction
                size="icon"
                tooltip="Update status"
                isPending={getIsActionPending("update-status")}
              />
            }
          >
            <CheckCircle2 />
          </SelectPrimitive.Trigger>
          <SelectContent align="center">
            <SelectGroup>
              {TASK_STATUS_VALUES.map((status) => (
                <SelectItem key={status} value={status}>
                  {getStatusLabel(status)}
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>
        <Select
          onValueChange={(value: TablecnTaskPriority | null) => {
            if (value) onTaskUpdate({ field: "priority", value });
          }}
        >
          <SelectPrimitive.Trigger
            render={
              <DataTableActionBarAction
                size="icon"
                tooltip="Update priority"
                isPending={getIsActionPending("update-priority")}
              />
            }
          >
            <ArrowUp />
          </SelectPrimitive.Trigger>
          <SelectContent align="center">
            <SelectGroup>
              {TASK_PRIORITY_VALUES.map((priority) => (
                <SelectItem key={priority} value={priority}>
                  {getPriorityLabel(priority)}
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>
        <DataTableActionBarAction
          size="icon"
          tooltip="Export tasks"
          isPending={getIsActionPending("export")}
          onClick={onTaskExport}
        >
          <Download />
        </DataTableActionBarAction>
        <DataTableActionBarAction
          size="icon"
          tooltip="Delete tasks"
          isPending={getIsActionPending("delete")}
          onClick={onTaskDelete}
        >
          <Trash2 />
        </DataTableActionBarAction>
      </div>
    </DataTableActionBar>
  );
}
