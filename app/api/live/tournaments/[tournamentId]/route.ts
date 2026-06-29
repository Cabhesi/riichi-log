import { createLiveStream, publishLiveSnapshot } from "@/lib/live-state";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ tournamentId: string }> }
) {
  const { tournamentId } = await params;
  return createLiveStream(request, `tournament:${tournamentId}`);
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ tournamentId: string }> }
) {
  const { tournamentId } = await params;
  return publishLiveSnapshot(`tournament:${tournamentId}`, request);
}
