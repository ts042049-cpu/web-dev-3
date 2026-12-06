import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "FREQ. Audio — Sound in Motion",
  description: "Explore the Wave One in 3D and shop the FREQ. wireless audio collection.",
  icons: { icon: "/favicon.svg" },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
