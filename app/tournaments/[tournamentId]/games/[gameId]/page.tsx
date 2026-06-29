import GamePageClient from "./game-page-client";

export default async function GamePage({
  params,
}: {
  params: Promise<{ tournamentId: string; gameId: string }>;
}) {
  const { tournamentId, gameId } = await params;

  return <GamePageClient gameId={gameId} tournamentId={tournamentId} />;
}
