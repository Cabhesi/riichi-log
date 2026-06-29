import WatchTournamentPageClient from "./watch-tournament-page-client";

export default async function WatchTournamentPage({
  params,
}: {
  params: Promise<{ tournamentId: string }>;
}) {
  const { tournamentId } = await params;

  return <WatchTournamentPageClient tournamentId={tournamentId} />;
}
