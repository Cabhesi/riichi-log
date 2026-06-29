import NewGamePageClient from "./new-game-page-client";

export default async function NewGamePage({
  params,
}: {
  params: Promise<{ tournamentId: string }>;
}) {
  const { tournamentId } = await params;

  return <NewGamePageClient tournamentId={tournamentId} />;
}
