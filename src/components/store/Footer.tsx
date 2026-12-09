import Link from "next/link";
import { Facebook, Instagram, Mail, MapPin, Phone, Twitter, Youtube } from "lucide-react";
import type { SiteContent } from "@/lib/content-schema";
import type { CategoryRef } from "@/types";
import NewsletterForm from "./NewsletterForm";

function TikTok({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M16.6 5.82A4.28 4.28 0 0 1 15.54 3h-3.09v12.4a2.59 2.59 0 0 1-2.59 2.5 2.6 2.6 0 0 1-2.6-2.6 2.6 2.6 0 0 1 3.37-2.48V9.66a5.68 5.68 0 0 0-.77-.05A5.69 5.69 0 0 0 4.17 15.3 5.69 5.69 0 0 0 9.86 21a5.69 5.69 0 0 0 5.68-5.69V9.01a7.35 7.35 0 0 0 4.3 1.38V7.3a4.3 4.3 0 0 1-3.24-1.48Z" />
    </svg>
  );
}

export default function Footer({ content, categories }: { content: SiteContent; categories: CategoryRef[] }) {
  const socials = [
    { href: content.social.facebook, label: "Facebook", icon: <Facebook size={18} /> },
    { href: content.social.instagram, label: "Instagram", icon: <Instagram size={18} /> },
    { href: content.social.twitter, label: "Twitter / X", icon: <Twitter size={18} /> },
    { href: content.social.youtube, label: "YouTube", icon: <Youtube size={18} /> },
    { href: content.social.tiktok, label: "TikTok", icon: <TikTok /> },
  ].filter((s) => s.href);

  return (
    <footer className="mt-24 bg-ink text-white/70">
      <div data-reveal="" className="container-site grid gap-12 py-16 sm:grid-cols-2 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-4">
          <Link href="/" className="font-display text-2xl font-semibold text-white">{content.storeName}</Link>
          <p className="max-w-sm text-sm leading-relaxed">{content.footer.about}</p>
          {socials.length > 0 && (
            <div className="flex gap-2">
              {socials.map((s) => (
                <a
                  key={s.label}
                  href={s.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={s.label}
                  className="rounded-full border border-white/15 p-2.5 transition duration-200 hover:-translate-y-0.5 hover:border-white/50 hover:text-white"
                >
                  {s.icon}
                </a>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-2">
          <h3 className="mb-4 text-sm font-semibold text-white">Shop</h3>
          <ul className="space-y-3 text-sm">
            <li><Link href="/shop" className="transition-colors hover:text-white">All products</Link></li>
            <li><Link href="/shop?sale=1" className="transition-colors hover:text-white">On sale</Link></li>
            {categories.map((c) => (
              <li key={c.id}><Link href={`/category/${c.slug}`} className="transition-colors hover:text-white">{c.name}</Link></li>
            ))}
          </ul>
        </div>

        <div className="lg:col-span-3">
          <h3 className="mb-4 text-sm font-semibold text-white">Contact</h3>
          <ul className="space-y-3 text-sm">
            {content.contact.email && (
              <li className="flex gap-2.5"><Mail size={16} className="mt-0.5 shrink-0" /><a href={`mailto:${content.contact.email}`} className="break-all transition-colors hover:text-white">{content.contact.email}</a></li>
            )}
            {content.contact.phone && (
              <li className="flex gap-2.5"><Phone size={16} className="mt-0.5 shrink-0" /><a href={`tel:${content.contact.phone.replace(/\s/g, "")}`} className="transition-colors hover:text-white">{content.contact.phone}</a></li>
            )}
            {content.contact.address && (
              <li className="flex gap-2.5"><MapPin size={16} className="mt-0.5 shrink-0" /><span>{content.contact.address}</span></li>
            )}
            <li><Link href="/cart" className="transition-colors hover:text-white">Your cart</Link></li>
          </ul>
        </div>

        <div className="sm:col-span-2 lg:col-span-3">
          <h3 className="mb-2 text-sm font-semibold text-white">Newsletter</h3>
          <p className="mb-4 text-sm">New arrivals and exclusive offers, straight to your inbox.</p>
          <NewsletterForm />
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="container-site flex flex-col gap-2 py-6 text-xs text-white/50 sm:flex-row sm:justify-between">
          <p>&copy; {new Date().getFullYear()} {content.storeName}. All rights reserved.</p>
          <p>Cash on delivery available nationwide.</p>
        </div>
      </div>
    </footer>
  );
}
