import "./globals.css";
import Link from "next/link";
import { ClerkProvider } from "@clerk/nextjs";

export const metadata = {
  title: "Voxa AI — Global AI Voice Sales Agent",
  description: "Capture leads from Instagram, Facebook, WhatsApp, and your website, then let an AI voice assistant call, qualify, and book meetings automatically.",
};

const NAV_LINKS = [
  { href: "/features", label: "Features" },
  { href: "/pricing", label: "Pricing" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
];

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <ClerkProvider>
      <html lang="en">
        <body>
          <header className="border-b border-gray-100 sticky top-0 bg-white/80 backdrop-blur z-50">
            <div className="max-w-6xl mx-auto flex items-center justify-between px-6 py-4">
              <Link href="/" className="font-semibold text-lg tracking-tight">Voxa AI</Link>
              <nav className="hidden md:flex items-center gap-8 text-sm text-gray-600">
                {NAV_LINKS.map((l) => (
                  <Link key={l.href} href={l.href} className="hover:text-gray-900">{l.label}</Link>
                ))}
              </nav>
              <div className="flex items-center gap-3">
                <Link href="/login" className="text-sm text-gray-600 hover:text-gray-900">Log in</Link>
                <Link href="/book-demo" className="text-sm bg-brand-600 text-white px-4 py-2 rounded-lg hover:bg-brand-700">
                  Book a demo
                </Link>
              </div>
            </div>
          </header>

          <main>{children}</main>

          <footer className="border-t border-gray-100 mt-24">
            <div className="max-w-6xl mx-auto px-6 py-10 text-sm text-gray-500 flex justify-between">
              <span>© {new Date().getFullYear()} Voxa AI. All rights reserved.</span>
              <div className="flex gap-6">
                <Link href="/about">About</Link>
                <Link href="/contact">Contact</Link>
              </div>
            </div>
          </footer>
        </body>
      </html>
    </ClerkProvider>
  );
}
