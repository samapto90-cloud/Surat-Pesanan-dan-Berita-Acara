import ExcelJS from "exceljs";

export async function buildWorkbook(sheets: Array<{ name: string; rows: string[][] }>): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  for (const sheet of sheets) {
    const worksheet = workbook.addWorksheet(sheet.name.slice(0, 31) || "Sheet");
    for (const row of sheet.rows) {
      worksheet.addRow(row.map((value) => String(value ?? "")));
    }
  }
  const buf = await workbook.xlsx.writeBuffer();
  return Buffer.from(buf);
}
