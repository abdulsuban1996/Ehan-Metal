import type { Metadata } from "next";
import { Hind_Siliguri, Cormorant_Garamond } from "next/font/google";
import "./globals.css";

const hind = Hind_Siliguri({
  subsets: ["bengali", "latin"],
  weight: ["400", "500", "600"],
  variable: "--font-hind",
  display: "swap",
});

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["300", "400", "500"],
  variable: "--font-cormorant",
  display: "swap",
});

export const metadata: Metadata = {
  title: "এহান মেটাল | স্যানিটারি ওয়্যার শোরুম",
  description: "কমোড, বেসিন, ট্যাপ, শাওয়ার ও বাথটাব — খাঁটি পণ্য, ওয়ারেন্টি ও দ্রুত ডেলিভারি।",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="bn" className={`${hind.variable} ${cormorant.variable}`}>
      <body>{children}</body>
    </html>
  );
}
