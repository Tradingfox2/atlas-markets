import Shell from "../shell";
import InsightsPage from "./InsightsPage";
import { getInsightsData } from "@/lib/fmp/insights";

export default async function Insights() {
  const data = await getInsightsData();
  return (
    <Shell>
      <InsightsPage data={data} />
    </Shell>
  );
}
