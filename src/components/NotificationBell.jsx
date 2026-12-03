import { useCallback, useContext, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Bell, ThumbsUp, Droplets, CheckCircle2, XCircle, Ban, Star, ArrowDownLeft, Wallet, Scale, AlertTriangle,
  Package, Truck, PackageCheck, Trash2, CheckCheck,
} from "lucide-react";
import { AuthContext } from "../context/AuthContext";
import {
  getNotifications, getUnreadCount, markNotificationsRead, markNotificationRead,
  deleteNotification, clearNotifications,
} from "../api";
import { dedupeById } from "./walletFormat";
import { badgeText, notificationInk, notificationTarget, timeAgo } from "./notificationFormat";

const EMPTY_LIST = { items: [], page: 1, hasMore: false, loading: false, loadingMore: false, error: "" };

function TypeIcon({ type }) {
  switch (type) {
    case "order_confirmed": return <ThumbsUp size={15} />;
    case "order_picked_up": return <Package size={15} />;
    case "order_washing": return <Droplets size={15} />;
    case "order_delivering": return <Truck size={15} />;
    case "order_delivered": return <PackageCheck size={15} />;
    case "order_completed": return <CheckCircle2 size={15} />;
    case "order_declined": return <XCircle size={15} />;
    case "order_cancelled": return <Ban size={15} />;
    case "new_review": return <Star size={15} />;
    case "order_weighed": return <Scale size={15} />;
    case "price_approval": return <AlertTriangle size={15} />;
    case "price_accepted": return <ThumbsUp size={15} />;
    case "wallet_credited": return <ArrowDownLeft size={15} />;
    case "payout_approved":
    case "payout_paid":
    case "payout_rejected":
    case "payout_failed":
      return <Wallet size={15} />;
    default: return <Bell size={15} />;
  }
}

function Spinner() {
  return (
    <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
    </svg>
  );
}

const TOOL_BTN =
  "inline-flex items-center gap-1.5 min-h-[40px] px-3 rounded-lg text-xs font-bold transition disabled:opacity-40 disabled:cursor-not-allowed";

/**
 * tone      "dark" for a dark bar (white icon) · default for light backgrounds
 * onSelect  (notification, target) => void. Optional: the dashboard uses it to switch its own view.
 *           Without it the bell navigates (owners -> /dashboard with state.view, customers -> /orders).
 *
 * Reading and deleting are the person's choice:
 *   tap a notification   -> it is marked read, and you go to what it is about
 *   Mark all read        -> every notification becomes read
 *   Delete read          -> removes the ones already read (unread ones stay)
 *   Delete all           -> removes everything
 *   trash icon on a row  -> removes just that one
 * Both bulk deletes ask first, because they can't be undone.
 */
function NotificationBell({ tone = "light", onSelect }) {
  const { token, user } = useContext(AuthContext);
  const navigate = useNavigate();

  const [unread, setUnread] = useState(0);
  const [open, setOpen] = useState(false);
  const [list, setList] = useState(EMPTY_LIST);
  const [confirm, setConfirm] = useState(null); // "read" | "all" | null
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");

  const refreshUnread = useCallback(async () => {
    try {
      const data = await getUnreadCount();
      setUnread(Number(data.count) || 0);
    } catch {
      // keep the last number; the next tick will try again
    }
  }, []);

  // Badge: check on mount, then every 30s.
  useEffect(() => {
    if (!token) return undefined;
    refreshUnread();
    const id = setInterval(refreshUnread, 30000);
    return () => clearInterval(id);
  }, [token, refreshUnread]);

  // Escape closes the confirmation first, then the panel.
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key !== "Escape") return;
      if (confirm) setConfirm(null);
      else setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, confirm]);

  const loadFirstPage = useCallback(async () => {
    setList((l) => ({ ...l, loading: true, error: "" }));
    try {
      const data = await getNotifications(1);
      setList({
        items: data.results ?? data,
        page: 1,
        hasMore: Boolean(data.next),
        loading: false,
        loadingMore: false,
        error: "",
      });
      if (data.unread_count !== undefined) setUnread(Number(data.unread_count) || 0);
    } catch (err) {
      console.error("Notifications load failed:", err.response?.data || err.message);
      setList((l) => ({ ...l, loading: false, error: "Couldn't load your notifications." }));
    }
  }, []);

  const openPanel = () => {
    setNotice("");
    setConfirm(null);
    setOpen(true);
    loadFirstPage();
  };

  const loadMore = async () => {
    setList((l) => ({ ...l, loadingMore: true }));
    try {
      const data = await getNotifications(list.page + 1);
      setList((l) => ({
        ...l,
        items: dedupeById([...l.items, ...(data.results ?? data)]),
        page: l.page + 1,
        hasMore: Boolean(data.next),
        loadingMore: false,
      }));
    } catch (err) {
      console.error("Notifications load more failed:", err.response?.data || err.message);
      setList((l) => ({ ...l, loadingMore: false }));
    }
  };

  // ---------- tapping one: mark it read, then go to what it is about ----------
  const select = (notification) => {
    setOpen(false);

    if (!notification.is_read) {
      setList((l) => ({ ...l, items: l.items.map((n) => (n.id === notification.id ? { ...n, is_read: true } : n)) }));
      setUnread((u) => Math.max(0, u - 1));
      markNotificationRead(notification.id).catch(refreshUnread);
    }

    const target = notificationTarget(notification, user?.role);
    if (onSelect) {
      onSelect(notification, target);
    } else if (target.kind === "view") {
      navigate(target.to, { state: { view: target.view } });
    } else {
      navigate(target.to);
    }
  };

  // ---------- mark all read ----------
  const markAllRead = async () => {
    setBusy(true);
    setNotice("");
    try {
      await markNotificationsRead();
      setList((l) => ({ ...l, items: l.items.map((n) => ({ ...n, is_read: true })) }));
      setUnread(0);
    } catch {
      setNotice("Couldn't mark them as read. Try again.");
    } finally {
      setBusy(false);
    }
  };

  // ---------- delete one ----------
  const removeOne = async (notification) => {
    setNotice("");
    setList((l) => ({ ...l, items: l.items.filter((n) => n.id !== notification.id) }));
    if (!notification.is_read) setUnread((u) => Math.max(0, u - 1));
    try {
      await deleteNotification(notification.id);
    } catch (err) {
      if (err.response?.status === 404) return; // already gone
      setNotice("Couldn't delete that notification. Try again.");
      loadFirstPage();
    }
  };

  // ---------- delete the read ones, or all ----------
  const runClear = async () => {
    const scope = confirm;
    setConfirm(null);
    setBusy(true);
    setNotice("");
    try {
      const res = await clearNotifications(scope);
      setUnread(Number(res.unread_count) || 0);
      await loadFirstPage();
    } catch {
      setNotice("Couldn't delete the notifications. Try again.");
    } finally {
      setBusy(false);
    }
  };

  if (!token) return null;

  const badge = badgeText(unread);
  const dark = tone === "dark";
  const hasRead = list.items.some((n) => n.is_read) || list.hasMore;

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => (open ? setOpen(false) : openPanel())}
        aria-label={unread > 0 ? `Notifications, ${unread} unread` : "Notifications"}
        aria-expanded={open}
        aria-haspopup="dialog"
        className={`relative w-11 h-11 flex items-center justify-center rounded-lg transition ${
          dark ? "text-white hover:bg-white/10" : "text-slate-700 hover:bg-slate-100"
        }`}
      >
        <Bell size={21} />
        {badge && (
          <span className="absolute top-1 right-0.5 min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-bold flex items-center justify-center text-white bg-red-600">
            {badge}
          </span>
        )}
      </button>

      {open && (
        <>
          {/* click-away layer */}
          <div className="fixed inset-0 z-[60]" onClick={() => setOpen(false)} aria-hidden="true" />

          <div
            role="dialog"
            aria-label="Notifications"
            className="fixed inset-x-3 top-16 z-[70] md:absolute md:inset-x-auto md:right-0 md:top-full md:mt-2 md:w-[26rem] max-h-[75vh] flex flex-col rounded-2xl border border-blue-100 bg-white shadow-xl"
          >
            {/* TITLE + TOOLS */}
            <div className="px-4 pt-4 pb-3 border-b border-blue-100 shrink-0">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-base font-extrabold text-slate-900">Notifications</h2>
                {unread > 0 && (
                  <span className="rounded-full bg-blue-50 text-blue-700 text-xs font-bold px-2.5 py-1">{unread} unread</span>
                )}
              </div>

              <div className="flex flex-wrap gap-2 mt-3">
                <button
                  type="button"
                  onClick={markAllRead}
                  disabled={busy || unread === 0}
                  className={`${TOOL_BTN} border border-blue-200 text-blue-700 hover:bg-blue-50`}
                >
                  <CheckCheck size={14} /> Mark all read
                </button>
                <button
                  type="button"
                  onClick={() => setConfirm("read")}
                  disabled={busy || !hasRead}
                  className={`${TOOL_BTN} border border-slate-200 text-slate-700 hover:bg-slate-50`}
                >
                  <Trash2 size={14} /> Delete read
                </button>
                <button
                  type="button"
                  onClick={() => setConfirm("all")}
                  disabled={busy || list.items.length === 0}
                  className={`${TOOL_BTN} border border-red-200 text-red-700 hover:bg-red-50`}
                >
                  <Trash2 size={14} /> Delete all
                </button>
              </div>

              {confirm && (
                <div role="alertdialog" aria-label="Confirm delete" className="mt-3 rounded-xl border border-red-200 bg-red-50 p-3">
                  <p className="text-sm font-semibold text-slate-900">
                    {confirm === "all" ? "Delete all your notifications?" : "Delete the notifications you've already read?"}
                  </p>
                  <p className="text-xs text-slate-600 mt-0.5">This can't be undone.</p>
                  <div className="flex gap-2 mt-3">
                    <button
                      type="button"
                      onClick={() => setConfirm(null)}
                      className="min-h-[40px] px-4 rounded-lg border border-slate-300 bg-white text-sm font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={runClear}
                      className="min-h-[40px] px-4 rounded-lg bg-red-600 text-sm font-bold text-white hover:bg-red-700"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              )}

              {notice && (
                <p role="alert" className="mt-3 text-xs font-medium text-red-600">{notice}</p>
              )}
            </div>

            {/* THE LIST */}
            <div className="overflow-y-auto overscroll-contain">
              {list.loading && list.items.length === 0 ? (
                <div className="p-8 flex justify-center text-slate-500"><Spinner /></div>
              ) : list.error ? (
                <div className="p-6 text-center">
                  <p className="text-sm text-red-600">{list.error}</p>
                  <button
                    type="button"
                    onClick={loadFirstPage}
                    className="mt-3 min-h-[44px] px-5 rounded-lg bg-blue-600 text-white text-sm font-bold hover:bg-blue-700"
                  >
                    Try again
                  </button>
                </div>
              ) : list.items.length === 0 ? (
                <p className="p-8 text-center text-sm text-slate-500">
                  Nothing yet. Order and payout updates show up here.
                </p>
              ) : (
                <ul>
                  {list.items.map((n) => {
                    const ink = notificationInk(n.notif_type);
                    return (
                      <li key={n.id} className="flex items-stretch border-b border-blue-100 last:border-b-0">
                        <button
                          type="button"
                          onClick={() => select(n)}
                          className={`flex-1 min-w-0 min-h-[56px] flex items-start gap-3 pl-4 pr-2 py-3 text-left hover:bg-blue-50 ${
                            n.is_read ? "" : "bg-blue-50/60"
                          }`}
                        >
                          <span
                            className="w-8 h-8 mt-0.5 rounded-full border-2 flex items-center justify-center shrink-0"
                            style={{ borderColor: ink, color: ink }}
                          >
                            <TypeIcon type={n.notif_type} />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className={`block text-sm break-words text-slate-900 ${n.is_read ? "font-medium" : "font-bold"}`}>
                              {n.message}
                            </span>
                            <span className="block text-xs mt-0.5 text-slate-500">{timeAgo(n.created_at)}</span>
                          </span>
                          {!n.is_read && (
                            <span className="w-2 h-2 mt-2 rounded-full shrink-0 bg-blue-600" aria-label="Unread" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => removeOne(n)}
                          aria-label="Delete notification"
                          className="shrink-0 w-11 flex items-center justify-center text-slate-400 hover:text-red-600 hover:bg-red-50 transition"
                        >
                          <Trash2 size={16} />
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}

              {list.hasMore && (
                <div className="p-3">
                  <button
                    type="button"
                    onClick={loadMore}
                    disabled={list.loadingMore}
                    className="w-full min-h-[44px] rounded-lg border-2 border-blue-200 text-blue-700 text-sm font-bold flex items-center justify-center gap-2 hover:bg-blue-50 disabled:opacity-60"
                  >
                    {list.loadingMore ? (<><Spinner /> Loading…</>) : "Load more"}
                  </button>
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export default NotificationBell;
