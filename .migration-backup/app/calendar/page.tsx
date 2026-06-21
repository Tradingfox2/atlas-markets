import Shell from "../shell";
import CalendarPage from "./CalendarPage";
import { getEarningsCalendar, getIposCalendar, fmpConfigured, type EarningsEvent, type IpoEvent } from "@/lib/fmp/client";

export interface CalendarData {
  configured: boolean;
  rangeFrom: string;
  rangeTo: string;
  earnings: EarningsEvent[];
  ipos: IpoEvent[];
}

function isoDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

async function getCalendarData(): Promise<CalendarData> {
  const today = new Date();
  const to = new Date(today);
  to.setDate(to.getDate() + 14);
  const from = isoDate(today);
  const toStr = isoDate(to);

  const [earnings, ipos] = await Promise.all([
    getEarningsCalendar(from, toStr),
    getIposCalendar(from, toStr),
  ]);

  // Order chronologically; cap to keep the list readable.
  const byDate = (a: { date: string }, b: { date: string }) => a.date.localeCompare(b.date);

  return {
    configured: fmpConfigured(),
    rangeFrom: from,
    rangeTo: toStr,
    earnings: [...earnings].sort(byDate).slice(0, 40),
    ipos: [...ipos].sort(byDate),
  };
}

export default async function Calendar() {
  const data = await getCalendarData();
  return (
    <Shell>
      <CalendarPage data={data} />
    </Shell>
  );
}
