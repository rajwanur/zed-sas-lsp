/**
 * Scope tracker for SAS macro variable declarations.
 *
 * Tracks %LET declarations, macro parameters, %GLOBAL, and %LOCAL
 * declarations with case-insensitive lookup (SAS is case-insensitive
 * for variable names).
 *
 * Per D-11: Best-effort scope resolution -- no macro expansion attempted.
 */
export class ScopeTracker {
  private declaredVars: Set<string> = new Set(); // all lowercase for case-insensitive lookup

  declareVar(name: string, _scope: string = "global"): void {
    this.declaredVars.add(name.toLowerCase());
  }

  declareParam(name: string): void {
    this.declaredVars.add(name.toLowerCase());
  }

  declareGlobal(...names: string[]): void {
    for (const name of names) {
      this.declaredVars.add(name.toLowerCase());
    }
  }

  declareLocal(...names: string[]): void {
    for (const name of names) {
      this.declaredVars.add(name.toLowerCase());
    }
  }

  isDeclared(name: string): boolean {
    return this.declaredVars.has(name.toLowerCase());
  }

  getDeclared(): Set<string> {
    return new Set(this.declaredVars);
  }
}
