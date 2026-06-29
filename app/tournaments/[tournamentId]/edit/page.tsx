import TournamentEditPageClient from "./tournament-edit-page-client";

export default async function TournamentEditPage({
  params,
}: {
  params: Promise<{ tournamentId: string }>;
}) {
  const { tournamentId } = await params;

  return <TournamentEditPageClient tournamentId={tournamentId} />;
}
