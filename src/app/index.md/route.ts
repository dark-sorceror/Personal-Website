import { renderIndexMarkdown } from "@/lib/agent/markdown";
import { buildProfile } from "@/lib/agent/profile";

// Exported as out/index.md, the homepage as Markdown; GitHub Pages serves it
// as text/markdown
export const dynamic = "force-static";

export function GET() {
    return new Response(renderIndexMarkdown(buildProfile()), {
        headers: { "Content-Type": "text/markdown; charset=utf-8" },
    });
}
