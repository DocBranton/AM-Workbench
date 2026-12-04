import { createFileRoute, Link } from "@tanstack/react-router";
import { MATERIALS, PRINTERS, formatDuration } from "@/lib/cad/catalog";
import { jobEstimate } from "@/lib/cad/plan";
import { useCad } from "@/lib/cad/store";
import { AppShell } from "@/components/shell/AppShell";

export const Route = createFileRoute("/print-prep")({ component: PrepPage });

function PrepPage() {
  const jobs = useCad((s) => s.projects).filter((p) => p.mine && p.modelReady);
  return (
    <AppShell>
      <div className="space-y-4 p-3 md:p-6">
        <h1 className="font-display text-4xl">Print prep</h1>
        <p className="text-muted">Shop board for models that are already built. Slice still happens in the browser.</p>
        <div className="overflow-x-auto rounded-md border border-line">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="bg-surface text-muted">
              <tr>
                <th className="px-3 py-3 font-medium">Part</th>
                <th className="px-3 py-3 font-medium">Printer</th>
                <th className="px-3 py-3 font-medium">Material</th>
                <th className="px-3 py-3 font-medium">Estimate</th>
                <th className="px-3 py-3 font-medium">Bed</th>
                <th className="px-3 py-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {jobs.map((job) => {
                const est = jobEstimate(job);
                const printer = PRINTERS.find((p) => p.id === job.printerId);
                const mat = MATERIALS.find((m) => m.id === job.printMaterial);
                return (
                  <tr key={job.id} className="border-t border-line">
                    <td className="px-3 py-3"><Link to="/project/$id" params={{ id: job.id }} className="text-primary">{job.name}</Link></td>
                    <td className="px-3 py-3">{printer?.name}</td>
                    <td className="px-3 py-3">{mat?.name} {mat?.nozzle}/{mat?.bed}</td>
                    <td className="px-3 py-3 tabular">{formatDuration(est.sec)} · {est.grams.toFixed(0)} g</td>
                    <td className="px-3 py-3">{est.fits ? "Fits" : "Does not fit"}</td>
                    <td className="px-3 py-3">{job.printReady ? "G-code ready" : job.orientation ? "Needs slice" : "Needs orientation"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </AppShell>
  );
}
