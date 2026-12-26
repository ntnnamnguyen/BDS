"use client";

import {
  DragDropContext,
  Draggable,
  Droppable,
  type DropResult,
} from "@hello-pangea/dnd";
import {
  FileText,
  GripVertical,
  Plus,
  Settings2,
  Trash2,
} from "lucide-react";

import type { ProjectBlock } from "@/features/projects/schemas";

import {
  getBlockSummary,
  getBlockTitle,
  UNRENDERED_LEGACY_BLOCK_TYPES,
} from "./block-defaults";
import { getBlockIcon } from "./block-icons";

function SortableBlockRow({
  block,
  index,
  onEdit,
  onRemove,
}: {
  block: ProjectBlock;
  index: number;
  onEdit: (index: number) => void;
  onRemove: (index: number) => void;
}) {
  const draggableId = block.id || `block-${block.type}-${index}`;

  return (
    <Draggable draggableId={draggableId} index={index}>
      {(draggableProvided, snapshot) => (
        <div
          ref={draggableProvided.innerRef}
          {...draggableProvided.draggableProps}
          className={`group flex items-center justify-between p-3.5 border rounded-xl transition-all ${
            snapshot.isDragging
              ? "bg-white border-[#1F3A32] shadow-xl ring-2 ring-[#1F3A32]/20 z-20"
              : "bg-slate-50 border-slate-100 hover:border-[#8DB3A4] hover:bg-white hover:shadow-md"
          }`}
        >
          <div className="flex items-center gap-3 min-w-0 flex-1 pr-2">
            <div
              {...draggableProvided.dragHandleProps}
              className="cursor-grab active:cursor-grabbing text-slate-300 group-hover:text-slate-500 transition-colors p-1 -ml-1"
              title="Kéo để đổi vị trí"
            >
              <GripVertical size={20} aria-hidden="true" />
            </div>
            <div className="w-10 h-10 rounded-lg bg-white border border-slate-100 flex items-center justify-center text-[#1F3A32] shadow-sm shrink-0">
              {getBlockIcon(block.type)}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1.5 mb-1">
                <span className="text-[10px] font-bold text-[#1F3A32] uppercase tracking-widest leading-none">
                  {block.type}
                </span>
                <span className="text-[10px] text-slate-400 font-mono">
                  #{index + 1}
                </span>
                {UNRENDERED_LEGACY_BLOCK_TYPES.has(block.type) && (
                  <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">
                    Legacy · không hiển thị công khai
                  </span>
                )}
              </div>
              <div className="text-sm font-bold text-slate-700 truncate">
                {getBlockTitle(block)}
              </div>
              <div className="text-xs text-slate-400 truncate mt-0.5">
                {getBlockSummary(block)}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => onEdit(index)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-[#1F3A32] hover:bg-[#EDF3F0] rounded-lg transition-colors cursor-pointer"
              title="Chỉnh sửa nội dung Block"
            >
              <Settings2 size={16} aria-hidden="true" />
              <span className="hidden xl:inline">Chỉnh sửa</span>
            </button>
            <button
              type="button"
              onClick={() => onRemove(index)}
              className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
              title="Xóa Block"
            >
              <Trash2 size={16} aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </Draggable>
  );
}

export function ProjectBlocksPanel({
  blocks,
  onDragEnd,
  onOpenAddDialog,
  onEditBlock,
  onRemoveBlock,
}: {
  blocks: ProjectBlock[];
  onDragEnd: (result: DropResult) => void;
  onOpenAddDialog: () => void;
  onEditBlock: (index: number) => void;
  onRemoveBlock: (index: number) => void;
}) {
  return (
    <>
      <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
        <div className="flex items-center justify-between gap-2 mb-6">
          <div>
            <h2 className="text-lg font-bold text-slate-800">
              Cấu trúc trang (Blocks)
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Kéo thả biểu tượng nắm tay bên trái để sắp xếp thứ tự hiển thị
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenAddDialog}
            className="flex items-center gap-1 rounded-lg bg-[#EDF3F0] px-3 py-1.5 text-xs font-bold text-[#1F3A32] hover:bg-[#DCEAE3] uppercase tracking-wider transition-colors cursor-pointer shrink-0"
          >
            <Plus size={14} aria-hidden="true" /> Thêm Block
          </button>
        </div>

        <DragDropContext onDragEnd={onDragEnd}>
          <Droppable droppableId="project-page-blocks">
            {(provided) => (
              <div
                ref={provided.innerRef}
                {...provided.droppableProps}
                className="space-y-3"
              >
                {blocks.map((block, index) => (
                  <SortableBlockRow
                    key={block.id || `block-${block.type}-${index}`}
                    block={block}
                    index={index}
                    onEdit={onEditBlock}
                    onRemove={onRemoveBlock}
                  />
                ))}
                {provided.placeholder}
              </div>
            )}
          </Droppable>
        </DragDropContext>

        <button
          type="button"
          onClick={onOpenAddDialog}
          className="mt-6 w-full p-5 border-2 border-dashed border-slate-200 rounded-xl flex flex-col items-center justify-center gap-2 text-slate-400 hover:border-[#8DB3A4] hover:bg-[#EDF3F0]/50 hover:text-[#1F3A32] transition-all cursor-pointer group"
        >
          <div className="w-9 h-9 rounded-full bg-slate-100 flex items-center justify-center group-hover:bg-[#DCEAE3] group-hover:text-[#1F3A32] transition-colors">
            <Plus size={18} aria-hidden="true" />
          </div>
          <span className="text-sm font-medium">
            Nhấn để thêm khối nội dung mới (Bản đồ POI, Thư viện ảnh, Bảng giá...)
          </span>
        </button>
      </div>

      <div className="bg-slate-900 p-6 rounded-2xl border border-slate-800 shadow-sm shadow-[#1F3A32]/10 text-white">
        <div className="flex items-center gap-2 mb-3">
          <div className="w-8 h-8 rounded-lg bg-[#63A68B]/20 flex items-center justify-center text-[#63A68B]">
            <FileText size={18} aria-hidden="true" />
          </div>
          <h3 className="font-bold text-sm">Hành trình khách hàng</h3>
        </div>
        <p className="text-xs text-slate-400 leading-relaxed">
          Hồ sơ dự án chung cư nên bắt đầu bằng{" "}
          <strong className="text-[#63A68B]">LOCATION</strong> để khẳng định vị
          thế độc tôn, tiếp nối bằng{" "}
          <strong className="text-[#63A68B]">FACILITIES_GRID</strong> &amp;{" "}
          <strong className="text-[#63A68B]">IMAGE_GALLERY</strong> để khơi
          gợi cảm xúc, và kết thúc bằng{" "}
          <strong className="text-[#63A68B]">PRICING_TABLE</strong> /{" "}
          <strong className="text-[#63A68B]">SALES_POLICY</strong>.
        </p>
      </div>
    </>
  );
}
