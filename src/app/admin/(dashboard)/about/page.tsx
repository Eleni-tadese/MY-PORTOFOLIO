import SettingsEditor from "@/components/admin/editors/SettingsEditor";
import { getAdminContent } from "../../data";
import PageHeader from "../PageHeader";

// "Suggest with AI" scans GitHub and waits on Gemini.
export const maxDuration = 60;

export default async function Page() {
  const { content, problem } = await getAdminContent();
  return (
    <>
      <PageHeader
        title="About"
        description="Focus areas, services and the problem-solving blurb."
        problem={problem}
      />
      <SettingsEditor
        section="about"
        initial={{ profile: content.profile, socials: content.socials }}
        education={content.education}
        certificates={content.certificates}
      />
    </>
  );
}
