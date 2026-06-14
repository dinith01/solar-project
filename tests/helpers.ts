import { NextRequest } from "next/server";

export function jsonRequest(url: string, init: { method: string; token?: string; body?: unknown }) {
  const headers = new Headers({ "Content-Type": "application/json" });
  if (init.token) headers.set("Authorization", `Bearer ${init.token}`);

  return new NextRequest(new URL(url, "http://localhost:3000"), {
    method: init.method,
    headers,
    body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
  });
}
