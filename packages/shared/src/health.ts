export type BindingCheckStatus = "ok" | "error";

export interface BindingCheck {
  status: BindingCheckStatus;
  latencyMs: number;
  error?: string;
}

export interface HealthResponse {
  status: BindingCheckStatus;
  timestamp: string;
  checks: {
    d1: BindingCheck;
    kv: BindingCheck;
    r2: BindingCheck;
  };
}
