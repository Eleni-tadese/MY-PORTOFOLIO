import ApplicationWriter from "@/components/admin/ApplicationWriter";
import { geminiConfigured } from "@/lib/gemini";
import { getNotes } from "../../career-actions";
import { getAdminContent } from "../../data";
import PageHeader from "../PageHeader";

// Reads GitHub, Codeforces and LeetCode, then waits on Gemini.
export const maxDuration = 60;

export default async function Page() {
  const { problem } = await getAdminContent();
  return (
    <>
      <PageHeader
        title="Applications"
        description="A profile summary and application letters written from your portfolio, GitHub, Codeforces, LeetCode and your own notes. Nothing here appears on your site."
        problem={problem}
      />
      <ApplicationWriter initialNotes={await getNotes()} aiEnabled={geminiConfigured()} />
    </>
  );
}
