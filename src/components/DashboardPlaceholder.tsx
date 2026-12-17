import LogoutButton from "./LogoutButton";

export default function DashboardPlaceholder({
  title,
  name,
}: {
  title: string;
  name: string;
}) {
  return (
    <main className="mx-auto max-w-3xl p-10">
      <h1 className="font-[family-name:var(--font-display)] text-3xl text-[var(--forest)]">
        {title}
      </h1>
      <p className="mt-2 text-sm opacity-80">Masuk sebagai {name}.</p>
      <div className="mt-6">
        <LogoutButton />
      </div>
    </main>
  );
}
