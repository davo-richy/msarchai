export type Route = "workspace" | "history";

export type SectionStatus = "idle" | "loading" | "done" | "error";

export interface SectionState {
  status: SectionStatus;
  text: string;
  error?: string;
  elapsedMs?: number;
  updatedAt?: string;
}

export type SectionMap = Record<string, SectionState>;

export interface StoredSection {
  text: string;
  elapsedMs?: number;
}

export interface Blueprint {
  id: string;
  title: string;
  concept: string;
  stack: string;
  deepThink: boolean;
  createdAt: string;
  updatedAt: string;
  sections: Record<string, StoredSection>;
}

export interface Draft {
  concept: string;
  stack: string;
  title: string;
  deepThink: boolean;
}
