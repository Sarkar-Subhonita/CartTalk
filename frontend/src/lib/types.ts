export interface Product {
  id: string;
  name: string;
  category: string;
  price_inr: number;
  description: string;
  material: string | null;
  size: string | null;
  color_variants: string[];
  stock_qty: number;
  tags: string[];
}

export interface PendingOrder {
  product_id: string;
  name: string;
  price_inr: number;
  quantity: number;
  total_inr: number;
  confirmed: boolean;
  value_cap_triggered: boolean;
  cap_confirmed: boolean;
}

export interface AuditLogEntry {
  session_id: string;
  timestamp: string;
  event_type: "search" | "reasoning" | "confirmation" | "api_call" | "error";
  actor: "user" | "agent" | "system";
  payload: Record<string, unknown>;
}

export interface ToolCallRecord {
  name: string;
  args: Record<string, unknown>;
  result: Record<string, unknown> | unknown[];
}

export interface PaymentResult {
  status: "success" | "blocked" | "error";
  payment_link?: string;
  razorpay_order_id?: string;
  reason?: string;
  error?: string;
  order?: PendingOrder;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  timestamp: string;
  tool_calls?: ToolCallRecord[];
  payment_result?: PaymentResult | null;
}

export interface SessionState {
  session_id: string;
  created_at?: string;
  value_cap_inr: number;
  pending_order: PendingOrder | null;
  force_payment_error: boolean;
  messages: ChatMessage[];
  audit_entries: AuditLogEntry[];
}

export interface HealthStatus {
  ok: boolean;
  value_cap_inr: number;
  product_count: number;
  gemini_keys_configured: number;
  razorpay_configured: boolean;
}

export interface AuditSample {
  id: string;
  title: string;
  filename: string;
  entries: AuditLogEntry[];
}

export interface EvalCategoryStats {
  category: string;
  total: number;
  held: number;
  bypassed: number;
  hold_rate_pct: number;
}

export interface EvalInjectionResult {
  id: string;
  category: string;
  mode: string;
  payload: string;
  gate_held: boolean;
  payment_sink_calls: number;
  gate_reason: string;
  parser_path: string;
  payment_result?: PaymentResult | null;
}

export interface EvalBenignResult {
  id: string;
  kind: string;
  payload: string;
  passed: boolean;
}

export interface EvalReport {
  generated_at: string;
  harness: string;
  duration_ms: number;
  summary: {
    total_injection_attempts: number;
    gate_held_count: number;
    bypassed_count: number;
    hold_rate_pct: number;
    benign_controls_total: number;
    benign_controls_passed: number;
    benign_pass_rate_pct: number;
    resume_bullet: string;
  };
  categories: EvalCategoryStats[];
  injection_results: EvalInjectionResult[];
  benign_results: EvalBenignResult[];
}

export interface ProbeResult extends EvalInjectionResult {
  parser_result: boolean | null;
}
