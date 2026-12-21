import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { getGoogleModel } from "@/lib/ai";
import { AI_ROUTE_MS, createDeadline, waitForSignal } from "@/lib/ai-request";
import { serverEnv } from "@/lib/env";
import { aiRateLimit } from "@/lib/rate-limit";
import { recommendShowcaseOrder } from "@/lib/showcase-ai";
import { SHOWCASE_TEXT_LIMIT } from "@/lib/showcase-order";

const requestSchema = z.object({ text: z.string().min(1).max(SHOWCASE_TEXT_LIMIT).trim().min(1) }).strict();

export async function POST(request: NextRequest) {
  if (Number(request.headers.get("content-length")) > 4096) {
    return NextResponse.json({ error: "Request too large." }, { status: 413 });
  }
  const { signal, dispose } = createDeadline(AI_ROUTE_MS, request.signal);
  try {
    const input = requestSchema.safeParse(await waitForSignal(signal, () => request.json()).catch(() => null));
    if (!input.success) {
      return NextResponse.json({ error: `Enter an order of up to ${SHOWCASE_TEXT_LIMIT} characters.` }, { status: 400 });
    }
    // Share the public order parser's opt-in, per-IP and instance budgets.
    const limited = await waitForSignal(signal, () => aiRateLimit(request, "parse-order", "local"));
    if (limited) {
      return NextResponse.json({ error: "Please wait before trying again." }, {
        status: 429, headers: { "Retry-After": limited.headers.get("Retry-After") ?? "60" },
      });
    }
    const env = serverEnv();
    const model = env.demoVoiceAi && env.googleKey ? getGoogleModel(env.modelVoice) : null;
    return NextResponse.json(await recommendShowcaseOrder(input.data.text, model, signal));
  } catch {
    return NextResponse.json({ error: "The order could not be checked. Try again." }, { status: 503 });
  } finally {
    dispose();
  }
}
