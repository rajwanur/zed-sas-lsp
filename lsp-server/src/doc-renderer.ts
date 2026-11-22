/**
 * Documentation rendering — shared by completion resolve and hover (2A).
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

export function formatFunctionDoc(entry: FunctionEntry): string {
  const params = entry.params
    .map(p => `${p.name}: ${p.type}${p.required ? "" : " (optional)"}`)
    .join("\n");
  return `${entry.description}\n\nParameters:\n${params}\n\nReturns: ${entry.returnType}`;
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
  lines.push(`### ${entry.name} *(${kindLabel})*`);
  lines.push("");

  if (pub?.description || entry.description) {
    lines.push(pub?.description ?? entry.description);
    lines.push("");
  }

  const syntaxHelp = pub?.syntax?.help;
  if (syntaxHelp) {
    lines.push("```sas");
    lines.push(syntaxHelp);
    lines.push("```");
    lines.push("");
  }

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

export function renderProcHover(
  entry: ProcEntry,
  pub?: PubsdataProcedureFile,
): string {
  const lines: string[] = [];
  lines.push(`### PROC ${entry.name} *(procedure)*`);
  lines.push("");

  const procHeader = pub?.statements?.find(s => /PROC\b/i.test(s.name ?? ""));
  const purpose = procHeader?.description ?? entry.description;
  if (purpose) {
    lines.push(purpose);
    lines.push("");
  }

  if (procHeader?.help) {
    lines.push("```sas");
    lines.push(procHeader.help);
    lines.push("```");
    lines.push("");
  }

  const stmts = pub?.statements ?? [];
  if (stmts.length > 0) {
    const named = stmts.filter(s => s.name && !/^PROC\b/i.test(s.name));
    if (named.length > 0) {
      lines.push(
        "**Statements:** " +
          named.slice(0, 12).map(s => `\`${s.name}\``).join(", ") +
          (named.length > 12 ? `, … (+${named.length - 12})` : ""),
      );
      lines.push("");
    }
  } else if (entry.statements.length > 0) {
    lines.push("**Statements:** " + entry.statements.map(s => `\`${s}\``).join(", "));
    lines.push("");
  }

  return lines.join("\n").trim();
}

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
    lines.push(help);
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
    lines.push(`${indent}- \`${arg.name ?? "argument"}\`${opt}${arg.description ? ` — ${arg.description}` : ""}`);
    if (arg.arguments && arg.arguments.length > 0) {
      renderArgList(arg.arguments, lines, depth + 1);
    }
  }
}

function escapePipe(s: string): string {
  return s.replace(/\|/g, "\\|").replace(/\r?\n/g, " ");
}
