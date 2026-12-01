// ROOT PATH: src/components/public/HowItWorks.tsx
// TRUST-01 — "How booking with Chalfirr works" block for hotel pages.
// Server component, no client JS. Plain-language steps (English + a short
// Hindi line each) and the real contact details from footerContact, so a
// first-time visitor can see who they are dealing with before paying anything.
//
// Deliberately makes NO claim that cannot be proven from the app (no
// "verified hotel" badge, no guaranteed refund wording) — it only describes
// how a booking actually flows, and links to the real policy pages.
import Link from 'next/link';
import { MessageCircle, PhoneCall, ShieldCheck, FileText } from 'lucide-react';
import { footerContact } from '@/data/home';

const STEPS = [
  {
    title: 'Send an enquiry',
    hi: 'अपनी तारीख़ें बताएँ, लॉगिन की ज़रूरत नहीं',
    body: 'Share your dates and number of guests, by form or on WhatsApp.',
  },
  {
    title: 'We confirm with the hotel',
    hi: 'पहले होटल से कमरा पक्का होता है',
    body: 'Our team checks room availability and rate directly with the hotel before asking you for any payment.',
  },
  {
    title: 'Pay an advance, get your confirmation',
    hi: 'एडवांस देने पर बुकिंग पक्की',
    body: 'Once you pay the advance, we send your booking confirmation along with the hotel\u2019s contact details.',
  },
];

export default function HowItWorks({ whatsappHref }: { whatsappHref: string }) {
  return (
    <section aria-labelledby="how-heading" className="mt-10">
      <h2 id="how-heading" className="font-display text-[22px] leading-tight text-deep">
        How booking with Chalfirr works
      </h2>
      <p className="mt-1 text-[13px] text-ink/60">
        Chalfirr बुकिंग कैसे काम करती है
      </p>

      <ol className="mt-4 grid gap-3 sm:grid-cols-3">
        {STEPS.map((s, i) => (
          <li
            key={s.title}
            className="rounded-2xl border border-deep/15 bg-white p-4"
          >
            <span className="grid h-8 w-8 place-items-center rounded-full bg-orange font-heading text-[14px] font-semibold text-white">
              {i + 1}
            </span>
            <p className="mt-3 font-heading text-[15px] font-semibold text-deep">
              {s.title}
            </p>
            <p className="mt-0.5 text-[12.5px] font-medium text-orange">{s.hi}</p>
            <p className="mt-2 text-[13px] leading-relaxed text-ink/65">{s.body}</p>
          </li>
        ))}
      </ol>

      <div className="mt-4 rounded-2xl border border-deep/15 bg-white p-4">
        <p className="flex items-center gap-2 font-heading text-[14px] font-semibold text-deep">
          <ShieldCheck size={16} className="text-orange" aria-hidden />
          Questions before you book?
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            className="focus-ring inline-flex items-center gap-2 rounded-full bg-[#25D366] px-4 py-2 text-[13px] font-semibold text-white"
          >
            <MessageCircle size={15} aria-hidden /> WhatsApp us
          </a>
          <a
            href={`tel:${footerContact.supportPhone.replace(/\s+/g, '')}`}
            className="focus-ring inline-flex items-center gap-2 rounded-full border border-deep/20 px-4 py-2 text-[13px] font-semibold text-deep"
          >
            <PhoneCall size={15} aria-hidden /> {footerContact.supportPhone}
          </a>
          <Link
            href="/refund-policy"
            className="focus-ring inline-flex items-center gap-2 rounded-full border border-deep/20 px-4 py-2 text-[13px] font-semibold text-deep"
          >
            <FileText size={15} aria-hidden /> Cancellation &amp; refund policy
          </Link>
        </div>
        <p className="mt-3 text-[12px] leading-relaxed text-ink/55">
          Support: {footerContact.supportHours}. Office: {footerContact.address}.
        </p>
      </div>
    </section>
  );
}
