import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/shell/AppShell";
import { ProjectScreen } from "@/components/project/ProjectScreen";

export const Route = createFileRoute("/project/$id")({
  component: ProjectRoute,
});

function ProjectRoute() {
  const { id } = Route.useParams();
  return (
    <AppShell>
      <ProjectScreen id={id} />
    </AppShell>
  );
}
