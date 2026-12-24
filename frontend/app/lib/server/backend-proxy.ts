export async function forwardBackendRequest(request: Request, backendPath: string) {
  const configuredBaseUrl =
    process.env.BACKEND_API_BASE_URL || process.env.NEXT_PUBLIC_API_BASE_URL;
  if (!configuredBaseUrl) {
    return Response.json(
      { message: "ยังไม่ได้ตั้งค่า BACKEND_API_BASE_URL" },
      { status: 500 },
    );
  }

  const baseUrl = configuredBaseUrl.trim().replace(/\/+$/, "");
  let parsedBaseUrl: URL;
  try {
    parsedBaseUrl = new URL(baseUrl);
  } catch {
    return Response.json({ message: "BACKEND_API_BASE_URL ไม่ใช่ URL ที่ถูกต้อง" }, { status: 500 });
  }
  if (parsedBaseUrl.protocol !== "http:" && parsedBaseUrl.protocol !== "https:") {
    return Response.json({ message: "BACKEND_API_BASE_URL ต้องใช้ HTTP หรือ HTTPS" }, { status: 500 });
  }

  const headers = new Headers({ Accept: "application/json" });
  const authorization = request.headers.get("authorization");
  const contentType = request.headers.get("content-type");
  if (authorization) headers.set("authorization", authorization);
  if (contentType) headers.set("content-type", contentType);

  const body =
    request.method === "GET" || request.method === "HEAD"
      ? undefined
      : await request.arrayBuffer();

  let backendResponse: Response;
  try {
    backendResponse = await fetch(`${baseUrl}${backendPath}`, {
      method: request.method,
      headers,
      body,
      cache: "no-store",
      redirect: "manual",
    });
  } catch (cause) {
    console.error("Backend proxy request failed", { backendPath, cause });
    return Response.json(
      { message: "เชื่อมต่อ backend ไม่ได้ กรุณาตรวจสอบ URL และสถานะ server" },
      { status: 502 },
    );
  }

  const responseHeaders = new Headers({ "Cache-Control": "no-store" });
  const backendContentType = backendResponse.headers.get("content-type");
  if (backendContentType) responseHeaders.set("content-type", backendContentType);

  return new Response(backendResponse.body, {
    status: backendResponse.status,
    headers: responseHeaders,
  });
}
