// =============================================================================
// Structured Logger — Thin wrapper for server-side logging.
// Replace with pino/winston when logging requirements grow.
// =============================================================================

type LogLevel = "debug" | "info" | "warn" | "error";

interface LogEntry {
  level: LogLevel;
  message: string;
  timestamp: string;
  details?: Record<string, unknown>;
}

function formatEntry(level: LogLevel, message: string, details?: unknown): LogEntry {
  return {
    level,
    message,
    timestamp: new Date().toISOString(),
    details: details instanceof Error
      ? { error: details.message, stack: details.stack }
      : (details as Record<string, unknown> | undefined),
  };
}

function log(level: LogLevel, message: string, details?: unknown): void {
  const entry = formatEntry(level, message, details);
  const json = JSON.stringify(entry);

  if (level === "error") {
    process.stderr.write(json + "\n");
  } else {
    process.stdout.write(json + "\n");
  }
}

export const logger = {
  debug: (message: string, details?: unknown) => log("debug", message, details),
  info: (message: string, details?: unknown) => log("info", message, details),
  warn: (message: string, details?: unknown) => log("warn", message, details),
  error: (message: string, details?: unknown) => log("error", message, details),
};
