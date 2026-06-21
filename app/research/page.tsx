import Shell from "../shell";
import ResearchPage from "./ResearchPage";
import { getResearchDataset } from "@/lib/quant/marketData";

export default async function Research() {
  const data = await getResearchDataset();
  return (
    <Shell>
      <ResearchPage data={data} />
    </Shell>
  );
}
