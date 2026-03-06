import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { ChevronDown } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';

// ---------------------------------------------------------------------------
// 定数
// ---------------------------------------------------------------------------
const API_BASE = 'http://localhost:8000';
const GRID_SIZE = 10;
const CELL_SIZE = 50; // px

// ---------------------------------------------------------------------------
// 型定義
// ---------------------------------------------------------------------------
interface Point {
  x: number;
  y: number;
}

interface RobotData {
  x: number;
  y: number;
  state: 'IDLE' | 'MOVING';
  path: Point[];
  path_index: number;
}

interface SimState {
  tick: number;
  robot: RobotData;
  grid: number[][];
  shelf: Point;
  goal: Point;
  start: Point;
  phase: string;
  running: boolean;
  task_done: boolean;
  can_step_back: boolean;
}

type PlacementMode = 'start' | 'goal' | 'shelf' | 'wall' | null;

// ---------------------------------------------------------------------------
// Canvas 描画
// ---------------------------------------------------------------------------
function drawSimulator(ctx: CanvasRenderingContext2D, state: SimState, hoverCell?: Point | null, placementMode?: PlacementMode): void {
  const { grid, shelf, goal, robot, start } = state;
  const W = CELL_SIZE * GRID_SIZE;

  ctx.clearRect(0, 0, W, W);

  // ── セル背景と壁 ──────────────────────────────────────────────────────
  for (let y = 0; y < GRID_SIZE; y++) {
    for (let x = 0; x < GRID_SIZE; x++) {
      const px = x * CELL_SIZE;
      const py = y * CELL_SIZE;
      ctx.fillStyle = grid[y][x] === 1 ? '#374151' : '#f9fafb';
      ctx.fillRect(px, py, CELL_SIZE, CELL_SIZE);
      ctx.strokeStyle = '#d1d5db';
      ctx.lineWidth = 0.5;
      ctx.strokeRect(px, py, CELL_SIZE, CELL_SIZE);
    }
  }

  // ── 残り経路（polyline）────────────────────────────────────────────────
  const remainingPath = robot.path.slice(robot.path_index);
  if (remainingPath.length > 1) {
    ctx.beginPath();
    ctx.strokeStyle = 'rgba(99, 102, 241, 0.55)';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    remainingPath.forEach((p, i) => {
      const cx = p.x * CELL_SIZE + CELL_SIZE / 2;
      const cy = p.y * CELL_SIZE + CELL_SIZE / 2;
      if (i === 0) ctx.moveTo(cx, cy);
      else ctx.lineTo(cx, cy);
    });
    ctx.stroke();
  }
  // ── スタート位置 ──────────────────────────────────────────────────────────
  const startPad = 6;
  ctx.fillStyle = '#a5f3fc';
  ctx.fillRect(start.x * CELL_SIZE + startPad, start.y * CELL_SIZE + startPad, CELL_SIZE - startPad * 2, CELL_SIZE - startPad * 2);
  ctx.fillStyle = '#0e7490';
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('S', start.x * CELL_SIZE + CELL_SIZE / 2, start.y * CELL_SIZE + CELL_SIZE / 2);
  // ── 棚 ────────────────────────────────────────────────────────────────
  const shelfPad = 6;
  ctx.fillStyle = '#fbbf24';
  ctx.fillRect(shelf.x * CELL_SIZE + shelfPad, shelf.y * CELL_SIZE + shelfPad, CELL_SIZE - shelfPad * 2, CELL_SIZE - shelfPad * 2);
  ctx.fillStyle = '#78350f';
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('棚', shelf.x * CELL_SIZE + CELL_SIZE / 2, shelf.y * CELL_SIZE + CELL_SIZE / 2);

  // ── ゴール ────────────────────────────────────────────────────────────
  const goalPad = 6;
  ctx.fillStyle = '#34d399';
  ctx.fillRect(goal.x * CELL_SIZE + goalPad, goal.y * CELL_SIZE + goalPad, CELL_SIZE - goalPad * 2, CELL_SIZE - goalPad * 2);
  ctx.fillStyle = '#064e3b';
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('G', goal.x * CELL_SIZE + CELL_SIZE / 2, goal.y * CELL_SIZE + CELL_SIZE / 2);

  // ── ロボット（青丸）────────────────────────────────────────────────────
  const rx = robot.x * CELL_SIZE + CELL_SIZE / 2;
  const ry = robot.y * CELL_SIZE + CELL_SIZE / 2;
  const radius = CELL_SIZE / 2 - 5;

  ctx.beginPath();
  ctx.arc(rx, ry, radius, 0, Math.PI * 2);
  ctx.fillStyle = robot.state === 'MOVING' ? '#3b82f6' : '#6366f1';
  ctx.fill();
  ctx.strokeStyle = '#1e3a8a';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 9px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('AMR', rx, ry);

  // ── ホバーハイライト ─────────────────────────────────────────────
  if (hoverCell && placementMode) {
    const hoverColors: Record<NonNullable<PlacementMode>, string> = {
      start: 'rgba(165,243,252,0.5)',
      goal: 'rgba(52,211,153,0.5)',
      shelf: 'rgba(251,191,36,0.5)',
      wall:
        grid[hoverCell.y][hoverCell.x] === 1
          ? 'rgba(156,163,175,0.5)' // 現在壁 → 削除のプレビュー（明るい灰）
          : 'rgba(55,65,81,0.6)', // 現在空白 → 追加のプレビュー（暗い灰）
    };
    const borderColors: Record<NonNullable<PlacementMode>, string> = {
      start: '#0e7490',
      goal: '#065f46',
      shelf: '#92400e',
      wall: '#111827',
    };
    ctx.fillStyle = hoverColors[placementMode];
    ctx.fillRect(hoverCell.x * CELL_SIZE, hoverCell.y * CELL_SIZE, CELL_SIZE, CELL_SIZE);
    ctx.strokeStyle = borderColors[placementMode];
    ctx.lineWidth = 2;
    ctx.strokeRect(hoverCell.x * CELL_SIZE + 1, hoverCell.y * CELL_SIZE + 1, CELL_SIZE - 2, CELL_SIZE - 2);
  }
}

// ---------------------------------------------------------------------------
// コンポーネント
// ---------------------------------------------------------------------------
export const Simulator = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const [simState, setSimState] = useState<SimState | null>(null);
  const [connected, setConnected] = useState(false);
  const [isRunning, setIsRunning] = useState(false);
  const [placementMode, setPlacementMode] = useState<PlacementMode>(null);
  const [hoverCell, setHoverCell] = useState<Point | null>(null);
  const [tickInterval, setTickInterval] = useState(100); // ms

  // ── 状態ポーリング（100ms）──────────────────────────────────────────────
  const fetchState = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE}/state`);
      if (res.ok) {
        const data: SimState = await res.json();
        setSimState(data);
        setConnected(true);
      }
    } catch {
      setConnected(false);
    }
  }, []);

  useEffect(() => {
    pollRef.current = setInterval(fetchState, 100);
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, [fetchState]);

  // ── Canvas 再描画（状態変化時）─────────────────────────────────────────
  useEffect(() => {
    if (!simState || !canvasRef.current) return;
    const ctx = canvasRef.current.getContext('2d');
    if (ctx) drawSimulator(ctx, simState, hoverCell, placementMode);
  }, [simState, hoverCell, placementMode]);

  // ── Run の自動停止──────────────────────────────────────────────────────
  const stopRun = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    setIsRunning(false);
  }, []);

  // ── ボタンハンドラ ─────────────────────────────────────────────────────
  const handleStart = async () => {
    stopRun();
    try {
      const res = await fetch(`${API_BASE}/start`, { method: 'POST' });
      if (res.ok) setSimState(await res.json());
    } catch {
      /* サーバー未起動 */
    }
  };

  const handleStep = async () => {
    try {
      const res = await fetch(`${API_BASE}/step`, { method: 'POST' });
      if (res.ok) setSimState(await res.json());
    } catch {
      /* サーバー未起動 */
    }
  };

  const handleStepBack = async () => {
    try {
      const res = await fetch(`${API_BASE}/stepback`, { method: 'POST' });
      if (res.ok) setSimState(await res.json());
    } catch {
      /* サーバー未起動 */
    }
  };

  // ── キャンバス操作 ─────────────────────────────────────────────────
  const getCellFromEvent = (e: React.MouseEvent<HTMLCanvasElement>): Point => {
    const rect = canvasRef.current!.getBoundingClientRect();
    const scaleX = (CELL_SIZE * GRID_SIZE) / rect.width;
    const scaleY = (CELL_SIZE * GRID_SIZE) / rect.height;
    return {
      x: Math.min(GRID_SIZE - 1, Math.max(0, Math.floor(((e.clientX - rect.left) * scaleX) / CELL_SIZE))),
      y: Math.min(GRID_SIZE - 1, Math.max(0, Math.floor(((e.clientY - rect.top) * scaleY) / CELL_SIZE))),
    };
  };

  const handleCanvasClick = async (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!placementMode) return;
    const cell = getCellFromEvent(e);
    const bodyMap: Record<NonNullable<PlacementMode>, object> = {
      start: { start_x: cell.x, start_y: cell.y },
      goal: { goal_x: cell.x, goal_y: cell.y },
      shelf: { shelf_x: cell.x, shelf_y: cell.y },
      wall: { wall_x: cell.x, wall_y: cell.y },
    };
    try {
      const res = await fetch(`${API_BASE}/config`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(bodyMap[placementMode]),
      });
      if (res.ok) setSimState(await res.json());
    } catch {
      /* サーバー未起動 */
    }
    // 壁モードは連続トグルできるようモード維持、その他は自動解除
    if (placementMode !== 'wall') {
      setPlacementMode(null);
      setHoverCell(null);
    }
  };

  const handleCanvasMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!placementMode) return;
    setHoverCell(getCellFromEvent(e));
  };

  const handleCanvasMouseLeave = () => setHoverCell(null);

  const handleRun = useCallback(() => {
    if (intervalRef.current) return;
    setIsRunning(true);
    intervalRef.current = setInterval(async () => {
      try {
        const res = await fetch(`${API_BASE}/step`, { method: 'POST' });
        if (res.ok) {
          const data: SimState = await res.json();
          setSimState(data);
          if (data.task_done || !data.running) stopRun();
        }
      } catch {
        stopRun();
      }
    }, tickInterval);
  }, [stopRun, tickInterval]);

  // ── 状態ラベル ────────────────────────────────────────────────────────
  const phaseLabel = simState?.phase === 'to_shelf' ? '棚へ移動中' : 'ゴールへ移動中';
  const taskLabel = simState?.task_done ? '✅ 完了' : simState?.running ? '🚀 実行中' : '⏸ 停止中';

  const canStep = !isRunning && (simState?.running ?? false);
  const canStepBack = !isRunning && (simState?.can_step_back ?? false);

  return (
    <div className="container mx-auto py-8 px-4">
      <h1 className="text-3xl font-bold mb-2">AMRシミュレータ</h1>

      {/* 接続状態バッジ */}
      <div className="mb-4 flex items-center gap-2 text-sm">
        <span className={`inline-block w-2.5 h-2.5 rounded-full ${connected ? 'bg-green-500' : 'bg-red-400'}`} />
        {connected ? 'バックエンド接続中 (localhost:8000)' : 'バックエンド未接続 — simulator_backend/main.py を起動してください'}
      </div>

      <div className="flex gap-6 flex-wrap items-start">
        {/* ── マップキャンバス ───────────────────────────────────────── */}
        <div className="flex flex-col gap-2 items-start">
          {placementMode && (
            <div
              className={[
                'text-xs font-medium px-2 py-1 rounded',
                placementMode === 'start'
                  ? 'bg-cyan-100 text-cyan-800 dark:bg-cyan-900 dark:text-cyan-200'
                  : placementMode === 'goal'
                    ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200'
                    : placementMode === 'shelf'
                      ? 'bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200'
                      : 'bg-zinc-200 text-zinc-800 dark:bg-zinc-700 dark:text-zinc-200',
              ].join(' ')}
            >
              {placementMode === 'start'
                ? 'スタート位置をクリックして設定'
                : placementMode === 'goal'
                  ? 'ゴール位置をクリックして設定'
                  : placementMode === 'shelf'
                    ? '棚位置をクリックして設定'
                    : 'セルをクリックして壁をトグル（再クリックで連続配置・ボタンで終了）'}
            </div>
          )}
          <div className="border rounded-lg overflow-hidden shadow-sm bg-white dark:bg-zinc-900">
            <canvas
              ref={canvasRef}
              width={CELL_SIZE * GRID_SIZE}
              height={CELL_SIZE * GRID_SIZE}
              style={{ display: 'block', cursor: placementMode ? 'crosshair' : 'default' }}
              onClick={handleCanvasClick}
              onMouseMove={handleCanvasMouseMove}
              onMouseLeave={handleCanvasMouseLeave}
            />
          </div>
        </div>

        {/* ── 右パネル ──────────────────────────────────────────────── */}
        <div className="flex flex-col gap-4 min-w-[200px]">
          {/* コントロール */}
          <div className="border rounded-lg p-4 shadow-sm bg-card">
            <h2 className="text-base font-semibold mb-3">コントロール</h2>
            <div className="flex flex-wrap gap-2">
              <Button onClick={handleStart} size="sm">
                Start
              </Button>
              <Button onClick={handleStep} variant="outline" size="sm" disabled={!canStep}>
                Step
              </Button>
              <Button onClick={handleStepBack} variant="outline" size="sm" disabled={!canStepBack}>
                ↩ Back
              </Button>
              <Button onClick={handleRun} size="sm" className="bg-green-600 hover:bg-green-700 text-white" disabled={isRunning || !(simState?.running ?? false)}>
                Run
              </Button>
              <Button onClick={stopRun} variant="destructive" size="sm" disabled={!isRunning}>
                Stop
              </Button>
            </div>
            {/* 速度スライダー */}
            <div className="mt-4">
              <div className="flex items-center justify-between mb-1 text-sm">
                <span className="text-muted-foreground">Run速度</span>
                <span className="font-mono text-xs">{tickInterval >= 1000 ? `${(tickInterval / 1000).toFixed(1)}s / tick` : `${tickInterval}ms / tick`}</span>
              </div>
              <input type="range" min={50} max={2000} step={50} value={tickInterval} onChange={(e) => setTickInterval(Number(e.target.value))} disabled={isRunning} className="w-full accent-primary" />
              <div className="flex justify-between text-xs text-muted-foreground mt-0.5">
                <span>高速 (50ms)</span>
                <span>低速 (2s)</span>
              </div>
            </div>
          </div>

          {/* 位置設定 */}
          <div className="border rounded-lg p-4 shadow-sm bg-card">
            <h2 className="text-base font-semibold mb-3">位置設定</h2>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button size="sm" variant={placementMode ? 'default' : 'outline'} className="w-full justify-between" disabled={isRunning}>
                  <span>
                    {placementMode === 'start'
                      ? '🚦 スタート位置'
                      : placementMode === 'goal'
                        ? '🏁 ゴール位置'
                        : placementMode === 'shelf'
                          ? '📦 棚位置'
                          : placementMode === 'wall'
                            ? '🧱 壁トグル'
                            : '配置モードを選択'}
                  </span>
                  <ChevronDown className="ml-2 size-4 shrink-0" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-48">
                {(
                  [
                    { mode: 'start', label: '🚦 スタート位置' },
                    { mode: 'goal', label: '🏁 ゴール位置' },
                    { mode: 'shelf', label: '📦 棚位置' },
                    { mode: 'wall', label: '🧱 壁トグル' },
                  ] as { mode: NonNullable<PlacementMode>; label: string }[]
                ).map(({ mode, label }) => (
                  <DropdownMenuItem key={mode} onSelect={() => setPlacementMode((m) => (m === mode ? null : mode))} className={placementMode === mode ? 'font-semibold bg-accent' : ''}>
                    {label}
                    {placementMode === mode && <span className="ml-auto text-xs opacity-60">選択中</span>}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
            {simState && (
              <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-1 text-sm">
                <dt className="text-muted-foreground">スタート</dt>
                <dd className="font-mono">
                  ({simState.start.x}, {simState.start.y})
                </dd>
                <dt className="text-muted-foreground">ゴール</dt>
                <dd className="font-mono">
                  ({simState.goal.x}, {simState.goal.y})
                </dd>
                <dt className="text-muted-foreground">棚</dt>
                <dd className="font-mono">
                  ({simState.shelf.x}, {simState.shelf.y})
                </dd>
              </dl>
            )}
          </div>

          {/* ステータス */}
          <div className="border rounded-lg p-4 shadow-sm bg-card">
            <h2 className="text-base font-semibold mb-3">ステータス</h2>
            {simState ? (
              <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
                <dt className="text-muted-foreground">Tick</dt>
                <dd className="font-mono">{simState.tick}</dd>
                <dt className="text-muted-foreground">位置</dt>
                <dd className="font-mono">
                  ({simState.robot.x}, {simState.robot.y})
                </dd>
                <dt className="text-muted-foreground">状態</dt>
                <dd>
                  <span
                    className={`px-1.5 py-0.5 rounded text-xs font-medium ${
                      simState.robot.state === 'MOVING' ? 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200' : 'bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300'
                    }`}
                  >
                    {simState.robot.state}
                  </span>
                </dd>
                <dt className="text-muted-foreground">フェーズ</dt>
                <dd className="text-xs">{phaseLabel}</dd>
                <dt className="text-muted-foreground">タスク</dt>
                <dd className="text-xs">{taskLabel}</dd>
              </dl>
            ) : (
              <p className="text-sm text-muted-foreground">— データなし —</p>
            )}
          </div>

          {/* 凡例 */}
          <div className="border rounded-lg p-4 shadow-sm bg-card">
            <h2 className="text-base font-semibold mb-3">凡例</h2>
            <ul className="flex flex-col gap-1.5 text-sm">
              <li className="flex items-center gap-2">
                <span className="w-4 h-4 rounded-full bg-blue-500 shrink-0" />
                AMR（ロボット）
              </li>
              <li className="flex items-center gap-2">
                <span className="w-4 h-4 rounded-sm bg-cyan-200 shrink-0" />
                スタート
              </li>
              <li className="flex items-center gap-2">
                <span className="w-4 h-4 rounded-sm bg-amber-400 shrink-0" />棚
              </li>
              <li className="flex items-center gap-2">
                <span className="w-4 h-4 rounded-sm bg-emerald-400 shrink-0" />
                ゴール
              </li>
              <li className="flex items-center gap-2">
                <span className="w-4 h-4 rounded-sm bg-gray-700 shrink-0" />
                壁（クリックでトグル）
              </li>
              <li className="flex items-center gap-2">
                <span className="w-4 h-1 rounded-full bg-indigo-400 opacity-70 shrink-0" />
                経路
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};
