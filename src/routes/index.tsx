import { createFileRoute, Link } from "@tanstack/react-router";
import { statusLabel } from "@/lib/cad/catalog";
import { useCad } from "@/lib/cad/store";
import { AppShell } from "@/components/shell/AppShell";
import { EXPERIMENT_ID, EXPERIMENT_NAME } from "@/lib/components/register";
import { GalleryCard } from "@/components/GalleryCard";

export const Route = createFileRoute("/")({ component: Home });

const steps = [
  { n: "01", title: "Source", caption: "Drop a drawing, a sketch, a photo, or describe the part." },
  { n: "02", title: "Confirm", caption: "Nothing is built until you lock every dimension." },
  { n: "03", title: "Model", caption: "Edit the parametric solid. One change rebuilds it." },
  { n: "04", title: "Plan", caption: "Orient, nest on the bed, and check the fit." },
  { n: "05", title: "Print", caption: "Slice on this workstation. The G-code stays here." },
];

const missions = [
  { title: "Sustainment", caption: "Replacement parts when the supply line is slow.", category: "Maintenance", image: "/gallery/drip.jpg" },
  { title: "Mission innovation", caption: "Try a concept before you cut metal.", category: "Field Support", image: "/gallery/antenna.jpg" },
  { title: "Base fabrication", caption: "Tools, brackets, and fixtures from the shop.", category: "EOD", image: "/gallery/eod.jpg" },
  { title: "Rapid prototyping", caption: "A fit check the same shift.", category: "Electronics", image: "/gallery/strain.jpg" },
  { title: "Share", caption: "Reuse a part someone already proved.", category: "Training", image: "/gallery/range.jpg" },
];

function Home() {
  const all = useCad((s) => s.projects);
  const projects = all.filter((p) => p.mine).slice(0, 4);
  const gallery = all.filter((p) => p.gallery && !p.mine).slice(0, 4);
  return (
    <AppShell>
      <div className="space-y-8 p-3 md:p-6">
        <section className="grid items-center gap-6 rounded-md border border-line bg-surface lg:grid-cols-2">
          <div className="p-5 md:p-8">
            <p className="font-display tracking-widest text-primary uppercase">Airmen · Ideas · Models</p>
            <h1 className="mt-2 font-display text-4xl font-bold md:text-5xl">Turn ideas into real-world solutions.</h1>
            <p className="mt-3 max-w-xl text-muted">
              A browser workbench for going from a sentence, a sketch, or a drawing to a confirmed model and a print plan. Wingman reads. You decide.
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link to="/studio" className="inline-flex min-h-11 items-center rounded-md bg-primary px-4 font-semibold text-primary-ink">Start my own project</Link>
              <Link to="/community" search={{ category: "" }} className="inline-flex min-h-11 items-center rounded-md border border-line px-4 font-semibold">Browse the gallery</Link>
              <Link to="/enterprise-capability" className="inline-flex min-h-11 items-center rounded-md border border-line px-4 font-semibold">Enterprise Capability View</Link>
              <Link to="/manufacturing-assistance" className="inline-flex min-h-11 items-center rounded-md border border-line px-4 font-semibold">Manufacturing Assistance</Link>
            </div>
          </div>
          <img src="/gallery/hero.jpg" alt="Two-piece aluminum mounting bracket" className="h-full max-h-96 w-full object-cover lg:max-h-none" />
        </section>
        <section className="grid gap-3 md:grid-cols-5">
          {steps.map((step) => (
            <article key={step.n} className="rounded-md border border-line bg-surface p-3">
              <p className="font-display text-primary">{step.n}</p>
              <h2 className="font-display text-xl">{step.title}</h2>
              <p className="text-sm text-muted">{step.caption}</p>
            </article>
          ))}
        </section>
        <section>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display text-2xl">My projects</h2>
            <Link to="/work" className="min-h-11 text-sm text-primary">View all my projects</Link>
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            <Link to="/project/$id" params={{ id: EXPERIMENT_ID }} className="rounded-md border border-line bg-surface p-4 hover:border-primary">
              <p className="text-xs tracking-widest text-muted uppercase">Concept project</p>
              <h3 className="font-display text-2xl">{EXPERIMENT_NAME}</h3>
              <p className="text-sm text-primary">Make vs. Buy · Component register</p>
            </Link>
            {projects.map((project) => (
              <Link key={project.id} to="/project/$id" params={{ id: project.id }} className="rounded-md border border-line bg-surface p-4 hover:border-primary">
                <p className="text-xs tracking-widest text-muted uppercase">{project.sourceLabel}</p>
                <h3 className="font-display text-2xl">{project.name}</h3>
                <p className="text-sm text-primary">{statusLabel(project)}</p>
              </Link>
            ))}
          </div>
        </section>
        <section>
          <h2 className="mb-3 font-display text-2xl">Featured gallery</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {gallery.map((project) => <GalleryCard key={project.id} project={project} />)}
          </div>
        </section>
        <section className="grid gap-3 md:grid-cols-5">
          {missions.map((mission) => (
            <Link key={mission.title} to="/community" search={{ category: mission.category }} className="relative min-h-40 overflow-hidden rounded-md border border-line">
              <img src={mission.image} alt="" className="absolute inset-0 h-full w-full object-cover" />
              <span className="absolute inset-0 bg-bg-deep/70" />
              <span className="relative flex h-full flex-col justify-end p-3">
                <span className="font-display text-lg">{mission.title}</span>
                <span className="text-sm text-muted">{mission.caption}</span>
              </span>
            </Link>
          ))}
        </section>
      </div>
    </AppShell>
  );
}
