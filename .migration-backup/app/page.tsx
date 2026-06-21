import Shell from "./shell";
import DashboardPage from "./dashboard/DashboardPage";
import { getDashboardData } from "@/lib/fmp/dashboard";

export default async function Home() {
  const data = await getDashboardData();
  return (
    <Shell>
      <DashboardPage data={data} />
    </Shell>
  );
}
