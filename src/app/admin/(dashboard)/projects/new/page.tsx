import ProjectEditor from "@/components/admin/editors/ProjectEditor";
import { geminiConfigured } from "@/lib/gemini";
import { parseRepo } from "@/lib/github";
import { getAdminContent } from "../../../data";
import PageHeader from "../../PageHeader";

// "Fill from GitHub" reads several GitHub endpoints and may wait on Gemini.
export const maxDuration = 60;

export default async function Page({ searchParams }: { searchParams: Promise<{ repo?: string }> }) {
  const { problem } = await getAdminContent();
  // ?repo=owner/name comes from the "New on GitHub" list.
  const { repo } = await searchParams;
  const ref = typeof repo === "string" ? parseRepo(repo) : null;
  return (
    <>
      <PageHeader title="New project" problem={problem} back={{ href: "/admin/projects", label: "Projects" }} />
      <ProjectEditor
        project={null}
        aiEnabled={geminiConfigured()}
        initialRepo={ref ? `https://github.com/${ref.owner}/${ref.repo}` : ""}
      />
    </>
  );
}
