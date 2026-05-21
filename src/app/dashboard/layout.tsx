import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { Navigation } from "@/components/navigation";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getServerSession(authOptions);

  if (!session) {
    redirect("/login");
  }

  const user = {
    name: session.user?.name,
    email: session.user?.email,
    role: (session.user as any).role,
    tenantName: (session.user as any).tenantName,
  };

  return (
    <div>
      <Navigation user={user} />
      <main>{children}</main>
    </div>
  );
}
