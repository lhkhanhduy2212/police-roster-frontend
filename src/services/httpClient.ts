import axios, { type InternalAxiosRequestConfig, type AxiosError } from "axios";
import { logger } from "@/utils/logger";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8080";

export const httpClient = axios.create({
  baseURL: API_BASE_URL,
  // Removed withCredentials since we're using Bearer tokens instead of cookies
  responseType: "json",
  responseEncoding: "utf8",
  headers: {
    "Content-Type": "application/json; charset=utf-8",
    Accept: "application/json; charset=utf-8",
  },
  transformResponse: [
    (data) => {
      // Ensure UTF-8 decoding for string responses
      if (typeof data === "string") {
        try {
          // If it's already a JSON string, parse it
          return JSON.parse(data);
        } catch {
          // If parsing fails, return as-is (might be plain text)
          return data;
        }
      }
      // If it's already an object (axios auto-parsed JSON), return as-is
      return data;
    },
  ],
});

const shouldLog = () =>
  typeof window !== "undefined" && process.env.NODE_ENV !== "production";

const MODULE = "API";
const ACCESS_TOKEN_KEY = "accessToken";

// Store request start times for duration calculation
const requestTimers = new Map<string, number>();

httpClient.interceptors.request.use(
  (config) => {
    const method = config.method?.toUpperCase() ?? "GET";
    const requestId = `${method}_${config.url}_${Date.now()}`;
    
    // Store request start time
    requestTimers.set(requestId, Date.now());
    (config as InternalAxiosRequestConfig & { __requestId?: string }).__requestId = requestId;
    
    // Inject Bearer token from localStorage
    if (typeof window !== "undefined") {
      const token = window.localStorage.getItem(ACCESS_TOKEN_KEY);
      if (token && config.headers) {
        config.headers.Authorization = `Bearer ${token}`;
        if (shouldLog()) {
          logger.debug(MODULE, "AUTH_TOKEN_INJECTED", {
            url: config.url,
            hasToken: !!token,
          });
        }
      } else if (shouldLog() && config.url?.includes("/auth/me")) {
        logger.warn(MODULE, "NO_TOKEN_FOR_AUTH_REQUEST", {
          url: config.url,
        });
      }
    }
    
    if (shouldLog()) {
      // Build full URL with query string for better debugging
      let fullUrl = config.url || "";
      if (config.params && Object.keys(config.params).length > 0) {
        const queryString = new URLSearchParams(config.params as Record<string, string>).toString();
        fullUrl = `${fullUrl}${fullUrl.includes("?") ? "&" : "?"}${queryString}`;
      }
      
      // Log request with method and URL using apiRequest
      logger.apiRequest(MODULE, `${method} ${fullUrl}`);
      
      // Log params if present
      if (config.params && Object.keys(config.params).length > 0) {
        logger.apiRequest(MODULE, "Params", config.params);
      }
      
      // Log body if present
      if (config.data) {
        logger.apiRequest(MODULE, "Body", config.data);
      }
    }
  // Multipart: bỏ Content-Type mặc định để axios/browser tự set boundary
    if (config.data instanceof FormData && config.headers) {
      delete config.headers["Content-Type"];
      delete config.headers["content-type"];
    }

    // Đảm bảo Content-Type có charset UTF-8 (chỉ cho JSON body)
    if (config.headers && config.data && typeof config.data === "object" && !(config.data instanceof FormData)) {
      config.headers["Content-Type"] = "application/json; charset=utf-8";
    }
    return config;
  },
  (error: AxiosError) => {
    logger.error(MODULE, "REQUEST_INTERCEPTOR_ERROR", {
      status: error.response?.status,
      message: error.message,
      url: error.config?.url,
    });
    return Promise.reject(error);
  },
);

httpClient.interceptors.response.use(
  (response) => {
    const requestId = (response.config as InternalAxiosRequestConfig & { __requestId?: string })?.__requestId;
    const startTime = requestId ? requestTimers.get(requestId) : null;
    
    if (shouldLog()) {
      // Calculate duration
      let durationText = "";
      if (startTime && requestId) {
        const duration = Date.now() - startTime;
        durationText = `(+${duration}ms)`;
        requestTimers.delete(requestId);
      }
      
      const method = response.config?.method?.toUpperCase() ?? "GET";
      const url = response.config?.url || "";
      const status = response.status;
      
      // Color code based on status
      const statusColor = status >= 200 && status < 300 ? "✅" : status >= 400 ? "❌" : "⚠️";
      
      logger.apiResponse(MODULE, `${statusColor} ${method} ${url} ${durationText}`, {
        status,
      });
    }
    
    // Ensure Content-Type header includes charset=utf-8
    const contentType = response.headers["content-type"] || response.headers["Content-Type"];
    if (typeof contentType === "string" && !contentType.toLowerCase().includes("charset")) {
      response.headers["content-type"] = `${contentType}; charset=utf-8`;
    }
    
    // Axios with responseType: "json" and responseEncoding: "utf8" 
    // automatically handles UTF-8 decoding, so no manual decoding needed
    
    return response;
  },
  (error: AxiosError) => {
    const requestId = (error.config as InternalAxiosRequestConfig & { __requestId?: string })?.__requestId;
    const startTime = requestId ? requestTimers.get(requestId) : null;
    
    // Calculate duration
    let durationText = "";
    if (startTime && requestId) {
      const duration = Date.now() - startTime;
      durationText = `(+${duration}ms)`;
      requestTimers.delete(requestId);
    }
    
    const status = error.response?.status ?? "NO_RESPONSE";
    const url =
      error.config?.url ??
      (typeof error.config?.baseURL === "string" ? error.config.baseURL : "UNKNOWN_URL");
    const method = error.config?.method?.toUpperCase() ?? "UNKNOWN";
    const code = (error as { code?: string }).code ?? "NO_CODE";
    const message = error.message ?? "Unknown error";

    // Skip logging 401 errors for /api/auth/me - it's a normal response when checking session
    const isSessionCheck = url?.includes("/api/auth/me");
    const shouldSkipLogging = status === 401 && isSessionCheck;

    if (shouldLog() && !shouldSkipLogging) {
      const errorDataObj = error.response?.data as { message?: string; error?: unknown } | undefined;
      const errorMessage = errorDataObj?.message || message;
      const backendError = errorDataObj?.error;
      
      // Log main error with status and URL
      logger.error(MODULE, `❌ ${method} ${url} ${durationText}`, {
        status: status !== "NO_RESPONSE" ? status : undefined,
        message: errorMessage,
        error: backendError,
        code: code !== "NO_CODE" ? code : undefined,
      });
      
      // Log full error data if available and not too large
      if (error.response?.data) {
        const errorData = error.response.data;
        const dataStr = JSON.stringify(errorData);
        
        if (dataStr.length <= 1000) {
          logger.debug(MODULE, "Error Details", errorData);
      } else {
          logger.debug(MODULE, "Error Details (truncated)", {
            message: typeof errorData === "object" && errorData !== null && "message" in errorData
              ? (errorData as { message?: string }).message
              : "Response too large",
            size: dataStr.length,
          });
        }
      }
    }
    
    if (error.response?.status === 401 && typeof window !== "undefined") {
      // For /api/auth/me, don't clear token or redirect - it's just a session check
      // For other endpoints, clear token and redirect to login
      if (!isSessionCheck) {
        // Clear access token from localStorage
        window.localStorage.removeItem(ACCESS_TOKEN_KEY);
        
        // Dispatch unauthorized event (for components listening to it)
        window.dispatchEvent(new Event("prs:unauthorized"));
        
        // Redirect to login page
        if (window.location.pathname !== "/login") {
          window.location.href = "/login";
        }
      }
    }
    return Promise.reject(error);
  },
);


