import type { Metadata } from "next";
import { Navbar } from "@/components/Navbar";
import "./globals.css";

export const metadata: Metadata = {
  title: "CartTalk — Homestead Agentic Commerce & Confirmation Gate",
  description:
    "Conversational shopping assistant for Homestead with code-enforced checkout confirmation gates, Razorpay payment links, live audit logs, and adversarial injection evals.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-linen text-espresso antialiased">
        <Navbar />
        <main className="mx-auto max-w-[1440px] px-4 py-5 sm:px-6">{children}</main>
      </body>
    </html>
  );
}
