import { useState } from 'react';
import { X } from 'lucide-react';
import { GlassButton } from '@/components/liquid-glass/glass-button';
import { GlassCard } from '@/components/liquid-glass/glass-card';
import { GlassTabs } from '@/components/liquid-glass/glass-tabs';
import type { KuraState, Tx } from '@/lib/kura-store';

interface QuickLogModalProps {
  open: boolean;
  state: KuraState;
  defaultPocketId?: string;
  onClose: () => void;
  onSave: (tx: Omit<Tx, 'id'>) => void;
}

export function QuickLogModal({
  open,
  state,
  defaultPocketId,
  onClose,
  onSave,
}: QuickLogModalProps) {
  const isTh = state.lang === 'th';
  const L = (th: string, en: string) => (isTh ? th : en);

  const [type, setType] = useState<'expense' | 'income' | 'transfer'>('expense');
  const [amount, setAmount] = useState('');
  const [title, setTitle] = useState('');
  const [pocketId, setPocketId] = useState(defaultPocketId || state.pockets[0]?.id || '');
  const [toPocketId, setToPocketId] = useState(state.pockets[1]?.id || state.pockets[0]?.id || '');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const num = parseFloat(amount);
    if (!Number.isFinite(num) || num <= 0) return;
    const activePocket = pocketId || state.pockets[0]?.id || 'main';
    onSave({
      type,
      amount: num,
      title: title.trim() || (type === 'income' ? L('รายรับ', 'Income') : type === 'transfer' ? L('ย้ายเงิน', 'Transfer') : L('รายจ่าย', 'Expense')),
      pocketId: activePocket,
      toPocketId: type === 'transfer' ? toPocketId : undefined,
      date,
    });
    setAmount('');
    setTitle('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-sm p-3"
      onClick={onClose}
    >
      <div className="w-full max-w-md" onClick={(e) => e.stopPropagation()}>
        <GlassCard
          material="clear"
          tint={state.dark ? 0.55 : 0.72}
          blur={10}
          className="kura-surface-card kura-ios27-edge p-5"
        >
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-bold">{L('บันทึกรายการใหม่', 'New Transaction')}</h3>
            <button
              type="button"
              onClick={onClose}
              className="rounded-full p-1.5 hover:bg-black/10 dark:hover:bg-white/10 transition"
              aria-label="Close"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <GlassTabs
              aria-label="Transaction type"
              size="sm"
              value={type}
              onValueChange={setType}
              options={[
                { value: 'expense', label: L('รายจ่าย', 'Expense') },
                { value: 'income', label: L('รายรับ', 'Income') },
                { value: 'transfer', label: L('ย้ายเงิน', 'Transfer') },
              ]}
            />

            <div>
              <label className="block text-xs font-medium opacity-70 mb-1">
                {L('จำนวนเงิน', 'Amount')}
              </label>
              <input
                type="number"
                step="0.01"
                inputMode="decimal"
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0.00"
                className="w-full rounded-2xl bg-black/8 dark:bg-white/10 px-4 py-3 text-2xl font-bold tabular-nums outline-none border border-black/10 dark:border-white/15 focus:border-orange-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium opacity-70 mb-1">
                {L('ชื่อรายการ', 'Title')}
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={L('เช่น ค่าข้าว, กาแฟ...', 'e.g. Lunch, Coffee...')}
                className="w-full rounded-2xl bg-black/8 dark:bg-white/10 px-3.5 py-2.5 text-sm outline-none border border-black/10 dark:border-white/15 focus:border-orange-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-xs font-medium opacity-70 mb-1">
                  {type === 'transfer' ? L('จากกระเป๋า', 'From Pocket') : L('กระเป๋าเงิน', 'Pocket')}
                </label>
                <select
                  value={pocketId}
                  onChange={(e) => setPocketId(e.target.value)}
                  className="w-full rounded-2xl bg-black/8 dark:bg-white/10 px-3 py-2.5 text-xs font-medium outline-none border border-black/10 dark:border-white/15"
                >
                  {state.pockets.map((p) => (
                    <option key={p.id} value={p.id} className="text-black">
                      {p.customName || p.name}
                    </option>
                  ))}
                </select>
              </div>

              {type === 'transfer' ? (
                <div>
                  <label className="block text-xs font-medium opacity-70 mb-1">
                    {L('ไปกระเป๋า', 'To Pocket')}
                  </label>
                  <select
                    value={toPocketId}
                    onChange={(e) => setToPocketId(e.target.value)}
                    className="w-full rounded-2xl bg-black/8 dark:bg-white/10 px-3 py-2.5 text-xs font-medium outline-none border border-black/10 dark:border-white/15"
                  >
                    {state.pockets.map((p) => (
                      <option key={p.id} value={p.id} className="text-black">
                        {p.customName || p.name}
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <div>
                  <label className="block text-xs font-medium opacity-70 mb-1">
                    {L('วันที่', 'Date')}
                  </label>
                  <input
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full rounded-2xl bg-black/8 dark:bg-white/10 px-3 py-2.5 text-xs font-medium outline-none border border-black/10 dark:border-white/15"
                  />
                </div>
              )}
            </div>

            <div className="pt-2 flex justify-end gap-2">
              <GlassButton type="button" size="md" material="clear" onClick={onClose}>
                {L('ยกเลิก', 'Cancel')}
              </GlassButton>
              <GlassButton
                type="submit"
                size="md"
                material="tinted"
                className="bg-orange-600 text-white"
              >
                {L('บันทึกและซิงก์', 'Save & Sync')}
              </GlassButton>
            </div>
          </form>
        </GlassCard>
      </div>
    </div>
  );
}
