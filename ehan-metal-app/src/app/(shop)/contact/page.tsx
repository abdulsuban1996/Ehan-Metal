export const metadata = { title: "যোগাযোগ | এহান মেটাল" };

export default function Contact() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-16">
      <h1 className="font-display text-5xl font-light">যোগাযোগ</h1>
      <dl className="mt-8 space-y-4">
        <div><dt className="text-sm text-muted">ঠিকানা</dt><dd>শোরুমের ঠিকানা এখানে যুক্ত হবে</dd></div>
        <div><dt className="text-sm text-muted">ফোন</dt><dd>০১XXX-XXXXXX</dd></div>
        <div><dt className="text-sm text-muted">খোলা থাকে</dt><dd>শনিবার – বৃহস্পতিবার, সকাল ১০টা – রাত ৮টা</dd></div>
      </dl>
    </div>
  );
}
