export function KpiCard({
  label,
  value,
  sublabel,
}: {
  label: string;
  value: string | number;
  sublabel: string;
}) {
  return (
    <div className="rounded-xl border border-[#e5e2dc] bg-white p-5">
      <p className="text-xs font-medium uppercase tracking-wider text-[#525866]">{label}</p>
      <p className="mt-2 text-2xl font-semibold tracking-tight text-[#141619]">{value}</p>
      <p className="mt-1 text-xs text-[#525866]">{sublabel}</p>
    </div>
  );
}
