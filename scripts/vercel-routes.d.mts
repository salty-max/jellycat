// Types for vercel-routes.mjs, which scripts/serve.mjs (plain Node) and the tests share.
export type Condition = { type: "header" | "cookie" | "query" | "host"; key?: string; value?: string };
export type RouteRule = { src: string; dest?: string; status?: number; headers?: Record<string, string>; continue?: boolean; caseSensitive?: boolean; has?: Condition[]; missing?: Condition[] };
export type Route = RouteRule | { handle: string };
export type RequestHeaders = Record<string, string | undefined>;
export function phases(routes: readonly Route[]): { main: RouteRule[]; error: RouteRule[] };
export function before(main: readonly RouteRule[], headers: RequestHeaders, path: string): { headers: Record<string, string>; status: number | undefined; rewrite: string | undefined };
export function afterMiss(error: readonly RouteRule[], headers: RequestHeaders, path: string): { file: string; status: number } | undefined;
