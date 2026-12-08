"use client";

import { Plus } from "lucide-react";
import { toast } from "sonner";

import { createProject } from "@/features/projects/actions";

export function CreateProjectButton() {
  const handleAdd = async () => {
    const name = prompt("Nhập tên dự án mới:");
    if (!name) return;

    const formData = new FormData();
    formData.append("name", name);
    try {
      await createProject(formData);
    } catch {
      toast.error("Không thể tạo dự án. Tên hoặc slug có thể đã tồn tại.");
    }
  };

  return (
    <button
      type="button"
      onClick={handleAdd}
      className="flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-white shadow-lg shadow-indigo-200 transition-all hover:bg-indigo-700"
    >
      <Plus size={18} /> Thêm dự án mới
    </button>
  );
}
