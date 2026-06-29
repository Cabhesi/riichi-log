type LiveClient = {
  enqueue: (payload: string) => void;
};

type LiveState = {
  snapshots: Map<string, unknown>;
  clients: Map<string, Set<LiveClient>>;
};

export const liveState: LiveState =
  (globalThis as typeof globalThis & { __riichiLiveState?: LiveState })
    .__riichiLiveState ??
  {
    snapshots: new Map<string, unknown>(),
    clients: new Map<string, Set<LiveClient>>(),
  };

(globalThis as typeof globalThis & { __riichiLiveState?: LiveState })
  .__riichiLiveState = liveState;

export function createLiveStream(request: Request, streamId: string): Response {
  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    start(controller) {
      const client: LiveClient = {
        enqueue(payload) {
          controller.enqueue(encoder.encode(`data: ${payload}\n\n`));
        },
      };
      const clients = liveState.clients.get(streamId) ?? new Set<LiveClient>();
      clients.add(client);
      liveState.clients.set(streamId, clients);
      const heartbeat = setInterval(() => {
        controller.enqueue(encoder.encode(": heartbeat\n\n"));
      }, 30000);
      const cleanup = () => {
        clearInterval(heartbeat);
        clients.delete(client);
      };
      request.signal.addEventListener("abort", cleanup, { once: true });

      const snapshot = liveState.snapshots.get(streamId);
      if (snapshot) {
        client.enqueue(JSON.stringify(snapshot));
      } else {
        controller.enqueue(encoder.encode(": connected\n\n"));
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "Content-Type": "text/event-stream; charset=utf-8",
    },
  });
}

export async function publishLiveSnapshot(
  streamId: string,
  request: Request
): Promise<Response> {
  const snapshot = {
    ...(await request.json()),
    updatedAt: Date.now(),
  };
  liveState.snapshots.set(streamId, snapshot);

  const payload = JSON.stringify(snapshot);
  for (const client of liveState.clients.get(streamId) ?? []) {
    client.enqueue(payload);
  }

  return Response.json({ ok: true });
}
