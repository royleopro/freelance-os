import { AppShell } from "@/components/layout/app-shell";
import { BackupReminder } from "@/components/backup-reminder";
import { PrivacyProvider } from "@/lib/privacy-context";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <PrivacyProvider>
      <AppShell>{children}</AppShell>
      <BackupReminder />
    </PrivacyProvider>
  );
}
