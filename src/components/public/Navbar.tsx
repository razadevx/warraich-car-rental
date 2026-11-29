"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { Phone, UserCircle, Menu, X, MessageCircle } from "lucide-react";
import { useState } from "react";

export function Navbar() {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navLinks = [
    { href: "/", label: "Home" },
    { href: "/cars", label: "Fleet" },
    { href: "/about", label: "About" },
    { href: "/contact", label: "Contact" },
  ];

  return (
    <header className="sticky top-0 z-50 w-full border-b border-stone-200/90 bg-white/95 backdrop-blur-md">
      {/* Slim dark top bar */}
      <div className="bg-[#121318] text-stone-300 text-[11px] py-1.5 px-4 sm:px-8 flex justify-between items-center">
        <div className="flex items-center gap-3 truncate">
          <span className="truncate text-stone-300">GT Rd, Small Industrial Area, Gujrat</span>
          <span className="hidden sm:inline text-stone-600">&bull;</span>
          <a
            href="tel:+923136225135"
            className="hidden sm:inline-flex items-center gap-1 text-gold-200 hover:text-white transition-colors font-medium"
          >
            <Phone className="w-3 h-3 text-gold-300" />
            <span>0313 6225135 (24/7)</span>
          </a>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <a
            href="https://wa.me/923136225135?text=Hello%20Warraich%20Motors,%20I%20want%20to%20inquire%20about%20car%20rental"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1 text-emerald-400 hover:text-emerald-300 transition-colors font-medium"
          >
            <MessageCircle className="w-3 h-3" />
            <span>WhatsApp</span>
          </a>
          <span className="text-stone-700">|</span>
          <a
            href={process.env.NEXT_PUBLIC_PORTAL_URL || "/admin"}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1 text-stone-300 hover:text-white transition-colors"
          >
            <UserCircle className="w-3 h-3 text-stone-400" />
            <span>Staff Portal</span>
          </a>
        </div>
      </div>

      {/* Main Navbar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex h-14 items-center justify-between">
        <Link href="/" className="flex items-center gap-2.5 group">
          <div className="relative w-8 h-8 shrink-0">
            <Image
              src="/Warraich-Motors-logo.png"
              alt="Warraich Motors Gujrat"
              fill
              className="object-contain"
              priority
            />
          </div>
          <div className="leading-none">
            <div className="text-sm sm:text-base tracking-tight">
              <span className="font-extrabold text-stone-950">WARRAICH</span>{" "}
              <span className="font-light text-brand-600">MOTORS</span>
            </div>
            <div className="text-[9px] font-medium tracking-[0.2em] text-stone-500 uppercase mt-0.5">
              Gujrat Car Rental
            </div>
          </div>
        </Link>

        {/* Desktop Links */}
        <nav className="hidden md:flex items-center space-x-8">
          {navLinks.map((link) => {
            const isActive = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`text-sm transition-colors hover:text-brand-600 ${
                  isActive
                    ? "text-brand-600 font-semibold border-b-2 border-brand-600 py-0.5"
                    : "text-stone-600 font-medium"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        {/* Desktop CTA */}
        <div className="hidden md:flex items-center gap-4">
          <a
            href="tel:+923136225135"
            className="hidden lg:inline-flex items-center gap-1.5 text-xs font-semibold text-stone-700 hover:text-brand-600 transition"
          >
            <Phone className="w-3.5 h-3.5 text-brand-600" />
            <span>0313 6225135</span>
          </a>
          <Link
            href="/cars"
            className="inline-flex items-center justify-center rounded-xl bg-gradient-to-r from-brand-600 to-brand-700 hover:from-brand-500 hover:to-brand-600 px-5 py-2 text-xs font-bold text-white shadow-md shadow-brand-600/25 hover:shadow-lg hover:shadow-brand-600/40 hover:-translate-y-0.5 active:translate-y-0 transition-all border border-brand-400/30 uppercase tracking-wider"
          >
            Book Now
          </Link>
        </div>

        {/* Mobile menu toggle */}
        <div className="md:hidden flex items-center gap-2">
          <a
            href="https://wa.me/923136225135"
            target="_blank"
            rel="noopener noreferrer"
            className="p-2 rounded-lg text-emerald-700 hover:bg-emerald-50"
            aria-label="WhatsApp"
          >
            <MessageCircle className="w-5 h-5" />
          </a>
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-2 rounded-lg text-stone-800 hover:bg-stone-100"
            aria-label="Toggle menu"
          >
            {mobileMenuOpen ? <X className="w-5 h-5 text-brand-600" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu Dropdown */}
      {mobileMenuOpen && (
        <div className="md:hidden border-b border-stone-200 bg-white px-5 pt-2 pb-5 space-y-1.5 shadow-lg">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              onClick={() => setMobileMenuOpen(false)}
              className="block px-3 py-2 rounded-lg text-sm font-medium text-stone-700 hover:bg-brand-50 hover:text-brand-600"
            >
              {link.label}
            </Link>
          ))}
          <div className="pt-3 border-t border-stone-100 flex flex-col gap-2">
            <a
              href="tel:+923136225135"
              className="w-full flex items-center justify-center gap-2 rounded-lg border border-stone-200 py-2.5 text-xs font-semibold text-stone-800"
            >
              <Phone className="w-3.5 h-3.5 text-brand-600" />
              <span>Call 0313 6225135</span>
            </a>
            <Link
              href="/cars"
              onClick={() => setMobileMenuOpen(false)}
              className="w-full text-center rounded-lg bg-brand-600 py-2.5 text-xs font-semibold text-white"
            >
              Book Now
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
