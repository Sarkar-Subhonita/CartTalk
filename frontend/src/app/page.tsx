import { ChatWorkspace } from "@/components/ChatWorkspace";

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ ask?: string }>;
}) {
  const params = await searchParams;
  return <ChatWorkspace initialAsk={params.ask} />;
}
