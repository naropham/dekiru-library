"use client";

import React from "react";
import Link from "next/link";
import { RotateCcw, Home } from "lucide-react";

export default function GlobalErrorPage({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center text-center">
      <div className="card-3d w-full space-y-4 rounded-3xl p-7">
        <h2 className="text-lg font-black text-zinc-900">Đã xảy ra sự cố tạm thời</h2>
        <p className="text-xs font-medium text-zinc-500">
          Trang vừa tải lại hoặc mất kết nối cục bộ. Bạn hãy bấm thử lại hoặc quay về trang chủ nhé.
        </p>
        <div className="flex items-center justify-center gap-2">
          <button type="button" onClick={() => reset()} className="btn-3d-sky px-4 py-2 text-xs">
            <RotateCcw className="h-3.5 w-3.5" /> Tải lại
          </button>
          <Link href="/" className="btn-3d-white px-4 py-2 text-xs">
            <Home className="h-3.5 w-3.5" /> Trang chủ
          </Link>
        </div>
      </div>
    </div>
  );
}
