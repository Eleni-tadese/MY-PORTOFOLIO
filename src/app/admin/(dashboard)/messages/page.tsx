import MessagesList from "@/components/admin/MessagesList";
import { listMessages } from "../../message-actions";
import PageHeader from "../PageHeader";

export default async function Page() {
  const { messages, problem } = await listMessages();
  return (
    <>
      <PageHeader
        title="Messages"
        description="What visitors sent through the contact form, newest first. Reply opens Gmail in a new tab."
        problem={problem}
      />
      <MessagesList initial={messages} />
    </>
  );
}
