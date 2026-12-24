import { useCallback, useEffect, useRef, useState } from 'react';
import { Headphones, Image as ImageIcon, Send, Store, User, X } from 'lucide-react';
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from '../../core/components/StateViews';
import { formatDateTime } from '../../core/utils/formatters';
import { CsMessageItem, CsThreadItem, csChatApi } from './csChatApi';

export function CsChatPage() {
  const [threads, setThreads] = useState<CsThreadItem[]>([]);
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [messages, setMessages] = useState<CsMessageItem[]>([]);
  const [filterMode, setFilterMode] = useState<'ALL' | 'STORES'>('ALL');
  const [replyText, setReplyText] = useState('');
  const [replyImage, setReplyImage] = useState<string | null>(null);
  const [previewImg, setPreviewImg] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const loadThreads = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setError(null);
    try {
      const list = await csChatApi.fetchThreads();
      setThreads(list);
      setSelectedUserId((prev) =>
        prev && list.some((t) => t.user_id === prev)
          ? prev
          : list[0]?.user_id ?? null
      );
    } catch (err) {
      if (!silent) {
        setError(err instanceof Error ? err.message : 'Gagal memuat chat CS');
      }
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  const loadMessages = useCallback(async (userId: string) => {
    try {
      const rows = await csChatApi.fetchMessages(userId);
      setMessages(rows);
      setThreads((prev) =>
        prev.map((t) =>
          t.user_id === userId ? { ...t, unread_count: 0 } : t
        )
      );
    } catch {
      // Abaikan error polling sementara
    }
  }, []);

  useEffect(() => {
    void loadThreads();
  }, [loadThreads]);

  useEffect(() => {
    if (!selectedUserId) return;
    void loadMessages(selectedUserId);
  }, [selectedUserId, loadMessages]);

  useEffect(() => {
    const timer = setInterval(() => {
      void loadThreads(true);
      if (selectedUserId) {
        void loadMessages(selectedUserId);
      }
    }, 5000);
    return () => clearInterval(timer);
  }, [loadThreads, loadMessages, selectedUserId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const handlePickImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) {
      alert('Ukuran gambar maksimal 4MB');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setReplyImage(reader.result);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUserId || (!replyText.trim() && !replyImage) || isSending) return;
    setIsSending(true);
    try {
      const created = await csChatApi.reply(
        selectedUserId,
        replyText.trim(),
        replyImage || undefined
      );
      setMessages((prev) => [...prev, created]);
      setReplyText('');
      setReplyImage(null);
      void loadThreads(true);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Gagal mengirim balasan CS');
    } finally {
      setIsSending(false);
    }
  };

  const visibleThreads =
    filterMode === 'STORES'
      ? threads.filter((t) => Boolean(t.store_id))
      : threads;

  const activeThread =
    threads.find((t) => t.user_id === selectedUserId) ?? visibleThreads[0] ?? null;

  if (loading) return <LoadingState />;
  if (error) return <ErrorState message={error} onRetry={() => loadThreads()} />;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Chat CS Toko & Pengguna</h1>
        <p className="page-subtitle">
          Terima dan balas pesan bantuan langsung dari pemilik toko maupun pembeli Digimart.
        </p>
      </div>

      {threads.length === 0 ? (
        <EmptyState label="Belum ada pesan masuk ke Customer Service." />
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '320px 1fr',
            gap: 16,
            alignItems: 'stretch',
          }}
        >
          {/* Daftar Thread Chat */}
          <div className="card" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', gap: 6 }}>
              <button
                type="button"
                onClick={() => setFilterMode('ALL')}
                className={`btn ${filterMode === 'ALL' ? 'btn-primary' : 'btn-outline'}`}
                style={{ flex: 1, padding: '6px 10px', fontSize: 12 }}
              >
                Semua ({threads.length})
              </button>
              <button
                type="button"
                onClick={() => setFilterMode('STORES')}
                className={`btn ${filterMode === 'STORES' ? 'btn-primary' : 'btn-outline'}`}
                style={{ flex: 1, padding: '6px 10px', fontSize: 12 }}
              >
                Toko ({threads.filter((t) => Boolean(t.store_id)).length})
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 520, overflowY: 'auto' }}>
              {visibleThreads.map((thread) => {
                const isSelected = activeThread?.user_id === thread.user_id;
                return (
                  <button
                    key={thread.user_id}
                    type="button"
                    onClick={() => setSelectedUserId(thread.user_id)}
                    style={{
                      textAlign: 'left',
                      padding: '10px 12px',
                      borderRadius: 12,
                      border: isSelected ? '1px solid #2563EB' : '1px solid #E2E8F0',
                      background: isSelected ? '#EFF6FF' : '#FFFFFF',
                      cursor: 'pointer',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 4,
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                      <span style={{ fontWeight: 700, fontSize: 13, color: '#0F172A', display: 'flex', alignItems: 'center', gap: 6 }}>
                        {thread.store_name ? <Store size={13} color="#2563EB" /> : <User size={13} color="#64748B" />}
                        {thread.store_name || thread.user_name}
                      </span>
                      {thread.unread_count > 0 ? (
                        <span
                          style={{
                            background: '#EF4444',
                            color: '#FFFFFF',
                            fontSize: 11,
                            fontWeight: 700,
                            borderRadius: 999,
                            padding: '1px 7px',
                          }}
                        >
                          {thread.unread_count}
                        </span>
                      ) : null}
                    </div>
                    <div style={{ fontSize: 11, color: '#64748B' }}>
                      {thread.store_name ? `${thread.user_name} • ` : ''}
                      {thread.user_email}
                    </div>
                    <div
                      style={{
                        fontSize: 12,
                        color: '#334155',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                    >
                      {thread.last_sender_role === 'ADMIN' ? 'CS: ' : ''}
                      {thread.last_message}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Room Percakapan */}
          <div
            className="card"
            style={{
              padding: 0,
              display: 'flex',
              flexDirection: 'column',
              minHeight: 520,
              maxHeight: 600,
              overflow: 'hidden',
            }}
          >
            {activeThread ? (
              <>
                <div
                  style={{
                    padding: '14px 18px',
                    borderBottom: '1px solid #E2E8F0',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    background: '#F8FAFC',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div
                      style={{
                        width: 36,
                        height: 36,
                        borderRadius: 12,
                        background: '#DBEAFE',
                        color: '#1D4ED8',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Headphones size={18} />
                    </div>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 14 }}>
                        {activeThread.store_name || activeThread.user_name}
                      </div>
                      <div style={{ fontSize: 12, color: '#64748B' }}>
                        {activeThread.user_name} ({activeThread.user_email})
                        {activeThread.store_id ? ' • Pemilik Toko' : ' • Pembeli'}
                      </div>
                    </div>
                  </div>
                </div>

                <div
                  style={{
                    flex: 1,
                    padding: 18,
                    overflowY: 'auto',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 10,
                    background: '#FFFFFF',
                  }}
                >
                  {messages.map((msg) => {
                    const isAdmin = msg.sender_role === 'ADMIN';
                    return (
                      <div
                        key={msg.id}
                        style={{
                          alignSelf: isAdmin ? 'flex-end' : 'flex-start',
                          maxWidth: '72%',
                          background: isAdmin ? '#2563EB' : '#F1F5F9',
                          color: isAdmin ? '#FFFFFF' : '#0F172A',
                          borderRadius: 14,
                          padding: '10px 14px',
                        }}
                      >
                        {msg.image_url ? (
                          <img
                            src={msg.image_url}
                            alt="Lampiran"
                            onClick={() => setPreviewImg(msg.image_url || null)}
                            style={{
                              maxWidth: 220,
                              maxHeight: 220,
                              borderRadius: 10,
                              marginBottom: 6,
                              display: 'block',
                              cursor: 'pointer',
                              objectFit: 'cover',
                            }}
                          />
                        ) : null}
                        <div style={{ fontSize: 13, lineHeight: 1.45 }}>{msg.message}</div>
                        <div
                          style={{
                            fontSize: 10,
                            marginTop: 4,
                            opacity: 0.78,
                            textAlign: isAdmin ? 'right' : 'left',
                          }}
                        >
                          {isAdmin ? 'Super Admin CS • ' : ''}
                          {formatDateTime(msg.created_at)}
                        </div>
                      </div>
                    );
                  })}
                  <div ref={messagesEndRef} />
                </div>

                {replyImage ? (
                  <div
                    style={{
                      padding: '8px 14px',
                      borderTop: '1px solid #E2E8F0',
                      background: '#F8FAFC',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 10,
                    }}
                  >
                    <img
                      src={replyImage}
                      alt="Preview"
                      style={{ width: 52, height: 52, borderRadius: 8, objectFit: 'cover' }}
                    />
                    <span style={{ fontSize: 12, color: '#475569', flex: 1 }}>
                      Lampiran gambar siap dikirim
                    </span>
                    <button
                      type="button"
                      className="btn btn-outline"
                      style={{ padding: '4px 8px' }}
                      onClick={() => setReplyImage(null)}
                    >
                      <X size={14} />
                    </button>
                  </div>
                ) : null}

                <form
                  onSubmit={handleSendReply}
                  style={{
                    padding: 12,
                    borderTop: '1px solid #E2E8F0',
                    display: 'flex',
                    gap: 10,
                    background: '#F8FAFC',
                    alignItems: 'center',
                  }}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    style={{ display: 'none' }}
                    onChange={handlePickImage}
                  />
                  <button
                    type="button"
                    className="btn btn-outline"
                    onClick={() => fileInputRef.current?.click()}
                    title="Kirim Gambar"
                    style={{ padding: '9px 11px' }}
                  >
                    <ImageIcon size={16} />
                  </button>
                  <input
                    className="input"
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder="Tulis balasan Customer Service..."
                    style={{ flex: 1, background: '#FFFFFF' }}
                  />
                  <button
                    type="submit"
                    className="btn btn-primary"
                    disabled={isSending || (!replyText.trim() && !replyImage)}
                  >
                    <Send size={15} />
                    {isSending ? 'Mengirim...' : 'Balas'}
                  </button>
                </form>
              </>
            ) : null}
          </div>
        </div>
      )}

      {previewImg ? (
        <div
          onClick={() => setPreviewImg(null)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.8)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 999,
            padding: 24,
            cursor: 'pointer',
          }}
        >
          <img
            src={previewImg}
            alt="Preview Lampiran"
            style={{ maxWidth: '90vw', maxHeight: '85vh', borderRadius: 12 }}
          />
        </div>
      ) : null}
    </div>
  );
}
