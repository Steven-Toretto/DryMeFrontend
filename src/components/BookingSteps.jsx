import { CheckCircle2, Info, MapPin } from "lucide-react";
import { card, field, fieldLabel } from "./ui";
import { LOAD_SIZES, lineReady } from "./bookingFormat";
import { groupByCategory, pricingNote, rateText } from "./serviceCategories";
import { CategoryArt, LoadArt, ServiceArt } from "./ServiceArt";

const STEP_COUNT = 4;
const STEP_TITLES = ["What needs cleaning?", "Collection details", "Pick a time", "Review and confirm"];

const OPTION = "text-left p-4 rounded-xl border-2 transition min-h-[64px]";
const optionClass = (selected) =>
  `${OPTION} ${selected ? "border-blue-600 bg-blue-50 ring-4 ring-blue-100" : "border-slate-200 bg-white hover:border-blue-300"}`;

// ---------- the frame every step shares ----------
export function StepHeader({ step, shopName, headingRef }) {
  return (
    <div className="text-center mb-8">
      <p className="inline-flex items-center gap-2 text-xs font-bold tracking-[0.2em] uppercase text-slate-500">
        <span className="w-1.5 h-1.5 rounded-full bg-blue-500" aria-hidden="true" /> Book a pickup
      </p>
      {shopName && <p className="text-sm text-slate-500 mt-1">at {shopName}</p>}

      <h1
        ref={headingRef}
        tabIndex={-1}
        className="mt-3 text-[32px] sm:text-[42px] font-extrabold tracking-tight leading-tight text-slate-900 outline-none"
      >
        {STEP_TITLES[step - 1]}
      </h1>

      <div className="grid grid-cols-4 gap-2 sm:gap-3 mt-6" role="progressbar" aria-valuemin={1} aria-valuemax={STEP_COUNT} aria-valuenow={step} aria-label={`Step ${step} of ${STEP_COUNT}`}>
        {STEP_TITLES.map((title, i) => (
          <span key={title} className={`h-1 rounded-full ${i < step ? "bg-blue-500" : "bg-blue-100"}`} />
        ))}
      </div>
      <p className="mt-3 text-sm text-slate-500">Step {step} of {STEP_COUNT}</p>
    </div>
  );
}

export function StepCard({ title, subtitle, children }) {
  return (
    <div className={`${card} p-6 sm:p-8`}>
      <h2 className="text-lg font-extrabold text-slate-900">{title}</h2>
      {subtitle && <p className="text-sm text-slate-500 mt-1">{subtitle}</p>}
      <div className="mt-5">{children}</div>
    </div>
  );
}

function Callout({ title, children }) {
  return (
    <div className="flex gap-3 rounded-xl border border-blue-100 bg-blue-50 p-4 mt-5">
      <Info size={18} className="text-blue-600 shrink-0 mt-0.5" />
      <div>
        <p className="text-sm font-bold text-slate-900">{title}</p>
        <p className="text-sm text-slate-600 mt-0.5 leading-relaxed">{children}</p>
      </div>
    </div>
  );
}

const Hint = ({ children }) => (
  <p role="alert" className="text-sm font-medium text-red-600 mt-3">{children}</p>
);

// ===========================
// STEP 1 — what needs cleaning
// ===========================
// A category, then the services in it. A customer can add services from several categories to one order.
// Services priced by weight ask roughly how much laundry (the shop weighs it); services priced each ask how many.
// No total is shown: the weighed part has no price until the shop has weighed it.
export function ItemsStep({ services, lines, category, onCategory, onAdd, onRemove, onLoadSize, onQuantity, showErrors }) {
  const groups = groupByCategory(services);
  const active = groups.find((g) => g.key === category) || groups[0];

  const serviceOf = (serviceId) => services.find((s) => s.id === serviceId);
  const lineOf = (serviceId) => lines.find((l) => l.serviceId === serviceId);
  const countIn = (group) => group.services.filter((s) => lineOf(s.id)).length;
  const firstIncomplete = lines.find((l) => !lineReady(serviceOf(l.serviceId), l));

  if (!active) return null;

  return (
    <StepCard title="What do you need cleaned?" subtitle="Choose a category, then add the services you need. You can mix categories in one order.">
      <div role="tablist" aria-label="Category" className="flex gap-2 overflow-x-auto pb-2 -mx-1 px-1">
        {groups.map((g) => (
          <button
            key={g.key}
            type="button"
            role="tab"
            aria-selected={active.key === g.key}
            onClick={() => onCategory(g.key)}
            className={`relative shrink-0 w-[104px] flex flex-col items-center gap-1.5 p-2 pb-3 rounded-2xl border-2 text-center transition ${
              active.key === g.key ? "border-blue-600 bg-blue-50" : "border-slate-200 bg-white hover:border-blue-300"
            }`}
          >
            <CategoryArt category={g.key} size={56} />
            <span className={`text-xs font-bold leading-tight ${active.key === g.key ? "text-blue-700" : "text-slate-700"}`}>{g.label}</span>
            {countIn(g) > 0 && (
              <span className="absolute top-1.5 right-1.5 min-w-[20px] h-5 px-1.5 rounded-full bg-blue-600 text-white text-xs flex items-center justify-center">
                {countIn(g)}
              </span>
            )}
          </button>
        ))}
      </div>

      {active.blurb && <p className="text-sm text-slate-500 mt-3">{active.blurb}</p>}

      <ul className="mt-3 space-y-2">
        {active.services.map((s) => {
          const added = Boolean(lineOf(s.id));
          return (
            <li key={s.id}>
              <button
                type="button"
                role="checkbox"
                aria-checked={added}
                aria-label={`${s.name}, ${rateText(s)}`}
                onClick={() => (added ? onRemove(s.id) : onAdd(s.id))}
                className={`flex items-center justify-between gap-3 w-full text-left p-4 rounded-xl border-2 transition min-h-[64px] ${
                  added ? "border-blue-600 bg-blue-50 ring-4 ring-blue-100" : "border-slate-200 bg-white hover:border-blue-300"
                }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <ServiceArt service={s} size={44} />
                  <span className="min-w-0">
                    <span className="block text-[15px] font-bold text-slate-900">{s.name}</span>
                    <span className="block text-sm text-slate-500 mt-0.5">{rateText(s)} · {pricingNote(s)}</span>
                  </span>
                </span>
                <span className={`shrink-0 inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold ${added ? "bg-blue-600 text-white" : "bg-blue-50 text-blue-700"}`}>
                  {added ? (<><CheckCircle2 size={13} /> Added</>) : "+ Add"}
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      {lines.length > 0 && (
        <section aria-label="Your order" className="mt-7">
          <h3 className="text-sm font-extrabold text-slate-900 mb-3">Your order</h3>
          <ul className="space-y-3">
            {lines.map((line) => {
              const s = serviceOf(line.serviceId);
              if (!s) return null;
              const perItem = s.pricing_type === "per_item";
              return (
                <li key={line.serviceId} className="rounded-xl border border-blue-100 bg-blue-50/40 p-4" aria-label={s.name}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <ServiceArt service={s} size={36} />
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-slate-900">{s.name}</p>
                        <p className="text-xs text-slate-500 mt-0.5">{rateText(s)}</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onRemove(s.id)}
                      aria-label={`Remove ${s.name}`}
                      className="shrink-0 min-h-[44px] px-2 -mr-2 text-xs font-semibold text-slate-500 hover:text-red-600"
                    >
                      Remove
                    </button>
                  </div>

                  {perItem ? (
                    <div className="flex items-center gap-3 mt-3">
                      <button
                        type="button"
                        onClick={() => onQuantity(s.id, Math.max(1, Number(line.quantity) - 1))}
                        aria-label={`One fewer ${s.name}`}
                        className="w-12 h-12 rounded-lg border border-slate-300 bg-white text-xl font-bold text-slate-700 hover:border-blue-500 hover:text-blue-700"
                      >
                        −
                      </button>
                      <input
                        type="number"
                        min={1}
                        inputMode="numeric"
                        value={line.quantity}
                        onChange={(e) => onQuantity(s.id, Math.max(1, Number(e.target.value) || 1))}
                        aria-label={`Quantity of ${s.name}`}
                        className={`${field} w-20 text-center text-lg font-bold px-2`}
                      />
                      <button
                        type="button"
                        onClick={() => onQuantity(s.id, Number(line.quantity) + 1)}
                        aria-label={`One more ${s.name}`}
                        className="w-12 h-12 rounded-lg border border-slate-300 bg-white text-xl font-bold text-slate-700 hover:border-blue-500 hover:text-blue-700"
                      >
                        +
                      </button>
                    </div>
                  ) : (
                    <div className="mt-3">
                      <span className={fieldLabel}>How much laundry?</span>
                      <div role="radiogroup" aria-label={`Load size for ${s.name}`} className="grid grid-cols-2 gap-2">
                        {LOAD_SIZES.map((size) => (
                          <button
                            key={size.key}
                            type="button"
                            role="radio"
                            aria-checked={line.loadSize === size.key}
                            onClick={() => onLoadSize(s.id, size.key)}
                            className={`${OPTION} bg-white ${line.loadSize === size.key ? "border-blue-600 bg-blue-50 ring-4 ring-blue-100" : "border-slate-200 hover:border-blue-300"}`}
                          >
                            <LoadArt size={size.key} px={44} className="mb-1.5" />
                            <span className="block text-sm font-bold text-slate-900">{size.label}</span>
                            <span className="block text-xs text-slate-500 mt-0.5 leading-snug">about {size.kg} kg · {size.desc}</span>
                          </button>
                        ))}
                      </div>
                      <p className="text-xs text-slate-500 mt-2">
                        The shop weighs it when it collects, and you see the price before you pay.
                      </p>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {showErrors && lines.length === 0 && <Hint>Add at least one service to continue.</Hint>}
      {showErrors && firstIncomplete && <Hint>Choose how much laundry for {serviceOf(firstIncomplete.serviceId)?.name}.</Hint>}
    </StepCard>
  );
}

// ===========================
// STEP 2 — where to collect
// ===========================
export function DetailsStep({
  address, phone, notes, onChange, errors, showErrors,
  pinned, locating, onUseLocation, gpsError, addressFromPin,
}) {
  return (
    <StepCard title="Where should the shop collect?" subtitle="The shop sees this, and uses it to find you.">
      <div className="flex items-center justify-between gap-3 mb-1.5">
        <label htmlFor="bk-address" className="text-sm font-semibold text-slate-700">Street address</label>
        <button
          type="button"
          onClick={onUseLocation}
          disabled={locating}
          className="inline-flex items-center gap-1 min-h-[36px] text-sm font-semibold text-blue-700 hover:underline disabled:opacity-50"
        >
          <MapPin size={14} />
          {locating ? "Locating…" : pinned ? "Update pin" : "Use my location"}
        </button>
      </div>
      <input
        id="bk-address"
        type="text"
        autoComplete="street-address"
        value={address}
        onChange={(e) => onChange("address", e.target.value)}
        placeholder="e.g. Rhapta Road, Apt 4B"
        aria-invalid={showErrors && Boolean(errors.address)}
        className={field}
      />
      <div className="mt-1.5 text-xs space-y-1">
        {showErrors && errors.address && <p role="alert" className="font-medium text-red-600">{errors.address}</p>}
        {pinned && (
          <p className="flex items-center gap-1 font-semibold text-emerald-700">
            <CheckCircle2 size={12} /> Exact pin saved. The shop gets precise directions.
          </p>
        )}
        {addressFromPin && (
          <p className="text-slate-500">
            Filled in from your pin. Add a landmark in the notes (gate colour, building name, floor) so the shop finds you faster.
          </p>
        )}
        {gpsError && <p className="text-amber-700">{gpsError}</p>}
      </div>

      <label htmlFor="bk-phone" className={`${fieldLabel} mt-5`}>Phone number</label>
      <input
        id="bk-phone"
        type="tel"
        inputMode="tel"
        autoComplete="tel"
        value={phone}
        onChange={(e) => onChange("phone", e.target.value)}
        placeholder="0712 345 678"
        aria-invalid={showErrors && Boolean(errors.phone)}
        className={field}
      />
      {showErrors && errors.phone && <p role="alert" className="text-xs font-medium text-red-600 mt-1.5">{errors.phone}</p>}

      <label htmlFor="bk-notes" className={`${fieldLabel} mt-5`}>
        Notes for the shop <span className="font-normal text-slate-400">(optional)</span>
      </label>
      <textarea
        id="bk-notes"
        rows={3}
        maxLength={500}
        value={notes}
        onChange={(e) => onChange("notes", e.target.value)}
        placeholder="Gate code, landmark, stains to watch for, who to ask for"
        className={`${field} py-3 resize-none`}
      />
    </StepCard>
  );
}

// ===========================
// STEP 3 — pick a time
// ===========================
export function TimeStep({ slots, date, slotKey, onPick, onReload, expired, showErrors, perItem }) {
  const chosenDay = slots.days.find((d) => d.date === date) || slots.days[0];

  return (
    <StepCard title="When suits you?" subtitle="Two-hour windows. The shop will collect your laundry within the one you pick.">
      {slots.status === "loading" && <p className="text-sm text-slate-500" aria-busy="true">Loading times…</p>}

      {slots.status === "error" && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4">
          <p className="text-sm text-red-700">We couldn't load the available times.</p>
          <button type="button" onClick={onReload} className="mt-2 min-h-[44px] text-sm font-bold text-blue-700 hover:underline">
            Try again
          </button>
        </div>
      )}

      {slots.status === "ready" && slots.days.length === 0 && (
        <p className="text-sm text-slate-600">No pickup times are open right now. Please check back in the morning.</p>
      )}

      {slots.status === "ready" && slots.days.length > 0 && (
        <>
          <div role="tablist" aria-label="Day" className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1">
            {slots.days.map((d) => (
              <button
                key={d.date}
                type="button"
                role="tab"
                aria-selected={chosenDay.date === d.date}
                onClick={() => onPick(d.date, d.date === date ? slotKey : "")}
                className={`shrink-0 min-h-[44px] px-4 rounded-full border-2 text-sm font-bold transition ${
                  chosenDay.date === d.date ? "border-blue-600 bg-blue-50 text-blue-700" : "border-slate-200 text-slate-600 hover:border-blue-300"
                }`}
              >
                {d.label}
              </button>
            ))}
          </div>

          <div role="radiogroup" aria-label="Time window" className="grid grid-cols-2 sm:grid-cols-3 gap-3 mt-4">
            {chosenDay.slots.map((s) => {
              const selected = date === chosenDay.date && slotKey === s.key;
              return (
                <button
                  key={s.key}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => onPick(chosenDay.date, s.key)}
                  className={`${optionClass(selected)} text-center`}
                >
                  <span className="block text-sm font-bold text-slate-900">{s.label}</span>
                </button>
              );
            })}
          </div>
        </>
      )}

      {expired && <Hint>The time you picked is no longer available. Please choose another.</Hint>}
      {showErrors && !expired && slots.status === "ready" && !slotKey && <Hint>Choose a time window to continue.</Hint>}

      <Callout title={perItem ? "Pay after booking" : "You pay after the weigh-in"}>
        {perItem
          ? "Nothing is charged now. You pay with M-Pesa from My Orders."
          : "The shop weighs your laundry when it collects it. You pay the final price afterwards, from My Orders."}
      </Callout>
    </StepCard>
  );
}

// ===========================
// STEP 4 — review and confirm
// ===========================
export function ReviewStep({ rows, totalText, totalNote, onEdit, onConfirm, submitting, error, timeProblem, onChangeTime, payNote }) {
  return (
    <StepCard title="Confirm your pickup" subtitle="Nothing is charged now.">
      <dl className="rounded-xl border border-slate-200 overflow-hidden">
        {rows.map((row) => (
          <div key={row.label} className="flex items-start justify-between gap-4 px-4 py-3.5 border-b border-slate-200 last:border-b-0">
            <dt className="text-sm text-slate-500 shrink-0 pt-0.5">{row.label}</dt>
            <dd className="text-sm font-bold text-slate-900 text-right min-w-0">
              {row.lines ? (
                <ul className="space-y-2">
                  {row.lines.map((line) => (
                    <li key={line.name}>
                      <span className="block break-words">{line.name}</span>
                      <span className="block text-xs font-medium text-slate-500 break-words">{line.detail}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <span className="break-words">{row.value}</span>
              )}
              {row.step && (
                <button
                  type="button"
                  onClick={() => onEdit(row.step)}
                  className="mt-1 text-xs font-semibold text-blue-700 hover:underline"
                >
                  Change
                </button>
              )}
              {row.sub && <span className="block text-xs font-medium text-slate-500 mt-0.5 break-words">{row.sub}</span>}
            </dd>
          </div>
        ))}
        <div className="flex items-start justify-between gap-4 px-4 py-4 bg-blue-50">
          <dt className="text-sm text-slate-600 shrink-0 pt-1">Total</dt>
          <dd className="text-right">
            <span className="block text-xl font-extrabold text-slate-900">{totalText}</span>
            {totalNote && <span className="block text-xs font-medium text-slate-500 mt-0.5">{totalNote}</span>}
          </dd>
        </div>
      </dl>

      {error && (
        <div role="alert" className="mt-5 p-3.5 border border-red-200 bg-red-50 rounded-lg text-sm text-red-700">
          {error}
          {timeProblem && (
            <button type="button" onClick={onChangeTime} className="block mt-2 min-h-[44px] font-bold text-blue-700 hover:underline">
              Choose another time
            </button>
          )}
        </div>
      )}

      <button
        type="button"
        onClick={onConfirm}
        disabled={submitting}
        className="inline-flex items-center justify-center w-full min-h-[52px] mt-5 px-6 rounded-xl text-base font-bold bg-blue-600 text-white shadow-sm hover:bg-blue-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {submitting ? "Booking your pickup…" : "Confirm pickup"}
      </button>
      <p className="text-xs text-slate-500 text-center mt-3 leading-relaxed">{payNote}</p>
    </StepCard>
  );
}