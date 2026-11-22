import { describe, it, expect } from "vitest";
import { handleCodeAction } from "../src/code-actions.js";
import type { Diagnostic } from "vscode-languageserver/node.js";
import { CodeActionKind } from "vscode-languageserver/node.js";

const TEST_URI = "file:///test.sas";

function makeDiagnostic(code: string | number, range?: any, data?: any): Diagnostic {
  return {
    severity: 1,
    range: range || { start: { line: 0, character: 0 }, end: { line: 0, character: 5 } },
    message: "Test diagnostic",
    source: "sas",
    code,
    data,
  };
}

describe("Code Actions (DIAG-03)", () => {
  describe("Add missing semicolon", () => {
    it("produces code action that inserts semicolon", () => {
      const diag = makeDiagnostic("sas.syntax.missing-semicolon", {
        start: { line: 0, character: 6 },
        end: { line: 0, character: 6 },
      });
      const actions = handleCodeAction({
        textDocument: { uri: TEST_URI },
        range: diag.range,
        context: { diagnostics: [diag] },
      });

      expect(actions).toHaveLength(1);
      expect(actions[0].title).toBe("Add missing semicolon");
      expect(actions[0].kind).toBe(CodeActionKind.QuickFix);
      expect(actions[0].diagnostics).toEqual([diag]);
      // The edit should insert ";" at the end of the diagnostic range
      const edit = actions[0].edit!.changes![TEST_URI];
      expect(edit).toBeDefined();
      expect(edit[0].newText).toBe(";");
    });
  });

  describe("Close unclosed construct", () => {
    it("produces code action for missing END", () => {
      const diag = makeDiagnostic("sas.syntax.missing-end", {
        start: { line: 5, character: 0 },
        end: { line: 5, character: 3 },
      });
      const actions = handleCodeAction({
        textDocument: { uri: TEST_URI },
        range: diag.range,
        context: { diagnostics: [diag] },
      });

      expect(actions).toHaveLength(1);
      expect(actions[0].title).toContain("END");
      expect(actions[0].kind).toBe(CodeActionKind.QuickFix);
    });

    it("produces code action for missing RUN", () => {
      const diag = makeDiagnostic("sas.syntax.missing-run", {
        start: { line: 5, character: 0 },
        end: { line: 5, character: 3 },
      });
      const actions = handleCodeAction({
        textDocument: { uri: TEST_URI },
        range: diag.range,
        context: { diagnostics: [diag] },
      });
      expect(actions.length).toBeGreaterThan(0);
      expect(actions[0].title).toContain("RUN");
    });
  });

  describe("Fix %MEND label", () => {
    it("produces code action that inserts correct macro name", () => {
      const diag = makeDiagnostic("sas.semantic.missing-mend-label", {
        start: { line: 3, character: 0 },
        end: { line: 3, character: 7 },
      }, { correctLabel: "mymacro" });
      const actions = handleCodeAction({
        textDocument: { uri: TEST_URI },
        range: diag.range,
        context: { diagnostics: [diag] },
      });

      expect(actions).toHaveLength(1);
      expect(actions[0].title).toContain("mymacro");
      expect(actions[0].kind).toBe(CodeActionKind.QuickFix);
      const edit = actions[0].edit!.changes![TEST_URI];
      expect(edit[0].newText).toContain("mymacro");
    });
  });

  describe("Edge cases", () => {
    it("returns empty array for non-SAS diagnostic", () => {
      const diag = makeDiagnostic("some.other.code");
      const actions = handleCodeAction({
        textDocument: { uri: TEST_URI },
        range: diag.range,
        context: { diagnostics: [diag] },
      });
      expect(actions).toHaveLength(0);
    });

    it("returns multiple actions for multiple matching diagnostics", () => {
      const diags = [
        makeDiagnostic("sas.syntax.missing-semicolon"),
        makeDiagnostic("sas.syntax.missing-end"),
      ];
      const actions = handleCodeAction({
        textDocument: { uri: TEST_URI },
        range: diags[0].range,
        context: { diagnostics: diags },
      });
      expect(actions.length).toBe(2);
    });
  });

  describe("Phase 3 quick fixes (missing %END/%MEND, unbalanced PROC, undeclared variable)", () => {
    it("produces %END; vs %MEND; quick fixes for missing-mend code", () => {
      const endDiag = makeDiagnostic("sas.syntax.missing-mend");
      endDiag.message = "Missing %END";
      const endActions = handleCodeAction({
        textDocument: { uri: TEST_URI },
        range: endDiag.range,
        context: { diagnostics: [endDiag] },
      });
      expect(endActions[0].title).toBe("Add missing %END;");
      expect(endActions[0].edit!.changes![TEST_URI][0].newText).toBe("\n%end;");

      const mendDiag = makeDiagnostic("sas.syntax.missing-mend");
      mendDiag.message = "Missing %MEND";
      const mendActions = handleCodeAction({
        textDocument: { uri: TEST_URI },
        range: mendDiag.range,
        context: { diagnostics: [mendDiag] },
      });
      expect(mendActions[0].title).toBe("Add missing %MEND;");
      expect(mendActions[0].edit!.changes![TEST_URI][0].newText).toBe("\n%mend;");
    });

    it("produces RUN;/QUIT; quick fix for unbalanced-proc-run", () => {
      const diag = makeDiagnostic(
        "sas.semantic.unbalanced-proc-run",
        { start: { line: 0, character: 5 }, end: { line: 0, character: 8 } },
        { insertAt: { line: 1, character: 10 }, terminator: "quit;" }
      );
      const actions = handleCodeAction({
        textDocument: { uri: TEST_URI },
        range: diag.range,
        context: { diagnostics: [diag] },
      });
      expect(actions).toHaveLength(1);
      expect(actions[0].title).toBe("Add missing QUIT;");
      expect(actions[0].edit!.changes![TEST_URI][0].newText).toBe("\nquit;");
    });

    it("produces %LOCAL or %LET declaration quick fix for undeclared-variable", () => {
      const localDiag = makeDiagnostic(
        "sas.semantic.undeclared-variable",
        { start: { line: 2, character: 6 }, end: { line: 2, character: 11 } },
        { varName: "myvar", insideMacro: true }
      );
      const localActions = handleCodeAction({
        textDocument: { uri: TEST_URI },
        range: localDiag.range,
        context: { diagnostics: [localDiag] },
      });
      expect(localActions[0].title).toBe("Declare %LOCAL myvar;");
      expect(localActions[0].edit!.changes![TEST_URI][0].newText).toBe("%local myvar;\n");

      const globalDiag = makeDiagnostic(
        "sas.semantic.undeclared-variable",
        { start: { line: 2, character: 6 }, end: { line: 2, character: 11 } },
        { varName: "myvar", insideMacro: false }
      );
      const globalActions = handleCodeAction({
        textDocument: { uri: TEST_URI },
        range: globalDiag.range,
        context: { diagnostics: [globalDiag] },
      });
      expect(globalActions[0].title).toBe("Declare %LET myvar = ;");
      expect(globalActions[0].edit!.changes![TEST_URI][0].newText).toBe("%let myvar = ;\n");
    });
  });
});
