import { Footer } from "@/components/layout/footer";
import { NavServer } from "@/components/layout/NavServer";
import { AssistantWidget } from "@/components/assistant/AssistantWidget";

export default function WebsiteLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col">
      <NavServer />
      <main className="flex-1">{children}</main>
      <Footer />
      <AssistantWidget />
    </div>
  );
}
