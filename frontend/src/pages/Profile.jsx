import React, { useEffect, useMemo, useState } from "react";
import {
  BookOpen,
  Bookmark,
  Clock3,
  Eye,
  History,
  LogIn,
  MessageCircle,
  Save,
  UserCircle,
} from "lucide-react";
import MainLayout from "../components/MainLayout.jsx";
import SiteHeader from "../components/SiteHeader.jsx";
import api, { isOk } from "../api/client.js";
import { getChapterTitle, getLatestChapterTitle } from "../utils/chapter.js";

function formatNumber(value) {
  return new Intl.NumberFormat("vi-VN").format(value || 0);
}

function formatDate(value) {
  if (!value) return "Vừa xong";
  return new Intl.DateTimeFormat("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(new Date(value));
}

function formatRelativeTime(value) {
  if (!value) return "vừa xong";
  const time = new Date(value).getTime();
  if (Number.isNaN(time)) return "vừa xong";

  const secondsAgo = Math.floor((Date.now() - time) / 1000);
  if (secondsAgo < 60) return "vừa xong";

  const units = [
    ["year", 365 * 24 * 60 * 60],
    ["month", 30 * 24 * 60 * 60],
    ["week", 7 * 24 * 60 * 60],
    ["day", 24 * 60 * 60],
    ["hour", 60 * 60],
    ["minute", 60],
  ];
  const formatter = new Intl.RelativeTimeFormat("vi-VN", { numeric: "always" });
  const [unit, size] = units.find(([, unitSize]) => secondsAgo >= unitSize) || ["minute", 60];
  return formatter.format(-Math.floor(secondsAgo / size), unit);
}

function getInitials(name = "") {
  return String(name || "U").trim().slice(0, 1).toUpperCase() || "U";
}

function getMangaTitle(item) {
  return item?.Manga?.title || item?.title || "Truyện";
}

function EmptyBlock({ icon, title, text, actionLabel, onAction }) {
  return (
    <div className="profile-empty">
      {icon}
      <h3>{title}</h3>
      <p>{text}</p>
      {actionLabel && (
        <button onClick={onAction} type="button">
          {actionLabel}
        </button>
      )}
    </div>
  );
}

function MangaMiniList({ items, type, onGoDetail, onGoChapter, onViewAll }) {
  if (!items.length) {
    return (
      <EmptyBlock
        icon={type === "history" ? <History size={34} /> : <Bookmark size={34} />}
        title={type === "history" ? "Chưa có lịch sử đọc" : "Chưa theo dõi truyện"}
        text={type === "history" ? "Mở một chương truyện để hệ thống lưu tiến độ đọc." : "Theo dõi truyện yêu thích để quay lại nhanh hơn."}
        actionLabel="Khám phá truyện"
        onAction={onViewAll}
      />
    );
  }

  return (
    <div className="profile-manga-list">
      {items.map((item) => {
        const manga = item.Manga || {};
        const chapter = item.Chapter || {};
        const key = `${type}-${item.manga_id || manga.id}-${item.updated_at || item.created_at || chapter.id || ""}`;

        return (
          <article className="profile-manga-row" key={key}>
            <button className="profile-manga-cover" onClick={() => onGoDetail?.(manga)} type="button">
              <img src={manga.cover_image || "/logo-gao-20260611.png"} alt={getMangaTitle(item)} />
            </button>
            <div>
              <button className="profile-title-button" onClick={() => onGoDetail?.(manga)} type="button">
                {getMangaTitle(item)}
              </button>
              <p>{manga.author || "Đang cập nhật"}</p>
              <div className="profile-row-meta">
                <span>
                  <BookOpen size={14} />
                  {type === "history" ? getChapterTitle(chapter) : getLatestChapterTitle(manga)}
                </span>
                <span>
                  <Eye size={14} />
                  {formatNumber(manga.view_count)}
                </span>
              </div>
            </div>
            {type === "history" && chapter.id ? (
              <button className="profile-read-button" onClick={() => onGoChapter?.(chapter, manga)} type="button">
                Đọc tiếp
              </button>
            ) : null}
          </article>
        );
      })}
    </div>
  );
}

function CommentList({ comments, onGoDetail }) {
  if (!comments.length) {
    return (
      <EmptyBlock
        icon={<MessageCircle size={34} />}
        title="Chưa có bình luận"
        text="Các bình luận bạn đã viết sẽ được gom lại ở đây."
      />
    );
  }

  return (
    <div className="profile-comment-list">
      {comments.map((comment) => (
        <article className="profile-comment-row" key={comment.id}>
          <div>
            <button className="profile-title-button" onClick={() => onGoDetail?.(comment.Manga)} type="button">
              {comment.Manga?.title || "Truyện đã bình luận"}
            </button>
            <span>{formatRelativeTime(comment.created_at)}</span>
          </div>
          {comment.content ? <p>{comment.content}</p> : null}
          {comment.Sticker?.image_url ? (
            <img className="profile-comment-sticker" src={comment.Sticker.image_url} alt={comment.Sticker.name || "Sticker"} />
          ) : null}
        </article>
      ))}
    </div>
  );
}

export default function Profile({
  user,
  theme,
  onGoHome,
  onGoAuth,
  onGoAdmin,
  onGoMangaList,
  onGoCategories,
  onGoReadingHistory,
  onGoFollowing,
  onGoDetail,
  onGoChapter,
  onSearchSubmit,
  onLogout,
  onToggleTheme,
  onProfileUpdated,
}) {
  const [search, setSearch] = useState("");
  const [profile, setProfile] = useState(null);
  const [avatarFile, setAvatarFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [savingAvatar, setSavingAvatar] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const token = localStorage.getItem("doctruyen_token");

  // State đổi mật khẩu
  const [passwordForm, setPasswordForm] = useState({ currentPassword: "", newPassword: "", confirmPassword: "" });
  const [changingPassword, setChangingPassword] = useState(false);
  const [passwordMessage, setPasswordMessage] = useState("");
  const [passwordError, setPasswordError] = useState("");

  useEffect(() => {
    async function loadProfile() {
      if (!token) return;

      setLoading(true);
      setError("");
      try {
        const response = await api.get("/auth/profile", {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!isOk(response)) throw new Error(response.data?.message || "Không tải được trang cá nhân.");
        setProfile(response.data);
        if (response.data?.user) {
          localStorage.setItem("doctruyen_user", JSON.stringify(response.data.user));
          onProfileUpdated?.(response.data.user);
        }
      } catch (err) {
        setError(err.message || "Không tải được trang cá nhân.");
      } finally {
        setLoading(false);
      }
    }

    loadProfile();
  }, [token]);

  const activeUser = profile?.user || user;
  const stats = profile?.stats || {};
  const favorites = useMemo(() => profile?.favorites || [], [profile]);
  const history = useMemo(() => profile?.history || [], [profile]);
  const comments = useMemo(() => profile?.comments || [], [profile]);

  async function saveAvatar(event) {
    event.preventDefault();
    if (!token || !avatarFile) return;

    setSavingAvatar(true);
    setMessage("");
    setError("");
    try {
      if (avatarFile.size > 3 * 1024 * 1024) {
        throw new Error("Kích thước file ảnh không được vượt quá 3MB.");
      }
      const formData = new FormData();
      formData.append("avatar", avatarFile);

      const response = await api.patch("/auth/avatar", formData, {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "multipart/form-data",
        },
      });

      if (!isOk(response)) throw new Error(response.data?.message || "Không cập nhật được avatar.");

      const nextUser = response.data.user;
      setProfile((current) => ({ ...(current || {}), user: nextUser }));
      localStorage.setItem("doctruyen_user", JSON.stringify(nextUser));
      onProfileUpdated?.(nextUser);
      setMessage("Đã cập nhật avatar thành công.");
      setAvatarFile(null);
    } catch (err) {
      setError(err.message || "Không cập nhật được avatar.");
    } finally {
      setSavingAvatar(false);
    }
  }

  async function handlePasswordChange(event) {
    event.preventDefault();
    if (!token) return;

    if (passwordForm.newPassword.length < 6) {
      setPasswordError("Mật khẩu mới phải có ít nhất 6 ký tự.");
      return;
    }

    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setPasswordError("Mật khẩu xác nhận mới không khớp.");
      return;
    }

    setChangingPassword(true);
    setPasswordMessage("");
    setPasswordError("");

    try {
      const response = await api.post("/auth/change-password", {
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword,
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (!isOk(response)) throw new Error(response.data?.message || "Không đổi được mật khẩu.");

      setPasswordMessage("Đổi mật khẩu thành công!");
      setPasswordForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
    } catch (err) {
      setPasswordError(err.message || "Không đổi được mật khẩu.");
    } finally {
      setChangingPassword(false);
    }
  }

  return (
    <MainLayout className="profile-page">
      <SiteHeader
        activePage="profile"
        user={activeUser}
        theme={theme}
        onGoHome={onGoHome}
        onGoMangaList={onGoMangaList}
        onGoCategories={onGoCategories}
        onGoReadingHistory={onGoReadingHistory}
        onGoFollowing={onGoFollowing}
        onGoDetail={onGoDetail}
        onGoAuth={onGoAuth}
        onGoAdmin={onGoAdmin}
        onSearchSubmit={onSearchSubmit}
        onLogout={onLogout}
        onToggleTheme={onToggleTheme}
        search={search}
        setSearch={setSearch}
      />

      <main className="profile-shell">
        <div className="breadcrumb">
          <button onClick={onGoHome} type="button">Trang chủ</button>
          <span>›</span>
          <strong>Trang cá nhân</strong>
        </div>

        {!token ? (
          <section className="profile-login-required">
            <LogIn size={44} />
            <h1>Đăng nhập để xem trang cá nhân</h1>
            <p>Trang cá nhân lưu avatar, truyện theo dõi, lịch sử đọc và bình luận của bạn.</p>
            <button onClick={onGoAuth} type="button">Đăng nhập</button>
          </section>
        ) : loading ? (
          <div className="empty-state">Đang tải trang cá nhân...</div>
        ) : (
          <>
            <section className="profile-hero">
              <div className="profile-avatar">
                {activeUser?.avatar ? <img src={activeUser.avatar} alt={activeUser.username || "Avatar"} /> : <span>{getInitials(activeUser?.username)}</span>}
              </div>
              <div className="profile-identity">
                <span>Tài khoản đọc truyện</span>
                <h1>{activeUser?.username || "Người dùng"}</h1>
                <p>{activeUser?.email || "Chưa có email"} · Tham gia {formatDate(activeUser?.created_at)}</p>
              </div>
              <div className="profile-stats">
                <div>
                  <strong>{formatNumber(stats.favorites)}</strong>
                  <span>Theo dõi</span>
                </div>
                <div>
                  <strong>{formatNumber(stats.reading_history)}</strong>
                  <span>Lịch sử</span>
                </div>
                <div>
                  <strong>{formatNumber(stats.comments)}</strong>
                  <span>Bình luận</span>
                </div>
              </div>
            </section>

            <section className="profile-avatar-panel">
              <div>
                <h2>Cập nhật Avatar</h2>
                <p>Chọn tải ảnh trực tiếp từ máy tính hoặc điện thoại của bạn (tối đa 3MB).</p>
              </div>
              <form onSubmit={saveAvatar} className="profile-avatar-form">
                <div className="profile-avatar-fields">
                  <label className="profile-file-label">
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(event) => {
                        const file = event.target.files[0];
                        if (file) {
                          if (file.size > 3 * 1024 * 1024) {
                            setError("Kích thước file ảnh không được vượt quá 3MB.");
                            setAvatarFile(null);
                          } else {
                            setError("");
                            setAvatarFile(file);
                          }
                        }
                      }}
                      style={{ display: "none" }}
                    />
                    <span>{avatarFile ? `Đã chọn: ${avatarFile.name}` : "Chọn file ảnh"}</span>
                  </label>
                  {avatarFile && (
                    <button
                      type="button"
                      className="profile-clear-file"
                      onClick={() => setAvatarFile(null)}
                    >
                      Hủy file
                    </button>
                  )}
                </div>
                <button disabled={savingAvatar || !avatarFile} type="submit" className="profile-submit-avatar">
                  <Save size={16} />
                  {savingAvatar ? "Đang lưu" : "Lưu"}
                </button>
              </form>
              {message ? <small className="profile-message">{message}</small> : null}
              {error ? <small className="profile-error">{error}</small> : null}
            </section>

            <section id="profile-password-section" className="profile-avatar-panel" style={{ marginTop: 20 }}>
              <div>
                <h2>Đổi mật khẩu</h2>
                <p>Nhập mật khẩu hiện tại và mật khẩu mới của bạn để thay đổi thông tin đăng nhập.</p>
              </div>
              <form onSubmit={handlePasswordChange} className="profile-avatar-form" style={{ display: "flex", flexDirection: "column", gap: 12, width: "100%", maxWidth: 400 }}>
                <input
                  type="password"
                  placeholder="Mật khẩu hiện tại"
                  value={passwordForm.currentPassword}
                  onChange={e => {
                    setPasswordForm(prev => ({ ...prev, currentPassword: e.target.value }));
                    setPasswordError("");
                    setPasswordMessage("");
                  }}
                  required
                  style={{
                    padding: "10px 14px",
                    borderRadius: 8,
                    border: "1px solid var(--color-border-secondary)",
                    background: "var(--color-background-primary)",
                    color: "var(--color-text-primary)",
                    fontSize: 14,
                    outline: "none"
                  }}
                />
                <input
                  type="password"
                  placeholder="Mật khẩu mới (tối thiểu 6 ký tự)"
                  value={passwordForm.newPassword}
                  onChange={e => {
                    setPasswordForm(prev => ({ ...prev, newPassword: e.target.value }));
                    setPasswordError("");
                    setPasswordMessage("");
                  }}
                  required
                  style={{
                    padding: "10px 14px",
                    borderRadius: 8,
                    border: "1px solid var(--color-border-secondary)",
                    background: "var(--color-background-primary)",
                    color: "var(--color-text-primary)",
                    fontSize: 14,
                    outline: "none"
                  }}
                />
                <input
                  type="password"
                  placeholder="Xác nhận mật khẩu mới"
                  value={passwordForm.confirmPassword}
                  onChange={e => {
                    setPasswordForm(prev => ({ ...prev, confirmPassword: e.target.value }));
                    setPasswordError("");
                    setPasswordMessage("");
                  }}
                  required
                  style={{
                    padding: "10px 14px",
                    borderRadius: 8,
                    border: "1px solid var(--color-border-secondary)",
                    background: "var(--color-background-primary)",
                    color: "var(--color-text-primary)",
                    fontSize: 14,
                    outline: "none"
                  }}
                />
                <button 
                  disabled={changingPassword} 
                  type="submit" 
                  className="profile-submit-avatar" 
                  style={{ 
                    alignSelf: "flex-start", 
                    marginTop: 4, 
                    display: "flex", 
                    alignItems: "center", 
                    gap: 6,
                    padding: "10px 20px"
                  }}
                >
                  <Save size={16} />
                  {changingPassword ? "Đang đổi..." : "Cập nhật mật khẩu"}
                </button>
              </form>
              {passwordMessage ? <small className="profile-message" style={{ color: "#1d9e75", display: "block", marginTop: 8 }}>{passwordMessage}</small> : null}
              {passwordError ? <small className="profile-error" style={{ color: "#e24b4a", display: "block", marginTop: 8 }}>{passwordError}</small> : null}
            </section>

            <section className="profile-grid">
              <article className="profile-panel">
                <div className="profile-panel-head">
                  <h2><Bookmark size={19} /> Truyện theo dõi</h2>
                  <button onClick={onGoFollowing} type="button">Xem tất cả</button>
                </div>
                <MangaMiniList items={favorites} type="favorites" onGoDetail={onGoDetail} onViewAll={onGoMangaList} />
              </article>

              <article className="profile-panel">
                <div className="profile-panel-head">
                  <h2><History size={19} /> Lịch sử đọc</h2>
                  <button onClick={onGoReadingHistory} type="button">Xem tất cả</button>
                </div>
                <MangaMiniList items={history} type="history" onGoDetail={onGoDetail} onGoChapter={onGoChapter} onViewAll={onGoMangaList} />
              </article>

              <article className="profile-panel profile-comments-panel">
                <div className="profile-panel-head">
                  <h2><MessageCircle size={19} /> Bình luận đã viết</h2>
                </div>
                <CommentList comments={comments} onGoDetail={onGoDetail} />
              </article>
            </section>
          </>
        )}
      </main>
    </MainLayout>
  );
}
