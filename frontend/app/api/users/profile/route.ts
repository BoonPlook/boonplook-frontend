import { forwardBackendRequest } from "@/app/lib/server/backend-proxy";

export async function GET(request: Request) {
  return forwardBackendRequest(request, "/api/users/profile");
}

export async function PUT(request: Request) {
  return forwardBackendRequest(request, "/api/users/profile");
}
