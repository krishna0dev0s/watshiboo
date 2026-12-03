import { getAssessments } from "@/actions/interview";
import InterviewHub from "./_components/interview-hub";

export const metadata = { title: "Interview Prep" };

export default async function InterviewPrepPage() {
  // Previously this page never loaded assessments, so "Your Progress" and
  // "Past Assessments" were always empty.
  const assessments = await getAssessments().catch(() => []);
  return <InterviewHub assessments={assessments} />;
}
