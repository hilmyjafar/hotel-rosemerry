"use client";

import { useRouter } from "next/navigation";

export default function LogoutButton() {
  const router = useRouter();

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.replace("/login");
    router.refresh();
  }

  return (
    <button
      onClick={handleLogout}
      className="rounded-md border border-[var(--forest)] px-4 py-2 text-sm text-[var(--forest)] transition hover:bg-[var(--forest)] hover:text-white"
    >
      Keluar
    </button>
  );
}
