type LogLevel = "debug" | "info" | "warn" | "error" | "apiRequest" | "apiResponse";

export type LoggerModule = string;

const LEVEL_STYLES: Record<
  LogLevel,
  { 
    badge: string; 
    action: string; 
    reset: string; 
    consoleMethod: "log" | "info" | "warn" | "error";
    color: string;
  }
> = {
  debug: {
    badge: "background:#6b7280;color:#ffffff;font-weight:600;padding:2px 6px;border-radius:999px;font-size:11px",
    action: "color:#6b7280;font-weight:500",
    reset: "color:#374151",
    consoleMethod: "log",
    color: "#6b7280", // Gray
  },
  info: {
    badge: "background:#3b82f6;color:#ffffff;font-weight:600;padding:2px 6px;border-radius:999px;font-size:11px",
    action: "color:#1e40af;font-weight:600",
    reset: "color:#1e3a8a",
    consoleMethod: "info",
    color: "#3b82f6", // Blue
  },
  warn: {
    badge: "background:#f59e0b;color:#ffffff;font-weight:600;padding:2px 6px;border-radius:999px;font-size:11px",
    action: "color:#d97706;font-weight:600",
    reset: "color:#92400e",
    consoleMethod: "warn",
    color: "#f59e0b", // Orange
  },
  error: {
    badge: "background:#ef4444;color:#ffffff;font-weight:600;padding:2px 6px;border-radius:999px;font-size:11px",
    action: "color:#dc2626;font-weight:600",
    reset: "color:#991b1b",
    consoleMethod: "error",
    color: "#ef4444", // Red
  },
  apiRequest: {
    badge: "background:#06b6d4;color:#ffffff;font-weight:600;padding:2px 6px;border-radius:999px;font-size:11px",
    action: "color:#0891b2;font-weight:600",
    reset: "color:#0e7490",
    consoleMethod: "log",
    color: "#06b6d4", // Cyan
  },
  apiResponse: {
    badge: "background:#ec4899;color:#ffffff;font-weight:600;padding:2px 6px;border-radius:999px;font-size:11px",
    action: "color:#db2777;font-weight:600",
    reset: "color:#be185d",
    consoleMethod: "log",
    color: "#ec4899", // Pink
  },
};

const isDevelopment = () =>
  typeof window !== "undefined" && process.env.NODE_ENV === "development";

const isProduction = () =>
  typeof window !== "undefined" && process.env.NODE_ENV === "production";

/**
 * Get formatted timestamp (HH:mm:ss)
 */
const getTimestamp = (): string => {
  const now = new Date();
  const hours = String(now.getHours()).padStart(2, "0");
  const minutes = String(now.getMinutes()).padStart(2, "0");
  const seconds = String(now.getSeconds()).padStart(2, "0");
  return `${hours}:${minutes}:${seconds}`;
};

/**
 * Check if a log level should be shown based on environment
 */
const shouldShowLog = (level: LogLevel): boolean => {
  // In production, only show warn and error
  if (isProduction()) {
    return level === "warn" || level === "error";
  }
  // In development, show all logs
  return isDevelopment();
};

const logMessage = (
  level: LogLevel,
  module: LoggerModule,
  action: string,
  data?: unknown,
) => {
  // Skip logging in production for debug/info
  if (!shouldShowLog(level)) {
    return;
  }

  // Skip if window is undefined (SSR)
  if (typeof window === "undefined") {
    return;
  }

  const styles = LEVEL_STYLES[level];
  const consoleMethod = styles.consoleMethod;
  const timestamp = getTimestamp();
  const timestampStyle = "color:#9ca3af;font-size:11px;font-weight:400";
  const moduleLabel = `[${module}]`;
  const actionLabel = action;

  // Format data for display - skip empty objects to avoid cluttering console
  const hasData = data !== undefined && 
                  data !== null && 
                  !(typeof data === "object" && Object.keys(data).length === 0);

  if (hasData) {
    console[consoleMethod](
      `%c[${timestamp}]%c %c${moduleLabel}%c ${actionLabel}%c`,
      timestampStyle,
      "",
      styles.badge,
      styles.action,
      styles.reset,
      data,
    );
  } else {
    // Log without data when there's nothing meaningful to show
    console[consoleMethod](
      `%c[${timestamp}]%c %c${moduleLabel}%c ${actionLabel}`,
      timestampStyle,
      "",
      styles.badge,
      styles.action,
    );
  }
};

export const logger = {
  debug: (module: LoggerModule, action: string, data?: unknown) =>
    logMessage("debug", module, action, data),
  info: (module: LoggerModule, action: string, data?: unknown) =>
    logMessage("info", module, action, data),
  warn: (module: LoggerModule, action: string, data?: unknown) =>
    logMessage("warn", module, action, data),
  error: (module: LoggerModule, action: string, data?: unknown) =>
    logMessage("error", module, action, data),
  apiRequest: (module: LoggerModule, action: string, data?: unknown) =>
    logMessage("apiRequest", module, action, data),
  apiResponse: (module: LoggerModule, action: string, data?: unknown) =>
    logMessage("apiResponse", module, action, data),
};
