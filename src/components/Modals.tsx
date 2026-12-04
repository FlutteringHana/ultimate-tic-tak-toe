import { Check } from "lucide-react";
import type { Variant } from "../engine/types";
import { VARIANT_META } from "../engine/utttEngine";

export function ToastBanner({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-full bg-slate-900/95 text-white text-xs font-semibold shadow-xl flex items-center gap-1.5">
      <Check className="w-3.5 h-3.5 text-emerald-400" />
      {message}
    </div>
  );
}

export function VariantConfirmModal({
  pendingVariant,
  moveCount,
  onCancel,
  onConfirm
}: {
  pendingVariant: Variant | null;
  moveCount: number;
  onCancel: () => void;
  onConfirm: (v: Variant) => void;
}) {
  if (!pendingVariant) return null;
  return (
    <div className="fixed inset-0 z-50 bg-slate-950/45 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-sm w-full p-5 shadow-2xl border border-slate-200 space-y-3">
        <h3 className="text-base font-extrabold text-slate-900">
          切换至 {VARIANT_META[pendingVariant].shortName}？
        </h3>
        <p className="text-xs text-slate-600 leading-relaxed">
          {VARIANT_META[pendingVariant].description}
        </p>
        <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg p-2">
          切换核心规则将重置当前已进行 {moveCount} 步的棋局（建议先导出当前棋谱）。
        </p>
        <div className="flex justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={onCancel}
            className="px-3 py-1.5 rounded-lg text-xs font-bold bg-slate-100 text-slate-700 hover:bg-slate-200 cursor-pointer"
          >
            取消
          </button>
          <button
            type="button"
            onClick={() => onConfirm(pendingVariant)}
            className="px-3 py-1.5 rounded-lg text-xs font-bold bg-slate-900 text-white hover:bg-slate-800 cursor-pointer"
          >
            确认切换并重置
          </button>
        </div>
      </div>
    </div>
  );
}
