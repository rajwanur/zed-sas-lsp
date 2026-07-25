/**
 * Documentation rendering — shared by completion resolve and hover (2A).
 *
 * Phase 2: `formatFunctionDoc` was previously a private helper in
 * `completion.ts`. It is extracted here so hover can reuse the same param
 * rendering, and richer hover renderers are added that pull from the adopted
 * pubsdata docs (syntax blocks + argument tables) via the catalog-provider.
 *
 * All renderers return plain markdown strings; callers wrap them in
 * `MarkupContent` as appropriate.
 */

import type { MarkupContent } from "vscode-languageserver/node.js";
import type {
  FunctionEntry,
  ProcEntry,
  PubsdataFunction,
  PubsdataProcedureFile,
  PubsdataStatement,
  PubsdataArg,
} from "./catalog-provider.js";

/**
 * Render a function entry as plain text for completion documentation.
 * Preserved verbatim from the original completion.ts helper so completion
 * resolve behavior is unchanged.
 */
export function formatFunctionDoc(entry: FunctionEntry): string {
  const params = entry.params
    .map(p => `${p.name}: ${p.type}${p.required ? "" : " (optional)"}`)
    .join("\n");
  return `${entry.description}\n\nParameters:\n${params}\n\nReturns: ${entry.returnType}`;
}

/**
 * Wrap a markdown string as LSP MarkupContent.
 */
export function toMarkup(markdown: string): MarkupContent {
  return { kind: "markdown", value: markdown };
}

/**
 * Render a function as rich hover markdown.
 *
 * Prefers pubsdata when available (full syntax line + argument table);
 * falls back to the typed FunctionEntry (params + return type) otherwise.
 */
export function renderFunctionHover(
  entry: FunctionEntry,
  pub?: PubsdataFunction,
): string {
  const lines: string[] = [];
  lines.push(`### ${entry.name} *(function)*`);
  lines.push("");

  if (pub?.description || entry.description) {
    lines.push(pub?.description ?? entry.description);
    lines.push("");
  }

  // Syntax line from pubsdata (e.g. "ABS (*argument*)").
  const syntaxHelp = pub?.syntax?.help;
  if (syntaxHelp) {
    lines.push("```sas");
    lines.push(syntaxHelp);
    lines.push("```");
    lines.push("");
  }

  // Arguments: prefer pubsdata (richer), fall back to typed params.
  const pubArgs = pub?.syntax?.arguments;
  if (pubArgs && pubArgs.length > 0) {
    lines.push("**Arguments:**");
    lines.push("");
    lines.push("| Name | Description | Optional |");
    lines.push("|------|-------------|----------|");
    for (const arg of pubArgs) {
      lines.push(
        `| ${escapePipe(arg.name ?? "argument")} | ${escapePipe(arg.description ?? "")} | ${arg.optional === false ? "no" : "yes"} |`,
      );
    }
    lines.push("");
  } else if (entry.params.length > 0) {
    lines.push("**Parameters:**");
    lines.push("");
    for (const p of entry.params) {
      const opt = p.required ? "" : " _(optional)_";
      lines.push(`- \`${p.name}\` (${p.type})${opt}`);
    }
    lines.push("");
  }

  if (entry.returnType && entry.returnType !== "any") {
    lines.push(`**Returns:** ${entry.returnType}`);
  }
  return lines.join("\n").trim();
}

/**
 * Render a PROC as rich hover markdown.
 *
 * Prefers pubsdata (the PROC MEANS statement's description + the PROC's
 * statement list); falls back to the typed ProcEntry.
 */
export function renderProcHover(
  entry: ProcEntry,
  pub?: PubsdataProcedureFile,
): string {
  const lines: string[] = [];
  lines.push(`### PROC ${entry.name} *(procedure)*`);
  lines.push("");

  // The PROC <NAME> statement in pubsdata carries the one-line purpose.
  const procHeader = pub?.statements?.find(s => /PROC\b/i.test(s.name ?? ""));
  const purpose = procHeader?.description ?? entry.description;
  if (purpose) {
    lines.push(purpose);
    lines.push("");
  }

  // Syntax help from the PROC header statement, if present.
  if (procHeader?.help) {
    lines.push("```sas");
    lines.push(procHeader.help);
    lines.push("```");
    lines.push("");
  }

  // Statement list — prefer pubsdata (full), fall back to typed statements.
  const stmts = pub?.statements ?? [];
  if (stmts.length > 0) {
    const named = stmts.filter(s => s.name && !/^PROC\b/i.test(s.name));
    if (named.length > 0) {
      lines.push("**Statements:** " + named.slice(0, 12).map(s => `\`${s.name}\``).join(", ") + (named.length > 12 ? `, … (+${named.length - 12})` : ""));
      lines.push("");
    }
  } else if (entry.statements.length > 0) {
    lines.push("**Statements:** " + entry.statements.map(s => `\`${s}\``).join(", "));
    lines.push("");
  }

  return lines.join("\n").trim();
}

/**
 * Render a SAS statement (DATA-step, global, macro) from pubsdata.
 */
export function renderStatementHover(stmt: PubsdataStatement): string {
  const lines: string[] = [];
  lines.push(`### ${stmt.name ?? "statement"} *(statement)*`);
  lines.push("");
  if (stmt.description) {
    lines.push(stmt.description);
    lines.push("");
  }
  if (stmt.help) {
    lines.push("```sas");
    lines.push(stmt.help);
    lines.push("```");
    lines.push("");
  }
  if (stmt.arguments && stmt.arguments.length > 0) {
    lines.push("**Arguments:**");
    lines.push("");
    renderArgList(stmt.arguments, lines, 0);
    lines.push("");
  }
  return lines.join("\n").trim();
}

/**
 * Render a PROC / DATA-step / data-set option hover (e.g. `data=`, `keep=`,
 * `where=`). `name` is the option key WITH the trailing `=` preserved (as
 * stored in the option catalogs); `help` is the CDATA help text; `kindLabel`
 * distinguishes "DATA step option" vs "data set option".
 */
export function renderOptionHover(name: string, help: string, kindLabel: string): string {
  const lines: string[] = [];
  lines.push(`### ${name} *(${kindLabel})*`);
  lines.push("");
  if (help) {
    lines.push(help);
    lines.push("");
  }
  return lines.join("\n").trim();
}

/**
 * Render a recursive argument list (pubsdata arguments can nest).
 */
function renderArgList(args: PubsdataArg[], lines: string[], depth: number): void {
  const indent = "  ".repeat(depth);
  for (const arg of args) {
    const opt = arg.optional === false ? "" : " _(optional)_";
    lines.push(`${indent}- \`${arg.name ?? "argument"}\`${opt}${arg.description ? ` — ${arg.description}` : ""}`);
    if (arg.arguments && arg.arguments.length > 0) {
      renderArgList(arg.arguments, lines, depth + 1);
    }
  }
}

/** Escape pipe characters for safe markdown-table cells. */
function escapePipe(s: string): string {
  return s.replace(/\|/g, "\\|").replace(/\r?\n/g, " ");
}
