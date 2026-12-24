import type { Metadata } from "next";
import { LiffProvider } from "@/app/components/liff-provider";
import "./globals.css";

export const metadata: Metadata = {
  title: "บุญปลูก | Boon Plook",
  description: "ผู้ช่วยเกษตรอัจฉริยะบน LINE",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="th" className="h-full antialiased">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      </head>
      <body className="min-h-full flex flex-col">
        <LiffProvider>{children}</LiffProvider>
      </body>
    </html>
  );
}
