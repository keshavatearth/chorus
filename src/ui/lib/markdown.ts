import { unified } from "unified";
import remarkParse from "remark-parse";
import remarkGfm from "remark-gfm";
import remarkBreaks from "remark-breaks";
import remarkRehype from "remark-rehype";
import rehypeRaw from "rehype-raw";
import rehypeStringify from "rehype-stringify";
import TurndownService from "turndown";

const turndownService = new TurndownService({
    codeBlockStyle: "fenced",
    emDelimiter: "_",
    strongDelimiter: "**",
    headingStyle: "atx",
    bulletListMarker: "-",
});

turndownService.addRule("strikethrough", {
    filter: ["del", "s", "strike"],
    replacement(content) {
        return `~~${content}~~`;
    },
});

turndownService.keep(["u"]);

const markdownProcessor = unified()
    .use(remarkParse)
    .use(remarkGfm)
    .use(remarkBreaks)
    .use(remarkRehype, { allowDangerousHtml: true })
    .use(rehypeRaw)
    .use(rehypeStringify);

export function markdownToHtml(markdown: string): string {
    const file = markdownProcessor.processSync(markdown || "");
    return String(file.value || "");
}

export function htmlToMarkdown(html: string): string {
    const markdown = turndownService.turndown(html || "");
    return markdown.trim().length ? `${markdown.trim()}\n` : "";
}
