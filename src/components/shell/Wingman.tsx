import { Sparkles, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { ledgerAnswer, offlineWingman, uid } from "@/lib/cad/catalog";
import { useCad } from "@/lib/cad/store";
import { askWingman } from "@/lib/wingman";
import { cn } from "@/lib/cn";

let openAsk: ((q?: string) => void) | null = null;

export function openWingman(question?: string) {
  openAsk?.(question);
}

export function Wingman() {
  const messages = useCad((s) => s.messages);
  const push = useCad((s) => s.pushMessage);
  const projects = useCad((s) => s.projects);
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);

  const submitRef = useRef<(q: string) => void>(() => {});
  submitRef.current = (question: string) => void submit(question);

  useEffect(() => {
    openAsk = (q) => {
      setOpen(true);
      if (q?.trim()) submitRef.current(q.trim());
    };
    return () => {
      openAsk = null;
    };
  }, []);

  async function submit(question: string) {
    if (!question || busy) return;
    setDraft("");
    setOpen(true);
    push({ id: uid("q"), role: "user", text: question, source: "You" });
    const ledger = ledgerAnswer(question);
    const path = window.location.pathname;
    const project = projects.find((p) => path.includes(p.id));
    if (ledger) {
      push({ id: uid("a"), role: "wingman", text: ledger, source: "Print ledger" });
      return;
    }
    setBusy(true);
    const context = project
      ? `${project.name}. Step ${project.step}. Distribution ${project.distribution}. Material ${project.materialCallout}. Open dimensions: ${project.dimensions
          .filter((d) => d.needed && d.status !== "confirmed")
          .map((d) => d.name)
          .join(", ") || "none"}.`
      : "No project is open.";
    try {
      const result = await askWingman({ data: { question, context } });
      if (result.ok && result.text.trim()) {
        push({ id: uid("a"), role: "wingman", text: result.text.trim(), source: "Wingman" });
      } else {
        push({
          id: uid("a"),
          role: "wingman",
          text: offlineWingman(question, project),
          source: "Wingman · offline notes",
        });
      }
    } catch {
      push({
        id: uid("a"),
        role: "wingman",
        text: offlineWingman(question, project),
        source: "Wingman · offline notes",
      });
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      {open && (
        <button
          type="button"
          aria-label="Close Wingman"
          className="fixed inset-0 z-40 bg-bg-deep/60 md:bg-transparent"
          onClick={() => setOpen(false)}
        />
      )}
      <aside
        className={cn(
          "fixed top-0 right-0 z-50 flex h-dvh w-full max-w-md flex-col border-l border-line bg-surface shadow-none transition-transform duration-200 md:top-14 md:h-[calc(100dvh-3.5rem)]",
          open ? "translate-x-0" : "translate-x-full",
        )}
        aria-hidden={!open}
      >
        <div className="flex items-center justify-between border-b border-line px-4 py-3">
          <div className="flex items-center gap-2 text-wing">
            <Sparkles className="size-4" />
            <p className="font-display text-lg tracking-wide text-fg">Wingman</p>
          </div>
          <button type="button" className="grid size-11 place-items-center text-muted" onClick={() => setOpen(false)} aria-label="Close">
            <X className="size-5" />
          </button>
        </div>
        <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
          {messages.map((message) => (
            <div key={message.id} className={cn("max-w-[95%] rounded-md px-3 py-2 text-sm", message.role === "user" ? "ml-auto bg-surface-2" : "bg-wing-dim text-fg")}>
              {message.role === "wingman" && (
                <p className="mb-1 font-display text-xs tracking-widest text-wing uppercase">{message.source}</p>
              )}
              <p className="whitespace-pre-wrap">{message.text}</p>
            </div>
          ))}
          {busy && <p className="text-sm text-wing">Wingman is reading the question…</p>}
        </div>
        <div className="flex flex-wrap gap-2 px-4 pb-2">
          {["Which way should this sit?", "How much PETG is on hand?", "Why is the bore flagged?"].map((prompt) => (
            <button key={prompt} type="button" className="min-h-11 rounded-md border border-line px-3 text-left text-sm text-muted hover:text-fg" onClick={() => void submit(prompt)}>
              {prompt}
            </button>
          ))}
        </div>
        <form
          className="flex gap-2 border-t border-line p-3"
          onSubmit={(event) => {
            event.preventDefault();
            void submit(draft.trim());
          }}
        >
          <input
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder="Ask your Wingman"
            className="min-h-11 flex-1 rounded-md border border-line bg-bg-deep px-3 text-base outline-none focus:border-primary"
            aria-label="Ask your Wingman"
          />
          <button type="submit" className="min-h-11 rounded-md bg-primary px-4 font-semibold text-primary-ink" disabled={busy}>
            Send
          </button>
        </form>
      </aside>
    </>
  );
}
