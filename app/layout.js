import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"] });

export const metadata = {
  title: "Nakasagga Judith Graduation Invitation",
  description:
    "Generate a personal invitation to Nakasagga Judith's graduation celebration at Roots Restaurant, Nakasero",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className={inter.className}>{children}</body>
    </html>
  );
}
