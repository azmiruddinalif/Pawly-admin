import createClient, { type Middleware } from "openapi-fetch";
import type { components, paths } from "./schema";

/**
 * Typed client for the Pawly backend. Types come from the backend's OpenAPI
 * spec (`openapi.json`); regenerate them with `npm run api:types`.
 */
export const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "";

/** True when no backend URL is configured: screens fall back to sample data. */
export const USE_SAMPLE_DATA = API_BASE_URL === "";

export type Schemas = components["schemas"];

export type ApiErrorBody = Schemas["ErrorResponseDto"];

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly body: unknown,
  ) {
    const message =
      typeof body === "object" && body !== null && "message" in body
        ? String((body as { message: unknown }).message)
        : `Request failed with ${status}`;
    super(message);
    this.name = "ApiError";
  }
}

const authMiddleware: Middleware = {
  onRequest({ request }) {
    // Admin sign-in (KAN-173) will store the access token; attach it when present.
    if (typeof window !== "undefined") {
      const token = window.sessionStorage.getItem("pawly.admin.accessToken");
      if (token) request.headers.set("Authorization", `Bearer ${token}`);
    }
    return request;
  },
};

export const api = createClient<paths>({ baseUrl: API_BASE_URL });
api.use(authMiddleware);

/**
 * Unwraps the backend's `{ success, message, data }` envelope and throws an
 * `ApiError` for non-2xx responses, so it can be used directly as a queryFn.
 */
export async function unwrap<T>(
  request: Promise<{ data?: { data: T }; error?: unknown; response: Response }>,
): Promise<T> {
  const { data, error, response } = await request;
  if (error !== undefined || !data) throw new ApiError(response.status, error);
  return data.data;
}
