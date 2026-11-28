import React, { useState } from 'react';
import { ChevronDown, Mail, MapPin, Phone } from 'lucide-react';
import { useApp } from '../context/AppContext';

export function AboutPage() {
  const { navigate } = useApp();
  return (
    <div className="mx-auto max-w-[1360px] px-4 py-10 sm:px-6 lg:px-10 space-y-10">
      <div className="grid items-center gap-8 rounded-2xl border border-[#174D35]/10 bg-white p-7 sm:p-10 shadow-card lg:grid-cols-12">
        <div className="lg:col-span-6 space-y-4">
          <p className="text-xs font-semibold text-[#366A24]">About FreshBasket Bangladesh</p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#1C2922] text-balance">
            Farm-to-Door Cold Chain Built for Urban Bangladesh
          </h1>
          <p className="text-sm sm:text-base leading-relaxed text-[#404943]">
            FreshBasket partners directly with vegetable collectives in Bogura and Munshiganj, orchard growers in Chapainawabganj, dairy cooperatives in Sirajganj, and river fisheries in Chandpur—bypassing middlemen so produce reaches Dhaka, Chattogram, and Jashore kitchens the same day.
          </p>
          <button
            type="button"
            onClick={() => navigate('/shop')}
            className="min-h-[44px] rounded-lg bg-[#174D35] px-6 text-sm font-semibold text-white hover:bg-[#003521]"
          >
            Shop Today’s Harvest
          </button>
        </div>
        <div className="overflow-hidden rounded-xl lg:col-span-6">
          <img
            src="/src/assets/images/hero_fresh_produce_1795852571784.jpg"
            alt="FreshBasket sourced produce basket"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover"
          />
        </div>
      </div>

      <div className="grid gap-5 md:grid-cols-3">
        {[
          {
            title: 'Zone-Verified Dark Stores',
            body: 'Inventory is tracked per neighborhood warehouse in Gulshan/Tejgaon, Dhanmondi, and Chattogram so you never order an out-of-stock item.',
          },
          {
            title: 'Honest Variable-Weight Pricing',
            body: 'River fish and fresh meat are weighed to the exact gram at packing and adjusted on your final bill or refunded automatically.',
          },
          {
            title: '7-Day / 24-Hour Guarantees',
            body: 'Unopened packaged groceries qualify for 7-day returns; perishables carry a no-questions 24-hour freshness replacement promise.',
          },
        ].map((card) => (
          <div key={card.title} className="rounded-xl border border-[#174D35]/10 bg-white p-6 shadow-card">
            <h2 className="font-display text-lg font-bold text-[#1C2922]">{card.title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-[#404943]">{card.body}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

const FAQS = [
  {
    q: 'How do delivery slots and fees work?',
    a: 'We deliver from 7:30 AM to 11:00 PM in scheduled 2-hour Standard windows or 60-minute Express slots. In Dhaka, Standard delivery is ৳59 under ৳400, ৳49 from ৳400–৳1,499, and free at ৳1,500+. Chattogram & Jashore enjoy lower regional fees.',
  },
  {
    q: 'Why does fish or meat say "Approx. weight"?',
    a: 'Whole Padma Hilsa, Rui steaks, and fresh beef cuts vary naturally by a few grams. You pay an estimated total at checkout, and our warehouse packer records the exact scale weight before dispatch.',
  },
  {
    q: 'Can I pay with Cash on Delivery?',
    a: 'Yes! Cash on Delivery is our default payment method across all zones. For first-time accounts, COD is available up to ৳5,000 after mobile OTP verification, alongside bKash, Nagad, and Visa/Mastercard.',
  },
  {
    q: 'What is your return policy?',
    a: 'Perishables (vegetables, fruits, fish, meat, dairy) can be reported within 24 hours for instant replacement or refund. Unopened packaged staples can be returned within 7 days.',
  },
];

export function ContactPage() {
  const { pushToast } = useApp();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [message, setMessage] = useState('');
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    pushToast('Message received! Our Dhaka support desk will call or email within 2 hours.', 'success');
    setName('');
    setPhone('');
    setMessage('');
  };

  return (
    <div className="mx-auto max-w-[1360px] px-4 py-10 sm:px-6 lg:px-10 space-y-10">
      <div className="grid gap-8 lg:grid-cols-12">
        <div className="rounded-2xl border border-[#174D35]/10 bg-white p-6 sm:p-8 shadow-card lg:col-span-6">
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#1C2922]">
            Contact FreshBasket Support
          </h1>
          <p className="mt-2 text-sm text-[#78837B]">
            Questions about an active order, corporate pantry supply, or farm partnerships?
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#1C2922] mb-1.5">Your Name</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="h-11 w-full rounded-lg border border-[#C0C9C1] px-3.5 text-sm focus:border-[#174D35] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#1C2922] mb-1.5">Phone or Email</label>
              <input
                type="text"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="01711000111 or email@example.com"
                className="h-11 w-full rounded-lg border border-[#C0C9C1] px-3.5 text-sm focus:border-[#174D35] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#1C2922] mb-1.5">Message</label>
              <textarea
                rows={4}
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="w-full rounded-lg border border-[#C0C9C1] p-3.5 text-sm focus:border-[#174D35] focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="min-h-[46px] rounded-lg bg-[#174D35] px-6 text-sm font-semibold text-white hover:bg-[#003521]"
            >
              Send Message
            </button>
          </form>

          <div className="mt-7 grid gap-3 border-t border-[#174D35]/10 pt-5 text-xs text-[#404943] sm:grid-cols-3">
            <div className="flex items-center gap-2">
              <Phone className="h-4 w-4 text-[#174D35]" />
              <span>+880 9612-334455</span>
            </div>
            <div className="flex items-center gap-2">
              <Mail className="h-4 w-4 text-[#174D35]" />
              <span>care@freshbasket.com.bd</span>
            </div>
            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-[#174D35]" />
              <span>Tejgaon I/A, Dhaka 1208</span>
            </div>
          </div>
        </div>

        {/* FAQ Accordion */}
        <div className="rounded-2xl border border-[#174D35]/10 bg-white p-6 sm:p-8 shadow-card lg:col-span-6">
          <h2 className="font-display text-2xl font-bold text-[#1C2922]">Frequently Asked Questions</h2>
          <div className="mt-5 divide-y divide-[#174D35]/10">
            {FAQS.map((faq, idx) => {
              const open = openFaq === idx;
              return (
                <div key={faq.q} className="py-3.5">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(open ? null : idx)}
                    aria-expanded={open}
                    className="flex w-full items-center justify-between gap-4 text-left text-sm font-semibold text-[#1C2922]"
                  >
                    <span>{faq.q}</span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-[#174D35] transition-transform ${
                        open ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {open && <p className="mt-2 text-sm leading-relaxed text-[#404943]">{faq.a}</p>}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
