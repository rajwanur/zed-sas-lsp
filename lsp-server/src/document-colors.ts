import type {
  Color,
  ColorInformation,
  ColorPresentation,
  ColorPresentationParams,
  DocumentColorParams,
} from "vscode-languageserver/node.js";
import type { Node as SyntaxNode } from "web-tree-sitter";
import type { TextDocuments, TextDocument } from "vscode-languageserver/node.js";
import { loadCatalogData } from "./catalog-provider.js";
import { NODE_TYPES } from "./analysis/node-types.js";
import { nodeToRange } from "./utils/position.js";
import { withDocTree, type ParseSource } from "./document-store.js";

const COLOR_OPTION_KEY_RE =
  /^(?:c|color|bcolor|cback|ctext|cframe|coutline|cfill|cbypass|caxis|cby|cfreq|chigh|clow|cpattern|csymbol|cborder|ci|cv|ca|cb|cf|ch|co|cp|cs|ct|foreground|background|backgroundcolor|bordercolor|linecolor|fillcolor|textcolor|markercolor|datacolors|datacontrastcolors|colormodel)$/i;

let colorLookupCache: { byName: Map<string, string>; byHex: Map<string, string> } | null = null;

function getColorMaps(): { byName: Map<string, string>; byHex: Map<string, string> } {
  if (!colorLookupCache) {
    const byName = new Map<string, string>();
    const byHex = new Map<string, string>();
    for (const c of loadCatalogData().sasColors) {
      const hex = c.hex.trim().toUpperCase();
      if (!/^CX[0-9A-F]{6}$/.test(hex)) continue;
      byName.set(c.name.toUpperCase(), hex);
      if (!byHex.has(hex)) {
        byHex.set(hex, c.name);
      }
    }
    colorLookupCache = { byName, byHex };
  }
  return colorLookupCache;
}

function hexToColor(cxHex: string): Color | null {
  const m = /^CX([0-9A-F]{2})([0-9A-F]{2})([0-9A-F]{2})$/i.exec(cxHex);
  if (!m) return null;
  return {
    red: Number.parseInt(m[1], 16) / 255,
    green: Number.parseInt(m[2], 16) / 255,
    blue: Number.parseInt(m[3], 16) / 255,
    alpha: 1,
  };
}

function colorToCxHex(color: Color): string {
  const toByte = (v: number) =>
    Math.min(255, Math.max(0, Math.round(v * 255)))
      .toString(16)
      .toUpperCase()
      .padStart(2, "0");
  return `CX${toByte(color.red)}${toByte(color.green)}${toByte(color.blue)}`;
}

function isColorOptionValue(node: SyntaxNode): boolean {
  if (node.nextSibling?.type === "=") return false;
  if (node.previousSibling?.type === "=") {
    const keyNode = node.previousSibling.previousSibling;
    return Boolean(keyNode && COLOR_OPTION_KEY_RE.test(keyNode.text));
  }
  let prev = node.previousSibling;
  let depth = 0;
  while (prev) {
    if (prev.type === ")") depth++;
    else if (prev.type === "(") {
      if (depth === 0) {
        if (prev.previousSibling?.type === "=") {
          const keyNode = prev.previousSibling.previousSibling;
          return Boolean(keyNode && COLOR_OPTION_KEY_RE.test(keyNode.text));
        }
        return false;
      }
      depth--;
    }
    prev = prev.previousSibling;
  }
  return false;
}

export function computeDocumentColors(
  rootNode: SyntaxNode,
  sourceText: string,
): ColorInformation[] {
  const { byName } = getColorMaps();
  const colors: ColorInformation[] = [];

  function walk(node: SyntaxNode): void {
    if (node.type === NODE_TYPES.identifier) {
      const txt = node.text;
      if (/^CX[0-9A-F]{6}$/i.test(txt)) {
        const c = hexToColor(txt);
        if (c) colors.push({ range: nodeToRange(node, sourceText), color: c });
        return;
      }
      const hex = byName.get(txt.toUpperCase());
      if (hex && isColorOptionValue(node)) {
        const c = hexToColor(hex);
        if (c) colors.push({ range: nodeToRange(node, sourceText), color: c });
      }
      return;
    }
    for (const ch of node.children) walk(ch);
  }

  walk(rootNode);
  return colors;
}

export function handleDocumentColors(
  params: DocumentColorParams,
  documents: TextDocuments<TextDocument>,
  parseSource: ParseSource,
): ColorInformation[] {
  const doc = documents.get(params.textDocument.uri);
  if (!doc) return [];
  const text = doc.getText();
  return (
    withDocTree(doc, parseSource, (tree) =>
      computeDocumentColors(tree.rootNode, text),
    ) ?? []
  );
}

export function handleColorPresentation(
  params: ColorPresentationParams,
): ColorPresentation[] {
  const cxHex = colorToCxHex(params.color);
  const { byHex } = getColorMaps();
  const presentations: ColorPresentation[] = [
    {
      label: cxHex,
      textEdit: { range: params.range, newText: cxHex },
    },
  ];
  const named = byHex.get(cxHex);
  if (named) {
    presentations.unshift({
      label: named,
      textEdit: { range: params.range, newText: named },
    });
  }
  return presentations;
}
