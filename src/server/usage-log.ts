// Usage logging without player content: only operation, model, token counts,
// audio duration and error category (technical-environment.md).

export interface UsageEntry {
  operation: string;
  model: string;
  inputTokens?: number;
  outputTokens?: number;
  audioMs?: number;
  images?: number;
  errorCategory?: string;
  ms?: number;
}

export const logUsage = (entry: UsageEntry): void => {
  console.info(`[usage] ${JSON.stringify(entry)}`);
};
