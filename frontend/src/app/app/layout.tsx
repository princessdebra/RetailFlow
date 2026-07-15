import { Sidebar } from "@/components/app/sidebar";
import { Topbar } from "@/components/app/topbar";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthGuard } from "@/components/app/auth-guard";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthGuard>
      <TooltipProvider>
        <div className="flex min-h-dvh bg-bg">
          <Sidebar />
          <div className="flex min-w-0 flex-1 flex-col">
            <Topbar />
            <main className="flex-1 p-5 lg:p-6">{children}</main>
          </div>
        </div>
      </TooltipProvider>
    </AuthGuard>
  );
}
