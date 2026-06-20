import React, { useEffect, useRef, useState } from 'react';
import { Moon, Settings, SunMedium } from 'lucide-react';

export default function AdminHeader({ adminHeaderLabel, pageTitle, user, theme = 'light', onToggleTheme }) {
  const settingsMenuRef = useRef(null);
  const settingsCloseTimerRef = useRef(null);
  const [settingsMenuOpen, setSettingsMenuOpen] = useState(false);
  const isDarkTheme = theme === 'dark';
  const themeToggleLabel = isDarkTheme ? 'Chuyển sang nền sáng' : 'Bật nền tối';

  useEffect(() => {
    function handleClickOutside(event) {
      if (!settingsMenuRef.current?.contains(event.target)) {
        setSettingsMenuOpen(false);
      }
    }

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      if (settingsCloseTimerRef.current) window.clearTimeout(settingsCloseTimerRef.current);
    };
  }, []);

  function openSettingsMenu() {
    if (settingsCloseTimerRef.current) {
      window.clearTimeout(settingsCloseTimerRef.current);
      settingsCloseTimerRef.current = null;
    }
    setSettingsMenuOpen(true);
  }

  function scheduleCloseSettingsMenu() {
    if (settingsCloseTimerRef.current) window.clearTimeout(settingsCloseTimerRef.current);
    settingsCloseTimerRef.current = window.setTimeout(() => {
      setSettingsMenuOpen(false);
      settingsCloseTimerRef.current = null;
    }, 220);
  }

  return (
    <header className="admin-header">
      <div>
        <p>{adminHeaderLabel}</p>
        <h1>{pageTitle}</h1>
      </div>
      <div className="admin-header-actions">
        <div
          className="admin-settings-menu"
          onMouseEnter={openSettingsMenu}
          onMouseLeave={scheduleCloseSettingsMenu}
          ref={settingsMenuRef}
        >
          <button
            aria-expanded={settingsMenuOpen}
            aria-label="Cài đặt"
            className="admin-settings-trigger"
            onClick={() => setSettingsMenuOpen(isOpen => !isOpen)}
            title="Cài đặt"
            type="button"
          >
            <Settings size={18} />
          </button>
          {settingsMenuOpen && (
            <div className="settings-dropdown settings-dropdown-admin" role="menu">
              <div className="settings-dropdown-header">
                <strong>Giao diện</strong>
                <small>Chọn chế độ hiển thị</small>
              </div>
              <div className="settings-theme-options">
                <button
                  className={isDarkTheme ? 'settings-theme-option' : 'settings-theme-option active'}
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
                  className={isDarkTheme ? 'settings-theme-option active' : 'settings-theme-option'}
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
        <div className="admin-user-chip">
          <span>{user?.username?.[0]?.toUpperCase() || 'A'}</span>
          <div>
            <strong>{user?.username || 'admin'}</strong>
            <small>{user?.email || 'admin@doctruyen.com'}</small>
          </div>
        </div>
      </div>
    </header>
  );
}
