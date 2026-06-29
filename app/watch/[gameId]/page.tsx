import WatchPageClient from "./watch-page-client";

export default async function WatchPage({
  params,
}: {
  params: Promise<{ gameId: string }>;
}) {
  const { gameId } = await params;

  return <WatchPageClient gameId={gameId} />;
}
