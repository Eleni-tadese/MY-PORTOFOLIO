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
        description="Scan your GitHub and get suggested updates for skills, project tech tags, your bio and experience wording. Tick what you agree with and apply it."
        problem={problem}
      />
      <Suggestions aiEnabled={geminiConfigured()} />
    </>
  );
}
