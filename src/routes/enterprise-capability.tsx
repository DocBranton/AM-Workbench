import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Building2, Factory, GraduationCap, Layers, Search } from "lucide-react";
import { AppShell } from "@/components/shell/AppShell";
import { Button, Pill, inputClass } from "@/components/ui";
import {
  defaultScope, demoEquipment, demoLocations, filterEquipment, materialFamilies,
  printerCandidates, processes, summarizeEquipment, summarizeWorkforce,
} from "@/lib/ecv/catalog";
import type { Scope } from "@/lib/ecv/catalog";

export const Route = createFileRoute("/enterprise-capability")({ component: EnterpriseCapability });

type View = "Overview" | "Equipment" | "Printer catalog" | "Materials" | "Workforce" | "Process planning";
const views: View[] = ["Overview", "Equipment", "Printer catalog", "Materials", "Workforce", "Process planning"];

function EnterpriseCapability() {
  const [view, setView] = useState<View>("Overview");
  const [scope, setScope] = useState<Scope>(defaultScope);
  const inventory = filterEquipment(demoEquipment, scope);
  const totals = summarizeEquipment(inventory);
  const workforce = summarizeWorkforce(demoLocations, scope.location);
  const locationCount = scope.location === "All" ? demoLocations.length : 1;
  const locationNames = new Map(demoLocations.map((l) => [l.id, l.name]));
  return (
    <AppShell>
      <div className="space-y-5 p-3 md:p-6">
        <section className="rounded-md border border-line bg-surface p-5 md:p-8">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h1 className="font-display text-4xl font-bold md:text-5xl">Enterprise Capability View</h1>
              <p className="mt-2 text-xl font-display text-primary">Discover. Connect. Leverage.</p>
              <p className="mt-2 text-muted">Manufacturing resources, materials and workforce across the enterprise.</p>
            </div>
            <div className="flex flex-col items-start gap-2"><Pill tone="warn">Synthetic demonstration</Pill><Link to="/manufacturing-assistance" className="inline-flex min-h-11 items-center rounded-md border border-line px-4 text-sm font-semibold">Request Manufacturing Assistance</Link></div>
          </div>
          <p className="mt-4 text-sm text-muted">Locations, quantities, costs and personnel counts shown here are fictional. No live installation inventory or operational readiness data is connected.</p>
        </section>
        <nav aria-label="Enterprise capability views" className="flex gap-2 overflow-x-auto border-b border-line">
          {views.map((v) => <button key={v} type="button" aria-pressed={view === v} onClick={() => setView(v)} className={`min-h-11 shrink-0 border-b-2 px-4 font-display text-lg ${view === v ? "border-primary text-primary" : "border-transparent text-muted"}`}>{v}</button>)}
        </nav>
        {(view === "Overview" || view === "Equipment" || view === "Workforce") && (
          <div className="grid items-end gap-3 rounded-md border border-line bg-surface p-3 md:grid-cols-2 xl:grid-cols-5">
            <label className="text-sm">Location<select className={inputClass} value={scope.location} onChange={(e) => setScope({...scope, location: e.target.value})}><option value="All">All sample locations</option>{demoLocations.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}</select></label>
            {view !== "Workforce" && <>
              <label className="text-sm">Process<select className={inputClass} value={scope.process} onChange={(e) => setScope({...scope, process: e.target.value as Scope["process"]})}><option>All</option>{processes.map((p) => <option key={p}>{p}</option>)}</select></label>
              <label className="text-sm">Unit acquisition cost<select className={inputClass} value={scope.cost} onChange={(e) => setScope({...scope, cost: e.target.value as Scope["cost"]})}>{["All", "Under $50K", "$50K and above", "Unknown"].map((b) => <option key={b}>{b}</option>)}</select></label>
              <label className="text-sm">Search equipment<div className="flex items-center gap-2"><Search className="size-4 shrink-0 text-muted"/><input className={inputClass} value={scope.query} onChange={(e) => setScope({...scope, query: e.target.value})} placeholder="Name or process" /></div></label>
            </>}
            <Button tone="line" onClick={() => setScope(defaultScope)}>Reset filters</Button>
          </div>
        )}
        {view === "Overview" && <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
            {[{ label: "Locations in scope", count: locationCount, icon: Building2 }, { label: "Matching equipment", count: totals.units, icon: Factory }, { label: "Units under $50K", count: totals.under50k, icon: Layers }, { label: "Unknown unit cost", count: totals.unknown, icon: Search }, { label: "Trained personnel in location scope", count: workforce.trained, icon: GraduationCap }].map(({label, count, icon: Icon}) => <article key={label} className="rounded-md border border-line bg-surface p-4"><Icon className="mb-2 size-5 text-primary"/><p className="text-sm text-muted">{label}</p><p className="font-display text-4xl tabular">{count}</p></article>)}
          </div>
          <div className="grid gap-4 xl:grid-cols-2">
            <section className="rounded-md border border-line bg-surface p-4">
              <h2 className="font-display text-2xl">Manufacturing capability by process</h2>
              <p className="text-sm text-muted">Equipment units in the selected scope</p>
              <div className="mt-4 space-y-3">{totals.processes.map((p) => <div key={p.process}><div className="flex justify-between gap-2 text-sm"><span>{p.process}</span><span className="tabular">{p.units}</span></div><div className="mt-1 h-2 rounded bg-line"><div className="h-2 rounded bg-primary" style={{width: `${totals.units ? p.units / totals.units * 100 : 0}%`}} /></div></div>)}</div>
            </section>
            <section className="rounded-md border border-line bg-surface p-4">
              <h2 className="font-display text-2xl">Sample location profiles</h2>
              <p className="text-sm text-muted">Workforce counts follow the location filter only, not process or equipment filters.</p>
              <div className="mt-4 divide-y divide-line">
                {demoLocations.filter((l) => scope.location === "All" || l.id === scope.location).map((l) => <article key={l.id} className="py-3"><div className="flex flex-wrap items-center justify-between gap-2"><div><h3 className="font-display text-lg">{l.name}</h3><p className="text-sm text-muted">{l.description}</p></div><Button tone="line" onClick={() => {setScope({...scope, location:l.id});setView("Equipment");}}>View equipment</Button></div><p className="mt-2 text-sm text-primary">{l.workforce.trained} trained · {l.workforce.qualified} qualified · {l.workforce.instructors} instructors</p></article>)}
              </div>
            </section>
          </div>
        </>}
        {view === "Equipment" && <section className="space-y-2">
          <h2 className="font-display text-2xl">Equipment inventory</h2><p className="text-sm text-muted">{inventory.length} matching record groups · {totals.units} equipment units</p>
          <div className="overflow-x-auto rounded-md border border-line"><table className="w-full min-w-[750px] text-left text-sm"><thead className="bg-surface text-muted"><tr>{["Equipment", "Location", "Process", "Qty", "Unit cost", "Evidence"].map((t) => <th className="px-3 py-3" key={t}>{t}</th>)}</tr></thead><tbody>{inventory.map((e) => <tr key={e.id} className="border-t border-line"><td className="px-3 py-3 font-semibold">{e.description}</td><td className="px-3">{locationNames.get(e.locationId)}</td><td className="px-3">{e.process}</td><td className="px-3 tabular">{e.quantity}</td><td className="px-3 tabular">{e.unitCostUsd === null ? "Unknown" : e.unitCostUsd.toLocaleString("en-US", {style:"currency",currency:"USD",maximumFractionDigits:0})}</td><td className="px-3"><Pill tone="warn">{e.evidence}</Pill></td></tr>)}</tbody></table>{!inventory.length && <p className="p-4 text-muted">No matching demonstration equipment.</p>}</div>
        </section>}
        {view === "Printer catalog" && <section className="space-y-3">
          <h2 className="font-display text-2xl">General-purpose printer candidates</h2><p className="text-sm text-muted">Public vendor specifications and indicative pricing. Each entry is a candidate, not an approved or qualified system. Confirm exact SKU, provenance and current price independently.</p>
          <div className="overflow-x-auto rounded-md border border-line"><table className="w-full min-w-[850px] text-left text-sm"><thead className="bg-surface text-muted"><tr>{["Printer", "Build envelope", "Indicative price", "Provenance / authorization", "Source"].map(t => <th key={t} className="px-3 py-3">{t}</th>)}</tr></thead><tbody>{printerCandidates.map(p => <tr key={p.model} className="border-t border-line"><td className="px-3 py-3 font-semibold">{p.model}</td><td className="px-3">{p.envelope}</td><td className="px-3">{p.price}</td><td className="px-3"><Pill tone="warn">Pending review</Pill></td><td className="px-3"><a className="text-primary underline" href={p.source} target="_blank" rel="noreferrer">Vendor page</a></td></tr>)}</tbody></table></div>
          <div className="rounded-md border border-line bg-surface p-4"><h3 className="font-display text-xl">Independent evidence requirements</h3><p className="mt-2 text-sm text-muted">Country of manufacture and constituent provenance, procurement review, cybersecurity authorization, process qualification, facility and operator qualification. No approval is inferred from vendor claims.</p></div>
        </section>}
        {view === "Materials" && <section className="space-y-3"><h2 className="font-display text-2xl">Material taxonomy</h2><p className="text-sm text-muted">Generic material families for non-flight manufacturing and training. No machine compatibility, process parameters or qualification is implied.</p><div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">{materialFamilies.map(m => <article key={m.name} className="rounded-md border border-line bg-surface p-4"><p className="text-xs text-muted">{m.process}</p><h3 className="font-display text-xl">{m.name}</h3><p className="text-sm text-muted">{m.use}</p><div className="mt-3"><Pill tone="warn">Evidence pending</Pill></div></article>)}</div></section>}
        {view === "Workforce" && <section className="space-y-3"><h2 className="font-display text-2xl">Workforce overview</h2><p className="text-sm text-muted">Fictional location-level aggregate counts. Categories overlap and are not additive; counts are not tied to named individuals or inferred from equipment.</p><div className="grid grid-cols-3 gap-2">{[["Trained",workforce.trained],["Qualified",workforce.qualified],["Instructors",workforce.instructors]].map(([label,count]) => <div key={label} className="rounded-md border border-line bg-surface p-3"><p className="text-sm text-muted">{label}</p><p className="font-display text-3xl tabular">{count}</p></div>)}</div><div className="overflow-x-auto rounded-md border border-line"><table className="w-full min-w-[480px] text-left text-sm"><thead className="bg-surface text-muted"><tr>{["Location","Trained","Qualified","Instructors"].map(t => <th key={t} className="px-3 py-3">{t}</th>)}</tr></thead><tbody>{demoLocations.filter(l=>scope.location==="All"||l.id===scope.location).map(l=><tr key={l.id} className="border-t border-line"><td className="px-3 py-3">{l.name}</td><td className="px-3">{l.workforce.trained}</td><td className="px-3">{l.workforce.qualified}</td><td className="px-3">{l.workforce.instructors}</td></tr>)}</tbody></table></div></section>}
        {view === "Process planning" && <section className="space-y-3"><h2 className="font-display text-2xl">SI-assisted manufacturing planning</h2><p className="text-sm text-muted">Future capability roadmap for general-purpose tooling and non-flight projects. No machine instructions or automatic release are generated.</p><div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">{[{title:"Additive manufacturing",detail:"Evaluate documentation completeness, available resources, and process evidence."},{title:"Subtractive manufacturing / CAM",detail:"Assess CAM software availability, training requirements and simulation review evidence."},{title:"Hybrid manufacturing",detail:"Document process alternatives and engineering review responsibilities."},{title:"Material and process qualification",detail:"Maintain approved machine, material and process evidence. No validated combinations are loaded."},{title:"Verification",detail:"Separate software simulation evidence, independent engineering review and authorized release."}].map(p => <article key={p.title} className="rounded-md border border-line bg-surface p-4"><h3 className="font-display text-xl">{p.title}</h3><p className="mt-2 text-sm text-muted">{p.detail}</p><div className="mt-3"><Pill tone="warn">Planned</Pill></div></article>)}</div></section>}
      </div>
    </AppShell>
  );
}
