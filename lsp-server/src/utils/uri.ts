import { URI } from "vscode-uri";

/**
 * Normalize a document URI so that `file://` URIs always use a canonical
 * representation (notably consistent Windows drive-letter casing such as
 * `file:///d%3A/...` vs `file:///D:/...`). Non-file URIs are returned as-is.
 */
export function normalizeUri(uri: string): string {
  if (!uri || !uri.startsWith("file:")) return uri;
  try {
    return URI.file(URI.parse(uri).fsPath).toString();
  } catch {
    return uri;
  }
}

/**
 * Safely convert a `file:` URI to a local filesystem path, returning `null`
 * for non-file or malformed URIs.
 */
export function uriToFsPath(uri: string): string | null {
  if (!uri || !uri.startsWith("file:")) return null;
  try {
    return URI.parse(uri).fsPath;
  } catch {
    return null;
  }
}
