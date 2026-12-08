import { createHash, timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";

export function proxy(request: NextRequest) {
  const password = process.env.SAFERIDE_DEMO_PASSWORD;
  if (!password && process.env.NODE_ENV !== "production") return NextResponse.next();

  const headers = { "Cache-Control": "private, no-store" };
  if (!password) {
    return Response.json({ error: "Private demo access is not configured" }, { status: 503, headers });
  }

  const expected = "Basic " + Buffer.from(`demo:${password}`).toString("base64");
  const digest = (value: string) => createHash("sha256").update(value).digest();
  if (!timingSafeEqual(digest(request.headers.get("authorization") ?? ""), digest(expected))) {
    return new Response("Sign in to the SafeRide demo", {
      status: 401,
      headers: { ...headers, "WWW-Authenticate": 'Basic realm="SafeRide demo", charset="UTF-8"' },
    });
  }
  const origin = request.headers.get("origin");
  // Next can normalize a loopback hostname internally. Browsers send the
  // public Host, and TLS-terminating proxies can configure the external origin.
  const publicOrigin = process.env.SAFERIDE_PUBLIC_ORIGIN ??
    `${request.nextUrl.protocol}//${request.headers.get("host")}`;
  if (!["GET", "HEAD", "OPTIONS"].includes(request.method) && origin && origin !== publicOrigin) {
    return Response.json({ error: "Cross-origin writes are disabled" }, { status: 403, headers });
  }
  const response = NextResponse.next();
  response.headers.set("Cache-Control", headers["Cache-Control"]);
  return response;
}

export const config = { matcher: ["/", "/saferide-guide.html", "/api/:path*", "/dashboard/:path*", "/guardian/:path*"] };
