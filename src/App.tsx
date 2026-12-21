import { useCallback, useEffect, useState } from 'react';
import {
  Eye,
  EyeOff,
  Home,
  Moon,
  PieChart,
  Plus,
  Receipt,
  RefreshCw,
  Settings,
  Sun,
  Target,
} from 'lucide-react';
import { GlassButton } from '@/components/liquid-glass/glass-button';
import {
  GlassButtonGroup,
  GlassButtonGroupItem,
} from '@/components/liquid-glass/glass-button-group';
import { GlassCard } from '@/components/liquid-glass/glass-card';
import { GlassTabs } from '@/components/liquid-glass/glass-tabs';
import { HikidoGateSplash } from '@/components/HikidoGateSplash';
import { OverviewPage } from '@/components/OverviewPage';
import { QuickLogModal } from '@/components/QuickLogModal';
import { SettingsPage } from '@/components/SettingsPage';
import {
  APP_VERSION,
  checkAppUpdate,
  loadLocalState,
  pullFromGAS,
  pushToGAS,
  saveLocalState,
  type KuraState,
  type Tx,
} from '@/lib/kura-store';

type MainTab = 'home' | 'stats' | 'goals' | 'plan' | 'settings';

export function App() {
  const [state, setState] = useState<KuraState>(() => loadLocalState());
  const [tab, setTab] = useState<MainTab>('home');
  const [splashVisible, setSplashVisible] = useState(true);
  const [splashReady, setSplashReady] = useState(false);
  const [splashStatus, setSplashStatus] = useState('กำลังเปิดประตู Kura...');
  const [syncing, setSyncing] = useState(false);
  const [lastSyncMsg, setLastSyncMsg] = useState('');
  const [updateBanner, setUpdateBanner] = useState<string | null>(null);
  const [logOpen, setLogOpen] = useState(false);
  const [logPocketId, setLogPocketId] = useState<string | undefined>(undefined);

  const isTh = state.lang === 'th';
  const L = (th: string, en: string) => (isTh ? th : en);

  // Sync HTML classes for Dark/Light + Glass/Solid Mode
  useEffect(() => {
    const html = document.documentElement;
    html.classList.toggle('dark', state.dark);
    html.setAttribute('data-glass', state.glass ? 'on' : 'off');
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', state.dark ? '#0D0A12' : '#F8FAFC');
    }
    saveLocalState(state);
  }, [state]);

  const patchState = useCallback((patch: Partial<KuraState>) => {
    setState((prev) => ({ ...prev, ...patch }));
  }, []);

  const syncFromCloud = useCallback(async () => {
    setSyncing(true);
    const res = await pullFromGAS();
    setSyncing(false);
    if (res.ok && res.state) {
      setState((prev) => ({
        ...prev,
        ...res.state,
        lang: prev.lang,
        dark: prev.dark,
        glass: prev.glass,
      }));
      const t = new Date().toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' });
      setLastSyncMsg(`ซิงก์ล่าสุด ${t} · ${(res.state.pockets || []).length} กระเป๋า · ${(res.state.txs || []).length} รายการ`);
      return true;
    }
    if (res.error === 'NO_URL') {
      setLastSyncMsg('ยังไม่ได้ตั้งค่าลิงก์ Google Sheet');
    } else if (res.error) {
      setLastSyncMsg(`ซิงก์ไม่สำเร็จ: ${res.error}`);
    }
    return false;
  }, []);

  // Boot sequence: check OTA SemVer + pull cloud data behind Hikido Gate
  useEffect(() => {
    let active = true;
    (async () => {
      setSplashStatus('กำลังตรวจสอบอัปเดต...');
      const newer = await checkAppUpdate();
      if (active && newer) setUpdateBanner(newer);

      setSplashStatus('กำลังซิงก์ข้อมูลจาก Google Sheet...');
      await syncFromCloud();
      if (active) {
        setSplashStatus(`พร้อมใช้งาน (v${APP_VERSION})`);
        setSplashReady(true);
      }
    })();
    return () => {
      active = false;
    };
  }, [syncFromCloud]);

  const handleSaveTx = async (txInput: Omit<Tx, 'id'>) => {
    const newTx: Tx = { ...txInput, id: `tx_${Date.now()}` };
    const nextState: KuraState = {
      ...state,
      txs: [newTx, ...state.txs],
      pockets: state.pockets.map((p) => {
        const bal = Number(p.balance) || 0;
        if (newTx.type === 'expense' && p.id === newTx.pocketId) {
          return { ...p, balance: bal - newTx.amount };
        }
        if (newTx.type === 'income' && p.id === newTx.pocketId) {
          return { ...p, balance: bal + newTx.amount };
        }
        if (newTx.type === 'transfer') {
          if (p.id === newTx.pocketId) return { ...p, balance: bal - newTx.amount };
          if (p.id === newTx.toPocketId) return { ...p, balance: bal + newTx.amount };
        }
        return p;
      }),
    };
    setState(nextState);
    setSyncing(true);
    await pushToGAS(nextState);
    setSyncing(false);
  };

  const handleCheckUpdate = async () => {
    const newer = await checkAppUpdate();
    if (newer) {
      setUpdateBanner(newer);
    } else {
      setLastSyncMsg(L(`เป็นเวอร์ชันล่าสุดแล้ว (v${APP_VERSION})`, `Already up to date (v${APP_VERSION})`));
    }
  };

  const Phase2Card = ({ title, countText, desc }: { title: string; countText: string; desc: string }) =>
    state.glass ? (
      <GlassCard
        material="clear"
        tint={state.dark ? 0.28 : 0.42}
        blur={6}
        className="kura-surface-card kura-ios27-edge p-6 text-center space-y-2"
      >
        <div className="text-base font-bold">{title}</div>
        <div className="text-xs font-semibold text-orange-500">{countText}</div>
        <div className="text-xs opacity-70">{desc}</div>
      </GlassCard>
    ) : (
      <div className="kura-surface-card p-6 text-center space-y-2">
        <div className="text-base font-bold">{title}</div>
        <div className="text-xs font-semibold text-orange-500">{countText}</div>
        <div className="text-xs opacity-70">{desc}</div>
      </div>
    );

  return (
    <div className="relative min-h-screen text-slate-900 dark:text-amber-50">
      {/* iOS 26/27 Japanese Temple Luminous Ambient Backdrop */}
      <div className="kura-ambient-bg" aria-hidden="true">
        <div className="kura-ambient-grid" />
      </div>

      {/* Beloved Kura Hikido Wooden Gate Splash */}
      {splashVisible && (
        <HikidoGateSplash
          ready={splashReady}
          statusText={splashStatus}
          onFinish={() => setSplashVisible(false)}
        />
      )}

      {/* OTA Update Banner (Only shown when remote SemVer > APP_VERSION) */}
      {updateBanner && (
        <div className="fixed top-16 inset-x-0 z-50 flex justify-center px-4">
          <GlassButton
            size="sm"
            material="tinted"
            className="bg-orange-600 text-white shadow-lg"
            onClick={() => window.location.reload()}
          >
            {L(`Kura v${updateBanner} พร้อมแล้ว · แตะเพื่ออัปเดต`, `Kura v${updateBanner} ready · Tap to update`)}
          </GlassButton>
        </div>
      )}

      {/* Floating Liquid Glass Header */}
      <header className="sticky top-0 z-40 px-3 pt-3 pb-2">
        <div className="mx-auto flex max-w-2xl items-center justify-between gap-2">
          <GlassButton
            size="sm"
            material="clear"
            tint={state.dark ? 0.25 : 0.4}
            onClick={() => setTab('home')}
            className="!h-10 !px-3.5"
          >
            <svg className="h-5 w-5 shrink-0" viewBox="0 0 100 100" fill="none" aria-hidden="true">
              <circle cx="50" cy="44" r="24.5" fill="#ECC374" />
              <g fill="#DC3324">
                <path d="M11 29.5 Q50 39 89 29.5 L86.5 36.2 Q50 44.5 13.5 36.2 Z" />
                <path d="M17.5 39.2 Q50 46 82.5 39.2 L80.8 44.5 Q50 50.2 19.2 44.5 Z" />
                <rect x="46.8" y="43.5" width="6.4" height="11.5" />
                <rect x="19" y="53.5" width="62" height="5.8" rx="0.6" />
                <polygon points="31.5,44 37.8,44 34.4,86.5 27.6,86.5" />
                <polygon points="62.2,44 68.5,44 72.4,86.5 65.6,86.5" />
              </g>
            </svg>
            <span className="font-bold text-sm">Kura</span>
            <span
              className={`h-2 w-2 rounded-full ${
                syncing ? 'bg-amber-400 animate-pulse' : 'bg-emerald-500'
              }`}
            />
          </GlassButton>

          <div className="flex items-center gap-2">
            {/* Real WebGL2 GlassButtonGroup — One Shared Body of Glass! */}
            <GlassButtonGroup
              size="md"
              material="clear"
              tint={state.dark ? 0.24 : 0.38}
            >
              <GlassButtonGroupItem
                reveal={L('ซิงก์', 'Sync')}
                onClick={() => void syncFromCloud()}
              >
                <RefreshCw className={`h-4 w-4 ${syncing ? 'animate-spin' : ''}`} />
              </GlassButtonGroupItem>
              <GlassButtonGroupItem
                reveal={state.dark ? L('สว่าง', 'Light') : L('มืด', 'Dark')}
                onClick={() => patchState({ dark: !state.dark })}
              >
                {state.dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </GlassButtonGroupItem>
              <GlassButtonGroupItem
                reveal={state.privacy ? L('แสดงยอด', 'Show') : L('ซ่อนยอด', 'Hide')}
                onClick={() => patchState({ privacy: !state.privacy })}
              >
                {state.privacy ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </GlassButtonGroupItem>
            </GlassButtonGroup>

            <GlassButton
              size="md"
              material="tinted"
              className="bg-orange-600 text-white !h-10 !px-4"
              onClick={() => {
                setLogPocketId(undefined);
                setLogOpen(true);
              }}
            >
              <Plus className="h-4 w-4" />
              <span>{L('บันทึก', 'Log')}</span>
            </GlassButton>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="relative z-10 mx-auto max-w-2xl px-3.5 pt-2 pb-28">
        {tab === 'home' && (
          <OverviewPage
            state={state}
            onToggleDark={() => patchState({ dark: !state.dark })}
            onToggleGlass={() => patchState({ glass: !state.glass })}
            onOpenLog={(pid) => {
              setLogPocketId(pid);
              setLogOpen(true);
            }}
          />
        )}

        {tab === 'stats' && (
          <Phase2Card
            title={L('สถิติและกราฟ (เฟส 2)', 'Stats & Analytics (Phase 2)')}
            countText={`${state.txs.length} ${L('รายการพร้อมใช้งาน', 'transactions synced')}`}
            desc={L('ข้อมูลจาก Google Sheet ซิงก์ครบแล้ว เตรียมย้ายกราฟและตัวกรองในเฟส 2 (v4.6.0)', 'Your Sheet data is synced. Charts & filters arrive in Phase 2 (v4.6.0).')}
          />
        )}

        {tab === 'goals' && (
          <Phase2Card
            title={L('เป้าหมายและงบ (เฟส 2)', 'Goals & Budgets (Phase 2)')}
            countText={`${state.goals.length} ${L('เป้าหมาย', 'goals')} · ${state.budgets.length} ${L('งบ', 'budgets')}`}
            desc={L('ข้อมูลเป้าหมายและงบซิงก์ครบแล้ว เตรียมย้ายขึ้น Liquid Glass 2 ฝั่งในเฟส 2 (v4.6.0)', 'Goals & budgets are synced and ready for Phase 2 (v4.6.0).')}
          />
        )}

        {tab === 'plan' && (
          <Phase2Card
            title={L('วางแผน บิล และหนี้สิน (เฟส 2)', 'Planning, Bills & Debts (Phase 2)')}
            countText={`${state.bills.length} ${L('บิล', 'bills')} · ${state.debts.length} ${L('หนี้สิน', 'debts')}`}
            desc={L('ข้อมูลบิล ช้อปปิ้ง และหนี้สินซิงก์ครบแล้ว เตรียมย้ายในเฟส 2 (v4.6.0)', 'Bills, shopping & debts are synced and ready for Phase 2 (v4.6.0).')}
          />
        )}

        {tab === 'settings' && (
          <SettingsPage
            state={state}
            syncing={syncing}
            lastSyncMsg={lastSyncMsg}
            onPatch={patchState}
            onSyncNow={() => void syncFromCloud()}
            onCheckUpdate={() => void handleCheckUpdate()}
          />
        )}
      </main>

      {/* Floating Bottom Navigation Dock (Real WebGL2 GlassTabs Travelling Magnifying Lens!) */}
      <nav className="fixed bottom-4 inset-x-0 z-40 flex justify-center px-3 pointer-events-none">
        <div className="pointer-events-auto">
          <GlassTabs<MainTab>
            aria-label="Main navigation"
            size="md"
            value={tab}
            onValueChange={setTab}
            options={[
              { value: 'home', icon: <Home className="h-4 w-4" />, label: L('ภาพรวม', 'Home') },
              { value: 'stats', icon: <PieChart className="h-4 w-4" />, label: L('สถิติ', 'Stats') },
              { value: 'goals', icon: <Target className="h-4 w-4" />, label: L('เป้าหมาย', 'Goals') },
              { value: 'plan', icon: <Receipt className="h-4 w-4" />, label: L('วางแผน', 'Plan') },
              { value: 'settings', icon: <Settings className="h-4 w-4" />, label: L('ตั้งค่า', 'Settings') },
            ]}
          />
        </div>
      </nav>

      {/* Quick Log Modal */}
      <QuickLogModal
        open={logOpen}
        state={state}
        defaultPocketId={logPocketId}
        onClose={() => setLogOpen(false)}
        onSave={(tx) => void handleSaveTx(tx)}
      />
    </div>
  );
}
