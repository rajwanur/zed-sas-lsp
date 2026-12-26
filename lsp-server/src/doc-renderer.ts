/**
 * Documentation rendering — shared by completion resolve, signature help, and hover (2A).
 */

import type { MarkupContent } from "vscode-languageserver/node.js";
import type {
  FunctionEntry,
  ProcEntry,
  PubsdataFunction,
  PubsdataProcedureFile,
  PubsdataStatement,
  PubsdataArg,
  SupportSiteInformation,
} from "./catalog-provider.js";

/** Build a clickable SAS Help Center documentation URL from pubsdata metadata. */
export function buildSupportSiteUrl(
  info?: SupportSiteInformation,
  targetFile?: string,
  targetFragment?: string,
): string | undefined {
  if (!info?.docsetId || !info?.docsetVersion) return undefined;
  const file = targetFile || info.docsetTargetFile;
  if (!file) return undefined;
  let url =
    `https://documentation.sas.com/?docsetId=${encodeURIComponent(info.docsetId)}` +
    `&docsetVersion=${encodeURIComponent(info.docsetVersion)}` +
    `&docsetTarget=${encodeURIComponent(file)}`;
  if (targetFragment) {
    url += `#${encodeURIComponent(targetFragment)}`;
  }
  return url;
}

const HTML_NAMED_ENTITIES: Record<string, string> = {
  lt: "<",
  gt: ">",
  amp: "&",
  quot: '"',
  apos: "'",
  nbsp: " ",
};

/**
 * Decode XML/HTML character entities (single-pass, no double-decoding).
 */
export function decodeHtmlEntities(text: string): string {
  return text.replace(
    /&(lt|gt|amp|quot|apos|nbsp|#(\d+)|#x([0-9a-fA-F]+));/gi,
    (match, body: string, dec?: string, hex?: string) => {
      if (dec !== undefined) {
        const cp = Number(dec);
        return Number.isInteger(cp) && cp >= 0 && cp <= 0x10ffff
          ? String.fromCodePoint(cp)
          : match;
      }
      if (hex !== undefined) {
        const cp = Number.parseInt(hex, 16);
        return Number.isInteger(cp) && cp >= 0 && cp <= 0x10ffff
          ? String.fromCodePoint(cp)
          : match;
      }
      return HTML_NAMED_ENTITIES[body.toLowerCase()] ?? match;
    },
  );
}

/**
 * Normalize prose documentation strings from SAS JSON catalogs into clean Markdown.
 */
export function cleanDocText(raw: string): string {
  return decodeHtmlEntities(raw)
    .replace(/\r\n?/g, "\n")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<(?:i|em)>([\s\S]*?)<\/(?:i|em)>/gi, "*$1*")
    .replace(/<(?:b|strong)>([\s\S]*?)<\/(?:b|strong)>/gi, "**$1**")
    .replace(/<sub>([\s\S]*?)<\/sub>/gi, "$1")
    .replace(/<sup>([\s\S]*?)<\/sup>/gi, "^$1")
    .replace(/<\/?(?:i|b|em|strong|sub|sup|code)\s*>/gi, "")
    .trim();
}

/**
 * Clean SAS syntax template strings (`pub.syntax.help`, `stmt.help`) for display
 * inside plain fenced code blocks: decodes XML entities and strips CommonMark
 * `*placeholder*` emphasis markers while preserving SAS `*` wildcards/operators.
 */
export function cleanSyntaxHelp(raw: string): string {
  let s = decodeHtmlEntities(raw)
    .replace(/\r\n?/g, "\n")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/?(?:i|b|em|strong|sub|sup|code)\s*>/gi, "");

  // Separate adjacent italic spans in SAS syntax templates (e.g. *var-list**attr-list*).
  s = s.replace(/([a-zA-Z0-9)])\*\*([a-zA-Z(])/g, "$1* *$2");
  s = s.replace(/([,;>])\*\*([a-zA-Z(<])/g, "$1* *$2");

  // Two passes handle nested/adjacent *italic* spans without touching spaced ` * ` multiplication.
  for (let i = 0; i < 2; i++) {
    s = s.replace(/\*([^\s*](?:[^*\r\n]*?[^\s*])?)\*/g, "$1");
  }

  // Clean any leftover ** immediately preceding a placeholder identifier.
  s = s.replace(/\*\*([a-zA-Z0-9_-]+)/g, "$1");
  return s.trim();
}

export function formatFunctionDoc(entry: FunctionEntry): string {
  const params = entry.params
    .map(p => `${decodeHtmlEntities(p.name)}: ${p.type}${p.required ? "" : " (optional)"}`)
    .join("\n");
  return `${cleanDocText(entry.description)}\n\nParameters:\n${params}\n\nReturns: ${entry.returnType}`;
}

export function toMarkup(markdown: string): MarkupContent {
  return { kind: "markdown", value: markdown };
}

export function renderFunctionHover(
  entry: FunctionEntry,
  pub?: PubsdataFunction,
  kindLabel: string = "function",
): string {
  const lines: string[] = [];
  lines.push(`### ${decodeHtmlEntities(entry.name)} *(${kindLabel})*`);
  lines.push("");

  const rawDesc = pub?.description ?? entry.description;
  if (rawDesc) {
    lines.push(cleanDocText(rawDesc));
    lines.push("");
  }

  const syntaxHelp = pub?.syntax?.help;
  if (syntaxHelp) {
    lines.push("```");
    lines.push(cleanSyntaxHelp(syntaxHelp));
    lines.push("```");
    lines.push("");
  }

  const pubArgs = pub?.syntax?.arguments;
  if (pubArgs && pubArgs.length > 0) {
    lines.push("**Arguments:**");
    lines.push("");
    renderArgList(pubArgs, lines, 0);
    lines.push("");
  } else if (entry.params.length > 0) {
    lines.push("**Parameters:**");
    lines.push("");
    for (const p of entry.params) {
      const opt = p.required ? "" : " _(optional)_";
      lines.push(`- \`${decodeHtmlEntities(p.name)}\` (${p.type})${opt}`);
    }
    lines.push("");
  }

  if (entry.returnType && entry.returnType !== "any") {
    lines.push(`**Returns:** ${entry.returnType}`);
  }
  const docUrl = buildSupportSiteUrl(pub?.supportSiteInformation);
  if (docUrl) {
    lines.push("");
    lines.push(`[SAS Documentation](${docUrl})`);
  }
  return lines.join("\n").trim();
}

export function renderProcHover(
  entry: ProcEntry,
  pub?: PubsdataProcedureFile,
): string {
  const lines: string[] = [];
  lines.push(`### PROC ${decodeHtmlEntities(entry.name)} *(procedure)*`);
  lines.push("");

  const procHeader = pub?.statements?.find(s => /PROC\b/i.test(s.name ?? ""));
  const purpose = procHeader?.description ?? entry.description;
  if (purpose) {
    lines.push(cleanDocText(purpose));
    lines.push("");
  }

  if (procHeader?.help) {
    lines.push("```");
    lines.push(cleanSyntaxHelp(procHeader.help));
    lines.push("```");
    lines.push("");
  }

  const stmts = pub?.statements ?? [];
  if (stmts.length > 0) {
    const named = stmts.filter(s => s.name && !/^PROC\b/i.test(s.name));
    if (named.length > 0) {
      lines.push(
        "**Statements:** " +
          named.slice(0, 12).map(s => `\`${decodeHtmlEntities(s.name!)}\``).join(", ") +
          (named.length > 12 ? `, … (+${named.length - 12})` : ""),
      );
      lines.push("");
    }
  } else if (entry.statements.length > 0) {
    lines.push(
      "**Statements:** " + entry.statements.map(s => `\`${decodeHtmlEntities(s)}\``).join(", "),
    );
    lines.push("");
  }

  const docUrl = buildSupportSiteUrl(pub?.supportSiteInformation, procHeader?.supportSiteTargetFile);
  if (docUrl) {
    lines.push(`[SAS Documentation](${docUrl})`);
  }

  return lines.join("\n").trim();
}

export function renderStatementHover(
  stmt: PubsdataStatement,
  procSupportSite?: SupportSiteInformation,
): string {
  const lines: string[] = [];
  lines.push(`### ${decodeHtmlEntities(stmt.name ?? "statement")} *(statement)*`);
  lines.push("");
  if (stmt.description) {
    lines.push(cleanDocText(stmt.description));
    lines.push("");
  }
  if (stmt.help) {
    lines.push("```");
    lines.push(cleanSyntaxHelp(stmt.help));
    lines.push("```");
    lines.push("");
  }
  if (stmt.arguments && stmt.arguments.length > 0) {
    lines.push("**Arguments:**");
    lines.push("");
    renderArgList(stmt.arguments, lines, 0);
    lines.push("");
  }
  const docUrl = buildSupportSiteUrl(
    stmt.supportSiteInformation ?? procSupportSite,
    stmt.supportSiteTargetFile,
  );
  if (docUrl) {
    lines.push(`[SAS Documentation](${docUrl})`);
  }
  return lines.join("\n").trim();
}

export function renderOptionHover(
  name: string,
  help: string,
  kindLabel: string,
  docUrl?: string,
): string {
  const lines: string[] = [];
  lines.push(`### ${decodeHtmlEntities(name)} *(${kindLabel})*`);
  lines.push("");
  if (help) {
    lines.push(cleanDocText(help));
    lines.push("");
  }
  if (docUrl) {
    lines.push(`[SAS Documentation](${docUrl})`);
  }
  return lines.join("\n").trim();
}

export function renderFormatHover(
  rawName: string,
  baseName: string,
  help: string,
  kindLabel: string,
): string {
  const lines: string[] = [];
  lines.push(`### ${rawName} *(${kindLabel} \`${baseName}\`)*`);
  lines.push("");
  if (help) {
    lines.push(cleanDocText(help));
    lines.push("");
  }
  return lines.join("\n").trim();
}

export function renderUserSymbolHover(
  title: string,
  subtitle: string,
  detailLines: string[],
): string {
  const lines: string[] = [];
  lines.push(`### ${title} *(${subtitle})*`);
  lines.push("");
  for (const d of detailLines) {
    if (d) {
      lines.push(d);
      lines.push("");
    }
  }
  return lines.join("\n").trim();
}

function renderArgList(args: PubsdataArg[], lines: string[], depth: number): void {
  const indent = "  ".repeat(depth);
  for (const arg of args) {
    const opt = arg.optional === false ? "" : " _(optional)_";
    const name = decodeHtmlEntities(arg.name ?? "argument");
    const desc = arg.description ? cleanDocText(arg.description).replace(/\r?\n/g, `\n${indent}  `) : "";
    lines.push(`${indent}- \`${name}\`${opt}${desc ? ` — ${desc}` : ""}`);
    if (arg.arguments && arg.arguments.length > 0) {
      renderArgList(arg.arguments, lines, depth + 1);
    }
  }
}
