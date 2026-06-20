import React, { useEffect, useRef, useState } from "react";
import {
  KeyRound,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Search,
  Settings,
  Shield,
  SunMedium,
  UserCircle,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import api, { isOk } from "../api/client.js";
import { getLatestChapterTitle } from "../utils/chapter.js";

const MENU_ITEMS = [
  { key: "home", label: "Trang chủ" },
  { key: "categories", label: "Thể loại" },
  { key: "history", label: "Lịch sử đọc" },
  { key: "following", label: "Theo dõi" },
];

function normalizeText(value) {
  return String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[đĐ]/g, "d")
    .toLowerCase();
}

function getMangaCategories(manga) {
  if (Array.isArray(manga?.Categories)) return manga.Categories.map((category) => category.name);
  if (Array.isArray(manga?.categories)) return manga.categories;
  return [];
}

function getLatestChapter(manga) {
  if (manga?.latest_chapter) {
    return manga.latest_chapter.title || getLatestChapterTitle(manga);
  }

  const latestTitle = getLatestChapterTitle(manga, "");
  if (latestTitle) return latestTitle;
  return manga?.status === "completed" ? "Full" : "Chưa có chương";
}

function getInitials(name = "") {
  if (!name) return "?";
  const parts = String(name).trim().split(/\s+/);
  if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export default function SiteHeader({
  activePage = "home",
  overlay = false,
  user,
  onGoHome,
  onGoAuth,
  onGoAdmin,
  onGoCategories,
  onGoReadingHistory,
  onGoFollowing,
  onGoDetail,
  onSearchSubmit,
  onLogout,
  search,
  setSearch,
  theme = "light",
  onToggleTheme,
}) {
  const searchWrapRef = useRef(null);
  const adminMenuRef = useRef(null);
  const categoryMenuRef = useRef(null);
  const settingsMenuRef = useRef(null);
  const adminCloseTimerRef = useRef(null);
  const categoryCloseTimerRef = useRef(null);
  const settingsCloseTimerRef = useRef(null);
  const suggestCacheRef = useRef(new Map());
  const [menuCategories, setMenuCategories] = useState([]);
  const [suggestions, setSuggestions] = useState([]);
  const [suggestLoading, setSuggestLoading] = useState(false);
  const [suggestOpen, setSuggestOpen] = useState(false);
  const [adminMenuOpen, setAdminMenuOpen] = useState(false);
  const [categoryMenuOpen, setCategoryMenuOpen] = useState(false);
  const [settingsMenuOpen, setSettingsMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const navigate = useNavigate();

  const handleMenuClick = (key) => {
    if (key === "home") onGoHome?.();
    if (key === "categories") onGoCategories?.();
    if (key === "history") onGoReadingHistory?.();
    if (key === "following") onGoFollowing?.();
  };

  const handleLogout = () => {
    localStorage.removeItem("doctruyen_token");
    localStorage.removeItem("doctruyen_user");
    onLogout?.();
  };

  const handleProfileClick = () => {
    setAdminMenuOpen(false);
    navigate("/tai-khoan");
  };

  const handlePasswordClick = () => {
    setAdminMenuOpen(false);
    navigate("/tai-khoan");
    setTimeout(() => {
      document.getElementById("profile-password-section")?.scrollIntoView({ behavior: 'smooth' });
    }, 200);
  };

  const openAdminMenu = () => {
    if (adminCloseTimerRef.current) {
      window.clearTimeout(adminCloseTimerRef.current);
      adminCloseTimerRef.current = null;
    }
    setAdminMenuOpen(true);
  };

  const scheduleCloseAdminMenu = () => {
    if (adminCloseTimerRef.current) window.clearTimeout(adminCloseTimerRef.current);
    adminCloseTimerRef.current = window.setTimeout(() => {
      setAdminMenuOpen(false);
      adminCloseTimerRef.current = null;
    }, 220);
  };

  const openCategoryMenu = () => {
    if (categoryCloseTimerRef.current) {
      window.clearTimeout(categoryCloseTimerRef.current);
      categoryCloseTimerRef.current = null;
    }
    setCategoryMenuOpen(true);
  };

  const scheduleCloseCategoryMenu = () => {
    if (categoryCloseTimerRef.current) window.clearTimeout(categoryCloseTimerRef.current);
    categoryCloseTimerRef.current = window.setTimeout(() => {
      setCategoryMenuOpen(false);
      categoryCloseTimerRef.current = null;
    }, 220);
  };

  const openSettingsMenu = () => {
    if (settingsCloseTimerRef.current) {
      window.clearTimeout(settingsCloseTimerRef.current);
      settingsCloseTimerRef.current = null;
    }
    setSettingsMenuOpen(true);
  };

  const scheduleCloseSettingsMenu = () => {
    if (settingsCloseTimerRef.current) window.clearTimeout(settingsCloseTimerRef.current);
    settingsCloseTimerRef.current = window.setTimeout(() => {
      setSettingsMenuOpen(false);
      settingsCloseTimerRef.current = null;
    }, 220);
  };

  const handleSearchSubmit = (event) => {
    event.preventDefault();
    const keyword = String(search || "").trim();
    if (keyword) {
      setSuggestOpen(false);
      onSearchSubmit?.(keyword);
    }
  };

  useEffect(() => {
    function handleClickOutside(event) {
      if (!searchWrapRef.current?.contains(event.target)) {
        setSuggestOpen(false);
      }
      if (!adminMenuRef.current?.contains(event.target)) {
        setAdminMenuOpen(false);
      }
      if (!categoryMenuRef.current?.contains(event.target)) {
        setCategoryMenuOpen(false);
      }
      if (!settingsMenuRef.current?.contains(event.target)) {
        setSettingsMenuOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    if (!overlay) {
      setScrolled(false);
      return undefined;
    }

    const handleScroll = () => setScrolled(window.scrollY > 24);
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, [overlay]);

  useEffect(() => {
    async function loadCategories() {
      try {
        const response = await api.get("/categories");
        const data = isOk(response) && Array.isArray(response.data) ? response.data : [];
        setMenuCategories(
          data
            .map((category) => String(category?.name || "").trim())
            .filter(Boolean)
            .slice(0, 31),
        );
      } catch {
        setMenuCategories([]);
      }
    }

    loadCategories();
  }, []);

  useEffect(() => {
    const keyword = String(search || "").trim();
    const cacheKey = normalizeText(keyword);

    if (cacheKey.length < 2) {
      setSuggestions([]);
      setSuggestLoading(false);
      return undefined;
    }

    if (suggestCacheRef.current.has(cacheKey)) {
      setSuggestions(suggestCacheRef.current.get(cacheKey));
      setSuggestLoading(false);
      return undefined;
    }

    let active = true;
    const timer = window.setTimeout(async () => {
      setSuggestLoading(true);
      try {
        const response = await api.get("/search", {
          params: { q: keyword, limit: 8, mode: "suggest" },
        });
        const data = isOk(response) && Array.isArray(response.data) ? response.data : [];
        suggestCacheRef.current.set(cacheKey, data);
        if (suggestCacheRef.current.size > 30) {
          const firstKey = suggestCacheRef.current.keys().next().value;
          suggestCacheRef.current.delete(firstKey);
        }
        if (active) setSuggestions(data);
      } catch {
        if (active) setSuggestions([]);
      } finally {
        if (active) setSuggestLoading(false);
      }
    }, 280);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [search]);

  useEffect(() => {
    return () => {
      if (adminCloseTimerRef.current) window.clearTimeout(adminCloseTimerRef.current);
      if (categoryCloseTimerRef.current) window.clearTimeout(categoryCloseTimerRef.current);
      if (settingsCloseTimerRef.current) window.clearTimeout(settingsCloseTimerRef.current);
    };
  }, []);

  const showSuggestions = suggestOpen && String(search || "").trim().length >= 2;
  const roleId = Number(user?.role_id);
  const isAdmin = roleId === 1;
  const isContentManager = [1, 3].includes(roleId);
  const isDarkTheme = theme === "dark";
  const themeToggleLabel = isDarkTheme ? "Chuyển sang nền sáng" : "Bật nền tối";
  const categoryDropdownItems = [...menuCategories, "Xem thêm"];

  function handleSuggestionClick(manga) {
    setSuggestOpen(false);
    setSearch?.(manga.title || "");
    onGoDetail?.(manga);
  }

  function handleAdminDashboard() {
    setAdminMenuOpen(false);
    onGoAdmin?.();
  }

  function handleAdminLogout() {
    setAdminMenuOpen(false);
    handleLogout();
  }

  function handlePendingAdminAction(label) {
    setAdminMenuOpen(false);
    window.alert(`${label} đang được bổ sung.`);
  }

  function handleCategoryItemClick(categoryName) {
    setCategoryMenuOpen(false);
    if (categoryName === "Xem thêm") {
      onGoCategories?.();
      return;
    }
    onGoCategories?.(categoryName);
  }

  return (
    <header className={["site-header", overlay ? "site-header-overlay" : "", scrolled ? "scrolled" : ""].filter(Boolean).join(" ")}>
      <div className="header-inner">
        <button className="brand" onClick={onGoHome} type="button">
          <img className="brand-logo" src="/logo-gao-20260611.png" alt="Gạo - Truyện hay ở đây" />
        </button>

        <form className="header-search" onSubmit={handleSearchSubmit} ref={searchWrapRef}>
          <Search size={18} />
          <input
            value={search || ""}
            onChange={(event) => {
              setSearch?.(event.target.value);
              setSuggestOpen(true);
            }}
            onFocus={() => setSuggestOpen(true)}
            placeholder="Tìm truyện, tác giả, thể loại..."
          />
          {showSuggestions && (
            <div className="search-suggest-panel">
              {suggestLoading ? (
                <div className="search-suggest-empty">Đang tìm...</div>
              ) : suggestions.length ? (
                suggestions.map((manga) => (
                  <button
                    className="search-suggest-item"
                    key={manga.id}
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => handleSuggestionClick(manga)}
                    type="button"
                  >
                    <img src={manga.cover_image || "/logo-gao-20260611.png"} alt={manga.title || "Truyện"} />
                    <span>
                      <strong>{manga.title || "Truyện chưa đặt tên"}</strong>
                      <small>{getLatestChapter(manga)}{manga.author ? ` - ${manga.author}` : ""}</small>
                      {manga.matched_fields?.length > 0 && (
                        <em>{manga.matched_fields.includes("category") ? getMangaCategories(manga).join(", ") : "Khớp dữ liệu truyện"}</em>
                      )}
                    </span>
                  </button>
                ))
              ) : (
                <div className="search-suggest-empty">Không tìm thấy truyện phù hợp.</div>
              )}
            </div>
          )}
        </form>

        <nav className="main-menu">
          {MENU_ITEMS.map((item) =>
            item.key === "categories" ? (
              <div
                className="menu-item-wrap"
                key={item.key}
                onMouseEnter={openCategoryMenu}
                onMouseLeave={scheduleCloseCategoryMenu}
                ref={categoryMenuRef}
              >
                <button
                  className={activePage === item.key || categoryMenuOpen ? "active" : ""}
                  onClick={() => handleMenuClick(item.key)}
                  type="button"
                >
                  {item.label}
                </button>
                {categoryMenuOpen && (
                  <div className="menu-dropdown" role="menu">
                    <div className="menu-dropdown-grid">
                      {categoryDropdownItems.map((categoryName) => (
                        <button
                          className={categoryName === "Xem thêm" ? "menu-dropdown-item menu-dropdown-more" : "menu-dropdown-item"}
                          key={categoryName}
                          onMouseDown={(event) => event.preventDefault()}
                          onClick={() => handleCategoryItemClick(categoryName)}
                          role="menuitem"
                          type="button"
                        >
                          {categoryName}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <button
                className={activePage === item.key ? "active" : ""}
                key={item.key}
                onClick={() => handleMenuClick(item.key)}
                type="button"
              >
                {item.label}
              </button>
            ),
          )}
        </nav>

        <div className="header-actions">
          {!user && (
            <div
              className="settings-menu-wrap"
              onMouseEnter={openSettingsMenu}
              onMouseLeave={scheduleCloseSettingsMenu}
              ref={settingsMenuRef}
            >
              <button
                aria-expanded={settingsMenuOpen}
                aria-label="Cài đặt"
                className="settings-icon-button"
                onClick={() => setSettingsMenuOpen(isOpen => !isOpen)}
                title="Cài đặt"
                type="button"
              >
                <Settings size={18} />
              </button>
              {settingsMenuOpen && (
                <div className="settings-dropdown" role="menu">
                  <div className="settings-dropdown-header">
                    <strong>Giao diện</strong>
                    <small>Chọn chế độ hiển thị</small>
                  </div>
                  <div className="settings-theme-options">
                    <button
                      className={isDarkTheme ? "settings-theme-option" : "settings-theme-option active"}
                      onClick={() => {
                        if (isDarkTheme) onToggleTheme?.();
                        setSettingsMenuOpen(false);
                      }}
                      role="menuitemradio"
                      aria-checked={!isDarkTheme}
                      type="button"
                    >
                      <SunMedium size={16} />
                      Nền sáng
                    </button>
                    <button
                      className={isDarkTheme ? "settings-theme-option active" : "settings-theme-option"}
                      onClick={() => {
                        if (!isDarkTheme) onToggleTheme?.();
                        setSettingsMenuOpen(false);
                      }}
                      role="menuitemradio"
                      aria-checked={isDarkTheme}
                      type="button"
                    >
                      <Moon size={16} />
                      Nền tối
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
          <button className="menu-button" type="button" aria-label="Mở menu">
            <Menu size={22} />
          </button>
          {user ? (
            <div
              className="admin-menu-wrap"
              onMouseEnter={openAdminMenu}
              onMouseLeave={scheduleCloseAdminMenu}
              ref={adminMenuRef}
            >
              <button
                aria-expanded={adminMenuOpen}
                className="header-avatar-btn"
                onClick={() => setAdminMenuOpen((isOpen) => !isOpen)}
                type="button"
              >
                {user.avatar ? (
                  <img
                    className="header-avatar-img"
                    src={user.avatar}
                    alt={user.username || "Avatar"}
                  />
                ) : (
                  <span className="header-avatar-fallback">
                    {getInitials(user.username)}
                  </span>
                )}
                {isContentManager && (
                  <span className="header-avatar-badge">
                    <Shield size={10} />
                  </span>
                )}
              </button>
              {adminMenuOpen && (
                <div className="admin-dropdown" role="menu">
                  {isContentManager && (
                    <button onClick={handleAdminDashboard} role="menuitem" type="button">
                      <LayoutDashboard size={17} />
                      Dashboard
                    </button>
                  )}
                  <button onClick={handleProfileClick} role="menuitem" type="button">
                    <UserCircle size={17} />
                    Trang cá nhân
                  </button>
                  <button onClick={handlePasswordClick} role="menuitem" type="button">
                    <KeyRound size={17} />
                    Đổi mật khẩu
                  </button>
                  <button onClick={() => handlePendingAdminAction("Cài đặt")} role="menuitem" type="button">
                    <Settings size={17} />
                    Cài đặt
                  </button>
                  <div className="admin-dropdown-divider" />
                  <div className="admin-dropdown-theme-section">
                    <small className="admin-dropdown-theme-label">Giao diện</small>
                    <div className="admin-dropdown-theme-toggle">
                      <button
                        className={isDarkTheme ? "admin-theme-btn" : "admin-theme-btn active"}
                        onClick={() => {
                          if (isDarkTheme) onToggleTheme?.();
                        }}
                        role="menuitemradio"
                        aria-checked={!isDarkTheme}
                        title="Nền sáng"
                        type="button"
                      >
                        <SunMedium size={15} />
                      </button>
                      <button
                        className={isDarkTheme ? "admin-theme-btn active" : "admin-theme-btn"}
                        onClick={() => {
                          if (!isDarkTheme) onToggleTheme?.();
                        }}
                        role="menuitemradio"
                        aria-checked={isDarkTheme}
                        title="Nền tối"
                        type="button"
                      >
                        <Moon size={15} />
                      </button>
                    </div>
                  </div>
                  <div className="admin-dropdown-divider" />
                  <button className="danger" onClick={handleAdminLogout} role="menuitem" type="button">
                    <LogOut size={17} />
                    Đăng xuất
                  </button>
                </div>
              )}
            </div>
          ) : (
            <button className="login-button" onClick={onGoAuth} type="button">
              <UserCircle size={18} />
              Đăng nhập
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
