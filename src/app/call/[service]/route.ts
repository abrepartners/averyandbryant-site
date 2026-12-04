import { NextRequest, NextResponse } from "next/server";
import { CALL_DESTINATIONS } from "@/lib/booking-paths";
export async function GET(_request: NextRequest, { params }: { params: Promise<{ service: string }> }) {
  const { service } = await params;
  if (!Object.hasOwn(CALL_DESTINATIONS, service)) return new NextResponse("Not found", { status: 404 });
  return NextResponse.redirect(CALL_DESTINATIONS[service as keyof typeof CALL_DESTINATIONS]);
}
