import type { Metadata } from "next";
import { Montserrat } from "next/font/google";
import "./globals.css";

const montserrat = Montserrat({
  subsets: ["latin"],
  variable: "--font-sans",
});

export const metadata: Metadata = {
  title: "Warraich Motors Hub Staff Portal | portal.warraichmotorsgujrat.com",
  description:
    "Official Warraich Motors Gujrat Management Software — Fleet ERP, Bookings, Reservation Calendar, Monthly Car Parking, Customer CRM, Mobil Oil Procedure, Payments & Ledger, and Proforma Invoicing.",
  icons: {
    icon: [
      { url: "/Warraich-Motors-logo.png", sizes: "any" },
      { url: "/Warraich-Motors-logo.png", type: "image/png" },
    ],
    shortcut: "/Warraich-Motors-logo.png",
    apple: "/Warraich-Motors-logo.png",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={montserrat.variable}>
      <body className="font-sans antialiased bg-slate-50 text-slate-900 min-h-screen">
        {children}
      </body>
    </html>
  );
}
