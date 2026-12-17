/**
 * CSV helpers shared by the Settings export centre and page-level exports.
 * Money is exported as decimal major units with an explicit currency column
 * (spreadsheet-friendly) while storage remains integer minor units.
 */

export function escapeCsvCell(value: unknown): string {
  if (value === null || value === undefined) return "";
  const text = typeof value === "object" ? JSON.stringify(value) : String(value);
  return /[",\n\r]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

export function toCsv(headers: string[], rows: unknown[][]): string {
  const lines = [headers, ...rows].map((row) => row.map(escapeCsvCell).join(","));
  // BOM so Excel opens UTF-8 (common in Kenyan business names) correctly.
  return `\uFEFF${lines.join("\r\n")}\r\n`;
}

export function downloadCsv(filename: string, csv: string): void {
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

/** Format integer minor units as a plain decimal for spreadsheets. */
export function moneyDecimal(minor: number): string {
  return (minor / 100).toFixed(2);
}

export function dateStamp(date = new Date()): string {
  return date.toISOString().slice(0, 10);
}
