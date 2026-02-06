
import "./globals.css";
import { Inter } from "next/font/google";
import ClientLayout from "./components/ClientLayout";

const inter = Inter({ subsets: ["latin"] });

export const metadata = {
  title: "SolarFlow AI",
  description: "AI Sales Trainer for Solar Professionals",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning={true}>
      <body className={`${inter.className} bg-slate-50 text-slate-900`}>
        <ClientLayout>{children}</ClientLayout>
      </body>
    </html>
  );
}
