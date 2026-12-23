import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/shell/AppShell";
import { ExperimentalWorkspace } from "@/components/project/ComponentRegister";
import { EXPERIMENT_ID, LIBRARY_ID } from "@/lib/components/register";
import { ProjectScreen } from "@/components/project/ProjectScreen";

export const Route = createFileRoute("/project/$id")({
  component: ProjectRoute,
});

function ProjectRoute() {
  const { id } = Route.useParams();
  return (
    <AppShell>
      {id === EXPERIMENT_ID || id === LIBRARY_ID ? <ExperimentalWorkspace library={id === LIBRARY_ID} /> : <ProjectScreen id={id} />}
    </AppShell>
  );
}
