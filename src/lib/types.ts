export type Priority = "URGENT" | "HIGH" | "MEDIUM" | "LOW";

export type TaskStatus = "TODO" | "IN_PROGRESS" | "DONE";

export type EventType = "MEETING" | "SITE_VISIT" | "DEADLINE" | "CALL" | "OTHER";

export interface Business {
  id: string;
  name: string;
  description?: string | null;
  color_code: string;
  created_at?: string | Date;
  _count?: {
    tasks?: number;
    events?: number;
    notes?: number;
  };
}

export interface Task {
  id: string;
  title: string;
  description?: string | null;
  priority: Priority;
  status: TaskStatus;
  due_date?: string | Date | null;
  business_id: string;
  business?: Business;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface Event {
  id: string;
  title: string;
  date: string | Date;
  start_time?: string | null;
  end_time?: string | null;
  type: string;
  business_id?: string | null;
  business?: Business | null;
  created_at: string | Date;
}

export interface Note {
  id: string;
  title: string;
  content: string;
  business_id?: string | null;
  business?: Business | null;
  searchable_index?: string | null;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface WeeklyProgress {
  total: number;
  completed: number;
  inProgress: number;
  percentage: number;
  urgentsRemaining: number;
  streakDays: number;
  xpPoints: number;
  level: number;
}
