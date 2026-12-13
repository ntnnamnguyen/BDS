"use client";

export default function ProjectsError({ reset }: { reset: () => void }) {
  return (
    <main className="min-h-screen bg-tlc-canvas px-4 py-24 text-center sm:px-6">
      <h1 className="font-heading text-3xl font-bold text-tlc-ink">
        Danh mục đang tạm gián đoạn
      </h1>
      <p className="mx-auto mt-4 max-w-xl text-sm text-tlc-body">
        Hệ thống dữ liệu chưa phản hồi. Anh/chị vui lòng thử tải lại sau ít phút.
      </p>
      <button
        type="button"
        onClick={reset}
        className="mt-8 inline-flex h-11 cursor-pointer items-center justify-center rounded-[6px] bg-tlc-pine px-5 text-sm font-semibold text-tlc-pine-on transition-colors hover:bg-tlc-pine-hover"
      >
        Thử lại
      </button>
    </main>
  );
}
