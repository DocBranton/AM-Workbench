import { createFileRoute, Link } from "@tanstack/react-router";
import { CATEGORIES } from "@/lib/cad/catalog";
import { useCad } from "@/lib/cad/store";
import { GalleryCard } from "@/components/GalleryCard";
import { AppShell } from "@/components/shell/AppShell";
import { cn } from "@/lib/cn";

export const Route = createFileRoute("/community")({
  validateSearch: (search: Record<string, unknown>) => ({
    category: typeof search.category === "string" ? search.category : "",
  }),
  component: CommunityPage,
});

function CommunityPage() {
  const { category } = Route.useSearch();
  const all = useCad((s) => s.projects);
  const projects = all.filter(
    (p) => (p.gallery || p.visibility !== "only-me") && (!category || p.category === category),
  );
  return (
    <AppShell>
      <div className="space-y-4 p-3 md:p-6">
        <h1 className="font-display text-4xl">Community</h1>
        <p className="max-w-2xl text-muted">Parts people in Idea Forge have already made. CUI work stays in the owner's community and does not appear here as an everyone share.</p>
        <div className="flex gap-2 overflow-x-auto pb-1">
          <Link to="/community" search={{ category: "" }} className={chip(category === "")}>All</Link>
          {CATEGORIES.map((item) => (
            <Link key={item} to="/community" search={{ category: item }} className={chip(category === item)}>{item}</Link>
          ))}
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {projects.map((project) => <GalleryCard key={project.id} project={project} />)}
        </div>
        {projects.length === 0 && <p className="text-muted">Nothing in that category yet.</p>}
      </div>
    </AppShell>
  );
}

function chip(active: boolean) {
  return cn("inline-flex min-h-11 shrink-0 items-center rounded-md border px-3 text-sm", active ? "border-primary text-primary" : "border-line text-muted");
}
