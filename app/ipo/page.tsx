import Shell from "../shell";
import IpoPage from "./IpoPage";
import { getIposCalendar, fmpConfigured, type IpoEvent } from "@/lib/fmp/client";

export interface IpoData {
  configured: boolean;
  rangeFrom: string;
  rangeTo: string;
  ipos: IpoEvent[];
}

function isoDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

async function getIpoData(): Promise<IpoData> {
  const today = new Date();
  const to = new Date(today);
  to.setDate(to.getDate() + 60);
  const from = isoDate(today);
  const toStr = isoDate(to);

  const ipos = await getIposCalendar(from, toStr);

  return {
    configured: fmpConfigured(),
    rangeFrom: from,
    rangeTo: toStr,
    ipos: [...ipos].sort((a, b) => a.date.localeCompare(b.date)),
  };
}

export default async function Ipo() {
  const data = await getIpoData();
  return (
    <Shell>
      <IpoPage data={data} />
    </Shell>
  );
}
