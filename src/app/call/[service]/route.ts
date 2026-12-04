import { NextRequest } from "next/server";
import { callResponse } from "@/lib/call-redirect";

export async function GET(request: NextRequest, { params }: { params: Promise<{ service: string }> }) {
  const { service } = await params;
  return callResponse(service, request.nextUrl.searchParams);
}
