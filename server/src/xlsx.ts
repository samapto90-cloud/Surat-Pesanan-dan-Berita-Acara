import ExcelJS from "exceljs";
import { sanitizeSpreadsheetCell } from "./security/sanitize.js";

export async function buildWorkbook(sheets: Array<{ name: string; rows: Array<Array<string | number | null | undefined>> }>): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  for (const sheet of sheets) {
    const worksheet = workbook.addWorksheet(sheet.name.slice(0, 31) || "Sheet");
    for (const row of sheet.rows) {
      worksheet.addRow(row.map((value) => sanitizeSpreadsheetCell(value)));
    }
  }
  const buf = await workbook.xlsx.writeBuffer();
  return Buffer.from(buf);
}
