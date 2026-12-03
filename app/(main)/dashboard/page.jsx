import { getUserOnboardingStatus } from "@/actions/user";
import { getIndustryInsights } from "@/actions/dashboard";
import { getRoadmap } from "@/actions/career";
import { redirect } from "next/navigation";
import DashboardView from "./_components/dashboard-view";

export const metadata = { title: "Industry Insights" };

const IndustryInsightsPage = async () => {
  const { isOnboarded } = await getUserOnboardingStatus();
  
  // If not onboarded, redirect to onboarding page
  if (!isOnboarded) {
    redirect("/onboarding");
  }

  const [insights, roadmap] = await Promise.all([getIndustryInsights(), getRoadmap()]);

  return (
    <div className="container mx-auto py-6">
      <DashboardView insights={insights} roadmap={roadmap} />
    </div>
  );
};

export default IndustryInsightsPage;
