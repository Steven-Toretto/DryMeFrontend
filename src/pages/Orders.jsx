import { useEffect, useState, useContext } from "react";
import { useNavigate, Link } from "react-router-dom";
import {
  getOrders, getOwnerOrders, getArchivedOrders,
  getArchivedOwnerOrders, updateOrderStatus, archiveOrder,
  initiatePayment, checkPaymentStatus, updateOrderNotes,
  declineOrder, cancelOrder, submitReview, acceptPrice,
} from "../api";
import {
  Archive, Package, Droplets,
  CheckCircle2, RotateCcw, CreditCard,
  Shirt, StickyNote, Pencil, ChevronDown,
  ThumbsUp, XCircle, AlertTriangle, Ban, Star, Scale, Truck, PackageCheck,
} from "lucide-react";
import { AuthContext } from "../context/AuthContext";
import WeighInPanel from "../components/WeighInPanel";
import { OrderSections, StatusBanner } from "../components/OrderSections";
import { kes, apiError } from "../components/walletFormat";
import {
  awaitingWeighIn, canPay, canStartWashing, formatKg, isWeighInOrder, needsApproval, priceChange,
} from "../components/orderPricing";

// ===========================
// PAPER / INK PALETTE
// ===========================
const CARD = "#FFFFFF";      // ticket stock — slightly lighter
const INK = "#1E293B";       // near-black ink
const TICKET_FONT = "inherit";

// One style object for BOTH the loading and the loaded page wrapper. It uses the
// longhand `backgroundColor` (never the `background` shorthand) so React never has
// to add or remove a property that conflicts with another between renders.
const PAGE_STYLE = { backgroundColor: "#F3F8FD" };

const STAMP_STYLES = {
  pending:   { label: "Pending",   ink: "#B5811E" },
  confirmed: { label: "Confirmed", ink: "#2B6FB4" },
  picked_up: { label: "Picked up", ink: "#6D5BD0" },
  washing:   { label: "Washing",   ink: "#1C6E8C" },
  completed: { label: "Completed",  ink: "#3F6B47" },
  out_for_delivery: { label: "Out for delivery", ink: "#C2410C" },
  delivered: { label: "Delivered", ink: "#047857" },
  declined:  { label: "Declined",  ink: "#9C3B2E" },
  cancelled: { label: "Cancelled",      ink: "#6B675D" },
};

// Once the laundry has been washed (or is on its way) the customer can no longer edit their note.
const NOTE_LOCKED = ["washing", "picked_up", "completed", "out_for_delivery", "delivered", "declined", "cancelled"];

function getStamp(status) {
  return STAMP_STYLES[status] || { label: (status || "—").toUpperCase(), ink: "#6B675D" };
}

// Status chip
function StatusStamp({ status }) {
  const stamp = getStamp(status);
  return (
    <span
      className="shrink-0 inline-flex items-center rounded-full px-3 py-1 text-xs font-bold whitespace-nowrap"
      style={{ color: stamp.ink, background: `${stamp.ink}14`, boxShadow: `inset 0 0 0 1px ${stamp.ink}33` }}
    >
      {stamp.label}
    </span>
  );
}

function getPaymentLabel(ps) {
  switch (ps) {
    case "paid":            return { label: "Paid", ink: "#3F6B47" };
    case "pending_payment": return { label: "Pending", ink: "#B5811E" };
    case "failed":           return { label: "Failed", ink: "#9C3B2E" };
    default:                 return { label: "Unpaid", ink: "#6B675D" };
  }
}

function Orders() {
  const { token, user } = useContext(AuthContext);
  const role = user?.role;
  const navigate = useNavigate();

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("active");
  const [payingOrderId, setPayingOrderId] = useState(null);
  const [paymentMessage, setPaymentMessage] = useState("");
  const [pollingOrderId, setPollingOrderId] = useState(null);

  const [editingNotesId, setEditingNotesId] = useState(null);
  const [noteDraft, setNoteDraft] = useState("");
  const [savingNoteId, setSavingNoteId] = useState(null);

  const [decliningOrderId, setDecliningOrderId] = useState(null);
  const [declineReasonDraft, setDeclineReasonDraft] = useState("");
  const [decliningSubmitId, setDecliningSubmitId] = useState(null);
  const [declineError, setDeclineError] = useState("");

  const [cancellingId, setCancellingId] = useState(null);

  const [acceptingId, setAcceptingId] = useState(null);
  const [acceptError, setAcceptError] = useState({ id: null, message: "" });

  const [reviewingOrderId, setReviewingOrderId] = useState(null);
  const [reviewRatingDraft, setReviewRatingDraft] = useState(0);
  const [reviewHoverRating, setReviewHoverRating] = useState(0);
  const [reviewCommentDraft, setReviewCommentDraft] = useState("");
  const [submittingReviewId, setSubmittingReviewId] = useState(null);
  const [reviewError, setReviewError] = useState("");

  // Secondary reference info (customer details, full timeline) is tucked
  // behind a disclosure per card so the ticket isn't shouting everything
  // at once — only expand what you came to check.
  const [expandedIds, setExpandedIds] = useState({});
  const toggleExpanded = (id) => setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));

  const formatTime = (dt) =>
    new Date(dt).toLocaleString("en-KE", {
      day: "numeric", month: "short",
      hour: "2-digit", minute: "2-digit",
    });

  // ===========================
  // MPESA
  // ===========================
  const handlePay = async (orderId) => {
    setPaymentMessage("");
    setPayingOrderId(orderId);
    try {
      const res = await initiatePayment(orderId);
      setPaymentMessage(res.message || "Payment prompt sent to your phone!");
      startPolling(orderId);
    } catch (err) {
      setPaymentMessage(err.response?.data?.error || "Payment initiation failed.");
      setPayingOrderId(null);
    }
  };

  const startPolling = (orderId) => {
    setPollingOrderId(orderId);
    let attempts = 0;
    const interval = setInterval(async () => {
      attempts++;
      try {
        const res = await checkPaymentStatus(orderId);
        if (res.payment_status === "paid") {
          setPaymentMessage("Payment confirmed! M-Pesa code: " + res.mpesa_transaction_code);
          clearInterval(interval);
          setPollingOrderId(null);
          setPayingOrderId(null);
          fetchOrders(false);
        } else if (res.payment_status === "failed") {
          setPaymentMessage("Payment failed or cancelled. Click Pay to try again.");
          clearInterval(interval);
          setPollingOrderId(null);
          setPayingOrderId(null);
          fetchOrders(false);
        } else if (attempts >= 10) {
          setPaymentMessage("Payment pending. Check back shortly.");
          clearInterval(interval);
          setPollingOrderId(null);
          setPayingOrderId(null);
        }
      } catch {
        clearInterval(interval);
        setPollingOrderId(null);
      }
    }, 3000);
  };

  // ===========================
  // FETCH
  // ===========================
  const fetchOrders = async (showLoader = true) => {
    try {
      if (showLoader) setLoading(true);
      let data;
      if (activeTab === "archived") {
        data = role === "owner" ? await getArchivedOwnerOrders() : await getArchivedOrders();
      } else {
        data = role === "owner" ? await getOwnerOrders() : await getOrders();
      }
      setOrders(data.results ?? data);
    } catch (error) {
      console.error("Fetch failed:", error.response?.data || error.message);
    } finally {
      if (showLoader) setLoading(false);
    }
  };

  useEffect(() => {
    if (!token || !role) return;
    fetchOrders(true);
  }, [token, role, activeTab]);

  useEffect(() => {
    if (!token || !role) return;
    const hasPending = orders.some((o) => o.payment_status === "pending_payment");
    if (!hasPending) return;
    const interval = setInterval(() => fetchOrders(false), 5000);
    return () => clearInterval(interval);
  }, [token, role, activeTab, orders]);

  const handleStatusUpdate = async (id, status) => {
    try {
      await updateOrderStatus(id, status);
      fetchOrders(false);
    } catch (error) {
      console.error("Update error:", error.response?.data || error.message);
      alert(error.response?.data?.error || "Couldn't update this order. Try again.");
    }
  };

  // Weigh-in and accept-price both answer with the whole updated order: swap it into the list.
  const mergeOrder = (updated) =>
    setOrders((prev) => prev.map((o) => (o.id === updated.id ? { ...o, ...updated } : o)));

  const handleAcceptPrice = async (id) => {
    setAcceptingId(id);
    setAcceptError({ id: null, message: "" });
    try {
      const res = await acceptPrice(id);
      mergeOrder(res.order);
    } catch (err) {
      setAcceptError({ id, message: apiError(err, "Couldn't accept the price. Try again.") });
    } finally {
      setAcceptingId(null);
    }
  };

  const handleArchive = async (id) => {
    if (!window.confirm("Archive this order?")) return;
    try {
      await archiveOrder(id);
      setOrders((prev) => prev.filter((o) => o.id !== id));
    } catch (err) {
      console.error("Archive error:", err.response?.data || err.message);
      alert(err.response?.data?.error || "Couldn't archive this order. Try again.");
    }
  };

  const handleCancelOrder = async (id) => {
    if (!window.confirm("Cancel this order? This can't be undone.")) return;
    setCancellingId(id);
    try {
      const res = await cancelOrder(id);
      setOrders((prev) =>
        prev.map((o) =>
          o.id === id
            ? { ...o, status: "cancelled", cancelled_at: new Date().toISOString(), refund_needed: res.refund_needed ?? false }
            : o
        )
      );
    } catch (err) {
      console.error("Cancel error:", err.response?.data || err.message);
      alert(err.response?.data?.error || "Couldn't cancel this order. Try again.");
    } finally {
      setCancellingId(null);
    }
  };

  const handleStartReview = (order) => {
    setReviewingOrderId(order.id);
    setReviewRatingDraft(0);
    setReviewHoverRating(0);
    setReviewCommentDraft("");
    setReviewError("");
  };

  const handleCancelReview = () => {
    setReviewingOrderId(null);
    setReviewRatingDraft(0);
    setReviewCommentDraft("");
    setReviewError("");
  };

  const handleSubmitReview = async (orderId) => {
    if (!reviewRatingDraft) {
      setReviewError("Pick a star rating first.");
      return;
    }
    setSubmittingReviewId(orderId);
    setReviewError("");
    try {
      await submitReview(orderId, reviewRatingDraft, reviewCommentDraft.trim());
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, has_review: true } : o))
      );
      setReviewingOrderId(null);
    } catch (err) {
      setReviewError(err.response?.data?.error || "Couldn't submit your review. Try again.");
    } finally {
      setSubmittingReviewId(null);
    }
  };

  const handleStartDecline = (order) => {
    setDecliningOrderId(order.id);
    setDeclineReasonDraft("");
    setDeclineError("");
  };

  const handleCancelDecline = () => {
    setDecliningOrderId(null);
    setDeclineReasonDraft("");
    setDeclineError("");
  };

  const handleSubmitDecline = async (orderId) => {
    const reason = declineReasonDraft.trim();
    if (!reason) {
      setDeclineError("Let the customer know why — this is required.");
      return;
    }
    setDecliningSubmitId(orderId);
    setDeclineError("");
    try {
      const res = await declineOrder(orderId, reason);
      setOrders((prev) =>
        prev.map((o) =>
          o.id === orderId
            ? { ...o, status: "declined", decline_reason: res.decline_reason ?? reason, refund_needed: res.refund_needed ?? false }
            : o
        )
      );
      setDecliningOrderId(null);
      setDeclineReasonDraft("");
    } catch (err) {
      setDeclineError(err.response?.data?.error || "Couldn't decline this order. Try again.");
    } finally {
      setDecliningSubmitId(null);
    }
  };

  const handleStartEditNote = (order) => {
    setEditingNotesId(order.id);
    setNoteDraft(order.customer_notes || "");
  };

  const handleCancelEditNote = () => {
    setEditingNotesId(null);
    setNoteDraft("");
  };

  const handleSaveNote = async (orderId) => {
    setSavingNoteId(orderId);
    try {
      const res = await updateOrderNotes(orderId, noteDraft.trim());
      setOrders((prev) =>
        prev.map((o) =>
          o.id === orderId ? { ...o, customer_notes: res.customer_notes ?? noteDraft.trim() } : o
        )
      );
      setEditingNotesId(null);
    } catch (err) {
      console.error("Note update failed:", err.response?.data || err.message);
      alert(err.response?.data?.error || "Couldn't save your note. Try again.");
    } finally {
      setSavingNoteId(null);
    }
  };

  const handleBookAgain = (order) => {
    navigate(`/shop/${order.shop.id}?service=${order.service.id}&weight=${order.weight}`);
  };

  // ===========================
  // LOADING
  // ===========================
  if (loading) {
    return (
      <div className="min-h-screen" style={PAGE_STYLE}>
        <div className="max-w-3xl mx-auto px-6 pt-14 pb-8">
          <div className="h-3 w-32 bg-black/10 rounded mb-3 animate-pulse" />
          <div className="h-9 w-48 bg-black/10 rounded mb-1 animate-pulse" />
        </div>
        <div className="max-w-3xl mx-auto px-6 space-y-5">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="rounded-lg border p-6 animate-pulse" style={{ background: CARD, borderColor: `${INK}1A` }}>
              <div className="flex justify-between mb-4">
                <div className="space-y-2">
                  <div className="h-5 w-36 bg-black/10 rounded" />
                  <div className="h-3 w-24 bg-black/10 rounded" />
                </div>
                <div className="h-6 w-20 bg-black/10 rounded" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="h-8 bg-black/10 rounded" />
                <div className="h-8 bg-black/10 rounded" />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen" style={PAGE_STYLE}>
      {/* HEADER */}
      <div className="bg-white border-b border-blue-100">
        <div className="max-w-3xl mx-auto px-5 sm:px-6 pt-10">
          <div className="flex items-end justify-between gap-4 flex-wrap">
            <h1 className="text-[32px] sm:text-[40px] font-extrabold tracking-tight leading-tight text-slate-900">
              {role === "owner" ? "Shop orders" : "My orders"}
            </h1>
            <p className="text-sm font-semibold text-slate-500 pb-1.5">
              {orders.length} {orders.length === 1 ? "order" : "orders"}
            </p>
          </div>

          <div role="tablist" className="flex gap-7 mt-6">
            {[
              { key: "active", label: "Active" },
              { key: "archived", label: "Archived" },
            ].map((t) => (
              <button
                key={t.key}
                role="tab"
                aria-selected={activeTab === t.key}
                onClick={() => setActiveTab(t.key)}
                className={`min-h-[48px] text-[15px] font-bold border-b-[3px] transition ${
                  activeTab === t.key ? "text-blue-700 border-blue-600" : "text-slate-500 border-transparent hover:text-slate-800"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-5 sm:px-6 py-8 pb-12">

        {/* EMPTY */}
        {orders.length === 0 ? (
          <div className="border rounded-lg p-16 text-center" style={{ background: CARD, borderColor: `${INK}1A` }}>
            <div className="w-14 h-14 rounded-full border-2 flex items-center justify-center mx-auto mb-4" style={{ borderColor: `${INK}30` }}>
              <Shirt size={22} style={{ color: `${INK}55` }} strokeWidth={1.75} />
            </div>
            <p className="font-semibold" style={{ color: INK }}>
              {activeTab === "archived" ? "No archived tickets yet" : "No tickets yet"}
            </p>
            <p className="text-sm mt-1" style={{ color: `${INK}80` }}>
              {activeTab === "archived" ? "Completed orders you file away will show up here." : "When a wash is booked, its ticket lands here."}
            </p>
            {activeTab === "active" && role !== "owner" && (
              <Link to="/shops" className="inline-block mt-4 text-sm font-semibold hover:underline" style={{ color: "#2B6FB4" }}>
                Browse shops →
              </Link>
            )}
          </div>
        ) : (
          <div className="space-y-6">
            {orders.map((order) => {
              const stamp = getStamp(order.status);
              const paymentInfo = getPaymentLabel(order.payment_status);
              const isDeadEnd = order.status === "declined" || order.status === "cancelled";
              const isExpanded = !!expandedIds[order.id];
              const hasTimelineExtras = order.confirmed_at || order.weighed_at || order.picked_up_at || order.washing_at || order.completed_at || order.out_for_delivery_at || order.delivered_at || order.declined_at || order.cancelled_at;
              const change = priceChange(order);

              return (
                <div
                  key={order.id}
                  className="relative border rounded-2xl"
                  style={{ background: CARD, borderColor: "#E5F0FA", boxShadow: "0 1px 2px rgb(23 59 96 / 0.05), 0 14px 28px -22px rgb(23 59 96 / 0.3)" }}
                >

                  <div className="p-5 sm:p-6">

                    {/* TICKET HEAD: claim number + stamp — the two things you scan for first */}
                    <div className="flex justify-between items-start gap-3 mb-4">
                      <div>
                        <p className="text-sm font-semibold text-slate-500">Order</p>
                        <p className="text-2xl font-extrabold text-slate-900">#{String(order.id).padStart(5, "0")}</p>
                      </div>
                      <StatusStamp status={order.status} />
                    </div>

                    <div className="border-t border-blue-100 mb-4" />

                    <StatusBanner order={order} role={role} />
                    <OrderSections order={order} role={role} />

                    {/* ============================================ */}
                    {/* ATTENTION ZONE — only what needs a decision   */}
                    {/* ============================================ */}

                    {/* DECLINE / CANCEL NOTICE — shown to both roles once the order is a dead end */}
                    {isDeadEnd && (
                      <div className="mb-5 p-4 border rounded-lg" style={{ borderColor: `${stamp.ink}40`, background: `${stamp.ink}0D` }}>
                        <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide mb-1.5" style={{ color: stamp.ink }}>
                          {order.status === "declined" ? <XCircle size={13} /> : <Ban size={13} />}
                          {order.status === "declined"
                            ? (role === "owner" ? "You declined this order" : "This order was declined")
                            : (role === "owner" ? "Customer cancelled this order" : "You cancelled this order")}
                        </p>
                        {order.status === "declined" && (
                          <p className="text-sm whitespace-pre-wrap" style={{ color: `${INK}CC` }}>{order.decline_reason}</p>
                        )}
                        {order.refund_needed && (
                          <div className="flex items-start gap-1.5 mt-3 pt-3 border-t" style={{ borderColor: `${stamp.ink}30` }}>
                            <AlertTriangle size={13} className="mt-0.5 shrink-0" style={{ color: "#B5811E" }} />
                            <p className="text-xs font-medium" style={{ color: "#B5811E" }}>
                              {role === "owner"
                                ? "This order was already paid — process a manual M-Pesa refund to the customer."
                                : "You already paid for this order — the shop will refund you via M-Pesa shortly. Contact them if it doesn't arrive."}
                            </p>
                          </div>
                        )}
                      </div>
                    )}

                    {/* NOTES — CUSTOMER (editable) */}
                    {role === "customer" && (
                      <div className="mb-5">
                        {editingNotesId === order.id ? (
                          <div className="p-4 border rounded-lg" style={{ borderColor: "#B5811E40", background: "#B5811E0D" }}>
                            <label className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide mb-2" style={{ color: "#8A6316" }}>
                              <StickyNote size={13} /> Note for the shop
                            </label>
                            <textarea
                              value={noteDraft}
                              onChange={(e) => setNoteDraft(e.target.value)}
                              maxLength={500}
                              rows={3}
                              placeholder="Gate code, handling instructions, a stain to watch for..."
                              className="w-full text-sm border rounded-lg p-3 bg-white focus:outline-none focus:ring-2 resize-none"
                              style={{ borderColor: "#B5811E40" }}
                              autoFocus
                            />
                            <div className="flex items-center justify-between mt-2">
                              <span className="text-[11px]" style={{ color: "#8A631680" }}>{noteDraft.length}/500</span>
                              <div className="flex gap-2">
                                <button
                                  onClick={handleCancelEditNote}
                                  className="px-3 py-1.5 text-xs font-semibold hover:opacity-70"
                                  style={{ color: `${INK}80` }}
                                >
                                  Cancel
                                </button>
                                <button
                                  onClick={() => handleSaveNote(order.id)}
                                  disabled={savingNoteId === order.id}
                                  className="px-4 py-1.5 text-xs font-bold rounded-lg text-white transition disabled:opacity-50"
                                  style={{ background: "#B5811E" }}
                                >
                                  {savingNoteId === order.id ? "Saving..." : "Save note"}
                                </button>
                              </div>
                            </div>
                          </div>
                        ) : order.customer_notes ? (
                          <div className="p-4 border rounded-lg" style={{ borderColor: "#B5811E40", background: "#B5811E0D" }}>
                            <div className="flex items-start justify-between gap-2 mb-1.5">
                              <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide" style={{ color: "#8A6316" }}>
                                <StickyNote size={13} /> Your note
                              </p>
                              {activeTab !== "archived" &&
                                !NOTE_LOCKED.includes(order.status) && (
                                <button
                                  onClick={() => handleStartEditNote(order)}
                                  className="shrink-0 hover:opacity-70"
                                  style={{ color: "#8A6316" }}
                                  aria-label="Edit note"
                                >
                                  <Pencil size={13} />
                                </button>
                              )}
                            </div>
                            <p className="text-sm whitespace-pre-wrap" style={{ color: `${INK}CC` }}>{order.customer_notes}</p>
                          </div>
                        ) : (
                          activeTab !== "archived" &&
                          !NOTE_LOCKED.includes(order.status) && (
                            <button
                              onClick={() => handleStartEditNote(order)}
                              className="flex items-center gap-1.5 text-xs font-semibold hover:underline"
                              style={{ color: "#2B6FB4" }}
                            >
                              <StickyNote size={13} /> Add a note for the shop
                            </button>
                          )
                        )}
                      </div>
                    )}

                    {/* NOTES — OWNER (read-only, surfaced prominently since it needs action) */}
                    {role === "owner" && order.customer_notes && (
                      <div className="mb-5 p-4 border rounded-lg" style={{ borderColor: "#B5811E40", background: "#B5811E0D" }}>
                        <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide mb-1.5" style={{ color: "#8A6316" }}>
                          <StickyNote size={13} /> Customer note
                        </p>
                        <p className="text-sm whitespace-pre-wrap" style={{ color: `${INK}CC` }}>{order.customer_notes}</p>
                      </div>
                    )}

                    {/* WEIGH-IN — CUSTOMER: the shop hasn't weighed the laundry yet, so there's nothing to pay */}
                    {role === "customer" && activeTab === "active" && !isDeadEnd && awaitingWeighIn(order) && (
                      <div className="mb-5 p-4 border rounded-lg" style={{ borderColor: "#2B6FB440", background: "#2B6FB40D" }}>
                        <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide mb-1.5" style={{ color: "#2B6FB4" }}>
                          <Scale size={13} /> You pay after the weigh-in
                        </p>
                        <p className="text-sm" style={{ color: `${INK}CC` }}>
                          {order.status === "pending"
                            ? "Waiting for the shop to accept your order. They weigh your laundry when they collect it, and you pay the final price after that."
                            : "The shop weighs your laundry when they collect it. We'll notify you when the final price is ready, and you pay after that."}
                        </p>
                      </div>
                    )}

                    {/* WEIGH-IN — CUSTOMER: the weighed price is well above the estimate, so they decide */}
                    {role === "customer" && activeTab === "active" && !isDeadEnd && needsApproval(order) && (
                      <div className="mb-5 p-4 border rounded-lg" style={{ borderColor: "#B5811E40", background: "#B5811E0D" }}>
                        <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide mb-1.5" style={{ color: "#8A6316" }}>
                          <AlertTriangle size={13} /> The price changed
                        </p>
                        <p className="text-sm" style={{ color: `${INK}CC` }}>
                          The shop weighed your laundry at <strong>{formatKg(order.weight)}</strong>. That comes to{" "}
                          <strong>{kes(order.total_price)}</strong>
                          {change ? `, ${kes(change.diff)} more than your ${kes(order.estimated_total_price)} estimate (+${change.pct}%)` : ""}.
                        </p>
                        <p className="text-xs mt-2" style={{ color: `${INK}99` }}>
                          Accept the new price to pay, or cancel the order. Nothing is charged until you pay.
                        </p>
                        {acceptError.id === order.id && (
                          <p role="alert" className="text-xs mt-2" style={{ color: "#9C3B2E" }}>{acceptError.message}</p>
                        )}
                        <div className="grid grid-cols-2 gap-2 mt-3">
                          <button
                            onClick={() => handleCancelOrder(order.id)}
                            disabled={cancellingId === order.id || acceptingId === order.id}
                            className="min-h-[48px] py-3 text-sm font-semibold rounded-lg border transition disabled:opacity-50"
                            style={{ borderColor: "#9C3B2E40", color: "#9C3B2E" }}
                          >
                            {cancellingId === order.id ? "Cancelling..." : "Cancel order"}
                          </button>
                          <button
                            onClick={() => handleAcceptPrice(order.id)}
                            disabled={acceptingId === order.id || cancellingId === order.id}
                            className="min-h-[48px] py-3 text-sm font-bold rounded-lg text-white transition disabled:opacity-50"
                            style={{ background: "#3F6B47" }}
                          >
                            {acceptingId === order.id ? "Accepting..." : `Accept ${kes(order.total_price)}`}
                          </button>
                        </div>
                      </div>
                    )}

                    {/* PAYMENT — CUSTOMER ONLY. Quiet when settled, loud when action's needed. */}
                    {role === "customer" && activeTab === "active" && order.status !== "declined" && order.status !== "cancelled" && (
                      order.payment_status === "paid" ? (
                        <div className="flex items-center gap-1.5 mb-5 text-xs" style={{ color: "#3F6B47" }}>
                          <CheckCircle2 size={13} />
                          Paid{order.mpesa_transaction_code ? ` · M-Pesa ${order.mpesa_transaction_code}` : ""}
                        </div>
                      ) : !canPay(order) ? null : (
                        <div className="mb-5 p-4 border rounded-lg" style={{ borderColor: "#B5811E40", background: "#B5811E0D" }}>
                          <div className="flex items-center justify-between mb-3">
                            <span className="text-sm font-semibold flex items-center gap-1.5" style={{ color: INK }}>
                              <CreditCard size={14} style={{ color: `${INK}60` }} />
                              Payment
                            </span>
                            <span className="text-xs font-bold" style={{ fontFamily: TICKET_FONT, color: paymentInfo.ink }}>
                              {paymentInfo.label.toUpperCase()}
                            </span>
                          </div>
                          <button
                            onClick={() => handlePay(order.id)}
                            disabled={payingOrderId === order.id || pollingOrderId === order.id}
                            className="w-full text-white text-sm font-bold py-3 rounded-lg transition disabled:opacity-50"
                            style={{ background: "#3F6B47" }}
                          >
                            {payingOrderId === order.id ? "Sending prompt..."
                              : pollingOrderId === order.id ? "Waiting for payment..."
                              : "Pay with M-Pesa"}
                          </button>
                          {paymentMessage && (
                            <p className="text-xs mt-2.5 text-center" style={{ color: `${INK}80` }}>{paymentMessage}</p>
                          )}
                        </div>
                      )
                    )}

                    {/* WEIGH-IN — OWNER: enter the real weight once the laundry is collected */}
                    {role === "owner" && activeTab !== "archived" && ["confirmed", "picked_up"].includes(order.status) && isWeighInOrder(order) && (
                      <WeighInPanel order={order} onWeighed={mergeOrder} />
                    )}

                    {/* OWNER STATUS BUTTONS — the primary thing an owner acts on */}
                    {role === "owner" && activeTab !== "archived" && order.status !== "declined" && order.status !== "cancelled" && (
                      <div className="flex flex-wrap items-center gap-2 mb-3">
                        {order.status === "pending" && (
                          <>
                            <button onClick={() => handleStatusUpdate(order.id, "confirmed")}
                              className="px-4 py-2 text-xs font-bold rounded-lg text-white capitalize transition"
                              style={{ background: "#2B6FB4" }}>
                              <ThumbsUp size={11} className="inline mr-1" /> Accept
                            </button>
                            <button onClick={() => handleStartDecline(order)}
                              className="px-4 py-2 text-xs font-bold rounded-lg capitalize transition border"
                              style={{ borderColor: "#9C3B2E40", color: "#9C3B2E" }}>
                              <XCircle size={11} className="inline mr-1" /> Decline
                            </button>
                          </>
                        )}

                        {order.status === "confirmed" && (
                          <>
                            <button onClick={() => handleStatusUpdate(order.id, "picked_up")}
                              className="px-4 py-2 text-xs font-bold rounded-lg text-white capitalize transition"
                              style={{ background: "#6D5BD0" }}>
                              <Package size={11} className="inline mr-1" /> Mark Picked Up
                            </button>
                            {canStartWashing(order) && (
                              <button onClick={() => handleStatusUpdate(order.id, "washing")}
                                className="px-4 py-2 text-xs font-bold rounded-lg text-white capitalize transition"
                                style={{ background: "#1C6E8C" }}>
                                <Droplets size={11} className="inline mr-1" /> Start Washing
                              </button>
                            )}
                            <button onClick={() => handleStartDecline(order)}
                              className="px-4 py-2 text-xs font-bold rounded-lg capitalize transition border"
                              style={{ borderColor: "#9C3B2E40", color: "#9C3B2E" }}>
                              <XCircle size={11} className="inline mr-1" /> Decline
                            </button>
                          </>
                        )}

                        {order.status === "picked_up" && canStartWashing(order) && (
                          <button onClick={() => handleStatusUpdate(order.id, "washing")}
                            className="px-4 py-2 text-xs font-bold rounded-lg text-white capitalize transition"
                            style={{ background: "#1C6E8C" }}>
                            <Droplets size={11} className="inline mr-1" /> Start Washing
                          </button>
                        )}

                        {order.status === "washing" && (
                          <button onClick={() => handleStatusUpdate(order.id, "completed")}
                            className="px-4 py-2 text-xs font-bold rounded-lg text-white capitalize transition"
                            style={{ background: "#3F6B47" }}>
                            <CheckCircle2 size={11} className="inline mr-1" /> Mark Completed
                          </button>
                        )}

                        {order.status === "completed" && (
                          <>
                            <button onClick={() => handleStatusUpdate(order.id, "out_for_delivery")}
                              className="px-4 py-2 text-xs font-bold rounded-lg text-white capitalize transition"
                              style={{ background: "#C2410C" }}>
                              <Truck size={11} className="inline mr-1" /> Out For Delivery
                            </button>
                            <button onClick={() => handleStatusUpdate(order.id, "delivered")}
                              className="px-4 py-2 text-xs font-bold rounded-lg text-white capitalize transition"
                              style={{ background: "#047857" }}>
                              <PackageCheck size={11} className="inline mr-1" /> Mark Delivered
                            </button>
                          </>
                        )}

                        {order.status === "out_for_delivery" && (
                          <button onClick={() => handleStatusUpdate(order.id, "delivered")}
                            className="px-4 py-2 text-xs font-bold rounded-lg text-white capitalize transition"
                            style={{ background: "#047857" }}>
                            <PackageCheck size={11} className="inline mr-1" /> Mark Delivered
                          </button>
                        )}

                        {order.status === "delivered" && !order.owner_archived && (
                          <button onClick={() => handleArchive(order.id)}
                            className="ml-auto flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-lg text-white transition"
                            style={{ background: INK }}>
                            <Archive size={12} /> Archive
                          </button>
                        )}
                      </div>
                    )}

                    {/* DECLINE — inline reason form */}
                    {role === "owner" && decliningOrderId === order.id && (
                      <div className="mb-5 p-4 border rounded-lg" style={{ borderColor: "#9C3B2E40", background: "#9C3B2E0D" }}>
                        <label className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide mb-2" style={{ color: "#9C3B2E" }}>
                          <XCircle size={13} /> Reason for declining (required)
                        </label>
                        <textarea
                          value={declineReasonDraft}
                          onChange={(e) => setDeclineReasonDraft(e.target.value)}
                          maxLength={500}
                          rows={3}
                          placeholder="e.g. Fully booked today, can't handle this fabric type... The customer will see this."
                          className="w-full text-sm border rounded-lg p-3 bg-white focus:outline-none focus:ring-2 resize-none"
                          style={{ borderColor: "#9C3B2E40" }}
                          autoFocus
                        />
                        <div className="flex items-center justify-between mt-2">
                          <span className="text-[11px]" style={{ color: "#9C3B2E80" }}>{declineReasonDraft.length}/500</span>
                          <div className="flex gap-2">
                            <button
                              onClick={handleCancelDecline}
                              className="px-3 py-1.5 text-xs font-semibold hover:opacity-70"
                              style={{ color: `${INK}80` }}
                            >
                              Cancel
                            </button>
                            <button
                              onClick={() => handleSubmitDecline(order.id)}
                              disabled={decliningSubmitId === order.id}
                              className="px-4 py-1.5 text-xs font-bold rounded-lg text-white transition disabled:opacity-50"
                              style={{ background: "#9C3B2E" }}
                            >
                              {decliningSubmitId === order.id ? "Declining..." : "Confirm decline"}
                            </button>
                          </div>
                        </div>
                        {declineError && (
                          <p className="text-xs mt-2" style={{ color: "#9C3B2E" }}>{declineError}</p>
                        )}
                      </div>
                    )}

                    {/* CUSTOMER CANCEL — only before washing starts */}
                    {role === "customer" && activeTab === "active" &&
                      (order.status === "pending" || order.status === "confirmed") && !needsApproval(order) && (
                      <div className="mb-5">
                        <button
                          onClick={() => handleCancelOrder(order.id)}
                          disabled={cancellingId === order.id}
                          className="flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-lg border transition disabled:opacity-50"
                          style={{ borderColor: "#9C3B2E40", color: "#9C3B2E" }}
                        >
                          <Ban size={14} /> {cancellingId === order.id ? "Cancelling..." : "Cancel Order"}
                        </button>
                      </div>
                    )}

                    {/* OWNER ARCHIVE — declined/cancelled orders (no further status actions apply) */}
                    {role === "owner" && activeTab !== "archived" &&
                      (order.status === "declined" || order.status === "cancelled") && !order.owner_archived && (
                      <div className="mb-5">
                        <button onClick={() => handleArchive(order.id)}
                          className="flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-lg text-white transition"
                          style={{ background: INK }}>
                          <Archive size={14} /> Archive Order
                        </button>
                      </div>
                    )}

                    {/* CUSTOMER ARCHIVE */}
                    {role === "customer" && activeTab !== "archived" &&
                      (order.status === "delivered" || order.status === "declined" || order.status === "cancelled") && !order.customer_archived && (
                      <div className="mb-5">
                        <button onClick={() => handleArchive(order.id)}
                          className="flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-lg text-white transition"
                          style={{ background: INK }}>
                          <Archive size={14} /> Archive Order
                        </button>
                      </div>
                    )}

                    {/* BOOK AGAIN */}
                    {role === "customer" && activeTab === "archived" && (
                      <div className="mb-5">
                        <button onClick={() => handleBookAgain(order)}
                          className="flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-lg text-white transition"
                          style={{ background: "#2B6FB4" }}>
                          <RotateCcw size={14} /> Book Again
                        </button>
                      </div>
                    )}

                    {/* ⭐ RATE THIS ORDER — customer, completed orders only */}
                    {role === "customer" && ["completed", "delivered"].includes(order.status) && (
                      <div className="mb-5">
                        {order.has_review ? (
                          <div className="flex items-center gap-1.5 text-xs font-medium" style={{ color: "#B5811E" }}>
                            {[1, 2, 3, 4, 5].map((n) => (
                              <Star key={n} size={14} fill="#B5811E" style={{ color: "#B5811E" }} />
                            ))}
                            <span style={{ color: `${INK}70` }} className="ml-1">You rated this shop</span>
                          </div>
                        ) : reviewingOrderId === order.id ? (
                          <div className="p-4 border rounded-lg" style={{ borderColor: "#B5811E40", background: "#B5811E0D" }}>
                            <p className="text-xs font-bold uppercase tracking-wide mb-2" style={{ color: "#8A6316" }}>
                              How was this order?
                            </p>
                            <div className="flex items-center gap-1 mb-3">
                              {[1, 2, 3, 4, 5].map((n) => (
                                <button
                                  key={n}
                                  type="button"
                                  onMouseEnter={() => setReviewHoverRating(n)}
                                  onMouseLeave={() => setReviewHoverRating(0)}
                                  onClick={() => setReviewRatingDraft(n)}
                                  className="p-0.5"
                                  aria-label={`${n} star${n > 1 ? "s" : ""}`}
                                >
                                  <Star
                                    size={24}
                                    fill={(reviewHoverRating || reviewRatingDraft) >= n ? "#B5811E" : "none"}
                                    style={{ color: "#B5811E" }}
                                  />
                                </button>
                              ))}
                            </div>
                            <textarea
                              value={reviewCommentDraft}
                              onChange={(e) => setReviewCommentDraft(e.target.value)}
                              maxLength={1000}
                              rows={2}
                              placeholder="Anything worth mentioning? (optional)"
                              className="w-full text-sm border rounded-lg p-3 bg-white focus:outline-none focus:ring-2 resize-none"
                              style={{ borderColor: "#B5811E40" }}
                            />
                            {reviewError && (
                              <p className="text-xs mt-2" style={{ color: "#9C3B2E" }}>{reviewError}</p>
                            )}
                            <div className="flex gap-2 mt-2">
                              <button
                                onClick={() => handleSubmitReview(order.id)}
                                disabled={submittingReviewId === order.id}
                                className="px-4 py-1.5 text-xs font-bold rounded-lg text-white transition disabled:opacity-50"
                                style={{ background: "#B5811E" }}
                              >
                                {submittingReviewId === order.id ? "Submitting..." : "Submit rating"}
                              </button>
                              <button
                                onClick={handleCancelReview}
                                disabled={submittingReviewId === order.id}
                                className="px-3 py-1.5 text-xs font-semibold hover:opacity-70"
                                style={{ color: `${INK}80` }}
                              >
                                Cancel
                              </button>
                            </div>
                          </div>
                        ) : (
                          <button
                            onClick={() => handleStartReview(order)}
                            className="flex items-center gap-1.5 text-xs font-semibold hover:underline"
                            style={{ color: "#B5811E" }}
                          >
                            <Star size={13} /> Rate this order
                          </button>
                        )}
                      </div>
                    )}

                                        {/* ============================================ */}
                    {/* DETAILS DISCLOSURE — timeline only, tucked away */}
                    {/* ============================================ */}
                    {hasTimelineExtras && (
                      <div className="pt-4 border-t border-solid" style={{ borderColor: `${INK}20` }}>
                        <button
                          onClick={() => toggleExpanded(order.id)}
                          className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest"
                          style={{ fontFamily: TICKET_FONT, color: `${INK}60` }}
                        >
                          <ChevronDown size={13} style={{ transform: isExpanded ? "rotate(180deg)" : "none", transition: "transform 0.15s" }} />
                          {isExpanded ? "Hide timeline" : "Show timeline"}
                        </button>

                        {isExpanded && (
                          <div className="mt-4 space-y-5">

                            {/* TIMELINE — printed like a stamped log */}
                            <div>
                              <p className="text-[11px] font-bold uppercase tracking-widest mb-3" style={{ fontFamily: TICKET_FONT, color: `${INK}50` }}>
                                Timeline
                              </p>
                              <div className="space-y-0">
                                {[
                                  { key: "placed", label: "Order placed", time: order.created_at, ink: "#2B6FB4", icon: <Package size={11} /> },
                                  order.confirmed_at && { key: "confirmed", label: "Confirmed by shop", time: order.confirmed_at, ink: "#2B6FB4", icon: <ThumbsUp size={11} /> },
                                  order.weighed_at && { key: "weighed", label: "Laundry weighed", time: order.weighed_at, ink: "#1C6E8C", icon: <Scale size={11} /> },
                                  order.picked_up_at && { key: "picked_up", label: "Laundry picked up", time: order.picked_up_at, ink: "#6D5BD0", icon: <Package size={11} /> },
                                  order.washing_at && { key: "washing", label: "Washing started", time: order.washing_at, ink: "#1C6E8C", icon: <Droplets size={11} /> },
                                  order.completed_at && { key: "completed", label: "Completed", time: order.completed_at, ink: "#3F6B47", icon: <CheckCircle2 size={11} /> },
                                  order.out_for_delivery_at && { key: "out_for_delivery", label: "Out for delivery", time: order.out_for_delivery_at, ink: "#C2410C", icon: <Truck size={11} /> },
                                  order.delivered_at && { key: "delivered", label: "Delivered", time: order.delivered_at, ink: "#047857", icon: <PackageCheck size={11} /> },
                                  order.declined_at && { key: "declined", label: "Declined", time: order.declined_at, ink: "#9C3B2E", icon: <XCircle size={11} /> },
                                  order.cancelled_at && { key: "cancelled", label: "Cancelled", time: order.cancelled_at, ink: "#6B675D", icon: <Ban size={11} /> },
                                ].filter(Boolean).sort((a, b) => new Date(a.time) - new Date(b.time)).map((step, i, arr) => (
                                  <div key={step.key} className="flex gap-3">
                                    <div className="flex flex-col items-center">
                                      <div className="w-6 h-6 rounded-full border-2 flex items-center justify-center shrink-0" style={{ borderColor: step.ink, color: step.ink }}>
                                        {step.icon}
                                      </div>
                                      {i < arr.length - 1 && (
                                        <div className="w-0.5 flex-1 my-1" style={{ background: `${INK}20` }} />
                                      )}
                                    </div>
                                    <div className={`${i < arr.length - 1 ? "pb-4" : ""} flex-1 pt-0.5`}>
                                      <p className="text-xs font-semibold" style={{ color: INK }}>{step.label}</p>
                                      <p className="text-xs mt-0.5" style={{ fontFamily: TICKET_FONT, color: `${INK}70` }}>{formatTime(step.time)}</p>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>

                          </div>
                        )}
                      </div>
                    )}

                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export default Orders;
