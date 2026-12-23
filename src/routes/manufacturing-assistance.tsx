import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { ClipboardList, Handshake, Network } from "lucide-react";
import { AppShell } from "@/components/shell/AppShell";
import { Button, Pill, inputClass } from "@/components/ui";
import { advance, blankDraft, createRequest, demoRequests, demoSites, gaps, pathways, requestKinds, states, summarize, transitions } from "@/lib/assistance/workflow";
import type { Draft, Gap, Pathway, Request, RequestKind, Site, Status } from "@/lib/assistance/workflow";
export const Route = createFileRoute("/manufacturing-assistance")({ component: Assistance });
type View = "Request assistance" | "Request queue" | "Demand insights";

function Assistance() {
  const [requests, setRequests] = useState<Request[]>(demoRequests);
  const [draft, setDraft] = useState<Draft>(blankDraft);
  const [view, setView] = useState<View>("Request queue");
  const [filter, setFilter] = useState<Status | "All">("All");
  const [pathFilter, setPathFilter] = useState<Pathway | "All">("All");
  const [selected, setSelected] = useState<string | null>(null);
  const [routeTo, setRouteTo] = useState<Site | "">("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const totals = summarize(requests);
  const current = requests.find(r => r.id === selected);
  const visible = requests.filter(r => (filter === "All" || r.status === filter) && (pathFilter === "All" || r.pathway === pathFilter));
  function submit() {
    try {
      const id = "DEMO-" + crypto.randomUUID().slice(0, 8).toUpperCase();
      const item = createRequest(draft, id, new Date().toISOString());
      setRequests(prev => [item, ...prev]); setSelected(item.id); setDraft(blankDraft);
      setFilter("All"); setPathFilter("All"); setView("Request queue"); setRouteTo(""); setError("");
      setNotice("Sample request created in this session. Nothing was sent to an organization.");
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to create sample request."); }
  }
  function change(status: Status) {
    if (!current) return;
    try {
      const next = advance(current, status, new Date().toISOString(), routeTo || null);
      setRequests(prev => prev.map(r => r.id === next.id ? next : r)); setRouteTo(""); setError("");
      setNotice("Sample request updated. No actual routing, approval or notification occurred.");
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to update request."); }
  }
  return (
    <AppShell>
      <main className="space-y-5 p-3 md:p-6">
        <section className="rounded-md border border-line bg-surface p-5 md:p-8">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div><h1 className="font-display text-4xl font-bold md:text-5xl">Manufacturing Assistance Center</h1><p className="mt-2 text-primary font-display text-xl">Connect people with manufacturing capabilities.</p><p className="mt-2 text-muted">Local collaboration first, RSO facilitation when requested.</p></div>
            <Pill tone="warn">Synthetic demonstration</Pill>
          </div>
          <p className="mt-4 text-sm text-muted">Fictional sample organizations and non-flight educational requests only. This session does not transmit requests, store operational records or represent actual RSO tasking. Changes reset when the page is reloaded.</p>
          <Link to="/enterprise-capability" className="mt-3 inline-flex min-h-11 items-center text-primary"><Network className="mr-2 size-4"/> Enterprise Capability View</Link>
        </section>
        <nav aria-label="Manufacturing assistance views" className="flex gap-2 overflow-x-auto border-b border-line">
          {(["Request queue","Request assistance","Demand insights"] as View[]).map(v=><button type="button" key={v} aria-pressed={view===v} onClick={()=>{setView(v);setError("");setNotice("");}} className={`min-h-11 shrink-0 border-b-2 px-4 font-display text-lg ${view===v?"border-primary text-primary":"border-transparent text-muted"}`}>{v}</button>)}
        </nav>
        {notice && <p role="status" className="rounded-md border border-line bg-surface p-3 text-sm">{notice}</p>}
        {error && <p role="alert" className="rounded-md border border-line bg-surface p-3 text-sm text-danger">{error}</p>}
        {view==="Request assistance" && <form className="space-y-4 rounded-md border border-line bg-surface p-4" onSubmit={e=>{e.preventDefault();submit();}}>
          <h2 className="font-display text-2xl">Sample assistance request</h2>
          <div className="grid gap-3 md:grid-cols-3">
            <label className="text-sm">Educational request type<select className={inputClass} value={draft.kind} onChange={e=>setDraft({...draft,kind:e.target.value as RequestKind})}>{requestKinds.map(k=><option key={k}>{k}</option>)}</select></label>
            <label className="text-sm">Requesting sample organization<select className={inputClass} value={draft.origin} onChange={e=>setDraft({...draft,origin:e.target.value as Site,destination:null})}>{demoSites.map(s=><option key={s}>{s}</option>)}</select></label>
            <label className="text-sm">Local capability gap<select className={inputClass} value={draft.gap} onChange={e=>setDraft({...draft,gap:e.target.value as Gap})}>{gaps.map(g=><option key={g}>{g}</option>)}</select></label>
          </div>
          <fieldset className="space-y-3"><legend className="font-display text-lg">Assistance pathway</legend>
            <div className="grid gap-3 md:grid-cols-2">
              {pathways.map((p,i)=><label key={p} className={`flex cursor-pointer gap-3 rounded-md border p-4 ${draft.pathway===p?"border-primary":"border-line"}`}><input type="radio" name="pathway" checked={draft.pathway===p} onChange={()=>setDraft({...draft,pathway:p,destination:null})}/>{i===0?<Handshake className="text-primary size-5 shrink-0"/>:<Network className="text-primary size-5 shrink-0"/>}<span><span className="block font-display text-lg">{p}</span><span className="text-sm text-muted">{i===0?"Choose a known sample receiving organization.":"Demonstrate an unassigned request for facilitator review."}</span></span></label>)}
            </div>
          </fieldset>
          {draft.pathway==="Direct collaboration" && <label className="block text-sm">Receiving sample organization<select className={inputClass} required value={draft.destination??""} onChange={e=>setDraft({...draft,destination:(e.target.value||null) as Site|null})}><option value="">Select a sample organization</option>{demoSites.filter(s=>s!==draft.origin).map(s=><option key={s}>{s}</option>)}</select></label>}
          <Button type="submit" disabled={draft.pathway==="Direct collaboration"&&!draft.destination}><ClipboardList className="size-4"/> Create sample request</Button>
        </form>}
        {view==="Request queue" && <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 xl:grid-cols-7">
            {totals.byStatus.map(s=><button type="button" key={s.status} aria-pressed={filter===s.status} onClick={()=>setFilter(filter===s.status?"All":s.status)} className={`rounded-md border bg-surface p-3 text-left ${filter===s.status?"border-primary":"border-line"}`}><span className="block text-sm text-muted">{s.status}</span><span className="font-display text-3xl tabular">{s.count}</span></button>)}
          </div>
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="flex flex-wrap gap-3"><label className="text-sm">Status<select className={inputClass} value={filter} onChange={e=>setFilter(e.target.value as Status|"All")}><option>All</option>{states.map(s=><option key={s}>{s}</option>)}</select></label><label className="text-sm">Pathway<select className={inputClass} value={pathFilter} onChange={e=>setPathFilter(e.target.value as Pathway|"All")}><option>All</option>{pathways.map(p=><option key={p}>{p}</option>)}</select></label></div>
            <Button onClick={()=>{setView("Request assistance");setError("");setNotice("");}}>New sample request</Button>
          </div>
          <div className="grid gap-4 xl:grid-cols-3">
            <section className="xl:col-span-2 overflow-x-auto rounded-md border border-line"><table className="w-full min-w-[640px] text-left text-sm"><thead className="bg-surface text-muted"><tr>{["Request", "Pathway", "Gap", "Status", ""].map((h,i)=><th className="px-3 py-3" key={i}>{h}</th>)}</tr></thead><tbody>{visible.map(r=><tr key={r.id} className="border-t border-line"><td className="px-3 py-3"><span className="block font-semibold">{r.kind}</span><span className="text-xs text-muted">{r.id}</span></td><td className="px-3">{r.pathway}</td><td className="px-3">{r.gap}</td><td className="px-3"><Pill tone={r.status==="Completed"?"ok":"line"}>{r.status}</Pill></td><td className="px-3"><Button tone="line" onClick={()=>{setSelected(r.id);setRouteTo("");setError("");setNotice("");}}>Review</Button></td></tr>)}</tbody></table>{!visible.length&&<p className="p-3 text-muted">No sample requests match these filters.</p>}</section>
            {current?<section className="space-y-3 rounded-md border border-line bg-surface p-4">
              <p className="text-xs text-muted">{current.id}</p><h2 className="font-display text-2xl">{current.kind}</h2><Pill>{current.status}</Pill>
              <dl className="space-y-2 text-sm"><dt className="text-muted">Requesting organization</dt><dd>{current.origin}</dd><dt className="text-muted">Receiving organization</dt><dd>{current.destination??"Unassigned"}</dd></dl>
              {transitions(current).includes("Routed")&&<label className="block text-sm">Sample receiving organization<select className={inputClass} value={routeTo} onChange={e=>setRouteTo(e.target.value as Site|"")}><option value="">Select sample organization</option>{demoSites.filter(s=>s!==current.origin).map(s=><option key={s}>{s}</option>)}</select></label>}
              <p className="text-xs text-muted">Simulate each role's decision. Actual authorization would require server-enforced roles and receiving-organization acceptance.</p>
              <div className="flex flex-wrap gap-2">{transitions(current).map(s=><Button key={s} tone={s==="Withdrawn"||s==="Redirected"?"line":"primary"} onClick={()=>change(s)} disabled={s==="Routed"&&!routeTo}>{s==="Assessing"?"Begin review":s==="Routed"?"Route (demo)":s==="Accepted"?"Accept (demo)":s==="Completed"?"Complete (demo)":s==="Redirected"?"Redirect (demo)":"Withdraw"}</Button>)}</div>
              <h3 className="font-display text-lg">Decision history</h3><ol className="space-y-2">{current.history.map((h,i)=><li key={i} className="border-l border-line pl-3 text-sm"><p className="font-semibold">{h.status} · {h.actor}</p><p className="text-xs text-muted">{h.destination??"Unassigned"} · {new Date(h.at).toISOString().slice(0,16).replace("T"," ")} UTC</p></li>)}</ol>
            </section>:<section className="rounded-md border border-line bg-surface p-4"><h2 className="font-display text-xl">Request detail</h2><p className="mt-2 text-muted text-sm">Select a request to review its simulated decisions.</p></section>}
          </div>
        </>}
        {view==="Demand insights" && <section className="grid gap-4 lg:grid-cols-2">
          <article className="rounded-md border border-line bg-surface p-4"><h2 className="font-display text-2xl">Reported capability gaps</h2><p className="text-sm text-muted">All sample requests, including closed requests. Not actual enterprise demand.</p><div className="mt-4 space-y-3">{totals.byGap.map(g=><div key={g.gap}><div className="flex justify-between text-sm"><span>{g.gap}</span><span>{g.count}</span></div><div className="mt-1 h-2 rounded bg-line"><div className="h-2 rounded bg-primary" style={{width:`${totals.total?100*g.count/totals.total:0}%`}}/></div></div>)}</div></article>
          <article className="rounded-md border border-line bg-surface p-4"><h2 className="font-display text-2xl">Collaboration pathways</h2><p className="text-sm text-muted">Illustrative intake distribution</p><div className="mt-4 space-y-3">{totals.byPathway.map(p=><div key={p.pathway} className="flex justify-between border-b border-line py-3"><span>{p.pathway}</span><span className="font-display text-2xl">{p.count}</span></div>)}</div></article>
        </section>}
      </main>
    </AppShell>
  );
}
