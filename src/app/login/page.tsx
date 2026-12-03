"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { LogIn, UserPlus, Sparkles, ArrowRight } from "lucide-react";
import { SeraSpinner } from "@/components/ui/SeraSpinner";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    setLoading(true);

    try {
      if (mode === "register") {
        const res = await fetch("/api/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name, email, password }),
        });
        const data = await res.json();
        if (!res.ok) {
          setMessage(data.error || "Đăng ký không thành công.");
          return;
        }
        setMessage("Đăng ký thành công! Bạn có thể đăng nhập ngay bây giờ.");
        setMode("login");
      } else {
        const result = await signIn("credentials", {
          email,
          password,
          redirect: false,
        });
        if (result && !result.error) {
          router.push("/dashboard");
          router.refresh();
        } else {
          setMessage(
            "Không đăng nhập được (kiểm tra email/mật khẩu hoặc cấu hình DATABASE_URL trong .env)."
          );
        }
      }
    } catch {
      setMessage("Có lỗi kết nối. Bạn vẫn có thể học ngay ở chế độ Khách bên dưới!");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md space-y-6 py-4">
      <div className="card-3d space-y-5 p-8">
        <div className="text-center">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-[#FF5A4E] to-[#FFC800] font-jp text-2xl font-black text-white shadow-md">
            鳥
          </div>
          <h1 className="text-2xl font-black text-slate-800">
            {mode === "login" ? "Đăng nhập Dekiru 3D" : "Tạo tài khoản mới"}
          </h1>
          <p className="mt-1 text-xs font-semibold text-slate-500">
            Đồng bộ tiến độ 3 quyển Dekiru, XP, Streak và lịch SRS trên Cloud.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => {
              setMode("login");
              setMessage(null);
            }}
            className={mode === "login" ? "btn-3d-sky py-2 text-xs" : "btn-3d-white py-2 text-xs"}
          >
            <LogIn className="h-3.5 w-3.5" /> Đăng nhập
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("register");
              setMessage(null);
            }}
            className={mode === "register" ? "btn-3d-meadow py-2 text-xs" : "btn-3d-white py-2 text-xs"}
          >
            <UserPlus className="h-3.5 w-3.5" /> Đăng ký
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {mode === "register" && (
            <div>
              <label className="mb-1 block text-xs font-extrabold text-slate-600">
                Tên hiển thị
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="VD: Minh Học Tiếng Nhật"
                className="w-full rounded-2xl border-2 border-slate-200 px-4 py-2.5 text-sm font-bold outline-none focus:border-sky-400"
              />
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-extrabold text-slate-600">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="ban@example.com"
              className="w-full rounded-2xl border-2 border-slate-200 px-4 py-2.5 text-sm font-bold outline-none focus:border-sky-400"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-extrabold text-slate-600">Mật khẩu</label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Ít nhất 6 ký tự"
              className="w-full rounded-2xl border-2 border-slate-200 px-4 py-2.5 text-sm font-bold outline-none focus:border-sky-400"
            />
          </div>

          {message && (
            <p className="rounded-xl bg-amber-50 p-3 text-xs font-bold text-amber-800">
              {message}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="btn-3d-torii w-full text-sm"
          >
            {loading ? (
              <>
                <SeraSpinner className="w-4 text-orange-400" />
                Đang xử lý...
              </>
            ) : mode === "login" ? (
              "Đăng nhập ngay"
            ) : (
              "Tạo tài khoản (+50 XP)"
            )}
          </button>
        </form>

        <div className="border-t border-slate-100 pt-4 text-center">
          <p className="mb-2 text-xs font-bold text-slate-400">
            Hoặc trải nghiệm ngay không cần đăng nhập (tự lưu trên trình duyệt):
          </p>
          <Link href="/books/so-cap" className="btn-3d-sun w-full text-xs">
            <Sparkles className="h-4 w-4" />
            Học ngay Chế độ Khách (Quyển Sơ cấp)
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}
