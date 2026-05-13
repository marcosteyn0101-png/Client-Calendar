import { Router, type IRouter, type Request, type Response } from "express";
import multer from "multer";
import * as XLSX from "xlsx";
import { db, bookingsTable } from "@workspace/db";

const router: IRouter = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } });

function parseDate(value: unknown): string | null {
  if (!value) return null;
  const str = String(value).trim();
  // DD-MM-YYYY
  const ddmmyyyy = str.match(/^(\d{1,2})-(\d{1,2})-(\d{4})$/);
  if (ddmmyyyy) return `${ddmmyyyy[3]}-${ddmmyyyy[2].padStart(2, "0")}-${ddmmyyyy[1].padStart(2, "0")}`;
  // YYYY-MM-DD already fine
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) return str;
  // Excel serial number
  const num = Number(str);
  if (!isNaN(num) && num > 40000) {
    const date = XLSX.SSF.parse_date_code(num);
    return `${date.y}-${String(date.m).padStart(2, "0")}-${String(date.d).padStart(2, "0")}`;
  }
  return null;
}

function parseTime(value: unknown): string {
  if (!value) return "09:00";
  const str = String(value).trim();
  // HH:MM:SS or HH:MM
  const match = str.match(/^(\d{1,2}):(\d{2})/);
  if (match) return `${match[1].padStart(2, "0")}:${match[2]}`;
  return "09:00";
}

function cleanPhone(value: unknown): string {
  if (!value) return "";
  return String(value).replace(/^'+/, "").trim();
}

function mapRow(row: Record<string, unknown>): {
  data: Parameters<typeof db.insert>[0] extends { values: (v: infer V) => unknown } ? V : Record<string, unknown>;
  error?: string;
} {
  try {
    const locationId = parseInt(String(row["location_id"] ?? row["locationId"] ?? "1"), 10) || 1;
    const customerName = String(row["customer_name"] ?? row["customerName"] ?? "").trim();
    if (!customerName) return { data: {}, error: "Missing customer_name" };

    const bookingDate = parseDate(row["booking_date"] ?? row["bookingDate"]);
    if (!bookingDate) return { data: {}, error: `Invalid booking_date: ${row["booking_date"]}` };

    return {
      data: {
        locationId,
        customerName,
        customerEmail: String(row["customer_email"] ?? row["customerEmail"] ?? "").trim(),
        customerPhone: cleanPhone(row["customer_phone"] ?? row["customerPhone"]),
        customerLocation: String(row["customer_location"] ?? row["customerLocation"] ?? "").trim(),
        bookingDate,
        weddingDate: parseDate(row["wedding_date"] ?? row["weddingDate"]),
        bookingTime: parseTime(row["booking_time"] ?? row["bookingTime"]),
        duration: parseInt(String(row["duration"] ?? "90"), 10) || 90,
        price: parseFloat(String(row["price"] ?? "0")) || 0,
        paymentMethod: String(row["payment_method"] ?? row["paymentMethod"] ?? "cash").trim(),
        paymentStatus: String(row["payment_status"] ?? row["paymentStatus"] ?? "pending").trim(),
        paymentReference: String(row["payment_reference"] ?? row["paymentReference"] ?? "").trim() || null,
        status: String(row["status"] ?? "pending").trim(),
        notes: String(row["notes"] ?? "").trim() || null,
        numberOfGuests: parseInt(String(row["number_of_guests"] ?? row["numberOfGuests"] ?? "1"), 10) || 1,
        standardDressSize: row["standard_dress_size"] != null && row["standard_dress_size"] !== "NULL" && row["standard_dress_size"] !== ""
          ? parseInt(String(row["standard_dress_size"]), 10) || null
          : null,
        triedOnDressesBefore: String(row["tried_on_dresses_before"] ?? row["triedOnDressesBefore"] ?? "No").trim(),
        howDidYouHear: String(row["how_did_you_hear"] ?? row["howDidYouHear"] ?? "").trim(),
        budget: String(row["budget"] ?? "").trim(),
      } as any,
    };
  } catch (err) {
    return { data: {}, error: String(err) };
  }
}

router.post(
  "/bookings/import",
  upload.single("file"),
  async (req: Request, res: Response): Promise<void> => {
    if (!req.file) {
      res.status(400).json({ error: "No file uploaded" });
      return;
    }

    let workbook: XLSX.WorkBook;
    try {
      workbook = XLSX.read(req.file.buffer, { type: "buffer", cellDates: false });
    } catch {
      res.status(400).json({ error: "Could not parse file. Please upload a valid .xlsx or .csv file." });
      return;
    }

    const sheetName = workbook.SheetNames[0];
    const sheet = workbook.Sheets[sheetName];
    const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: "" });

    if (rows.length === 0) {
      res.status(400).json({ error: "The file appears to be empty." });
      return;
    }

    const importedIds: number[] = [];
    const errors: { row: number; error: string }[] = [];

    for (let i = 0; i < rows.length; i++) {
      const { data, error } = mapRow(rows[i]);
      if (error) {
        errors.push({ row: i + 2, error });
        continue;
      }
      try {
        const [inserted] = await db.insert(bookingsTable).values(data as any).returning({ id: bookingsTable.id });
        importedIds.push(inserted.id);
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : String(err);
        errors.push({ row: i + 2, error: msg });
      }
    }

    res.json({
      imported: importedIds.length,
      total: rows.length,
      errors,
    });
  }
);

export default router;
