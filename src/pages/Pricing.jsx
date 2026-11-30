import { useState } from "react";
import { Link } from "react-router-dom";
import { Check, ChevronDown, Store, Users } from "lucide-react";
import { PageHeader, Pill, btn, card, wrap } from "../components/ui";
import { kes } from "../components/walletFormat";
import { PRICING } from "../config/pricing";

const { commissionPercent, weighInTolerancePercent, mpesaPayoutFee, bankPayoutFee } = PRICING;

// ===========================
// THE TWO PLANS
// ===========================
function Points({ items }) {
  return (
    <ul className="mt-6 space-y-3">
      {items.map((t) => (
        <li key={t} className="flex gap-3 leading-relaxed text-slate-700">
          <span className="mt-0.5 w-5 h-5 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <Check size={12} strokeWidth={3} />
          </span>
          {t}
        </li>
      ))}
    </ul>
  );
}

function Plan({ icon: Icon, who, big, unit, blurb, points, cta, to, primary = false }) {
  return (
    <div className={`${card} p-6 sm:p-8 flex flex-col ${primary ? "ring-2 ring-blue-600" : ""}`}>
      <div className="flex items-center justify-between gap-3">
        <span className="flex items-center gap-2.5 text-sm font-bold text-blue-700">
          <span className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center"><Icon size={20} /></span>
          {who}
        </span>
        {primary && <Pill className="bg-blue-600 text-white">For laundries</Pill>}
      </div>

      <p className="mt-6 flex items-baseline gap-2">
        <span className="text-[44px] sm:text-5xl font-extrabold tracking-tight text-slate-900">{big}</span>
        <span className="text-slate-500 font-semibold">{unit}</span>
      </p>
      <p className="mt-2 text-slate-600 leading-relaxed">{blurb}</p>

      <Points items={points} />

      <Link to={to} className={`${primary ? btn.primary : btn.ghost} mt-8 w-full`}>{cta}</Link>
    </div>
  );
}

// ===========================
// HOW A CUSTOMER'S PRICE IS SET
// ===========================
const STEPS = [
  { title: "You book with an estimate", text: "Pick a load size. You see the laundry's rate, and the estimate is only a guide. Nothing is charged." },
  { title: "The shop weighs it", text: "When the shop collects, it weighs your laundry and the final price is worked out at the rate you saw when you booked." },
  { title: "You pay the final price", text: `You pay with M-Pesa from My Orders. If the price is more than ${weighInTolerancePercent}% above your estimate, you approve it first, or cancel.` },
];

function CustomerSteps() {
  return (
    <section className="py-14 sm:py-16">
      <div className="max-w-xl">
        <h2 className="text-[26px] sm:text-3xl font-extrabold tracking-tight leading-tight text-slate-900">How your price is set</h2>
        <p className="mt-3 text-slate-600 text-lg">Every laundry sets its own rates, so prices differ from shop to shop. You always see them before you book.</p>
      </div>
      <ol className="mt-8 grid gap-5 md:grid-cols-3">
        {STEPS.map((s, i) => (
          <li key={s.title} className={`${card} p-6`}>
            <span className="w-9 h-9 rounded-full bg-blue-600 text-white font-extrabold flex items-center justify-center">{i + 1}</span>
            <h3 className="mt-4 text-lg font-extrabold text-slate-900">{s.title}</h3>
            <p className="mt-2 text-[15px] text-slate-600 leading-relaxed">{s.text}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

// ===========================
// WHAT A LAUNDRY KEEPS (works in cents, like the server)
// ===========================
const PRESETS = [500, 1000, 2500, 5000];

function split(amount) {
  const cents = Math.round(amount * 100);
  const commissionCents = Math.round((cents * commissionPercent) / 100);
  return { commission: commissionCents / 100, earnings: (cents - commissionCents) / 100 };
}

function Calculator() {
  const [text, setText] = useState("1000");
  const amount = text === "" ? 0 : Number(text);
  const { commission, earnings } = split(amount);

  return (
    <section className="bg-blue-50 border-y border-blue-100 py-14 sm:py-16">
      <div className={`${wrap} grid lg:grid-cols-[1fr_1fr] gap-10 lg:gap-16 items-center`}>
        <div>
          <h2 className="text-[26px] sm:text-3xl font-extrabold tracking-tight leading-tight text-slate-900">
            See what your laundry keeps
          </h2>
          <p className="mt-3 text-lg text-slate-600 max-w-[44ch] leading-relaxed">
            DryMe takes {commissionPercent}% of each order once it's paid and completed. The rest goes to your wallet.
            No sign-up fee and no monthly fee.
          </p>
        </div>

        <div className={`${card} p-6 sm:p-7`}>
          <label htmlFor="calc-amount" className="block text-sm font-semibold text-slate-700 mb-1.5">
            Order total (KES)
          </label>
          <input
            id="calc-amount"
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            autoComplete="off"
            value={text}
            onChange={(e) => setText(e.target.value.replace(/\D/g, "").slice(0, 7))}
            className="w-full bg-white border border-slate-300 rounded-lg px-4 min-h-[52px] text-xl font-bold text-slate-900 outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
          />

          <div className="flex flex-wrap gap-2 mt-3">
            {PRESETS.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setText(String(p))}
                aria-pressed={amount === p}
                className={`min-h-[40px] px-4 rounded-full border-2 text-sm font-bold transition ${
                  amount === p ? "border-blue-600 bg-blue-50 text-blue-700" : "border-slate-200 text-slate-600 hover:border-blue-300"
                }`}
              >
                {kes(p)}
              </button>
            ))}
          </div>

          <dl className="mt-6 divide-y divide-blue-100" aria-live="polite">
            <div className="flex justify-between gap-4 py-3">
              <dt className="text-slate-600">Customer pays</dt>
              <dd className="font-semibold text-slate-900">{kes(amount)}</dd>
            </div>
            <div className="flex justify-between gap-4 py-3">
              <dt className="text-slate-600">DryMe commission ({commissionPercent}%)</dt>
              <dd className="font-semibold text-slate-900">− {kes(commission)}</dd>
            </div>
            <div className="flex justify-between gap-4 pt-4">
              <dt className="text-lg font-extrabold text-slate-900">Added to your wallet</dt>
              <dd className="text-2xl font-extrabold text-emerald-700">{kes(earnings)}</dd>
            </div>
          </dl>
        </div>
      </div>
    </section>
  );
}

// ===========================
// GETTING PAID
// ===========================
function Withdrawals() {
  const hasFees = mpesaPayoutFee != null || bankPayoutFee != null;
  return (
    <section className="py-14 sm:py-16">
      <div className="grid gap-8 lg:grid-cols-[1fr_1.5fr] items-start">
        <div>
          <h2 className="text-[26px] sm:text-3xl font-extrabold tracking-tight leading-tight text-slate-900">Getting paid</h2>
          <p className="mt-3 text-lg text-slate-600">Your earnings wait in your DryMe wallet until you want them.</p>
        </div>

        <dl className={`${card} divide-y divide-blue-100`}>
          {[
            ["When", "Earnings are added to your wallet when an order is paid and you mark it completed."],
            ["How much", "Withdraw any amount to M-Pesa or your bank. There is no minimum."],
            [
              "Fees",
              hasFees
                ? `A transfer fee comes out of the amount you withdraw: ${[
                    mpesaPayoutFee != null && `${kes(mpesaPayoutFee)} to M-Pesa`,
                    bankPayoutFee != null && `${kes(bankPayoutFee)} to a bank`,
                  ].filter(Boolean).join(", ")}. You see what you'll receive before you confirm.`
                : "A small transfer fee comes out of the amount you withdraw. You see the exact fee, and what you'll receive, before you confirm.",
            ],
            ["Timing", "Withdrawals are reviewed and paid by DryMe, one request at a time. You get a notification when yours is paid."],
          ].map(([k, v]) => (
            <div key={k} className="p-5 sm:flex gap-6">
              <dt className="text-sm font-bold text-blue-700 sm:w-24 shrink-0">{k}</dt>
              <dd className="text-slate-700 mt-1 sm:mt-0 leading-relaxed">{v}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

// ===========================
// QUESTIONS
// ===========================
const FAQ = [
  ["Does DryMe charge customers a fee?", "No. You pay the price the laundry sets for your order, and nothing else is added by DryMe."],
  ["Why do prices differ between laundries?", "Each laundry sets its own rates, by the kilo or by the item. Open a shop to see exactly what it charges."],
  ["What if the final price is higher than my estimate?", `Small differences are fine and you can pay straight away. If the weighed price is more than ${weighInTolerancePercent}% above your estimate, you're asked to approve it first. You can also cancel instead. Nothing is charged until you pay.`],
  ["When am I charged?", "Never at booking. You pay with M-Pesa from My Orders, after the shop has weighed your laundry for weight-based services, or any time after booking for items priced each."],
  ["What happens if a paid order is declined or cancelled?", "You're owed a refund, and it's sent back to your M-Pesa. If it hasn't arrived after a reasonable time, contact us."],
  ["Is there a monthly fee for laundries?", `No. DryMe earns ${commissionPercent}% of each completed order and nothing else. If there are no orders, there is nothing to pay.`],
  ["Can I change my laundry's prices?", "Yes, whenever you like. Orders already booked keep the rate the customer agreed to."],
];

function Faq() {
  return (
    <section className="pb-14 sm:pb-16">
      <h2 className="text-[26px] sm:text-3xl font-extrabold tracking-tight leading-tight text-slate-900">Common questions</h2>
      <div className={`${card} mt-6 divide-y divide-blue-100`}>
        {FAQ.map(([q, a]) => (
          <details key={q} className="group">
            <summary className="flex items-center justify-between gap-4 cursor-pointer list-none px-5 py-4 min-h-[56px] [&::-webkit-details-marker]:hidden">
              <span className="font-bold text-slate-900">{q}</span>
              <ChevronDown size={18} className="shrink-0 text-slate-400 transition group-open:rotate-180" />
            </summary>
            <p className="px-5 pb-5 -mt-1 text-slate-600 leading-relaxed">{a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

// ===========================
// THE PAGE
// ===========================
function Pricing() {
  return (
    <div>
      <PageHeader title="Simple, honest pricing.">
        <p className="text-lg text-slate-600 mt-4 max-w-2xl leading-relaxed">
          Free for customers. Laundries pay only when they get paid. There are no subscriptions and no hidden fees.
        </p>
      </PageHeader>

      <div className={`${wrap} py-10 sm:py-14`}>
        <div className="grid gap-6 md:grid-cols-2">
          <Plan
            icon={Users}
            who="For customers"
            big="Free"
            unit="to book"
            blurb="You pay only the laundry's price for your order."
            points={[
              "No booking fee and no sign-up fee",
              "See each laundry's rates before you book",
              "Pay the final price after your laundry is weighed",
              "Pay securely with M-Pesa",
            ]}
            cta="Find a laundry"
            to="/shops"
          />
          <Plan
            icon={Store}
            who="For laundries"
            big={`${commissionPercent}%`}
            unit="per completed order"
            blurb="Only when an order is paid and completed. Nothing to pay up front."
            points={[
              "No sign-up fee and no monthly fee",
              "Set your own prices, and change them any time",
              "Customers pay through M-Pesa before you wash",
              "Withdraw your earnings to M-Pesa or your bank",
            ]}
            cta="List your shop"
            to="/register"
            primary
          />
        </div>

        <CustomerSteps />
      </div>

      <Calculator />

      <div className={wrap}>
        <Withdrawals />
        <Faq />
      </div>

      <section className="bg-blue-700 text-white py-14 sm:py-16">
        <div className={`${wrap} flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6`}>
          <div>
            <h2 className="text-[26px] sm:text-3xl font-extrabold tracking-tight leading-tight">Ready to get started?</h2>
            <p className="mt-2 text-blue-100 text-lg">Book your first pickup, or list your laundry in a few minutes.</p>
          </div>
          <div className="flex flex-col sm:flex-row gap-3">
            <Link to="/shops" className={btn.light}>Find a laundry</Link>
            <Link to="/register" className="inline-flex items-center justify-center min-h-[46px] px-6 rounded-xl text-[15px] font-semibold text-white border border-white/40 hover:bg-white/10 transition">
              List your shop
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

export default Pricing;