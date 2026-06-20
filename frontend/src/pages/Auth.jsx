import React, { useEffect, useMemo, useState } from "react";
import api, { isOk } from "../api/client.js";

function useLocalStorage(key, initial) {
  const [value, setValue] = useState(() => localStorage.getItem(key) || initial);

  const save = nextValue => {
    localStorage.setItem(key, nextValue);
    setValue(nextValue);
  };

  const remove = () => {
    localStorage.removeItem(key);
    setValue(initial);
  };

  return [value, save, remove];
}

async function apiFetch(path, options = {}) {
  try {
    const response = await api.request({
      url: path,
      method: options.method || "GET",
      headers: options.headers,
      data: options.body ? JSON.parse(options.body) : options.data,
    });

    return {
      ok: isOk(response),
      status: response.status,
      data: response.data,
    };
  } catch (error) {
    throw error.code === "ECONNABORTED"
      ? new Error("Không thể kết nối server. Vui lòng thử lại.")
      : new Error(error.response?.data?.message || error.message || "Yêu cầu thất bại.");
  }
}

const SOCIAL_AUTH_CONFIG = {
  google: {
    label: "Google",
    url: import.meta.env.VITE_GOOGLE_AUTH_URL || "",
    envName: "VITE_GOOGLE_AUTH_URL",
  },
  microsoft: {
    label: "Microsoft",
    url: import.meta.env.VITE_MICROSOFT_AUTH_URL || "",
    envName: "VITE_MICROSOFT_AUTH_URL",
  },
};

function EyeIcon({ open }) {
  if (open) {
    return (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0" />
        <circle cx="12" cy="12" r="3" />
      </svg>
    );
  }

  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49" />
      <path d="M14.084 14.158a3 3 0 0 1-4.242-4.242" />
      <path d="M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143" />
      <path d="m2 2 20 20" />
    </svg>
  );
}

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#EA4335" d="M12 10.2v3.9h5.42c-.24 1.25-.95 2.31-2 3.02l3.23 2.5c1.88-1.73 2.96-4.28 2.96-7.33 0-.7-.06-1.37-.17-2.03H12z" />
      <path fill="#34A853" d="M12 22c2.7 0 4.96-.9 6.62-2.44l-3.23-2.5c-.9.6-2.05.94-3.39.94-2.61 0-4.83-1.76-5.62-4.13H3.04v2.59A9.996 9.996 0 0 0 12 22z" />
      <path fill="#4A90E2" d="M6.38 13.87A5.995 5.995 0 0 1 6.07 12c0-.65.11-1.27.31-1.87V7.54H3.04A9.996 9.996 0 0 0 2 12c0 1.61.39 3.14 1.04 4.46l3.34-2.59z" />
      <path fill="#FBBC05" d="M12 5.96c1.47 0 2.79.5 3.83 1.47l2.87-2.87C16.95 2.92 14.69 2 12 2A9.996 9.996 0 0 0 3.04 7.54l3.34 2.59C7.17 7.72 9.39 5.96 12 5.96z" />
    </svg>
  );
}

function MicrosoftIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <rect x="2" y="2" width="9" height="9" fill="#F25022" />
      <rect x="13" y="2" width="9" height="9" fill="#7FBA00" />
      <rect x="2" y="13" width="9" height="9" fill="#00A4EF" />
      <rect x="13" y="13" width="9" height="9" fill="#FFB900" />
    </svg>
  );
}

function Field({
  label,
  labelExtra,
  type = "text",
  name,
  value,
  onChange,
  placeholder,
  autoComplete,
  minLength,
  required,
  icon,
  rightSlot,
  error,
}) {
  return (
    <div style={{ marginBottom: error ? 8 : 18 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
        <label style={{ display: "block", fontSize: 13, fontWeight: 500, color: "var(--color-text-secondary)", margin: 0 }}>
          {label}
        </label>
        {labelExtra}
      </div>
      <div style={{ position: "relative" }}>
        {icon ? (
          <span style={{ position: "absolute", left: 13, top: "50%", transform: "translateY(-50%)", color: "var(--color-text-tertiary)", display: "flex", alignItems: "center" }}>
            {icon}
          </span>
        ) : null}
        <input
          type={type}
          name={name}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          autoComplete={autoComplete}
          minLength={minLength}
          required={required}
          style={{
            width: "100%",
            boxSizing: "border-box",
            padding: icon ? "11px 40px 11px 40px" : "11px 16px",
            paddingRight: rightSlot ? 44 : 16,
            border: `1px solid ${error ? "#e24b4a" : "var(--color-border-secondary)"}`,
            borderRadius: 10,
            fontSize: 14,
            background: "var(--color-background-primary)",
            color: "var(--color-text-primary)",
            outline: "none",
          }}
        />
        {rightSlot ? (
          <span style={{ position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)", color: "var(--color-text-tertiary)", display: "flex", alignItems: "center" }}>
            {rightSlot}
          </span>
        ) : null}
      </div>
      {error ? <p style={{ margin: "4px 0 0", fontSize: 12, color: "#e24b4a" }}>{error}</p> : null}
    </div>
  );
}

function Avatar({ username, size = 44 }) {
  const colors = ["#e63946", "#2a9d8f", "#457b9d", "#6a4c93", "#f4a261", "#2dc653"];
  let hash = 0;
  for (let i = 0; i < username.length; i += 1) {
    hash = username.charCodeAt(i) + ((hash << 5) - hash);
  }
  const background = colors[Math.abs(hash) % colors.length];

  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: "50%",
        background,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        color: "#fff",
        fontWeight: 700,
        fontSize: size * 0.36,
        flexShrink: 0,
      }}
    >
      {username[0]?.toUpperCase()}
    </div>
  );
}

function NoticeBox({ error }) {
  if (!error) return null;
  return (
    <div
      style={{
        background: "#fcebeb",
        border: "0.5px solid #f7c1c1",
        borderRadius: 8,
        padding: "10px 14px",
        color: "#a32d2d",
        fontSize: 13,
        marginBottom: 16,
      }}
    >
      {error}
    </div>
  );
}

function SocialLoginButton({ provider, icon, onClick }) {
  const config = SOCIAL_AUTH_CONFIG[provider];
  return (
    <button
      type="button"
      onClick={() => onClick(provider)}
      style={{
        width: "100%",
        padding: "11px 14px",
        borderRadius: 10,
        border: "1px solid #dadce0",
        background: "#fff",
        color: "#1f1f1f",
        fontSize: 14,
        fontWeight: 600,
        cursor: "pointer",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        gap: 10,
      }}
    >
      {icon}
      <span>Tiếp tục với {config.label}</span>
    </button>
  );
}

function ProfileCard({ user, onLogout }) {
  const isAdmin = Number(user.role_id) === 1;
  const isUploader = Number(user.role_id) === 3;

  return (
    <div style={{ animation: "fadeUp 0.3s ease" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 16, background: "var(--color-background-secondary)", borderRadius: 14, padding: "20px 24px", marginBottom: 24 }}>
        <Avatar username={user.username} size={56} />
        <div>
          <div style={{ fontWeight: 600, fontSize: 17, color: "var(--color-text-primary)" }}>{user.username}</div>
          <div style={{ fontSize: 13, color: "var(--color-text-secondary)", marginTop: 2 }}>{user.email}</div>
          <span
            style={{
              display: "inline-block",
              marginTop: 6,
              fontSize: 11,
              fontWeight: 600,
              padding: "3px 10px",
              borderRadius: 20,
              color: isAdmin ? "#993c1d" : isUploader ? "#8a5a00" : "#0f6e56",
              background: isAdmin ? "#faece7" : isUploader ? "#fff3cf" : "#e1f5ee",
            }}
          >
            {isAdmin ? "Admin" : isUploader ? "Người đăng truyện" : "Người dùng"}
          </span>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10, marginBottom: 24 }}>
        {[
          { label: "Đang theo dõi", value: "0", icon: "❤" },
          { label: "Đã đọc", value: "0", icon: "📖" },
          { label: "Bình luận", value: "0", icon: "💬" },
        ].map(item => (
          <div key={item.label} style={{ background: "var(--color-background-secondary)", borderRadius: 10, padding: "14px 12px", textAlign: "center" }}>
            <div style={{ fontSize: 20, marginBottom: 4 }}>{item.icon}</div>
            <div style={{ fontSize: 18, fontWeight: 600, color: "var(--color-text-primary)" }}>{item.value}</div>
            <div style={{ fontSize: 11, color: "var(--color-text-secondary)", marginTop: 2 }}>{item.label}</div>
          </div>
        ))}
      </div>

      <div style={{ display: "flex", gap: 10 }}>
        <button
          type="button"
          style={{
            flex: 1,
            padding: "11px 0",
            borderRadius: 10,
            background: "var(--color-background-secondary)",
            border: "0.5px solid var(--color-border-secondary)",
            color: "var(--color-text-primary)",
            fontSize: 14,
            fontWeight: 500,
            cursor: "pointer",
          }}
        >
          Chỉnh sửa hồ sơ
        </button>
        <button
          type="button"
          onClick={onLogout}
          style={{
            flex: 1,
            padding: "11px 0",
            borderRadius: 10,
            background: "#fcebeb",
            border: "0.5px solid #f7c1c1",
            color: "#a32d2d",
            fontSize: 14,
            fontWeight: 600,
            cursor: "pointer",
          }}
        >
          Đăng xuất
        </button>
      </div>
    </div>
  );
}

function LoginForm({ onSuccess, onSwitch }) {
  const [form, setForm] = useState({ email: "", password: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});

  const handleChange = event => {
    setForm(current => ({ ...current, [event.target.name]: event.target.value }));
    setError("");
    setFieldErrors(current => ({ ...current, [event.target.name]: "" }));
  };

  const validate = () => {
    const nextErrors = {};
    if (!form.email.trim()) nextErrors.email = "Vui lòng nhập email.";
    else if (!/\S+@\S+\.\S+/.test(form.email)) nextErrors.email = "Email không hợp lệ.";
    if (!form.password) nextErrors.password = "Vui lòng nhập mật khẩu.";
    return nextErrors;
  };

  const handleSubmit = async event => {
    event.preventDefault();
    const nextErrors = validate();
    if (Object.keys(nextErrors).length) {
      setFieldErrors(nextErrors);
      return;
    }

    setLoading(true);
    setError("");
    try {
      const { ok, data } = await apiFetch("/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: form.email.trim(), password: form.password }),
      });
      if (!ok) throw new Error(data.message || "Đăng nhập thất bại.");
      onSuccess(data.token, data.user);
    } catch (submitError) {
      setError(submitError.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSocialLogin = provider => {
    const config = SOCIAL_AUTH_CONFIG[provider];
    setError("");
    setFieldErrors({});

    if (!config.url) {
      setError(`${config.label} chưa được cấu hình. Cần thêm ${config.envName} để bật đăng nhập ${config.label}.`);
      return;
    }

    window.location.href = config.url;
  };

  return (
    <form onSubmit={handleSubmit} style={{ animation: "fadeUp 0.25s ease" }}>
      <Field
        label="Email"
        name="email"
        type="email"
        value={form.email}
        onChange={handleChange}
        placeholder="you@example.com"
        autoComplete="email"
        required
        icon={<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m22 7-8.991 5.727a2 2 0 0 1-2.009 0L2 7" /><rect x="2" y="4" width="20" height="16" rx="2" /></svg>}
        error={fieldErrors.email}
      />
      <Field
        label="Mật khẩu"
        labelExtra={
          <button
            type="button"
            onClick={() => onSwitch("forgot")}
            style={{
              background: "none",
              border: "none",
              color: "var(--nav-primary)",
              fontSize: 12,
              fontWeight: 500,
              cursor: "pointer",
              padding: 0,
            }}
          >
            Quên mật khẩu?
          </button>
        }
        name="password"
        type={showPassword ? "text" : "password"}
        value={form.password}
        onChange={handleChange}
        placeholder="Nhập mật khẩu"
        autoComplete="current-password"
        required
        icon={<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" /><path d="m9 12 2 2 4-4" /></svg>}
        rightSlot={
          <button type="button" onClick={() => setShowPassword(current => !current)} style={{ background: "none", border: "none", cursor: "pointer", padding: 2, color: "var(--color-text-tertiary)", display: "flex" }}>
            <EyeIcon open={showPassword} />
          </button>
        }
        error={fieldErrors.password}
      />

      <NoticeBox error={error} />

      <button
        type="submit"
        disabled={loading}
        style={{
          width: "100%",
          padding: "13px 0",
          background: loading ? "var(--color-border-secondary)" : "var(--nav-primary)",
          color: "var(--nav-primary-foreground)",
          border: "none",
          borderRadius: 10,
          fontSize: 15,
          fontWeight: 600,
          cursor: loading ? "not-allowed" : "pointer",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 8,
        }}
      >
        {loading ? "Đang đăng nhập..." : "Đăng nhập"}
      </button>

      <div style={{ marginTop: 18 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 14 }}>
          <span style={{ flex: 1, height: 1, background: "var(--color-border-tertiary)" }} />
          <span style={{ fontSize: 12, color: "var(--color-text-secondary)", fontWeight: 500 }}>Hoặc tiếp tục với</span>
          <span style={{ flex: 1, height: 1, background: "var(--color-border-tertiary)" }} />
        </div>
        <div style={{ display: "grid", gap: 10 }}>
          <SocialLoginButton provider="google" icon={<GoogleIcon />} onClick={handleSocialLogin} />
          <SocialLoginButton provider="microsoft" icon={<MicrosoftIcon />} onClick={handleSocialLogin} />
        </div>
      </div>

      <div style={{ textAlign: "center", marginTop: 20, fontSize: 14, color: "var(--color-text-secondary)" }}>
        Chưa có tài khoản?{" "}
        <button type="button" onClick={() => onSwitch("register")} style={{ background: "none", border: "none", color: "var(--nav-primary)", fontWeight: 600, cursor: "pointer", fontSize: 14 }}>
          Đăng ký ngay
        </button>
      </div>
    </form>
  );
}

function RegisterForm({ onSuccess, onSwitch }) {
  const [form, setForm] = useState({ username: "", email: "", password: "", confirm: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});

  const handleChange = event => {
    setForm(current => ({ ...current, [event.target.name]: event.target.value }));
    setError("");
    setFieldErrors(current => ({ ...current, [event.target.name]: "" }));
  };

  const validate = () => {
    const nextErrors = {};
    if (!form.username.trim()) nextErrors.username = "Vui lòng nhập tên đăng nhập.";
    else if (form.username.trim().length < 3) nextErrors.username = "Tên đăng nhập phải có ít nhất 3 ký tự.";
    if (!form.email.trim()) nextErrors.email = "Vui lòng nhập email.";
    else if (!/\S+@\S+\.\S+/.test(form.email)) nextErrors.email = "Email không hợp lệ.";
    if (!form.password) nextErrors.password = "Vui lòng nhập mật khẩu.";
    else if (form.password.length < 6) nextErrors.password = "Mật khẩu phải có ít nhất 6 ký tự.";
    if (!form.confirm) nextErrors.confirm = "Vui lòng xác nhận mật khẩu.";
    else if (form.confirm !== form.password) nextErrors.confirm = "Mật khẩu xác nhận không khớp.";
    return nextErrors;
  };

  const strength = useMemo(() => {
    const password = form.password;
    if (!password) return 0;
    let score = 0;
    if (password.length >= 6) score += 1;
    if (password.length >= 10) score += 1;
    if (/[A-Z]/.test(password)) score += 1;
    if (/[0-9]/.test(password)) score += 1;
    if (/[^A-Za-z0-9]/.test(password)) score += 1;
    return Math.min(score, 4);
  }, [form.password]);

  const strengthLabels = ["", "Yếu", "Trung bình", "Khá", "Mạnh"];
  const strengthColors = ["", "#e24b4a", "#ef9f27", "#2a9d8f", "#1d9e75"];

  const handleSubmit = async event => {
    event.preventDefault();
    const nextErrors = validate();
    if (Object.keys(nextErrors).length) {
      setFieldErrors(nextErrors);
      return;
    }

    setLoading(true);
    setError("");
    try {
      const { ok, data } = await apiFetch("/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: form.username.trim(),
          email: form.email.trim(),
          password: form.password,
        }),
      });
      if (!ok) throw new Error(data.message || "Đăng ký thất bại.");
      onSuccess(form.email.trim());
    } catch (submitError) {
      setError(submitError.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} style={{ animation: "fadeUp 0.25s ease" }}>
      <Field
        label="Tên đăng nhập"
        name="username"
        value={form.username}
        onChange={handleChange}
        placeholder="vd: nguyenvana"
        autoComplete="username"
        required
        icon={<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" /></svg>}
        error={fieldErrors.username}
      />
      <Field
        label="Email"
        name="email"
        type="email"
        value={form.email}
        onChange={handleChange}
        placeholder="you@example.com"
        autoComplete="email"
        required
        icon={<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m22 7-8.991 5.727a2 2 0 0 1-2.009 0L2 7" /><rect x="2" y="4" width="20" height="16" rx="2" /></svg>}
        error={fieldErrors.email}
      />
      <Field
        label="Mật khẩu"
        name="password"
        type={showPassword ? "text" : "password"}
        value={form.password}
        onChange={handleChange}
        placeholder="Tối thiểu 6 ký tự"
        autoComplete="new-password"
        minLength={6}
        required
        icon={<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" /><path d="m9 12 2 2 4-4" /></svg>}
        rightSlot={
          <button type="button" onClick={() => setShowPassword(current => !current)} style={{ background: "none", border: "none", cursor: "pointer", padding: 2, color: "var(--color-text-tertiary)", display: "flex" }}>
            <EyeIcon open={showPassword} />
          </button>
        }
        error={fieldErrors.password}
      />

      {form.password ? (
        <div style={{ marginBottom: 16, marginTop: -8 }}>
          <div style={{ display: "flex", gap: 4, marginBottom: 4 }}>
            {[1, 2, 3, 4].map(item => (
              <div key={item} style={{ flex: 1, height: 4, borderRadius: 2, background: item <= strength ? strengthColors[strength] : "var(--color-border-tertiary)" }} />
            ))}
          </div>
          {strength > 0 ? <span style={{ fontSize: 11, color: strengthColors[strength] }}>Độ mạnh: {strengthLabels[strength]}</span> : null}
        </div>
      ) : null}

      <Field
        label="Xác nhận mật khẩu"
        name="confirm"
        type={showPassword ? "text" : "password"}
        value={form.confirm}
        onChange={handleChange}
        placeholder="Nhập lại mật khẩu"
        autoComplete="new-password"
        required
        icon={<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" /><path d="m9 12 2 2 4-4" /></svg>}
        error={fieldErrors.confirm}
      />

      <NoticeBox error={error} />

      <button
        type="submit"
        disabled={loading}
        style={{
          width: "100%",
          padding: "13px 0",
          background: loading ? "var(--color-border-secondary)" : "var(--nav-primary)",
          color: "var(--nav-primary-foreground)",
          border: "none",
          borderRadius: 10,
          fontSize: 15,
          fontWeight: 600,
          cursor: loading ? "not-allowed" : "pointer",
        }}
      >
        {loading ? "Đang tạo tài khoản..." : "Tạo tài khoản"}
      </button>

      <div style={{ textAlign: "center", marginTop: 20, fontSize: 14, color: "var(--color-text-secondary)" }}>
        Đã có tài khoản?{" "}
        <button type="button" onClick={() => onSwitch("login")} style={{ background: "none", border: "none", color: "var(--nav-primary)", fontWeight: 600, cursor: "pointer", fontSize: 14 }}>
          Đăng nhập
        </button>
      </div>
    </form>
  );
}

function ForgotPasswordForm({ onSwitch }) {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [devResetLink, setDevResetLink] = useState("");

  const handleSubmit = async event => {
    event.preventDefault();
    if (!email.trim()) {
      setError("Vui lòng nhập email.");
      return;
    }

    setLoading(true);
    setError("");
    setSuccessMsg("");
    setDevResetLink("");

    try {
      const { ok, data } = await apiFetch("/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim() }),
      });
      if (!ok) throw new Error(data.message || "Gửi yêu cầu thất bại.");
      
      setSuccessMsg("Yêu cầu đã được xử lý thành công!");
      if (data.devResetLink) {
        setDevResetLink(data.devResetLink);
      }
    } catch (submitError) {
      setError(submitError.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} style={{ animation: "fadeUp 0.25s ease" }}>
      <Field
        label="Email liên kết với tài khoản"
        name="email"
        type="email"
        value={email}
        onChange={e => { setEmail(e.target.value); setError(""); }}
        placeholder="you@example.com"
        autoComplete="email"
        required
        icon={<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m22 7-8.991 5.727a2 2 0 0 1-2.009 0L2 7" /><rect x="2" y="4" width="20" height="16" rx="2" /></svg>}
        error={error}
      />

      {successMsg ? (
        <div style={{ background: "#e1f5ee", border: "0.5px solid #5dcaa5", borderRadius: 10, padding: "14px 16px", color: "#085041", fontSize: 13, marginBottom: 18 }}>
          <p style={{ margin: "0 0 8px 0", fontWeight: 600 }}>{successMsg}</p>
          <p style={{ margin: "0 0 12px 0", fontSize: 12, color: "#0a5d4c", lineHeight: 1.5 }}>
            Vì hệ thống đang chạy ở môi trường <strong>Local</strong>, bạn có thể kiểm tra Log/Terminal của backend để lấy link, hoặc bấm/copy nhanh đường dẫn thử nghiệm dưới đây để đặt lại mật khẩu:
          </p>
          {devResetLink ? (
            <a 
              href={devResetLink} 
              style={{ 
                display: "block", 
                background: "#ffffff", 
                padding: "8px 12px", 
                borderRadius: 6, 
                border: "1px solid #c2ebd9", 
                color: "var(--nav-primary)", 
                fontSize: 12, 
                textDecoration: "none", 
                fontWeight: 600,
                wordBreak: "break-all",
                textAlign: "center"
              }}
            >
              Đặt lại mật khẩu ngay tại đây
            </a>
          ) : null}
        </div>
      ) : null}

      <button
        type="submit"
        disabled={loading}
        style={{
          width: "100%",
          padding: "13px 0",
          background: loading ? "var(--color-border-secondary)" : "var(--nav-primary)",
          color: "var(--nav-primary-foreground)",
          border: "none",
          borderRadius: 10,
          fontSize: 15,
          fontWeight: 600,
          cursor: loading ? "not-allowed" : "pointer",
        }}
      >
        {loading ? "Đang gửi yêu cầu..." : "Gửi yêu cầu đặt lại mật khẩu"}
      </button>

      <div style={{ textAlign: "center", marginTop: 20, fontSize: 14, color: "var(--color-text-secondary)" }}>
        Nhớ ra mật khẩu?{" "}
        <button type="button" onClick={() => onSwitch("login")} style={{ background: "none", border: "none", color: "var(--nav-primary)", fontWeight: 600, cursor: "pointer", fontSize: 14 }}>
          Đăng nhập ngay
        </button>
      </div>
    </form>
  );
}

function ResetPasswordForm({ onSwitch }) {
  const [form, setForm] = useState({ password: "", confirm: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  // Lấy token từ query string
  const token = new URLSearchParams(window.location.search).get("token");

  const handleChange = event => {
    setForm(current => ({ ...current, [event.target.name]: event.target.value }));
    setError("");
  };

  const handleSubmit = async event => {
    event.preventDefault();
    if (!token) {
      setError("Không tìm thấy token đặt lại mật khẩu hợp lệ trên đường dẫn.");
      return;
    }
    if (form.password.length < 6) {
      setError("Mật khẩu mới phải có ít nhất 6 ký tự.");
      return;
    }
    if (form.password !== form.confirm) {
      setError("Mật khẩu xác nhận không khớp.");
      return;
    }

    setLoading(true);
    setError("");
    try {
      const { ok, data } = await apiFetch("/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password: form.password }),
      });
      if (!ok) throw new Error(data.message || "Đặt lại mật khẩu thất bại.");
      setSuccess(true);
    } catch (submitError) {
      setError(submitError.message);
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div style={{ textAlign: "center", padding: "20px 10px", animation: "fadeUp 0.25s ease" }}>
        <div style={{ fontSize: 44, color: "#1d9e75", marginBottom: 16 }}>✓</div>
        <h3 style={{ fontSize: 18, fontWeight: 600, color: "var(--color-text-primary)", margin: "0 0 8px" }}>
          Đặt lại mật khẩu thành công!
        </h3>
        <p style={{ fontSize: 13, color: "var(--color-text-secondary)", margin: "0 0 24px" }}>
          Tài khoản của bạn đã được cập nhật mật khẩu mới. Bây giờ bạn đã có thể đăng nhập.
        </p>
        <button
          type="button"
          onClick={() => {
            // Chuyển chế độ đăng nhập và làm sạch token trên URL nếu có
            window.history.replaceState({}, document.title, window.location.pathname);
            onSwitch("login");
          }}
          style={{
            width: "100%",
            padding: "13px 0",
            background: "var(--nav-primary)",
            color: "var(--nav-primary-foreground)",
            border: "none",
            borderRadius: 10,
            fontSize: 15,
            fontWeight: 600,
            cursor: "pointer",
          }}
        >
          Đăng nhập ngay
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} style={{ animation: "fadeUp 0.25s ease" }}>
      {!token ? (
        <div style={{ background: "#fcebeb", border: "0.5px solid #f7c1c1", borderRadius: 8, padding: "10px 14px", color: "#a32d2d", fontSize: 13, marginBottom: 16 }}>
          <strong>Lỗi:</strong> Thiếu token đặt lại mật khẩu. Vui lòng sử dụng đúng đường link được cung cấp trong Terminal hoặc phản hồi của Backend.
        </div>
      ) : null}

      <Field
        label="Mật khẩu mới"
        name="password"
        type={showPassword ? "text" : "password"}
        value={form.password}
        onChange={handleChange}
        placeholder="Tối thiểu 6 ký tự"
        autoComplete="new-password"
        minLength={6}
        required
        icon={<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" /><path d="m9 12 2 2 4-4" /></svg>}
        rightSlot={
          <button type="button" onClick={() => setShowPassword(current => !current)} style={{ background: "none", border: "none", cursor: "pointer", padding: 2, color: "var(--color-text-tertiary)", display: "flex" }}>
            <EyeIcon open={showPassword} />
          </button>
        }
        error={error && form.password.length < 6 ? error : ""}
      />

      <Field
        label="Xác nhận mật khẩu mới"
        name="confirm"
        type={showPassword ? "text" : "password"}
        value={form.confirm}
        onChange={handleChange}
        placeholder="Nhập lại mật khẩu mới"
        autoComplete="new-password"
        required
        icon={<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" /><path d="m9 12 2 2 4-4" /></svg>}
        error={error && form.password !== form.confirm ? error : ""}
      />

      {error && form.password.length >= 6 && form.password === form.confirm ? (
        <NoticeBox error={error} />
      ) : null}

      <button
        type="submit"
        disabled={loading || !token}
        style={{
          width: "100%",
          padding: "13px 0",
          background: loading || !token ? "var(--color-border-secondary)" : "var(--nav-primary)",
          color: "var(--nav-primary-foreground)",
          border: "none",
          borderRadius: 10,
          fontSize: 15,
          fontWeight: 600,
          cursor: loading || !token ? "not-allowed" : "pointer",
        }}
      >
        {loading ? "Đang xử lý..." : "Cập nhật mật khẩu mới"}
      </button>

      <div style={{ textAlign: "center", marginTop: 20, fontSize: 14, color: "var(--color-text-secondary)" }}>
        Quay lại{" "}
        <button type="button" onClick={() => onSwitch("login")} style={{ background: "none", border: "none", color: "var(--nav-primary)", fontWeight: 600, cursor: "pointer", fontSize: 14 }}>
          Đăng nhập
        </button>
      </div>
    </form>
  );
}

function SuccessToast({ message, onDone }) {
  useEffect(() => {
    const timer = setTimeout(onDone, 2200);
    return () => clearTimeout(timer);
  }, [onDone]);

  return (
    <div style={{ background: "#e1f5ee", border: "0.5px solid #5dcaa5", borderRadius: 10, padding: "14px 18px", display: "flex", alignItems: "center", gap: 12, animation: "fadeUp 0.25s ease", marginBottom: 20 }}>
      <span style={{ fontSize: 20 }}>✓</span>
      <span style={{ fontSize: 14, color: "#085041", fontWeight: 500 }}>{message}</span>
    </div>
  );
}

export default function Auth({ onGoHome, onLoginSuccess, initialMode }) {
  const [mode, setMode] = useState(initialMode || "login");
  const [token, setToken, removeToken] = useLocalStorage("doctruyen_token", "");
  const [user, setUser] = useState(null);
  const [toast, setToast] = useState("");
  const [loadingUser, setLoadingUser] = useState(false);

  useEffect(() => {
    if (token) {
      fetchMe(token);
    }
  }, []);

  useEffect(() => {
    if (initialMode) {
      setMode(initialMode);
    }
  }, [initialMode]);

  async function fetchMe(currentToken) {
    setLoadingUser(true);
    try {
      const { ok, data } = await apiFetch("/auth/me", {
        headers: { Authorization: `Bearer ${currentToken}` },
      });
      if (!ok) throw new Error("Không thể tải tài khoản.");
      setUser(data);
      localStorage.setItem("doctruyen_user", JSON.stringify(data));
      if (onLoginSuccess) {
        setTimeout(() => onLoginSuccess(data), 300);
      }
    } catch {
      removeToken();
      localStorage.removeItem("doctruyen_user");
      setUser(null);
    } finally {
      setLoadingUser(false);
    }
  }

  function handleLoginSuccess(tokenValue, nextUser) {
    setToken(tokenValue);
    setUser(nextUser);
    localStorage.setItem("doctruyen_user", JSON.stringify(nextUser));
    setToast(`Chào mừng trở lại, ${nextUser.username}.`);
    if (onLoginSuccess) {
      setTimeout(() => onLoginSuccess(nextUser), 500);
      return;
    }
    if (onGoHome) {
      setTimeout(onGoHome, 500);
    }
  }

  function handleRegisterSuccess() {
    setToast("Đăng ký thành công. Bạn có thể đăng nhập ngay.");
    setMode("login");
  }

  function handleLogout() {
    removeToken();
    localStorage.removeItem("doctruyen_user");
    setUser(null);
    setToast("Đã đăng xuất thành công.");
  }

  const isLoggedIn = Boolean(token && user);

  return (
    <>
      <style>{`
        @keyframes fadeUp {
          from { opacity: 0; transform: translateY(12px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>

      <div style={{ minHeight: "100vh", background: "var(--color-background-tertiary)", display: "flex", alignItems: "center", justifyContent: "center", padding: "24px 16px", fontFamily: "var(--font-sans, 'Segoe UI', sans-serif)" }}>
        <div style={{ display: "flex", width: "100%", maxWidth: 900, minHeight: 560, borderRadius: 20, overflow: "hidden", boxShadow: "0 24px 64px rgba(0,0,0,0.12)", border: "0.5px solid var(--color-border-tertiary)" }}>
          <div style={{ flex: "0 0 360px", background: "var(--color-surface-primary)", padding: "48px 40px", display: "flex", flexDirection: "column", justifyContent: "space-between", borderRight: "1px solid var(--color-border-tertiary)" }}>
            <div>
              <img src="/logo-gao-20260611.png" alt="Gạo - Truyện hay ở đây" style={{ display: "block", height: 68, width: "auto", marginBottom: 40 }} />
              <h2 style={{ color: "var(--color-text-primary)", fontSize: 26, fontWeight: 700, margin: "0 0 12px", lineHeight: 1.3 }}>Kho truyện hay ở đây</h2>
              <p style={{ color: "var(--color-text-secondary)", fontSize: 14, lineHeight: 1.7, margin: 0 }}>
                Đọc hàng nghìn bộ truyện, theo dõi tiến độ và khám phá nội dung mới mỗi ngày.
              </p>
            </div>

            <div>
              {[
                { icon: "📚", text: "Kho truyện đa dạng và cập nhật liên tục" },
                { icon: "🔄", text: "Theo dõi chapter mới theo thời gian thực" },
                { icon: "🔖", text: "Lưu truyện yêu thích và lịch sử đọc" },
                { icon: "🛡", text: "Sẵn sàng mở rộng với Google và Microsoft" },
              ].map(item => (
                <div key={item.text} style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 14 }}>
                  <span style={{ width: 34, height: 34, borderRadius: 8, background: "var(--color-background-secondary)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16, flexShrink: 0 }}>
                    {item.icon}
                  </span>
                  <span style={{ color: "var(--color-text-secondary)", fontSize: 13 }}>{item.text}</span>
                </div>
              ))}
            </div>
          </div>

          <div style={{ flex: 1, background: "var(--color-background-primary)", padding: "40px 44px", display: "flex", flexDirection: "column", justifyContent: "center" }}>
            {toast ? <SuccessToast message={toast} onDone={() => setToast("")} /> : null}

            {loadingUser ? (
              <div style={{ textAlign: "center", padding: "40px 0", color: "var(--color-text-secondary)" }}>Đang tải tài khoản...</div>
            ) : isLoggedIn ? (
              <>
                <h2 style={{ margin: "0 0 20px", fontSize: 20, fontWeight: 600, color: "var(--color-text-primary)" }}>Tài khoản của bạn</h2>
                <ProfileCard user={user} onLogout={handleLogout} />
              </>
            ) : (
              <>
                {["login", "register"].includes(mode) ? (
                  <div style={{ display: "flex", gap: 0, marginBottom: 32, background: "var(--color-background-secondary)", borderRadius: 10, padding: 4 }}>
                    {[["login", "Đăng nhập"], ["register", "Đăng ký"]].map(([tabMode, label]) => (
                      <button
                        key={tabMode}
                        type="button"
                        onClick={() => setMode(tabMode)}
                        style={{
                          flex: 1,
                          padding: "9px 0",
                          border: "none",
                          borderRadius: 8,
                          fontSize: 14,
                          fontWeight: mode === tabMode ? 600 : 400,
                          cursor: "pointer",
                          background: mode === tabMode ? "var(--color-background-primary)" : "transparent",
                          color: mode === tabMode ? "var(--color-text-primary)" : "var(--color-text-secondary)",
                          boxShadow: mode === tabMode ? "0 1px 4px rgba(0,0,0,0.08)" : "none",
                        }}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                ) : null}

                <div style={{ marginBottom: 6 }}>
                  <h2 style={{ margin: "0 0 4px", fontSize: 20, fontWeight: 600, color: "var(--color-text-primary)" }}>
                    {mode === "login" ? "Chào mừng trở lại" : mode === "register" ? "Tạo tài khoản mới" : mode === "forgot" ? "Quên mật khẩu" : "Đặt lại mật khẩu"}
                  </h2>
                  <p style={{ margin: "0 0 24px", fontSize: 13, color: "var(--color-text-secondary)" }}>
                    {mode === "login" ? "Đăng nhập để tiếp tục đọc truyện." : mode === "register" ? "Điền thông tin để bắt đầu sử dụng hệ thống." : mode === "forgot" ? "Nhập email của bạn để nhận đường liên kết đặt lại mật khẩu." : "Nhập mật khẩu mới cho tài khoản của bạn."}
                  </p>
                </div>

                {mode === "login" ? (
                  <LoginForm onSuccess={handleLoginSuccess} onSwitch={setMode} />
                ) : mode === "register" ? (
                  <RegisterForm onSuccess={handleRegisterSuccess} onSwitch={setMode} />
                ) : mode === "forgot" ? (
                  <ForgotPasswordForm onSwitch={setMode} />
                ) : (
                  <ResetPasswordForm onSwitch={setMode} />
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
