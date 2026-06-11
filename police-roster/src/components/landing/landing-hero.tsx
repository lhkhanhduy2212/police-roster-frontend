import Link from "next/link";

export function LandingHero() {
  return (
    <header className="space-y-6">
      <p className="text-sm uppercase tracking-[0.4em] text-white/60">
        Police Patrol
      </p>
      <h1 className="text-4xl font-semibold leading-tight sm:text-5xl">
        Trung tâm phân công Rostering
      </h1>
      <p className="max-w-2xl text-base text-white/70 sm:text-lg">
        Theo dõi kế hoạch tuần tra, trạng thái quân số, phương tiện và cảnh báo
        hậu cần trong một bảng điều hành duy nhất. Dữ liệu đồng bộ với Spring
        Boot API nội bộ qua kết nối bảo mật.
      </p>
      <div className="flex flex-wrap gap-3">
        <Link
          href="/dashboard/roster"
          className="rounded-2xl bg-white px-5 py-3 text-sm font-semibold text-slate-900 transition hover:bg-white/90"
        >
          Vào bảng điều hành
        </Link>
        <Link
          href="/login"
          className="rounded-2xl border border-white/30 px-5 py-3 text-sm font-semibold text-white transition hover:border-white/60"
        >
          Xem bản demo
        </Link>
      </div>
    </header>
  );
}


