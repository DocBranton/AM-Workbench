import { Link } from "@tanstack/react-router";
import { Heart, MessageSquare } from "lucide-react";
import type { Project } from "@/lib/cad/types";
import { Pill } from "./ui";

export function GalleryCard({ project }: { project: Project }) {
  return (
    <Link to="/gallery/$id" params={{ id: project.id }} className="flex flex-col overflow-hidden rounded-md border border-line bg-surface">
      <img src={project.hero} alt={project.name} className="aspect-square w-full object-cover" />
      <div className="flex flex-1 flex-col gap-2 p-3">
        <div className="flex flex-wrap gap-2">
          <Pill>{project.category}</Pill>
          {project.fileFormat && <Pill>{project.fileFormat}</Pill>}
          {project.printReady && <Pill tone="ok">Print-ready</Pill>}
        </div>
        <h3 className="font-display text-xl leading-tight">{project.name}</h3>
        <p className="text-sm text-muted">{project.summary}</p>
        <p className="mt-auto flex items-center gap-3 text-sm text-muted">
          <Heart className="size-4" /> {project.likes}
          <MessageSquare className="size-4" /> {project.comments.length}
        </p>
      </div>
    </Link>
  );
}
