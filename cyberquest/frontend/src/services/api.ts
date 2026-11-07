const DEFAULT_API_BASE_URL = "http://localhost:8080";

export class ApiError extends Error {
  readonly status?: number;
  readonly path?: string;
  /** Raw backend error body, truncated; never rendered to Family users. */
  readonly detail?: string;
  readonly errorCode?: string;
  readonly messageRo?: string;
  readonly messageEn?: string;

  constructor(
    message: string,
    options: {
      status?: number;
      path?: string;
      cause?: unknown;
      detail?: string;
      errorCode?: string;
      messageRo?: string;
      messageEn?: string;
    } = {},
  ) {
    super(message, { cause: options.cause });
    this.name = "ApiError";
    this.status = options.status;
    this.path = options.path;
    this.detail = options.detail;
    this.errorCode = options.errorCode;
    this.messageRo = options.messageRo;
    this.messageEn = options.messageEn;
  }
}

export function getApiBaseUrl(): string {
  const configured = import.meta.env.VITE_API_BASE_URL?.trim();
  if (configured) {
    return configured.replace(/\/+$/, "");
  }
  // Dev uses the Vite /api proxy; production is served by the backend.
  if (typeof window !== "undefined") {
    return window.location.origin;
  }
  return DEFAULT_API_BASE_URL;
}

/** Localized backend error message when the contract provides one. */
export function localizedApiMessage(
  error: unknown,
  language: "ro" | "en",
): string | null {
  if (!(error instanceof ApiError)) {
    return null;
  }
  const message = language === "ro" ? error.messageRo : error.messageEn;
  return message?.trim() || null;
}

export function isMockDataEnabled(): boolean {
  const flag = import.meta.env.VITE_USE_MOCKS?.trim().toLowerCase();
  return flag !== "false";
}

const MUTATING_METHODS = new Set(["POST", "PUT", "DELETE"]);

interface ApiRequestOptions extends RequestInit {
  /** Binary artifacts use the same error handling and base URL as JSON APIs. */
  responseType?: "json" | "blob";
  /** Serialized as JSON with the matching Content-Type header. */
  json?: unknown;
}

/**
 * Single entry point for backend calls. Endpoint paths must be added only
 * after they are confirmed against the Spring Boot contract.
 */
export async function apiRequest<T>(
  path: string,
  options: ApiRequestOptions = {},
): Promise<T> {
  const baseUrl = getApiBaseUrl();
  const { json, responseType = "json", headers: rawHeaders, ...init } = options;

  let url: string;
  try {
    url = new URL(path, `${baseUrl}/`).toString();
  } catch (cause) {
    throw new ApiError(`Invalid API URL for "${path}".`, { path, cause });
  }

  const method = (
    init.method ?? (json !== undefined ? "POST" : "GET")
  ).toUpperCase();
  const headers = new Headers(rawHeaders);
  if (!headers.has("Accept")) {
    headers.set("Accept", "application/json");
  }

  let body = init.body;
  if (json !== undefined) {
    if (!headers.has("Content-Type")) {
      headers.set("Content-Type", "application/json");
    }
    body = JSON.stringify(json);
  }

  // Centralized backend confirmation requirement for every mutating request.
  if (MUTATING_METHODS.has(method)) {
    headers.set("X-CyberQuest-Confirm", "1");
  }

  let response: Response;
  try {
    response = await fetch(url, { ...init, method, headers, body });
  } catch (cause) {
    throw new ApiError(`Could not reach the API at ${baseUrl}.`, {
      path,
      cause,
    });
  }

  if (!response.ok) {
    let detail = "";
    let errorCode: string | undefined;
    let messageRo: string | undefined;
    let messageEn: string | undefined;
    try {
      detail = (await response.text()).trim().slice(0, 2000);
      if (detail) {
        const parsed: unknown = JSON.parse(detail);
        if (parsed && typeof parsed === "object") {
          const record = parsed as Record<string, unknown>;
          errorCode =
            typeof record.error_code === "string"
              ? record.error_code
              : undefined;
          messageRo =
            typeof record.message_ro === "string"
              ? record.message_ro
              : undefined;
          messageEn =
            typeof record.message_en === "string"
              ? record.message_en
              : undefined;
        }
      }
    } catch {
      // The response body is diagnostic only; the status remains authoritative.
    }
    throw new ApiError(
      `Request to ${path} failed with HTTP ${response.status}.`,
      {
        status: response.status,
        path,
        detail: detail || undefined,
        errorCode,
        messageRo,
        messageEn,
      },
    );
  }

  if (response.status === 204 || response.status === 205) {
    return undefined as T;
  }

  if (responseType === "blob") {
    return (await response.blob()) as T;
  }

  const text = await response.text();
  if (!text.trim()) {
    return undefined as T;
  }

  try {
    return JSON.parse(text) as T;
  } catch (cause) {
    throw new ApiError(`Response from ${path} was not valid JSON.`, {
      status: response.status,
      path,
      cause,
    });
  }
}
