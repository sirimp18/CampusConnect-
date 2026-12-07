import type { Metadata } from "next";
import type { ReactNode } from "react";
import { ToastProvider } from "@/components/ui";
import "./globals.css";

export const metadata: Metadata = {
  title: "CampusConnect | Discover opportunities. Build your career.",
  description:
    "A student-focused internship discovery and application platform for the Department of Computer Science and Engineering, RNSIT Bangalore. Supporting SDG 8.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-navy text-ink antialiased">
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
