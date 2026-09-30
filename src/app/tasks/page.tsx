"use client";

import { useEffect } from "react";
import { useCRM } from "@/components/layout/crm-shell";
import { TasksViewContent } from "@/components/tasks/tasks-view-content";

export default function TasksPage() {
  const { setActiveTab } = useCRM();

  useEffect(() => {
    setActiveTab("tasks");
  }, [setActiveTab]);

  return <TasksViewContent />;
}
