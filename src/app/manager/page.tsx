import { requireRole } from "@/lib/auth";
import Link from "next/link";
import { getManagerOverview } from "@/lib/manager-reports";
import { formatRupiah } from "@/lib/format";
import { formatDateId, formatDateLong } from "@/lib/date";

function Stat({label,value,note}:{label:string;value:string|number;note:string}) { return <div className="p-5"><p className="text-sm text-black/60">{label}</p><p className="mt-1 font-[family-name:var(--font-display)] text-3xl text-[var(--forest)]">{value}</p><p className="mt-1 text-xs text-black/50">{note}</p></div>; }
function Panel({title,href,children}:{title:string;href:string;children:React.ReactNode}) { return <section className="rounded-xl bg-white p-5 ring-1 ring-black/5"><div className="mb-4 flex items-center justify-between"><h2 className="font-medium">{title}</h2><Link href={href} className="text-sm text-[var(--forest)] underline">Lihat laporan</Link></div>{children}</section>; }
export default async function ManagerPage() {
  await requireRole("manager");
 const d=await getManagerOverview(); const r=d.reservations;
 const max=Math.max(1,...d.trend.map(x=>Number(x.total)));
 return <div className="space-y-6">
  <div><h1 className="font-[family-name:var(--font-display)] text-3xl text-[var(--forest)]">Dashboard</h1><p className="mt-1 text-sm text-black/55">{formatDateLong(d.today)} · Ringkasan bulan {d.month}</p></div>
  <section className="grid grid-cols-2 divide-x divide-y divide-black/10 overflow-hidden rounded-xl bg-white ring-1 ring-black/5 md:grid-cols-4 md:divide-y-0">
   <Stat label="Pendapatan bulan ini" value={formatRupiah(d.revenue)} note="Berdasarkan pembayaran masuk"/><Stat label="Reservasi bulan ini" value={Number(r.total??0)} note={`${Number(r.booked??0)} menunggu check-in`}/><Stat label="Tamu bulan ini" value={d.guests} note="Tamu dengan reservasi dibuat bulan ini"/><Stat label="Kamar terisi" value={`${d.rooms.occupied} / ${d.rooms.total}`} note={`${d.rooms.available} tersedia · ${d.rooms.maintenance} perawatan`}/>
  </section>
  <div className="grid gap-5 xl:grid-cols-2">
   <Panel title="Pendapatan 7 hari terakhir" href="/manager/pendapatan">
    {d.trend.length===0?<p className="text-sm text-black/50">Belum ada transaksi dalam periode ini.</p>:<div className="space-y-3">{d.trend.map((x:any)=><div key={String(x.day)}><div className="mb-1 flex justify-between gap-3 text-sm"><span>{formatDateId(String(x.day).slice(0,10))}</span><span className="font-medium">{formatRupiah(Number(x.total))}</span></div><div className="h-2 overflow-hidden rounded-full bg-black/5"><div className="h-full rounded-full bg-[var(--forest)]" style={{width:`${Math.max(2,Number(x.total)/max*100)}%`}}/></div></div>)}</div>}
   </Panel>
   <Panel title="Ringkasan reservasi" href="/manager/reservasi">
    <div className="grid grid-cols-2 gap-3">{[["Booked",r.booked??0],["Check-in",r.checked_in??0],["Selesai",r.checked_out??0],["Dibatalkan",r.cancelled??0]].map(([label,value])=><div key={String(label)} className="rounded-lg bg-[var(--ivory)] p-4"><p className="text-sm text-black/60">{label}</p><p className="mt-1 text-2xl text-[var(--forest)]">{String(value)}</p></div>)}</div>
   </Panel>
   <Panel title="Pembayaran terbaru" href="/manager/transaksi">
    {d.recent.length===0?<p className="text-sm text-black/50">Belum ada transaksi.</p>:<div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead className="text-black/55"><tr><th className="pb-2 font-medium">Tamu</th><th className="pb-2 font-medium">Metode</th><th className="pb-2 text-right font-medium">Jumlah</th></tr></thead><tbody>{d.recent.map((x:any)=><tr key={x.id} className="border-t border-black/5"><td className="py-2">{x.guest_name}<div className="text-xs text-black/45">{x.reservation_code}</div></td><td className="py-2 capitalize">{x.payment_method}</td><td className="py-2 text-right font-medium">{formatRupiah(Number(x.amount))}</td></tr>)}</tbody></table></div>}
   </Panel>
   <Panel title="Kondisi kamar hari ini" href="/manager/okupansi">
    <div className="space-y-4"><div><div className="mb-1 flex justify-between text-sm"><span>Terisi</span><strong>{d.rooms.occupied}</strong></div><div className="h-2 rounded-full bg-black/5"><div className="h-2 rounded-full bg-[var(--forest)]" style={{width:`${d.rooms.total?d.rooms.occupied/d.rooms.total*100:0}%`}}/></div></div><div><div className="mb-1 flex justify-between text-sm"><span>Tersedia</span><strong>{d.rooms.available}</strong></div><div className="h-2 rounded-full bg-black/5"><div className="h-2 rounded-full bg-[var(--gold)]" style={{width:`${d.rooms.total?d.rooms.available/d.rooms.total*100:0}%`}}/></div></div><div><div className="mb-1 flex justify-between text-sm"><span>Perawatan</span><strong>{d.rooms.maintenance}</strong></div><div className="h-2 rounded-full bg-black/5"><div className="h-2 rounded-full bg-stone-400" style={{width:`${d.rooms.total?d.rooms.maintenance/d.rooms.total*100:0}%`}}/></div></div></div>
   </Panel>
  </div>
 </div>;
}
