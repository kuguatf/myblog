import { unified } from "unified";
import remarkParse from "remark-parse";
import remarkGfm from "remark-gfm";
import remarkRehype from "remark-rehype";
import rehypeSlug from "rehype-slug";
import rehypeSanitize, { defaultSchema } from "rehype-sanitize";
import rehypeStringify from "rehype-stringify";
import type { Element, Root, RootContent } from "hast";
import { toString } from "hast-util-to-string";

export interface Heading {
  depth: number;
  text: string;
  id: string;
}

const LANGS = new Set([
  "ts", "tsx", "js", "jsx", "json", "bash", "sh", "shell", "sql", "md", "markdown",
  "css", "html", "http", "yaml", "yml", "diff", "nginx", "ini", "toml", "python", "powershell",
]);

function textOf(node: RootContent | Element): string {
  return toString(node as never);
}

function collectHeadings(tree: Root): Heading[] {
  const out: Heading[] = [];
  const walk = (nodes: RootContent[]) => {
    for (const node of nodes) {
      if (node.type === "element") {
        const m = /^h([2-3])$/.exec(node.tagName);
        if (m) {
          const id = (node.properties?.id as string | undefined) ?? "";
          if (id) out.push({ depth: Number(m[1]), text: textOf(node), id });
        }
        if (node.tagName === "pre") continue;
        walk(node.children as RootContent[]);
      }
    }
  };
  walk(tree.children);
  return out;
}

/**
 * Shiki 高亮。刻意放在 rehype-sanitize 之后：
 * 先对用户 Markdown 做白名单收口，再插入我们自己生成的 <pre class="shiki">，
 * 否则 sanitize 会把 Shiki 的 class/style 全部剥掉（ADR-0003 的必验点）。
 */
/**
 * mermaid 围栏不进 Shiki：换成 <div class="mermaid" data-src="…">，由客户端组件
 * 动态 import mermaid 再画。原文留在 data-src 里，切换主题时可以原样重画。
 */
function extractMermaid(tree: Root): number {
  let count = 0;
  const walk = (parent: Root | Element) => {
    const children = parent.children as RootContent[];
    for (let i = 0; i < children.length; i++) {
      const node = children[i];
      if (node.type !== "element") continue;
      if (node.tagName === "pre") {
        const code = (node.children as RootContent[]).find(
          (c): c is Element => c.type === "element" && c.tagName === "code",
        );
        if (!code) continue;
        const cls = String(code.properties?.className ?? "");
        if (!/language-mermaid\b/.test(cls)) continue;
        const source = textOf(code).replace(/\n$/, "");
        children[i] = {
          type: "element",
          tagName: "div",
          properties: { className: ["mermaid"], "data-src": source },
          children: [{ type: "text", value: source }],
        } as unknown as RootContent;
        count++;
        continue;
      }
      if (node.children?.length) walk(node);
    }
  };
  walk(tree);
  return count;
}

async function highlight(tree: Root) {
  const { codeToHtml } = await import("shiki");
  const walk = async (parent: Root | Element) => {
    const children = parent.children as RootContent[];
    for (let i = 0; i < children.length; i++) {
      const node = children[i];
      if (node.type !== "element") continue;
      if (node.tagName === "pre") {
        const code = (node.children as RootContent[]).find(
          (c): c is Element => c.type === "element" && c.tagName === "code",
        );
        if (!code) continue;
        const cls = String(code.properties?.className ?? "");
        const rawLang = /language-([\w+-]+)/.exec(cls)?.[1] ?? "text";
        const lang = rawLang === "sh" || rawLang === "shell" ? "bash" : rawLang;
        const source = textOf(code).replace(/\n$/, "");
        if (!LANGS.has(lang)) {
          children[i] = {
            type: "element",
            tagName: "pre",
            properties: { className: ["shiki", "shiki-plain"] },
            children: [{ type: "element", tagName: "code", properties: {}, children: [{ type: "text", value: source }] }],
          } as Element;
          continue;
        }
        try {
          const html = await codeToHtml(source, { lang, theme: "github-dark" });
          children[i] = {
            type: "raw",
            value: html.replace(/background-color:[^;"]+;?/g, ""),
          } as unknown as RootContent;
        } catch {
          /* 语言包缺失时退回纯文本，不让整页 500 */
        }
      } else if (node.children?.length) {
        await walk(node);
      }
    }
  };
  await walk(tree);
}

export async function renderMarkdown(
  md: string,
): Promise<{ html: string; headings: Heading[]; hasMermaid: boolean }> {
  let mermaidCount = 0;
  const processor = unified()
    .use(remarkParse)
    .use(remarkGfm)
    .use(remarkRehype)
    .use(rehypeSlug)
    // 默认 schema 会给 id 加 user-content- 前缀，会让 TOC 锚点对不上
    .use(rehypeSanitize, {
      ...defaultSchema,
      clobberPrefix: "",
      attributes: {
        ...defaultSchema.attributes,
        "*": [...(defaultSchema.attributes?.["*"] ?? []), "className", "style"],
      },
    })
    .use(() => async (tree: Root) => {
      // 必须抢在 highlight 前面：否则 mermaid 围栏先被当成未知语言垫成纯文本 pre
      mermaidCount = extractMermaid(tree);
      await highlight(tree);
    })
    .use(rehypeStringify, { allowDangerousHtml: true });

  const mdast = processor.parse(md);
  const transformed = (await processor.run(mdast as never)) as unknown as Root;
  const headings = collectHeadings(transformed);
  return { html: processor.stringify(transformed), headings, hasMermaid: mermaidCount > 0 };
}

/** 从正文提取纯文本摘要（前 120 字），用于列表与 RSS。 */
export function excerptOf(md: string, max = 120): string {
  const plain = md
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[#>*_`~-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return plain.length > max ? `${plain.slice(0, max)}…` : plain;
}

/** 中文阅读速度按 350 字/分钟估，最少 1 分钟。 */
export function readingMinutesOf(md: string): number {
  const chars = md.replace(/\s/g, "").length;
  return Math.max(1, Math.round(chars / 350));
}
