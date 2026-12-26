import { GroceryAssistant } from "@/features/assistant/grocery-assistant"

export const metadata = { title: "AI Grocery Assistant" }

export default async function AssistantPage({
  searchParams,
}: {
  searchParams: Promise<{ starter?: string }>
}) {
  const { starter } = await searchParams
  return <GroceryAssistant starter={starter} />
}
