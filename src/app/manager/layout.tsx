import { requireRole } from "@/lib/auth";
import ManagerShell from "@/components/manager/ManagerShell";
export default async function ManagerLayout({ children }: { children: React.ReactNode }) {
  const user = await requireRole("manager");
  return <ManagerShell fullName={user.fullName}>{children}</ManagerShell>;
}
