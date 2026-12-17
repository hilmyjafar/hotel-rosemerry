import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { ROLE_HOME } from "@/lib/roles";
import { HOTEL_NAME } from "@/lib/config";
import LoginForm from "./LoginForm";

export default async function LoginPage() {
  const user = await getCurrentUser();
  if (user) redirect(ROLE_HOME[user.role]);

  return (
    <main className="flex min-h-screen items-center justify-center p-6">
      <div className="w-full max-w-sm rounded-xl bg-white p-8 shadow-sm ring-1 ring-black/5">
        <div className="mb-6 text-center">
          <p className="text-xs uppercase tracking-[0.2em] text-[var(--gold)]">
            Sistem Manajemen Hotel
          </p>
          <h1 className="mt-2 font-[family-name:var(--font-display)] text-3xl text-[var(--forest)]">
            {HOTEL_NAME}
          </h1>
          <div className="mx-auto mt-3 h-px w-12 bg-[var(--gold)]" />
        </div>
        <LoginForm />
      </div>
    </main>
  );
}
