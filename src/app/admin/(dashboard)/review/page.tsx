import Suggestions from "@/components/admin/Suggestions";
import { geminiConfigured } from "@/lib/gemini";
import { getAdminContent } from "../../data";
import PageHeader from "../PageHeader";

// The scan reads the code of up to 20 repositories and may wait on Gemini.
export const maxDuration = 60;

export default async function Page() {
  const { problem } = await getAdminContent();
  return (
    <>
      <PageHeader
        title="Review from GitHub"
        description="A guided check of your whole profile against your GitHub activity: skills, projects, bio and experience, one step at a time. You approve every change."
        problem={problem}
      />
      <Suggestions aiEnabled={geminiConfigured()} />
    </>
  );
}
