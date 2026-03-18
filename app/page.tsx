import { DashboardHeader, DashboardShell, MethodologyFooter } from "@/components";
import type { DashboardData } from "@/lib/types";
import engineerData from "@/data/engineer-impacts.json";

export default function Dashboard() {
  const data = engineerData as DashboardData;
  const topFive = data.engineers.slice(0, 5);

  return (
    <main className="min-h-screen bg-gray-50 flex flex-col">
      <DashboardHeader metadata={data.metadata} />
      <div className="flex-1">
        <DashboardShell engineers={topFive} />
      </div>
      <MethodologyFooter methodologyVersion={data.metadata.methodologyVersion} />
    </main>
  );
}
