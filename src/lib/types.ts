export type Priority = "URGENT" | "HIGH" | "MEDIUM" | "LOW";

export type TaskStatus = "TODO" | "IN_PROGRESS" | "DONE";

export type EventType = "MEETING" | "SITE_VISIT" | "DEADLINE" | "CALL" | "OTHER";

export type RecurrenceType = "NONE" | "DAILY" | "WEEKLY" | "BIWEEKLY" | "MONTHLY";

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
    websites?: number;
  };
}

export interface Task {
  id: string;
  title: string;
  description?: string | null;
  priority: Priority;
  status: TaskStatus;
  due_date?: string | Date | null;
  business_id?: string | null;
  /** Tarefa-mãe (passo de uma tarefa maior). null/undefined = tarefa principal. */
  parent_id?: string | null;
  /** De quem/de quê estou à espera (texto livre). */
  waiting_for?: string | null;
  /** Desde quando estou à espera. Preenchido = tarefa "à espera". */
  waiting_since?: string | Date | null;
  /** Situação (mini-projeto) a que pertence, se houver. */
  situation_id?: string | null;
  business?: Business | null;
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
  recurrence?: RecurrenceType | string | null;
  recurrence_id?: string | null;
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

export type DealType = "SALE" | "COMMISSION" | "REVENUE" | "CONSULTING" | "OTHER";
export type DealStatus = "COMPLETED" | "PENDING";

export interface Goal {
  id: string;
  title: string;
  description?: string | null;
  quarter: string; // Ex: "Q1 2026", "Q2 2026", etc.
  year: number;
  quarter_number: number;
  completed: boolean;
  completed_at?: string | Date | null;
  target_value?: number | null;
  current_value?: number | null;
  unit?: string | null;
  business_id?: string | null;
  business?: Business | null;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface Deal {
  id: string;
  title: string;
  description?: string | null;
  amount: number;
  date: string | Date;
  type: DealType | string;
  status: DealStatus | string;
  business_id?: string | null;
  business?: Business | null;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface FutureDeal {
  id: string;
  title: string;
  description?: string | null;
  amount: number;
  date: string | Date;
  type: DealType | string;
  status: DealStatus | string;
  business_id?: string | null;
  business?: Business | null;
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

export type WebsiteStatus = "ACTIVE" | "DEVELOPMENT" | "MAINTENANCE" | "INACTIVE";
export type WebsiteCategory = "WEBSITE" | "LANDING_PAGE" | "PORTAL" | "ECOMMERCE" | "OTHER";

export interface Website {
  id: string;
  name: string;
  url: string;
  status: WebsiteStatus | string;
  category?: WebsiteCategory | string | null;
  notes?: string | null;
  order?: number;
  business_id?: string | null;
  business?: Business | null;
  created_at: string | Date;
  updated_at: string | Date;
}

/** Metadados de um documento (o conteúdo binário nunca é enviado nas listagens). */
export interface CrmDocument {
  id: string;
  title: string;
  file_name: string;
  mime_type: string;
  size: number;
  checksum: string;
  business_id?: string | null;
  business?: Business | null;
  drive_path?: string | null;
  drive_synced_at?: string | Date | null;
  deleted_at?: string | Date | null;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface DocumentStorageStatus {
  /** true = pasta do Google Drive encontrada; false = a usar a pasta local de recurso */
  inCloud: boolean;
  /** Documentos ativos ainda sem cópia no Drive */
  pending: number;
}

/** "A Estudar" — coisas para estudar quando houver tempo (não são tarefas). */
export type StudyStatus = "TODO" | "STUDYING" | "DONE";

export interface StudyItem {
  id: string;
  title: string;
  notes?: string | null;
  url?: string | null;
  topic?: string | null;
  status: StudyStatus | string;
  created_at: string | Date;
  updated_at: string | Date;
}

/** "À espera de" — coisas pendentes de terceiros (não são tarefas). */
export interface WaitingItem {
  id: string;
  title: string;
  waiting_for?: string | null;
  business_id?: string | null;
  situation_id?: string | null;
  notes?: string | null;
  since: string | Date;
  resolved_at?: string | Date | null;
  created_at: string | Date;
  updated_at: string | Date;
}

/** "Folhas" — folha de cálculo do CRM. */
export interface Sheet {
  id: string;
  title: string;
  business_id?: string | null;
  situation_id?: string | null;
  data: import("./sheet-engine").SheetData;
  created_at: string | Date;
  updated_at: string | Date;
}

/** "Situações": mini-projetos (ex: "Situação do Bruno") — não são tarefas. */
export type SituationStatus = "OPEN" | "PAUSED" | "CLOSED";
export interface SituationChecklistItem { id: string; text: string; done: boolean }
export interface SituationLogEntry { id: string; at: string; text: string }
export interface Situation {
  id: string;
  title: string;
  business_id?: string | null;
  status: SituationStatus | string;
  contact?: string | null;
  summary?: string | null;
  next_step?: string | null;
  checklist: SituationChecklistItem[];
  log: SituationLogEntry[];
  last_activity: string | Date;
  created_at: string | Date;
  updated_at: string | Date;
}
