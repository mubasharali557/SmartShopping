"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Menu, Search, ShoppingBag, X } from "lucide-react";
import { selectItemCount, useCartStore } from "@/store/cartStore";
import type { CategoryRef } from "@/types";

interface NavbarProps {
  storeName: string;
  categories: CategoryRef[];
}

export default function Navbar({ storeName, categories }: NavbarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mounted, setMounted] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const searchRef = useRef<HTMLInputElement>(null);
  const count = useCartStore(selectItemCount);

  const links = [{ name: "Shop All", href: "/shop" }, ...categories.map((c) => ({ name: c.name, href: `/category/${c.slug}` }))];

  useEffect(() => {
    setMounted(true);
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setMenuOpen(false);
    setSearchOpen(false);
  }, [pathname]);

  useEffect(() => {
    document.body.style.overflow = menuOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [menuOpen]);

  useEffect(() => {
    if (searchOpen) searchRef.current?.focus();
  }, [searchOpen]);

  const submitSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    router.push(q ? `/shop?q=${encodeURIComponent(q)}` : "/shop");
    setSearchOpen(false);
  };

  const isActive = (href: string) => (href === "/shop" ? pathname === "/shop" : pathname.startsWith(href));
  const [first, ...rest] = storeName.split(/(?=[A-Z])/);

  return (
    <header
      className={`sticky top-0 z-40 border-b transition-colors duration-300 ${
        scrolled ? "border-ink/10 bg-canvas/90 backdrop-blur-md" : "border-transparent bg-canvas"
      }`}
    >
      <div className="container-site flex h-16 items-center gap-4 lg:h-20">
        <button className="-ml-2 rounded-full p-2 transition-colors hover:bg-sand lg:hidden" onClick={() => setMenuOpen(true)} aria-label="Open menu">
          <Menu size={22} />
        </button>

        <Link href="/" className="flex shrink-0 items-center gap-2.5" aria-label={`${storeName} home`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.jpg" alt="" width={36} height={36} className="h-9 w-9 rounded-full object-cover ring-1 ring-ink/10" />
          <span className="font-display text-xl font-semibold tracking-tight sm:text-2xl">
            {first}
            <span className="font-normal italic">{rest.join("")}</span>
          </span>
        </Link>

        <nav className="mx-auto hidden items-center gap-7 lg:flex" aria-label="Main">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={`relative py-1 text-sm transition-colors after:absolute after:inset-x-0 after:-bottom-0.5 after:h-px after:origin-left after:bg-ink after:transition-transform ${
                isActive(link.href) ? "text-ink after:scale-x-100" : "text-ink-muted after:scale-x-0 hover:text-ink hover:after:scale-x-100"
              }`}
            >
              {link.name}
            </Link>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-1 lg:ml-0">
          <button className="rounded-full p-2.5 transition-colors hover:bg-sand active:scale-95" onClick={() => setSearchOpen((v) => !v)} aria-label="Search">
            <Search size={20} />
          </button>
          <Link href="/cart" className="relative rounded-full p-2.5 transition-colors hover:bg-sand active:scale-95" aria-label={`Cart, ${mounted ? count : 0} items`}>
            <ShoppingBag size={20} />
            {mounted && count > 0 && (
              <span key={count} className="absolute right-0.5 top-0.5 flex h-[18px] min-w-[18px] animate-pop items-center justify-center rounded-full bg-clay px-1 text-[10px] font-bold text-white">
                {count > 99 ? "99+" : count}
              </span>
            )}
          </Link>
        </div>
      </div>

      {searchOpen && (
        <div className="animate-fade-in border-t border-ink/10 bg-canvas">
          <form onSubmit={submitSearch} className="container-site flex items-center gap-3 py-3" role="search">
            <Search size={18} className="text-ink-muted" />
            <input
              ref={searchRef}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search products..."
              className="w-full bg-transparent py-2 text-base outline-none placeholder:text-ink-muted/70"
              aria-label="Search products"
            />
            <button type="submit" className="btn-primary px-5 py-2">Search</button>
          </form>
        </div>
      )}

      {menuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true">
          <div className="absolute inset-0 animate-fade-in bg-ink/40" onClick={() => setMenuOpen(false)} />
          <div className="absolute inset-y-0 left-0 flex w-[85%] max-w-sm animate-slide-in flex-col bg-canvas shadow-2xl">
            <div className="flex h-16 items-center justify-between border-b border-ink/10 px-5">
              <span className="font-display text-xl font-semibold">{storeName}</span>
              <button className="-mr-2 p-2" onClick={() => setMenuOpen(false)} aria-label="Close menu">
                <X size={22} />
              </button>
            </div>
            <nav className="flex flex-col overflow-y-auto p-5" aria-label="Mobile">
              <Link href="/" className="animate-fade-up border-b border-ink/5 py-3.5 text-lg transition-colors hover:text-clay">Home</Link>
              {links.map((link, i) => (
                <Link
                  key={link.href}
                  href={link.href}
                  style={{ animationDelay: `${(i + 1) * 40}ms` }}
                  className={`animate-fade-up border-b border-ink/5 py-3.5 text-lg transition-colors hover:text-clay ${isActive(link.href) ? "font-semibold" : ""}`}
                >
                  {link.name}
                </Link>
              ))}
              <Link href="/cart" className="py-3.5 text-lg">Cart {mounted && count > 0 ? `(${count})` : ""}</Link>
            </nav>
          </div>
        </div>
      )}
    </header>
  );
}
