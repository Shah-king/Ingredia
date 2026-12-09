import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Ingredia | Know what goes into your life",
  description: "Explore ingredient labels, discover familiar names, and understand the products you use every day.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en" suppressHydrationWarning><body suppressHydrationWarning className="min-h-screen font-sans text-neutral-900 antialiased">{children}</body></html>;
}