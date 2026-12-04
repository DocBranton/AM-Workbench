import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const askSchema = z.object({
  question: z.string().trim().min(1).max(1200),
  context: z.string().max(3000).optional(),
});

const readSchema = z.object({
  image: z.string().max(1_200_000).optional(),
  text: z.string().max(8000).optional(),
  note: z.string().max(2000).optional(),
});

async function complete(body: unknown) {
  const apiKey = process.env.XAI_API_KEY;
  if (!apiKey) return { ok: false as const, error: "Wingman is offline in this workspace." };
  let last = "Wingman could not answer.";
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const res = await fetch("https://api.x.ai/v1/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(28000),
    });
    if (res.ok) {
      const json = (await res.json()) as { choices?: { message?: { content?: string } }[] };
      return { ok: true as const, text: json.choices?.[0]?.message?.content ?? "" };
    }
    last = `Wingman could not answer (${res.status}).`;
    if (res.status < 500) break;
  }
  return { ok: false as const, error: last };
}

export const askWingman = createServerFn({ method: "POST" })
  .validator((input: unknown) => askSchema.parse(input))
  .handler(async ({ data }) => {
    const result = await complete({
      model: "grok-4.5",
      max_tokens: 420,
      temperature: 0.3,
      messages: [
        {
          role: "system",
          content:
            "You are Wingman, the additive-manufacturing assistant inside CAD Workbench for United States Air Force maintainers. Recommend and explain. Never claim you already changed the model, the plan, or the slicer. The person decides. Use millimeters. Be brief, plain, and specific. Do not invent controlled technical data or classification markings. If asked for filament stock or failure rates, say those come from the shop print ledger.",
        },
        {
          role: "user",
          content: `Context:\n${data.context || "No project open."}\n\nQuestion:\n${data.question}`,
        },
      ],
    });
    return result;
  });

export const readSource = createServerFn({ method: "POST" })
  .validator((input: unknown) => readSchema.parse(input))
  .handler(async ({ data }) => {
    if (data.text && /\bTOP SECRET\b|\bSECRET\b/i.test(data.text) && !/UNCLASS/i.test(data.text)) {
      return { ok: false as const, error: "That marking is not ingested here." };
    }
    const instruction =
      'Return only JSON: {"distribution":"","material":"","dimensions":[{"name":"Length","value":100,"tolerance":"±0.2","confidence":"high","note":""}]}. Names: Length, Width, Height, Hole diameter, Hole spacing, Thickness. Millimeters. confidence is high or low. At most 6 dimensions. If a number is not visible, use confidence low. Do not invent a SECRET marking.';
    const content: Array<Record<string, unknown>> = [{ type: "text", text: `${instruction}\n${data.note ?? ""}` }];
    if (data.image?.startsWith("data:image/")) {
      content.push({ type: "image_url", image_url: { url: data.image } });
    } else if (data.text) {
      content[0] = { type: "text", text: `${instruction}\n\nSource text:\n${data.text.slice(0, 6000)}\n${data.note ?? ""}` };
    } else {
      content[0] = { type: "text", text: `${instruction}\nDescription:\n${data.note ?? ""}` };
    }
    const result = await complete({
      model: "grok-4.5",
      max_tokens: 700,
      temperature: 0.1,
      messages: [{ role: "user", content }],
    });
    if (!result.ok) return result;
    try {
      const start = result.text.indexOf("{");
      const end = result.text.lastIndexOf("}");
      if (start < 0 || end <= start) throw new Error("empty");
      const parsed = JSON.parse(result.text.slice(start, end + 1)) as {
        distribution?: string;
        material?: string;
        dimensions?: { name?: string; value?: number; tolerance?: string; confidence?: string; note?: string }[];
      };
      const dimensions = (parsed.dimensions ?? [])
        .filter((d) => d.name && Number.isFinite(d.value))
        .slice(0, 6)
        .map((d) => ({
          name: String(d.name),
          value: Number(d.value),
          tolerance: d.tolerance || "±0.2",
          confidence: d.confidence === "high" ? "high" : "low",
          note: d.note || "",
        }));
      if (!dimensions.length) return { ok: false as const, error: "Wingman could not find dimensions." };
      return {
        ok: true as const,
        distribution: parsed.distribution || "",
        material: parsed.material || "",
        dimensions,
      };
    } catch {
      return { ok: false as const, error: "Wingman returned an unreadable sheet." };
    }
  });
