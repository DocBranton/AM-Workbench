import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Box, ClipboardList, Download, Library, Plus, Search } from "lucide-react";
import { Button, Pill, inputClass } from "@/components/ui";
import { categories, EXPERIMENT_ID, EXPERIMENT_NAME, LIBRARY_ID, initialRecords, filterRecords, summarizeRecords, exportRegister } from "@/lib/components/register";
import type { ComponentRecord, Sourcing, Category } from "@/lib/components/register";

const storageKey = "am-workbench-component-register-v1";
const draftRecord = (project: string): ComponentRecord => ({
  id: "", name: "", category: "Other", sourcing: "Undecided", manufacturer: "", partNumber: "", evidence: "", status: "Draft", project,
});

export function ComponentRegister({ project }: { project?: string }) {
  const [records, setRecords] = useState<ComponentRecord[]>(initialRecords);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Sourcing | "All">("All");
  const [editing, setEditing] = useState<ComponentRecord | null>(null);
  const [ready, setReady] = useState(false);
  const [storageError, setStorageError] = useState(false);

  useEffect(() => {
    try {
      const value = localStorage.getItem(storageKey);
      if (value) {
        const parsed = JSON.parse(value);
        if (!Array.isArray(parsed) || !parsed.every((r) => r && ["id", "name", "category", "sourcing", "manufacturer", "partNumber", "evidence", "status", "project"].every((k) => typeof r[k] === "string"))) {
          throw new Error("Invalid saved register");
        }
        setRecords(parsed);
      }
    } catch {
      setStorageError(true);
    }
    setReady(true);
  }, []);
  useEffect(() => {
    if (!ready || storageError) return;
    try { localStorage.setItem(storageKey, JSON.stringify(records)); }
    catch { setStorageError(true); }
  }, [records, ready, storageError]);

  const scope = filterRecords(records, "", "All", project);
  const visible = filterRecords(records, query, filter, project);
  const counts = summarizeRecords(scope);
  function save(record: ComponentRecord) {
    if (!record.name.trim()) return;
    const next = { ...record, name: record.name.trim(), id: record.id || crypto.randomUUID() };
    setRecords((prev) => prev.some((r) => r.id === next.id) ? prev.map((r) => r.id === next.id ? next : r) : [...prev, next]);
    setEditing(null);
  }
  function download() {
    const url = URL.createObjectURL(new Blob([exportRegister(scope)], { type: "application/json" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = project ? "vtol-xperimental-display-register.json" : "component-register.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl">{project ? "Display demonstrator component register" : "COTS & custom component library"}</h2>
          <p className="text-sm text-muted">Record sourcing decisions and evidence. A draft is not a selected or qualified part.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button tone="line" onClick={download} disabled={!ready}><Download className="size-4" /> Export JSON</Button>
          <Button tone="primary" onClick={() => setEditing(draftRecord(project ?? ""))} disabled={!ready}><Plus className="size-4" /> Add record</Button>
        </div>
      </div>
      {storageError && <p role="alert" className="rounded-md border border-line p-3 text-sm">Browser storage is unavailable or unreadable. Changes are session-only; export your register to retain them.</p>}
      <div className="grid grid-cols-2 gap-2 lg:grid-cols-5">
        {([["Records", counts.total], ["Buy · COTS", counts.buy], ["Make · custom", counts.make], ["Undecided", counts.undecided], ["Reviewed", counts.reviewed]] as const).map(([label, value]) => (
          <div key={label} className="rounded-md border border-line bg-surface p-3">
            <p className="text-sm text-muted">{label}</p><p className="font-display text-3xl tabular">{value}</p>
          </div>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <label className="flex min-w-48 flex-1 items-center gap-2 rounded-md border border-line bg-bg-deep px-3">
          <Search className="size-4 text-muted" /><input aria-label="Search components" className="min-h-11 w-full bg-transparent outline-none" placeholder="Search component records" value={query} onChange={(e) => setQuery(e.target.value)} />
        </label>
        <select aria-label="Filter sourcing" className={inputClass + " !w-auto"} value={filter} onChange={(e) => setFilter(e.target.value as Sourcing | "All")}>
          {["All", "Buy", "Make", "Undecided"].map((s) => <option key={s}>{s}</option>)}
        </select>
      </div>
      <div className="overflow-x-auto rounded-md border border-line">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead className="bg-surface text-muted"><tr>{["Component", "Category", "Sourcing", "Supplier / part number", "Review", ""].map((label, i) => <th key={i} className="px-3 py-3 font-medium">{label}</th>)}</tr></thead>
          <tbody>{visible.map((r) => (
            <tr key={r.id} className="border-t border-line">
              <td className="px-3 py-3 font-semibold">{r.name}<p className="text-xs font-normal text-muted">{r.project === EXPERIMENT_ID ? EXPERIMENT_NAME + " · Display" : "Library"}</p></td>
              <td className="px-3 py-3">{r.category}</td>
              <td className="px-3 py-3"><Pill tone="line">{r.sourcing}</Pill></td>
              <td className="px-3 py-3">{[r.manufacturer, r.partNumber].filter(Boolean).join(" / ") || "Not recorded"}</td>
              <td className="px-3 py-3"><Pill tone={r.status === "Reviewed" ? "ok" : "warn"}>{r.status}</Pill></td>
              <td className="px-3 py-3"><Button tone="line" onClick={() => setEditing({...r})} disabled={!ready}>Edit</Button></td>
            </tr>
          ))}</tbody>
        </table>
        {!visible.length && <p className="p-4 text-sm text-muted">No matching component records.</p>}
      </div>
      {editing && <form className="space-y-3 rounded-md border border-line bg-surface p-4" onSubmit={(e) => { e.preventDefault(); save(editing); }}>
        <h3 className="font-display text-xl">{editing.id ? "Edit component record" : "New component record"}</h3>
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          <label className="text-sm">Name<input required className={inputClass} value={editing.name} onChange={(e) => setEditing({...editing, name: e.target.value, status: "Draft"})} /></label>
          <label className="text-sm">Category<select className={inputClass} value={editing.category} onChange={(e) => setEditing({...editing, category: e.target.value as Category, status: "Draft"})}>{categories.map((c) => <option key={c}>{c}</option>)}</select></label>
          <label className="text-sm">Sourcing<select className={inputClass} value={editing.sourcing} onChange={(e) => setEditing({...editing, sourcing: e.target.value as Sourcing, status: "Draft"})}>{["Buy", "Make", "Undecided"].map((s) => <option key={s}>{s}</option>)}</select></label>
          <label className="text-sm">Manufacturer<input className={inputClass} value={editing.manufacturer} onChange={(e) => setEditing({...editing, manufacturer: e.target.value, status: "Draft"})} /></label>
          <label className="text-sm">Part number<input className={inputClass} value={editing.partNumber} onChange={(e) => setEditing({...editing, partNumber: e.target.value, status: "Draft"})} /></label>
          <label className="text-sm">Review state<select className={inputClass} value={editing.status} onChange={(e) => setEditing({...editing, status: e.target.value as ComponentRecord["status"]})}><option>Draft</option><option>Reviewed</option></select></label>
        </div>
        <label className="block text-sm">Evidence or decision rationale<textarea rows={3} className={inputClass} value={editing.evidence} onChange={(e) => setEditing({...editing, evidence: e.target.value, status: "Draft"})} /></label>
        <p className="text-xs text-muted">Reviewed records reflect the operator's review of documentation, not engineering qualification.</p>
        <div className="flex flex-wrap gap-2"><Button type="submit" tone="primary">Save record</Button><Button type="button" tone="line" onClick={() => setEditing(null)}>Cancel</Button>{editing.id && <Button type="button" tone="line" onClick={() => { if (window.confirm("Remove this component record?")) { setRecords((prev) => prev.filter((r) => r.id !== editing.id)); setEditing(null); } }}>Remove</Button>}</div>
      </form>}
      <p className="text-xs text-muted">Workstation-local register. No supplier lookup, order placement, or automatic part qualification.</p>
    </section>
  );
}

export function ExperimentalWorkspace({ library = false }: { library?: boolean }) {
  return (
    <div className="space-y-6 p-3 md:p-6">
      <section className="rounded-md border border-line bg-surface p-5 md:p-8">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="font-display text-xs tracking-widest text-primary uppercase">{library ? "Reusable engineering capability" : "Experimental aerospace · Concept project"}</p>
            <h1 className="mt-2 font-display text-4xl font-bold">{library ? "Component library" : EXPERIMENT_NAME}</h1>
            <p className="mt-2 max-w-3xl text-muted">{library ? "Design intelligently. Buy what exists. Manufacture what is unique. Integrate everything." : "A non-flying display concept demonstrating the digital thread, make-versus-buy decisions and traceable engineering evidence."}</p>
          </div>
          <Pill tone="warn">{library ? "Workstation library" : "Concept only · not flight validated"}</Pill>
        </div>
        {!library && <div className="mt-5 grid gap-3 md:grid-cols-3">
          {[{icon: ClipboardList, title: "Concept baseline", text: "Preserve the approved external styling as a visual reference."}, {icon: Library, title: "Make vs. buy", text: "Document commercial and custom items for the static exhibit."}, {icon: Box, title: "Digital evidence", text: "Maintain the decision register; no CAD or manufacturing release implied."}].map(({icon: Icon, title, text}) => <article key={title} className="rounded-md border border-line bg-bg-deep p-4"><Icon className="mb-2 size-5 text-primary" /><h2 className="font-display text-xl">{title}</h2><p className="text-sm text-muted">{text}</p></article>)}
        </div>}
        <Link className="mt-4 inline-flex min-h-11 items-center text-sm text-primary" to="/project/$id" params={{id: library ? EXPERIMENT_ID : LIBRARY_ID}}>{library ? "Open VTOL Xperimental Aircraft" : "Open full component library"}</Link>
      </section>
      <ComponentRegister key={library ? LIBRARY_ID : EXPERIMENT_ID} project={library ? undefined : EXPERIMENT_ID} />
    </div>
  );
}
