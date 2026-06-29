import TournamentPageClient from "./tournament-page-client";

export default async function TournamentPage({
  params,
}: {
  params: Promise<{ tournamentId: string }>;
}) {
  const { tournamentId } = await params;

  return <TournamentPageClient tournamentId={tournamentId} />;
}
