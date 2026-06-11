"use client";

import { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";
import { Input } from "@/components/ui/input";

export function LoginForm() {
  const router = useRouter();
  const { login, isSubmitting, error } = useAuth();
  const [form, setForm] = useState({ username: "", password: "" });

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!form.username || !form.password) {
      return;
    }
    const success = await login(form.username, form.password);
    if (success) {
      router.push("/dashboard");
    }
  };

  return (
    <div className="rounded-3xl bg-white p-8 shadow-2xl sm:p-10">
      {/* Header Section */}
      <div className="mb-8 text-center">
        {/* Logo */}
        <div className="mb-6 flex justify-center">
          <div className="relative h-32 w-32 overflow-visible sm:h-36 sm:w-36">
            <Image
              src="/logo.png"
              alt="ĐỘI CSGT Rạch Chiếc"
              fill
              className="object-contain"
              sizes="144px"
              priority
            />
          </div>
        </div>

        {/* Super Title */}
        <p className="mb-2 text-xs font-bold uppercase tracking-[0.2em] text-red-600">
          PHÒNG CẢNH SÁT GIAO THÔNG
        </p>

        {/* Main Title */}
        <h1 className="mb-2 text-2xl font-bold uppercase tracking-wide text-blue-950 sm:text-3xl">
          PHẦN MỀM QUẢN LÝ ĐỘI
        </h1>

        {/* Sub Title */}
        <p className="text-lg font-bold uppercase tracking-wide text-amber-600">
          ĐỘI CSGT RẠCH CHIẾC
        </p>
      </div>

      {/* Form Section */}
      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label
            htmlFor="username"
            className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-500"
          >
            TÊN ĐĂNG NHẬP
          </label>
          <Input
            id="username"
            value={form.username}
            onChange={(event) =>
              setForm((prev) => ({ ...prev, username: event.target.value }))
            }
            placeholder="Nhập tên đăng nhập"
            className="h-11"
            required
          />
        </div>

        <div>
          <label
            htmlFor="password"
            className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-500"
          >
            MẬT KHẨU
          </label>
          <Input
            id="password"
            type="password"
            value={form.password}
            onChange={(event) =>
              setForm((prev) => ({ ...prev, password: event.target.value }))
            }
            placeholder="Nhập mật khẩu"
            className="h-11"
            required
          />
        </div>

        {error ? (
          <div
            className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700"
            role="status"
          >
            {error}
          </div>
        ) : null}

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full rounded-lg bg-red-700 py-3 font-bold uppercase tracking-wide text-white shadow-md transition-colors hover:bg-red-800 focus:outline-none focus:ring-2 focus:ring-red-700 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isSubmitting ? "Đang xác thực..." : "Đăng nhập hệ thống"}
        </button>
      </form>

      {/* Footer Section */}
      <div className="mt-8 border-t border-slate-200 pt-6 text-center">
        <p className="text-xs italic text-slate-400">
          Phần mềm lưu hành nội bộ. Nghiêm cấm sao chép dưới mọi hình thức.
        </p>
      </div>
    </div>
  );
}


