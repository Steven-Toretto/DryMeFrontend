import { Link } from "react-router-dom";
import {
  AlertTriangle, Ban, CalendarDays, CheckCircle2, Clock, CreditCard, Droplets, MapPin, Navigation,
  Package, PackageCheck, Phone, Scale, Shirt, Star, Store, Truck, XCircle,
} from "lucide-react";
import { kes } from "./walletFormat";
import { pickupText } from "./bookingFormat";
import { awaitingWeighIn, formatKg, isWeighInOrder, isWeighed, needsApproval } from "./orderPricing";
import { shopImageUrl } from "./ShopCard";

/*
  The same four blocks for every order, on both the customer's Orders page and the owner's Dashboard:
    Order items  ·  Assigned vendor (the customer's name, for the owner)  ·  Pickup details  ·  Payment details
  topped by a banner that says, in a sentence, where the order stands and what happens next.
*/

const GREEN = "#3F6B47";
const RED = "#9C3B2E";
const AMBER = "#B5811E";
const BLUE = "#2B6FB4";
const TEAL = "#1C6E8C";
const VIOLET = "#6D5BD0";
const ORANGE = "#C2410C";
const GREY = "#64748B";

// ===========================
// BANNER: where this order stands
// ===========================
function bannerFor(order, role) {
  const owner = role === "owner";
  const shop = order.shop?.name || "The shop";
  const paid = order.payment_status === "paid";

  switch (order.status) {
    case "declined":
      return { title: "Order declined", ink: RED, Icon: XCircle, text: owner ? "You declined this order." : `${shop} couldn't take this order.` };
    case "cancelled":
      return { title: "Order cancelled", ink: GREY, Icon: Ban, text: owner ? "The customer cancelled this order." : "You cancelled this order." };
    case "delivered":
      return { title: "Delivered", ink: GREEN, Icon: PackageCheck, text: owner ? "The laundry is back with the customer." : "Your laundry has been delivered. Thank you for using DryMe." };
    case "out_for_delivery":
      return { title: "Out for delivery", ink: ORANGE, Icon: Truck, text: owner ? "Mark it delivered once the customer has it." : `${shop} is bringing your laundry back to you.` };
    case "completed":
      return { title: "Washed and ready", ink: GREEN, Icon: CheckCircle2, text: owner ? "Send it back to the customer, then mark it delivered." : "Your laundry is clean and will be on its way back to you soon." };
    case "washing":
      return { title: "Being washed", ink: TEAL, Icon: Droplets, text: owner ? "Mark it completed when it is ready." : `${shop} is washing your laundry.` };
    case "confirmed":
    case "picked_up": {
      const pickedUp = order.status === "picked_up";
      const PICKED = { title: "Laundry picked up", ink: VIOLET, Icon: Package };

      if (needsApproval(order)) {
        return owner
          ? { title: "Waiting for the customer", ink: AMBER, Icon: AlertTriangle, text: "The weighed price is above the estimate. The customer has to accept it before paying." }
          : { title: "Please approve the new price", ink: AMBER, Icon: AlertTriangle, text: "The weighed price is above your estimate. Accept it to pay, or cancel the order." };
      }

      if (awaitingWeighIn(order)) {
        if (pickedUp) {
          return { ...PICKED, text: owner ? "Weigh it and enter the weight below. The customer pays the final price after that." : `${shop} has your laundry and will weigh it. You pay the final price after that.` };
        }
        return owner
          ? { title: "Weigh the laundry at pickup", ink: BLUE, Icon: Scale, text: "Enter the real weight below so the customer can pay the final price." }
          : { title: "Order accepted", ink: BLUE, Icon: Scale, text: "The shop weighs your laundry at pickup. You pay the final price after that." };
      }

      if (!isWeighInOrder(order)) {
        if (pickedUp) {
          return { ...PICKED, text: owner ? "Start washing when you are ready." : paid ? "Paid. The shop will wash it next." : "The shop will wash it next. You can pay with M-Pesa below." };
        }
        return owner
          ? { title: "Order accepted", ink: BLUE, Icon: Package, text: "Collect the laundry and start washing when you are ready." }
          : { title: paid ? "Paid" : "Ready to pay", ink: paid ? GREEN : AMBER, Icon: paid ? CheckCircle2 : CreditCard, text: paid ? "The shop will collect your laundry at the time you chose." : "Pay with M-Pesa below." };
      }

      if (pickedUp) {
        return { ...PICKED, text: owner ? (paid ? "Paid. You can start washing." : "Start washing once the customer has paid.") : (paid ? "Paid. The shop will wash it next." : "The final price is set. Pay with M-Pesa below.") };
      }
      return paid
        ? { title: "Paid", ink: GREEN, Icon: CheckCircle2, text: owner ? "You can start washing." : "The shop will wash your laundry next." }
        : { title: owner ? "Waiting for payment" : "Ready to pay", ink: AMBER, Icon: CreditCard, text: owner ? "Start washing once the customer has paid." : "The final price is set. Pay with M-Pesa below." };
    }
    default:
      return owner
        ? { title: "New order", ink: BLUE, Icon: Clock, text: "Accept or decline this order." }
        : { title: "Waiting for the shop", ink: AMBER, Icon: Clock, text: `${shop} is reviewing your order.` };
  }
}

export function StatusBanner({ order, role }) {
  const { title, text, ink, Icon } = bannerFor(order, role);
  return (
    <div className="flex items-center justify-between gap-4 rounded-2xl px-5 py-4" style={{ background: `${ink}12`, boxShadow: `inset 0 0 0 1px ${ink}2E` }}>
      <div className="min-w-0">
        <p className="text-lg font-extrabold text-slate-900 leading-tight">{title}</p>
        <p className="text-sm text-slate-600 mt-1 leading-relaxed">{text}</p>
      </div>
      <span className="shrink-0 w-12 h-12 rounded-full bg-white flex items-center justify-center" style={{ color: ink }}>
        <Icon size={24} />
      </span>
    </div>
  );
}

// ===========================
// LAYOUT PIECES
// ===========================
function Section({ title, children }) {
  return (
    <section className="py-5 border-t border-blue-100">
      <h4 className="text-[17px] font-extrabold text-slate-900 mb-3.5">{title}</h4>
      {children}
    </section>
  );
}

const Circle = ({ children }) => (
  <span className="shrink-0 w-12 h-12 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center overflow-hidden">{children}</span>
);

const LINK_BTN =
  "inline-flex items-center gap-1.5 min-h-[44px] px-4 rounded-lg border border-blue-200 bg-white text-sm font-semibold text-blue-700 hover:bg-blue-50 transition";

// Prefer the exact GPS pin captured at booking over a text search, which only centers a whole neighbourhood.
function mapLinks(order) {
  if (order.pickup_lat && order.pickup_lng) {
    return {
      url: `https://www.google.com/maps?q=${order.pickup_lat},${order.pickup_lng}`,
      label: "Exact pin",
      directions: `https://www.google.com/maps/dir/?api=1&destination=${order.pickup_lat},${order.pickup_lng}`,
    };
  }
  if (order.customer_location) {
    const q = encodeURIComponent(order.customer_location);
    return {
      url: `https://www.google.com/maps/search/?api=1&query=${q}`,
      label: "Map",
      directions: `https://www.google.com/maps/dir/?api=1&destination=${q}`,
    };
  }
  return null;
}

// ===========================
// 1. ORDER ITEMS
// ===========================
function amountLabel(order) {
  if (order.quantity) return `${order.quantity} ${order.quantity === 1 ? "item" : "items"}`;
  if (isWeighInOrder(order)) return isWeighed(order) ? formatKg(order.weight) : `about ${formatKg(order.estimated_weight)}`;
  return order.weight != null ? formatKg(order.weight) : "";
}

function OrderItems({ order }) {
  return (
    <Section title="Order items">
      <div className="flex items-center gap-3.5">
        <Circle><Shirt size={22} /></Circle>
        <p className="flex-1 min-w-0 text-[15px] font-bold text-slate-900 break-words">{order.service?.name}</p>
        <p className="shrink-0 text-sm font-medium text-slate-500">{amountLabel(order)}</p>
      </div>
    </Section>
  );
}

// ===========================
// 2. ASSIGNED VENDOR  (the owner sees the customer here)
// ===========================
function Vendor({ order }) {
  const shop = order.shop;
  const image = shopImageUrl(shop);
  const rated = Number(shop?.review_count) > 0;
  return (
    <Section title="Assigned vendor">
      <Link to={`/shop/${shop?.id}`} className="flex items-center gap-3.5 rounded-xl -m-1 p-1 hover:bg-blue-50/60 transition">
        <Circle>
          {image ? <img src={image} alt="" className="w-full h-full object-cover" loading="lazy" /> : <Store size={22} />}
        </Circle>
        <span className="min-w-0">
          <span className="block text-[15px] font-bold text-slate-900 break-words">{shop?.name}</span>
          <span className="flex items-center gap-1.5 text-sm text-slate-500 mt-0.5">
            <Star size={14} className="text-amber-500" fill="currentColor" />
            <span className="font-semibold text-slate-700">{rated ? shop.average_rating : "New"}</span>
            {rated && <span className="text-blue-600">· {shop.review_count} {shop.review_count === 1 ? "review" : "reviews"}</span>}
          </span>
        </span>
      </Link>
    </Section>
  );
}

function Customer({ order }) {
  const name = order.user?.username || "Customer";
  return (
    <Section title="Customer">
      <div className="flex items-center gap-3.5">
        <Circle><span className="text-lg font-extrabold">{name.charAt(0).toUpperCase()}</span></Circle>
        <span className="min-w-0 flex-1">
          <span className="block text-[15px] font-bold text-slate-900 break-words">{name}</span>
          <span className="block text-sm text-slate-500 mt-0.5">{order.customer_phone || "No phone on file"}</span>
        </span>
        {order.customer_phone && (
          <a
            href={`tel:${order.customer_phone}`}
            aria-label={`Call ${name}`}
            className="shrink-0 w-12 h-12 rounded-full bg-blue-50 text-blue-600 hover:bg-blue-100 flex items-center justify-center transition"
          >
            <Phone size={20} />
          </a>
        )}
      </div>
    </Section>
  );
}

// ===========================
// 3. PICKUP DETAILS
// ===========================
function Pickup({ order, role }) {
  const when = pickupText(order);
  const map = role === "owner" ? mapLinks(order) : null;
  return (
    <Section title="Pickup details">
      <div className="flex items-start gap-3.5">
        <Circle><CalendarDays size={22} /></Circle>
        <div className="min-w-0 flex-1">
          <p className="text-[15px] font-bold text-slate-900">Scheduled pickup</p>
          <p className="text-sm text-slate-500 mt-0.5">{when ? `Pickup on: ${when}` : "No pickup time was chosen"}</p>
          <p className="flex items-start gap-1.5 text-sm text-slate-600 mt-2.5">
            <MapPin size={15} className="mt-0.5 shrink-0 text-slate-500" />
            <span className="break-words min-w-0">{order.customer_location || "No address on file"}</span>
          </p>
          {map && (
            <div className="flex flex-wrap gap-2 mt-3">
              <a href={map.url} target="_blank" rel="noreferrer" className={LINK_BTN}><MapPin size={15} /> {map.label}</a>
              <a href={map.directions} target="_blank" rel="noreferrer" className={LINK_BTN}><Navigation size={15} /> Directions</a>
            </div>
          )}
        </div>
      </div>
    </Section>
  );
}

// ===========================
// 4. PAYMENT DETAILS
// ===========================
const PAYMENT = {
  paid: { label: "Paid", ink: GREEN },
  pending_payment: { label: "Pending", ink: AMBER },
  failed: { label: "Failed", ink: RED },
  unpaid: { label: "Unpaid", ink: GREY },
};

function PayRow({ label, children, muted = false }) {
  return (
    <div className="flex items-start justify-between gap-4 py-2">
      <dt className="text-[15px] text-slate-500 min-w-0 break-words">{label}</dt>
      <dd className={`text-[15px] text-right shrink-0 ${muted ? "text-slate-500" : "font-semibold text-slate-900"}`}>{children}</dd>
    </div>
  );
}

function Payment({ order, role }) {
  const owner = role === "owner";
  const weighIn = isWeighInOrder(order);
  const awaiting = awaitingWeighIn(order);
  const status = PAYMENT[order.payment_status] || PAYMENT.unpaid;
  const name = order.service?.name;

  let lineLabel;
  let lineValue;
  if (order.quantity) {
    lineLabel = `${name} × ${order.quantity}`;
    lineValue = kes(order.total_price);
  } else if (awaiting) {
    lineLabel = `${name} (about ${formatKg(order.estimated_weight)})`;
    lineValue = <em className="font-medium text-slate-500">To be weighed</em>;
  } else {
    lineLabel = `${name} (${formatKg(order.weight)})`;
    lineValue = kes(order.total_price);
  }

  let note = "";
  if (awaiting) {
    note = owner
      ? "This is the customer's estimate. The final price is set when you enter the real weight."
      : "These charges will be updated after your items are weighed.";
  } else if (needsApproval(order)) {
    note = owner ? "The weighed price is above the estimate, so the customer must approve it." : "The weighed price is above your estimate, so it needs your approval.";
  }

  const showEstimate = weighIn && isWeighed(order) && order.estimated_total_price != null
    && Number(order.estimated_total_price) !== Number(order.total_price);

  return (
    <Section title="Payment details">
      {note && <p className="text-sm text-slate-500 leading-relaxed mb-2">{note}</p>}
      <dl>
        <PayRow label={lineLabel}>{lineValue}</PayRow>
        {showEstimate && <PayRow label="Original estimate" muted>{kes(order.estimated_total_price)}</PayRow>}
        <PayRow label="Payment">
          <span style={{ color: status.ink }}>{status.label}</span>
        </PayRow>
        {order.payment_status === "paid" && order.mpesa_transaction_code && (
          <PayRow label="M-Pesa code" muted>{order.mpesa_transaction_code}</PayRow>
        )}
      </dl>
      <div className="flex items-center justify-between gap-4 mt-3 pt-4 border-t border-blue-100">
        <span className="text-[17px] font-extrabold text-slate-900">{awaiting ? "Estimated total" : "Total"}</span>
        <span className="text-xl font-extrabold text-slate-900">{kes(order.total_price)}</span>
      </div>
    </Section>
  );
}

// ===========================
// ALL FOUR
// ===========================
export function OrderSections({ order, role }) {
  return (
    <div className="mt-5">
      <OrderItems order={order} />
      {role === "owner" ? <Customer order={order} /> : <Vendor order={order} />}
      <Pickup order={order} role={role} />
      <Payment order={order} role={role} />
    </div>
  );
}
