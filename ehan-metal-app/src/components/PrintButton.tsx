"use client";

export function PrintButton() {
  return (
    <button onClick={() => window.print()} className="h-11 bg-accent px-6 font-medium text-ink print:hidden">
      প্রিন্ট করুন
    </button>
  );
}
