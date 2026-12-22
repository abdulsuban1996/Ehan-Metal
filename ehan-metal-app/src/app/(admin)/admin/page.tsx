const cards = ["আজকের অর্ডার", "নতুন অর্ডার", "এই মাসের বিক্রি", "কম স্টক"];

export default function Dashboard() {
  return (
    <>
      <h1 className="text-2xl font-semibold">ড্যাশবোর্ড</h1>
      <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {cards.map((c) => (
          <div key={c} className="rounded-lg border border-stone bg-surface p-4">
            <p className="text-3xl font-semibold">০</p>
            <p className="text-sm text-muted">{c}</p>
          </div>
        ))}
      </div>
      <p className="mt-8 text-muted">রিয়েল ডাটা অর্ডারিং ও অপারেশন ধাপে যুক্ত হবে।</p>
    </>
  );
}
