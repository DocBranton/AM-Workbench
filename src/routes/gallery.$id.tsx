import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { formatStamp } from "@/lib/cad/catalog";
import { useCad } from "@/lib/cad/store";
import { PrintPanel } from "@/components/project/PrintPanel";
import { AppShell } from "@/components/shell/AppShell";
import { Button, Pill } from "@/components/ui";
import { ModelViewer } from "@/components/viewer/ModelViewer";

export const Route = createFileRoute("/gallery/$id")({ component: GalleryRoute });

function GalleryRoute() {
  const { id } = Route.useParams();
  const project = useCad((s) => s.projects.find((item) => item.id === id));
  const like = useCad((s) => s.toggleLike);
  const comment = useCad((s) => s.addComment);
  const [text, setText] = useState("");
  if (!project) {
    return (
      <AppShell>
        <div className="p-6">
          <p>That part is not in the gallery.</p>
          <Link to="/community" search={{ category: "" }} className="text-primary">Back to community</Link>
        </div>
      </AppShell>
    );
  }
  return (
    <AppShell>
      <div className="space-y-4 p-3 md:p-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs tracking-widest text-muted uppercase">{project.category} · {project.owner}</p>
            <h1 className="font-display text-4xl">{project.name}</h1>
            <p className="max-w-2xl text-muted">{project.summary}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {project.fileFormat && <Pill>{project.fileFormat}</Pill>}
            {project.printReady && <Pill tone="ok">Print-ready</Pill>}
            <Button tone={project.liked ? "primary" : "line"} onClick={() => like(project.id)}>{project.likes} likes</Button>
          </div>
        </div>
        <div className="grid gap-4 lg:grid-cols-2">
          <img src={project.hero} alt={project.name} className="w-full rounded-md border border-line object-cover" />
          <ModelViewer projectId={project.id} />
        </div>
        <h2 className="font-display text-2xl">Slice for a listed printer</h2>
        <PrintPanel project={project} />
        <section className="max-w-2xl space-y-3">
          <h2 className="font-display text-2xl">Comments</h2>
          {project.comments.map((item) => (
            <article key={item.id} className="rounded-md border border-line bg-surface p-3">
              <p className="text-sm text-muted">{item.author} · {formatStamp(item.at)}</p>
              <p>{item.text}</p>
            </article>
          ))}
          <form
            className="flex gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              if (!text.trim()) return;
              comment(project.id, text.trim());
              setText("");
            }}
          >
            <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Add a shop note" className="min-h-11 flex-1 rounded-md border border-line bg-bg-deep px-3" />
            <Button type="submit" tone="line">Comment</Button>
          </form>
        </section>
      </div>
    </AppShell>
  );
}
