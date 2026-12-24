import { forwardBackendRequest } from "@/app/lib/server/backend-proxy";

export async function POST(request: Request) {
  return forwardBackendRequest(request, "/api/auth/register");
}
