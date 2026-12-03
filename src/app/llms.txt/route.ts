import { renderLlmsTxt } from "@/lib/agent/markdown";
import { buildProfile } from "@/lib/agent/profile";

// Exported as out/llms.txt; GitHub Pages serves it as text/plain
export const dynamic = "force-static";

export function GET() {
    return new Response(renderLlmsTxt(buildProfile()), {
        headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
}
