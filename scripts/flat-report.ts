import fs from "node:fs/promises";
import { loadEnvConfig } from "@next/env";
import { createClient } from "@supabase/supabase-js";
import writeExcelFile from "write-excel-file/node";
import { Report } from "@/src/domain/attendance";

loadEnvConfig(process.cwd());

type LeaveType = "sick" | "personal" | "official" | "other";

type ReportPayload = Partial<Record<LeaveType, number[]>>;

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_SECRET_KEY = process.env.SUPABASE_SECRET_KEY;

if (!SUPABASE_URL || !SUPABASE_SECRET_KEY) {
  throw new Error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SECRET_KEY");
}

const supabase = createClient(SUPABASE_URL, SUPABASE_SECRET_KEY);

const DATA_START_DATE = "2026-11-01";
const DATA_END_DATE = "2026-12-31";

function parsePayload(raw: Report["payload"]): ReportPayload {
  if (!raw) return {};
  if (typeof raw === "string") {
    try {
      return JSON.parse(raw) as ReportPayload;
    } catch {
      return {};
    }
  }
  return raw as ReportPayload;
}

interface FlatReport {
  class: string;
  report_date: string;

  submitted_by: string;
  submitted_at: string;

  sick: string;
  sick_count: number;

  personal: string;
  personal_count: number;

  official: string;
  official_count: number;

  other: string;
  other_count: number;
}

function toflatReport(raw: Report): FlatReport {
  const payload = parsePayload(raw.payload);
  return {
    report_date: raw.report_date,
    class: raw.class,

    sick_count: raw.payload.sick?.length ?? 0,
    personal_count: raw.payload.personal?.length ?? 0,
    official_count: raw.payload.official?.length ?? 0,
    other_count: raw.payload.other?.length ?? 0,

    sick: raw.payload.sick?.map((id) => id.toString()).join(", "),
    personal: raw.payload.personal?.map((id) => id.toString()).join(", "),
    official: raw.payload.official?.map((id) => id.toString()).join(", "),
    other: raw.payload.other?.map((id) => id.toString()).join(", "),

    submitted_by: raw.submitted_by,
    submitted_at: raw.submitted_at,
  };
}

async function seed() {
  //   const config = await createSystemService(
  //     new SupabaseSettingsRepository(supabase),
  //   ).getReportConfig();

  //   if (!config) {
  //     console.error("error: report config not found");
  //     process.exit(1);
  //   }

  const reports: {
    class: number;
    report_date: string;
    submitted_by: string;
    submitted_at: string;
    payload: ReportPayload;
  }[] = [];

  const { data, error } = await supabase
    .schema("attendance")
    .from("latest_reports_per_class")
    .select("*")
    .gte("report_date", DATA_START_DATE)
    .lte("report_date", DATA_END_DATE);

  if (error) {
    throw error;
  }

  //   console.log("data", data);

  const raws = data as Report[];

  const flatRaw = raws.map(toflatReport);

  const header = [
    "回報日期",
    "班級",
    "病假人數",
    "事假人數",
    "公假人數",
    "遲缺曠人數",
    "病假人員",
    "事假人員",
    "公假人員",
    "遲缺曠人員",
    "提交者",
    "提交時間",
  ];

  // 嚴格對齊 header 順序，避免依賴物件 key 順序
  const body = flatRaw.map((item) => [
    item.report_date,
    item.class,
    item.sick_count,
    item.personal_count,
    item.official_count,
    item.other_count,
    item.sick,
    item.personal,
    item.official,
    item.other,
    item.submitted_by,
    item.submitted_at,
  ]);

  const rows = [header, ...body];

  await fs.mkdir("./output", { recursive: true });
  await writeExcelFile(rows).toFile("./output/report.xlsx");

  console.log(`Successfully exported ${rows.length - 1} reports to ./output/report.xlsx`);
}

seed().catch((error) => {
  console.error(error);
  process.exit(1);
});
