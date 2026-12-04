"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { signIn } from "next-auth/react";
import {
  LogIn,
  UserPlus,
  Eye,
  EyeOff,
  ShieldCheck,
  Lock,
  Languages,
  ArrowRight,
  Check,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";
import { SeraSpinner } from "@/components/ui/SeraSpinner";
import { sanitizeCallbackUrl } from "@/lib/safeRedirect";

function GoogleLogo() {
  return (
    <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
      />
    </svg>
  );
}

function LoginFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const safeCallbackUrl = sanitizeCallbackUrl(searchParams.get("callbackUrl"), "/books");
  const authRequired = searchParams.get("reason") === "auth_required";
  const oauthError = searchParams.get("error");

  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [errorMsg, setErrorMsg] = useState<string | null>(
    oauthError ? "Đăng nhập thất bại. Vui lòng thử lại." : null
  );
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [googleEnabled, setGoogleEnabled] = useState<boolean>(false);

  useEffect(() => {
    fetch("/api/auth/providers-status")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (typeof data?.googleEnabled === "boolean") {
          setGoogleEnabled(data.googleEnabled);
        }
      })
      .catch(() => {});
  }, []);

  // Live password strength checklist for registration
  const pwRules = {
    len: password.length >= 8,
    upper: /[A-Z]/.test(password),
    lower: /[a-z]/.test(password),
    num: /[0-9]/.test(password),
  };
  const isPwStrong = pwRules.len && pwRules.upper && pwRules.lower && pwRules.num;

  const handleGoogleSignIn = async () => {
    setErrorMsg(null);
    setSuccessMsg(null);
    if (!googleEnabled) {
      setErrorMsg(
        "Đăng nhập bằng Google tạm thời chưa được kích hoạt trên hệ thống. Vui lòng đăng nhập bằng tài khoản bên dưới."
      );
      return;
    }
    setGoogleLoading(true);
    try {
      await signIn("google", { callbackUrl: safeCallbackUrl });
    } catch {
      setErrorMsg("Không thể kết nối tới Google OAuth. Vui lòng thử lại.");
      setGoogleLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (mode === "register") {
      if (!isPwStrong) {
        setErrorMsg("Mật khẩu chưa đạt yêu cầu bảo mật tối thiểu bên dưới.");
        return;
      }
      if (password !== confirmPassword) {
        setErrorMsg("Mật khẩu xác nhận không khớp.");
        return;
      }
    }

    setLoading(true);
    try {
      if (mode === "register") {
        const res = await fetch("/api/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: name.trim(),
            username: username.trim(),
            email: email.trim(),
            password,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          setErrorMsg(data.error || "Đăng ký không thành công.");
          return;
        }

        // Automatically sign in right after successful registration
        setSuccessMsg("Đăng ký thành công! Đang đăng nhập vào hệ thống...");
        const loginRes = await signIn("credentials", {
          identifier: email.trim(),
          password,
          redirect: false,
        });

        if (loginRes && !loginRes.error) {
          router.push(safeCallbackUrl);
          router.refresh();
          return;
        }

        setMode("login");
        setIdentifier(email.trim());
        setPassword("");
        setConfirmPassword("");
        setSuccessMsg("Đăng ký thành công! Bạn có thể đăng nhập ngay bây giờ.");
      } else {
        const result = await signIn("credentials", {
          identifier: identifier.trim(),
          password,
          redirect: false,
        });

        if (result && !result.error) {
          router.push(safeCallbackUrl);
          router.refresh();
          return;
        }

        if (result?.code === "rate_limited") {
          setErrorMsg(
            "Tài khoản tạm khóa bảo vệ do nhập sai quá 5 lần. Vui lòng thử lại sau 15 phút."
          );
        } else {
          setErrorMsg("Tên đăng nhập/Email hoặc mật khẩu không chính xác.");
        }
      }
    } catch {
      setErrorMsg("Có lỗi kết nối tới máy chủ. Vui lòng thử lại.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md space-y-4 py-3">
      {/* Notice when redirected from a protected feature */}
      {authRequired && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50/95 p-3.5 text-xs font-semibold text-amber-900 shadow-sm backdrop-blur-md">
          <Lock className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          <p className="leading-relaxed">
            Tính năng này yêu cầu đăng nhập. Nếu mới ghé lần đầu, bạn có thể dùng miễn phí{" "}
            <Link href="/alphabet" className="font-black underline hover:text-amber-700">
              Bảng chữ cái
            </Link>
            , hoặc đăng ký/đăng nhập ngay bên dưới để mở khóa toàn bộ tính năng!
          </p>
        </div>
      )}

      <div className="card-3d space-y-5 rounded-3xl p-6 sm:p-7">
        {/* Header */}
        <div className="text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-zinc-900 font-jp text-xl font-black text-white shadow-md">
            鳥
          </div>
          <h1 className="text-xl font-black tracking-tight text-zinc-900">
            {mode === "login" ? "Đăng nhập Dekiru 3D" : "Đăng ký tài khoản mới"}
          </h1>
          <p className="mt-1 flex items-center justify-center gap-1 text-[11.5px] font-semibold text-zinc-500">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
            Phiên đăng nhập mã hóa HttpOnly • Bảo vệ mật khẩu Bcrypt
          </p>
        </div>

        {/* Mode Switcher */}
        <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-zinc-200/80 bg-zinc-100/70 p-1">
          <button
            type="button"
            onClick={() => {
              setMode("login");
              setErrorMsg(null);
              setSuccessMsg(null);
            }}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition-all ${
              mode === "login"
                ? "bg-zinc-900 text-white shadow-sm"
                : "text-zinc-600 hover:text-zinc-950"
            }`}
          >
            <LogIn className="h-3.5 w-3.5" /> Đăng nhập
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("register");
              setErrorMsg(null);
              setSuccessMsg(null);
            }}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition-all ${
              mode === "register"
                ? "bg-emerald-600 text-white shadow-sm"
                : "text-zinc-600 hover:text-zinc-950"
            }`}
          >
            <UserPlus className="h-3.5 w-3.5" /> Đăng ký
          </button>
        </div>

        {/* Google OAuth Button */}
        <button
          type="button"
          disabled={googleLoading || loading}
          onClick={handleGoogleSignIn}
          className="flex w-full items-center justify-center gap-2.5 rounded-xl border border-zinc-200 bg-white px-4 py-2.5 text-xs font-bold text-zinc-800 shadow-sm transition-all hover:border-zinc-400 hover:bg-zinc-50 disabled:opacity-50 sm:text-sm"
        >
          {googleLoading ? <SeraSpinner className="w-4 text-sky-500" /> : <GoogleLogo />}
          <span>Tiếp tục với tài khoản Google</span>
        </button>

        {/* Divider */}
        <div className="relative flex items-center justify-center">
          <span className="w-full border-t border-zinc-200/80" />
          <span className="bg-white/90 px-3 text-[11px] font-bold uppercase tracking-wider text-zinc-400">
            hoặc
          </span>
          <span className="w-full border-t border-zinc-200/80" />
        </div>

        {/* Credentials Form */}
        <form onSubmit={handleSubmit} className="space-y-3.5">
          {mode === "register" ? (
            <>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold text-zinc-700">
                    Tên hiển thị
                  </label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={60}
                    autoComplete="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="VD: Minh Anh"
                    className="w-full rounded-xl border border-zinc-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-zinc-900 outline-none transition-colors focus:border-zinc-900"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-zinc-700">
                    Tên đăng nhập
                  </label>
                  <input
                    type="text"
                    required
                    minLength={3}
                    maxLength={32}
                    pattern="[a-zA-Z0-9._-]{3,32}"
                    autoComplete="username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="VD: minh_anh"
                    className="w-full rounded-xl border border-zinc-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-zinc-900 outline-none transition-colors focus:border-zinc-900"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-zinc-700">Email</label>
                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="ban@example.com"
                  className="w-full rounded-xl border border-zinc-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-zinc-900 outline-none transition-colors focus:border-zinc-900"
                />
              </div>
            </>
          ) : (
            <div>
              <label className="mb-1 block text-xs font-bold text-zinc-700">
                Tên đăng nhập hoặc Email
              </label>
              <input
                type="text"
                required
                autoComplete="username"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="Nhập tên đăng nhập hoặc email..."
                className="w-full rounded-xl border border-zinc-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-zinc-900 outline-none transition-colors focus:border-zinc-900"
              />
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-bold text-zinc-700">Mật khẩu</label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                required
                minLength={mode === "register" ? 8 : 1}
                maxLength={72}
                autoComplete={mode === "register" ? "new-password" : "current-password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={
                  mode === "register" ? "Tối thiểu 8 ký tự (Hoa, thường, số)" : "Nhập mật khẩu..."
                }
                className="w-full rounded-xl border border-zinc-200 bg-white py-2.5 pl-3.5 pr-10 text-sm font-semibold text-zinc-900 outline-none transition-colors focus:border-zinc-900"
              />
              <button
                type="button"
                aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1 text-zinc-400 hover:text-zinc-700"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>

            {mode === "register" && (
              <div className="mt-2 grid grid-cols-2 gap-1.5 text-[11px] font-semibold">
                {[
                  { ok: pwRules.len, label: "Ít nhất 8 ký tự" },
                  { ok: pwRules.upper, label: "Có chữ hoa (A–Z)" },
                  { ok: pwRules.lower, label: "Có chữ thường (a–z)" },
                  { ok: pwRules.num, label: "Có chữ số (0–9)" },
                ].map((r) => (
                  <span
                    key={r.label}
                    className={`flex items-center gap-1 ${
                      r.ok ? "text-emerald-700" : "text-zinc-400"
                    }`}
                  >
                    <Check className={`h-3 w-3 ${r.ok ? "opacity-100" : "opacity-35"}`} />
                    {r.label}
                  </span>
                ))}
              </div>
            )}
          </div>

          {mode === "register" && (
            <div>
              <label className="mb-1 block text-xs font-bold text-zinc-700">
                Xác nhận mật khẩu
              </label>
              <input
                type={showPassword ? "text" : "password"}
                required
                maxLength={72}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Nhập lại mật khẩu..."
                className="w-full rounded-xl border border-zinc-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-zinc-900 outline-none transition-colors focus:border-zinc-900"
              />
            </div>
          )}

          {errorMsg && (
            <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-bold text-rose-700">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-bold text-emerald-700">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={loading || googleLoading}
            className="btn-3d-torii w-full py-2.5 text-sm font-bold disabled:opacity-50"
          >
            {loading ? (
              <>
                <SeraSpinner className="w-4 text-orange-400" />
                Đang xác thực...
              </>
            ) : mode === "login" ? (
              "Đăng nhập"
            ) : (
              "Đăng ký & Mở khóa toàn bộ"
            )}
          </button>
        </form>

        {/* Free Guest Access: Alphabet Only */}
        <div className="border-t border-zinc-100 pt-4 text-center">
          <p className="mb-2 text-[11.5px] font-semibold text-zinc-400">
            Lần đầu ghé thăm? Trải nghiệm miễn phí không cần tài khoản:
          </p>
          <Link href="/alphabet" className="btn-3d-white w-full text-xs font-bold">
            <Languages className="h-4 w-4 text-rose-500" />
            Học Bảng chữ cái (Hiragana & Katakana)
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto flex max-w-md items-center justify-center py-16">
          <SeraSpinner className="w-6 text-zinc-900" />
        </div>
      }
    >
      <LoginFormContent />
    </Suspense>
  );
}
