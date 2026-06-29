import { createLiveStream, publishLiveSnapshot } from "@/lib/live-state";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ gameId: string }> }
) {
  const { gameId } = await params;
  return createLiveStream(request, `game:${gameId}`);
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ gameId: string }> }
) {
  const { gameId } = await params;
  return publishLiveSnapshot(`game:${gameId}`, request);
}
