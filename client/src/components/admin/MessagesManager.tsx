import { useState, useMemo, useEffect } from "react";
import { Mail, MailOpen, Trash2, Search, X, AlertTriangle, Eye } from "lucide-react";
import { api, ApiClientError } from "@/lib/api";
import { LoadingState, ErrorState, EmptyState } from "@/components/StateViews";
import { useFetch } from "@/hooks/useFetch";
import type { ContactMessage } from "@/types";


export default function MessagesManager() {
  const { data, loading, error, retry } = useFetch<ContactMessage[]>(
    () => api.get<ContactMessage[]>("/contact"),
    []
  );

  const [searchQuery, setSearchQuery] = useState("");
  const [filterMode, setFilterMode] = useState<"all" | "unread">("all");
  const [viewingMsg, setViewingMsg] = useState<ContactMessage | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ContactMessage | null>(null);

  // Escape listener
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        if (viewingMsg) setViewingMsg(null);
        if (deleteTarget) setDeleteTarget(null);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [viewingMsg, deleteTarget]);

  const filteredMessages = useMemo(() => {
    if (!data) return [];
    return data.filter((msg) => {
      const matchesFilter = filterMode === "all" || (filterMode === "unread" && !msg.read);
      const q = searchQuery.toLowerCase();
      const matchesSearch =
        !q ||
        msg.name.toLowerCase().includes(q) ||
        msg.email.toLowerCase().includes(q) ||
        msg.subject.toLowerCase().includes(q) ||
        msg.message.toLowerCase().includes(q);
      return matchesFilter && matchesSearch;
    });
  }, [data, searchQuery, filterMode]);

  async function toggleRead(msg: ContactMessage) {
    try {
      await api.patch(`/contact/${msg._id}/read`, { read: !msg.read });
      if (viewingMsg && viewingMsg._id === msg._id) {
        setViewingMsg({ ...viewingMsg, read: !msg.read });
      }
      retry();
    } catch (err) {
      alert(err instanceof ApiClientError ? err.message : "Failed to update message.");
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    try {
      await api.delete(`/contact/${deleteTarget._id}`);
      setDeleteTarget(null);
      if (viewingMsg && viewingMsg._id === deleteTarget._id) setViewingMsg(null);
      retry();
    } catch (err) {
      alert(err instanceof ApiClientError ? err.message : "Failed to delete message.");
    }
  }

  function openDetail(msg: ContactMessage) {
    setViewingMsg(msg);
    if (!msg.read) {
      toggleRead(msg);
    }
  }

  const unreadCount = data?.filter((m) => !m.read).length ?? 0;

  return (
    <div>
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-5">
        <div>
          <h2 className="text-lg font-bold text-slate-800 dark:text-slate-100">Contact Messages</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {unreadCount > 0 ? `${unreadCount} unread message(s)` : "All messages read"}
          </p>
        </div>
      </div>

      {/* Search & Filter Bar */}
      {data && data.length > 0 && (
        <div className="flex flex-wrap items-center gap-3 mb-5 p-3 rounded-xl bg-slate-100 dark:bg-slate-800/50">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              placeholder="Search sender, email, subject..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
          </div>

          <div className="flex items-center gap-1.5 bg-white dark:bg-slate-900 p-1 rounded-lg border border-slate-200 dark:border-slate-700">
            <button
              onClick={() => setFilterMode("all")}
              className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors ${
                filterMode === "all"
                  ? "bg-brand-600 text-white"
                  : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              }`}
            >
              All ({data.length})
            </button>
            <button
              onClick={() => setFilterMode("unread")}
              className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors ${
                filterMode === "unread"
                  ? "bg-brand-600 text-white"
                  : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              }`}
            >
              Unread ({unreadCount})
            </button>
          </div>
        </div>
      )}

      {loading && <LoadingState label="Loading messages..." />}
      {error && <ErrorState message="Unable to load messages." onRetry={retry} />}
      {!loading && !error && (data?.length ?? 0) === 0 && <EmptyState label="No messages received yet." />}
      {!loading && !error && (data?.length ?? 0) > 0 && filteredMessages.length === 0 && (
        <EmptyState label="No matching messages found." />
      )}

      {!loading && !error && filteredMessages.length > 0 && (
        <div className="space-y-2">
          {filteredMessages.map((msg) => (
            <div
              key={msg._id}
              className={`p-4 rounded-xl border transition-all ${
                msg.read
                  ? "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900"
                  : "border-brand-300 dark:border-brand-700 bg-brand-50/50 dark:bg-brand-900/10 shadow-sm"
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 cursor-pointer flex-1" onClick={() => openDetail(msg)}>
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-bold text-slate-800 dark:text-slate-100 truncate">{msg.subject}</p>
                    {!msg.read && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-brand-600 text-white">
                        New
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    <span className="font-medium text-slate-700 dark:text-slate-300">{msg.name}</span> ({msg.email}) ·{" "}
                    {new Date(msg.createdAt).toLocaleString(undefined, {
                      dateStyle: "medium",
                      timeStyle: "short",
                    })}
                  </p>
                  <p className="mt-2 text-xs text-slate-600 dark:text-slate-400 line-clamp-2 leading-relaxed">
                    {msg.message}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    onClick={() => openDetail(msg)}
                    className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-brand-600 transition-colors"
                    aria-label="View message"
                  >
                    <Eye className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => toggleRead(msg)}
                    className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-brand-600 transition-colors"
                    aria-label={msg.read ? "Mark unread" : "Mark read"}
                  >
                    {msg.read ? <Mail className="w-4 h-4" /> : <MailOpen className="w-4 h-4 text-brand-600" />}
                  </button>
                  <button
                    onClick={() => setDeleteTarget(msg)}
                    className="p-2 rounded-lg text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                    aria-label="Delete"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Full Message Detail Modal */}
      {viewingMsg && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4"
          onClick={() => setViewingMsg(null)}
        >
          <div
            className="w-full max-w-lg rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800 mb-4">
              <div>
                <h3 className="font-bold text-lg text-slate-900 dark:text-white">{viewingMsg.subject}</h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  {new Date(viewingMsg.createdAt).toLocaleString()}
                </p>
              </div>
              <button
                onClick={() => setViewingMsg(null)}
                className="p-1.5 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <span className="text-xs font-semibold text-slate-400 uppercase">From</span>
                <p className="text-sm font-medium text-slate-800 dark:text-slate-100">
                  {viewingMsg.name} &lt;{viewingMsg.email}&gt;
                </p>
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
                <span className="text-xs font-semibold text-slate-400 uppercase">Message</span>
                <p className="mt-1.5 text-sm text-slate-700 dark:text-slate-300 whitespace-pre-wrap leading-relaxed bg-slate-50 dark:bg-slate-800/40 p-4 rounded-xl border border-slate-200 dark:border-slate-800">
                  {viewingMsg.message}
                </p>
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <a
                href={`mailto:${viewingMsg.email}?subject=Re: ${encodeURIComponent(viewingMsg.subject)}`}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-brand-600 hover:bg-brand-700 text-white"
              >
                <Mail className="w-4 h-4" /> Reply via Email
              </a>
              <button
                onClick={() => setDeleteTarget(viewingMsg)}
                className="px-3 py-2 rounded-xl text-xs font-semibold text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20"
              >
                Delete Message
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4"
          onClick={() => setDeleteTarget(null)}
        >
          <div
            className="w-full max-w-sm rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 text-red-600 dark:text-red-400 mb-3">
              <AlertTriangle className="w-6 h-6" />
              <h3 className="font-bold text-lg text-slate-900 dark:text-white">Confirm Delete</h3>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed mb-6">
              Delete message from <span className="font-bold">{deleteTarget.name}</span>? This action cannot be undone.
            </p>
            <div className="flex items-center justify-end gap-3">
              <button
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                onClick={confirmDelete}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-red-600 hover:bg-red-700 text-white shadow-md shadow-red-600/20"
              >
                Delete Permanently
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

