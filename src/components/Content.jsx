import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getFeaturedShops } from "../api";
import { HOW_IT_WORKS_IMAGES, SERVICE_IMAGES } from "../config/images";
import ShopCard from "./ShopCard";
import CardImage from "./CardImage";
import { Pill, SectionHead, btn, card, textLink, wrap } from "./ui";

// ===========================
// HOW IT WORKS
// ===========================
const STEPS = [
  { image: HOW_IT_WORKS_IMAGES.find, title: "Find a Local Laundry", text: "Explore top-rated laundries in your area, view their services, and compare customer reviews." },
  { image: HOW_IT_WORKS_IMAGES.book, title: "Book your pickup", text: "Choose your service, select a time that works for you, and a vendor near you handles the rest." },
  { image: HOW_IT_WORKS_IMAGES.wash, title: "Cleaned with care", text: "Your items are sorted by fabric, professionally cleaned, pressed and folded by trusted vendors." },
  { image: HOW_IT_WORKS_IMAGES.back, title: "Back at your door", text: "Delivered fresh and on time. Watch your order’s progress every step of the way until it’s back in your hands." },
];

function HowItWorks() {
  return (
    <section id="how" className="py-16 sm:py-20 scroll-mt-16">
      <div className={wrap}>
        <SectionHead title="How DryMe works" text="Four simple steps from dirty laundry to clean clothes." />

        <ol className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map(({ image, title, text }, i) => (
            <li key={title} className={`${card} overflow-hidden flex flex-col`}>
              <div className="relative">
                <CardImage src={image} />
                <span className="absolute top-3 left-3 w-8 h-8 rounded-full bg-blue-600 text-white text-sm font-extrabold flex items-center justify-center shadow-md">
                  {i + 1}
                </span>
              </div>
              <div className="p-5">
                <h3 className="text-lg font-extrabold text-slate-900 mb-2">{title}</h3>
                <p className="text-[15px] text-slate-600 leading-relaxed">{text}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

// ===========================
// WHAT LAUNDRIES OFFER (no made-up prices: every shop sets its own)
// ===========================
const SERVICES = [
  { image: SERVICE_IMAGES.washFold, title: "Wash & fold", text: "Everyday clothes, bedding and towels, washed, dried and folded.", priced: "By the kilo" },
  { image: SERVICE_IMAGES.dryCleaning, title: "Dry cleaning", text: "Suits, dresses and coats that shouldn't go in a normal wash.", priced: "By the item" },
  { image: SERVICE_IMAGES.ironing, title: "Ironing", text: "Shirts and trousers pressed and ready to wear.", priced: "By the item" },
  { image: SERVICE_IMAGES.bulky, title: "Duvets & curtains", text: "Heavy, oversized items deep-cleaned and returned fresh.", priced: "By the item" },
];

function Services() {
  return (
    <section className="bg-blue-50 border-y border-blue-100 py-16 sm:py-20">
      <div className={wrap}>
        <SectionHead
          title="What laundries offer"
          text="Every laundry sets its own prices. You'll see exactly what it charges before you book."
        />

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {SERVICES.map(({ image, title, text, priced }) => (
            <div key={title} className={`${card} overflow-hidden flex flex-col`}>
              <CardImage src={image} />
              <div className="p-5 flex flex-col flex-1">
                <h3 className="text-lg font-extrabold text-slate-900 mb-2">{title}</h3>
                <p className="text-[15px] text-slate-600 leading-relaxed flex-1">{text}</p>
                <div className="mt-4"><Pill>{priced}</Pill></div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

// ===========================
// LAUNDRIES NEAR YOU (real data)
// ===========================
function FeaturedShops() {
  const [shops, setShops] = useState(null); // null = loading

  useEffect(() => {
    let cancelled = false;
    getFeaturedShops()
      .then((data) => {
        if (!cancelled) setShops((data.results ?? data).slice(0, 3));
      })
      .catch(() => {
        if (!cancelled) setShops([]);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <section className="py-16 sm:py-20">
      <div className={wrap}>
        <SectionHead
          title="Laundries near you"
          action={<Link to="/shops" className={`${textLink} self-start sm:self-auto`}>See all shops →</Link>}
        />

        {shops === null ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-[360px] bg-blue-50 rounded-2xl animate-pulse" />
            ))}
          </div>
        ) : shops.length === 0 ? (
          <div className={`${card} max-w-lg p-7`}>
            <p className="text-xl font-extrabold text-slate-900">No laundries listed yet.</p>
            <p className="text-slate-600 mt-2">
              Run a laundry? Be the first on DryMe. It takes a few minutes to list your shop.
            </p>
            <Link to="/register" className={`${btn.primary} mt-5`}>List your shop</Link>
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {shops.map((shop) => (
              <ShopCard key={shop.id} shop={shop} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

// ===========================
// FOR LAUNDRIES: the other side of the marketplace
// ===========================
function ForLaundries() {
  const lines = [
    ["Order #00012", "+ KES 360", true],
    ["Order #00013", "+ KES 540", true],
    ["Withdrawal", "− KES 500", false],
  ];

  return (
    <section className="bg-blue-700 text-white py-16 sm:py-20">
      <div className={`${wrap} grid lg:grid-cols-[1.1fr_0.9fr] gap-12 lg:gap-16 items-center`}>
        <div>
          <h2 className="text-[28px] sm:text-4xl font-extrabold tracking-tight leading-tight">
            Run a laundry? Get more orders.
          </h2>
          <p className="mt-4 text-lg text-blue-100 max-w-[44ch] leading-relaxed">
            List your shop, set your own prices and receive bookings from people nearby.
          </p>
          <ul className="mt-7 mb-8 space-y-3 font-semibold">
            {[
              "Accept, wash and complete orders from one dashboard",
              "Customers pay through M-Pesa before you start",
              "Withdraw your earnings to M-Pesa or your bank",
            ].map((t) => (
              <li key={t} className="flex items-start gap-3">
                <span className="mt-0.5 w-[22px] h-[22px] rounded-full bg-white/15 flex items-center justify-center text-xs shrink-0">✓</span>
                {t}
              </li>
            ))}
          </ul>
          <Link to="/register" className={btn.light}>List your shop</Link>
        </div>

        <div className="w-full max-w-[400px] lg:ml-auto bg-white text-slate-800 rounded-3xl p-6 sm:p-7 shadow-[0_30px_60px_-30px_rgb(0_0_0/0.55)]" aria-hidden="true">
          <p className="text-[13px] font-semibold text-slate-500">Wallet · sample</p>
          <p className="text-[34px] font-extrabold text-slate-900 mt-1 mb-4">KES 400</p>
          {lines.map(([name, amount, plus]) => (
            <div key={name} className="flex items-center justify-between py-3 border-t border-blue-100 text-[15px]">
              <span>{name}</span>
              <span className={`font-bold ${plus ? "text-emerald-600" : "text-slate-800"}`}>{amount}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Content() {
  return (
    <>
      <HowItWorks />
      <Services />
      <FeaturedShops />
      <ForLaundries />
    </>
  );
}

export default Content;