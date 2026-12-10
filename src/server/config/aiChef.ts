export const AI_CHEF_CONFIG = {
  /**
   * Override via GEMINI_CHEF_MODEL on the server.
   * Measured in container benchmark:
   * - gemini-4-hydrogen responds in ~2.9s (fits 20s SLA reliably).
   * - gemini-3.8-flash took ~59.3s for a trivial prompt, exceeding the 20s SLA.
   */
  model: process.env.GEMINI_CHEF_MODEL?.trim() || 'gemini-4-hydrogen',
  fallbackModel: process.env.GEMINI_CHEF_FALLBACK_MODEL?.trim() || 'gemini-3.5-flash-lite',
  timeoutMs: 20_000,
  maxHistoryMessages: 8,
} as const;
