import { requireStaff } from "@/lib/admin";

export const dynamic = "force-dynamic";

// Sections that are planned in later milestones (products CRUD, customers & dues, suppliers, reports, settings).
export default async function ComingSoon() {
  await requireStaff();
  return (
    <div className="py-16">
      <h1 className="text-2xl font-semibold">শীঘ্রই আসছে</h1>
      <p className="mt-2 max-w-md text-muted">এই অংশটি পরবর্তী ধাপে যুক্ত হবে। এখন অর্ডার, নতুন বিক্রি, স্টক ও ড্যাশবোর্ড ব্যবহার করা যাবে।</p>
    </div>
  );
}
