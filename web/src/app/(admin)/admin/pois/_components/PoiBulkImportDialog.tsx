"use client";

import { useState } from "react";
import { FileUp, Loader2 } from "lucide-react";

import {
  adminPrimaryButtonClass,
  adminSecondaryButtonClass,
} from "@/components/admin/form-styles";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { BulkImportPoisInput } from "@/features/pois/schemas";

import { parseBulkPoiImportJson } from "./poi-map-layers";

export interface PoiBulkImportDialogProps {
  open: boolean;
  isPending: boolean;
  onOpenChange: (nextOpen: boolean) => void;
  onConfirmImport: (items: BulkImportPoisInput) => void;
}

export function PoiBulkImportDialog({
  open,
  isPending,
  onOpenChange,
  onConfirmImport,
}: PoiBulkImportDialogProps) {
  const [rawJson, setRawJson] = useState("");
  const [parsedItems, setParsedItems] = useState<BulkImportPoisInput | null>(
    null,
  );
  const [parseError, setParseError] = useState<string | null>(null);

  const handleParseText = (text: string) => {
    setRawJson(text);
    if (!text.trim()) {
      setParsedItems(null);
      setParseError(null);
      return;
    }
    const { items, error } = parseBulkPoiImportJson(text);
    setParsedItems(items);
    setParseError(error);
  };

  const handleFileChange = async (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    handleParseText(text);
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!parsedItems || parseError) return;
    onConfirmImport(parsedItems);
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) {
          setRawJson("");
          setParsedItems(null);
          setParseError(null);
        }
        onOpenChange(nextOpen);
      }}
    >
      <DialogContent className="bg-white p-6 sm:max-w-2xl max-h-[90vh] overflow-y-auto">
        <form onSubmit={handleSubmit} className="space-y-4">
          <DialogHeader>
            <DialogTitle>Nhập hàng loạt danh sách POI (ADMIN)</DialogTitle>
            <DialogDescription>
              Hỗ trợ file JSON xuất từ trang này hoặc{" "}
              <code className="font-mono">hanoi-pois.master.json</code> (tối đa
              500 POI/lần). Các POI trùng <code className="font-mono">slug</code>{" "}
              sẽ được cập nhật giữ nguyên ID cũ.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3">
            <label className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer">
              <FileUp size={14} aria-hidden="true" />
              Chọn file .json từ máy
              <input
                type="file"
                accept="application/json,.json"
                onChange={(event) => void handleFileChange(event)}
                className="sr-only"
              />
            </label>

            <textarea
              rows={8}
              value={rawJson}
              onChange={(event) => handleParseText(event.target.value)}
              placeholder='Dán JSON mảng POI [...] hoặc { "pois": [...] } vào đây...'
              className="w-full rounded-lg border border-slate-300 bg-white p-3 font-mono text-xs text-slate-900 placeholder:font-sans placeholder:text-slate-400 focus:border-[#1F3A32] focus:outline-none"
            />

            {parseError && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                {parseError}
              </div>
            )}

            {parsedItems && !parseError && (
              <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-900">
                Sẵn sàng nhập <strong>{parsedItems.length}</strong> địa điểm
                POI hợp lệ (ví dụ:{" "}
                <span className="font-medium">
                  {parsedItems
                    .slice(0, 3)
                    .map((item) => item.name)
                    .join(", ")}
                  {parsedItems.length > 3 ? "..." : ""}
                </span>
                ).
              </div>
            )}
          </div>

          <DialogFooter className="flex justify-end gap-2">
            <button
              type="button"
              disabled={isPending}
              onClick={() => onOpenChange(false)}
              className={adminSecondaryButtonClass}
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={isPending || !parsedItems || Boolean(parseError)}
              className={adminPrimaryButtonClass}
            >
              {isPending && (
                <Loader2 size={14} className="animate-spin" aria-hidden="true" />
              )}
              Xác nhận nhập ({parsedItems?.length ?? 0})
            </button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
