"""
AMR Simulator Backend - Python 標準ライブラリのみ (http.server + json)
外部パッケージ不要。10x10 グリッドマップ, A* 経路計画, 単一ロボット
"""

import heapq
import json
import threading
from enum import Enum
from http.server import BaseHTTPRequestHandler, HTTPServer
from typing import List, Tuple

# ---------------------------------------------------------------------------
# 定数
# ---------------------------------------------------------------------------
GRID_SIZE = 10

# デフォルトマップ: 0 = 通行可, 1 = 壁  (grid[y][x])
DEFAULT_MAP: List[List[int]] = [
    [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 1, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 1, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 1, 1, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 1, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 1, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
]

# 棚・ゴールの初期位置
SHELF_POS: Tuple[int, int] = (2, 2)   # (x, y)
GOAL_POS: Tuple[int, int] = (8, 8)    # (x, y)
START_POS: Tuple[int, int] = (0, 0)   # (x, y)


# ---------------------------------------------------------------------------
# モデル
# ---------------------------------------------------------------------------
class RobotState(str, Enum):
    IDLE = "IDLE"
    MOVING = "MOVING"


class Robot:
    def __init__(self, x: int, y: int):
        self.x = x
        self.y = y
        self.state = RobotState.IDLE
        self.path: List[Tuple[int, int]] = []
        self.path_index: int = 0


# ---------------------------------------------------------------------------
# A* 経路計画 (4方向移動)
# ---------------------------------------------------------------------------
def a_star(
    grid: List[List[int]],
    start: Tuple[int, int],
    end: Tuple[int, int],
) -> List[Tuple[int, int]]:
    """
    grid[y][x] == 0 のセルだけを通行可として A* 探索。
    戻り値: start から end までのセルリスト (端点含む)。経路が見つからない場合は空リスト。
    """
    if start == end:
        return [start]

    def heuristic(a: Tuple[int, int], b: Tuple[int, int]) -> int:
        return abs(a[0] - b[0]) + abs(a[1] - b[1])

    open_set: list = []
    heapq.heappush(open_set, (0 + heuristic(start, end), 0, start))
    came_from: dict[Tuple[int, int], Tuple[int, int]] = {}
    g_score: dict[Tuple[int, int], int] = {start: 0}

    while open_set:
        _, g, current = heapq.heappop(open_set)

        if current == end:
            path: List[Tuple[int, int]] = []
            while current in came_from:
                path.append(current)
                current = came_from[current]
            path.append(start)
            path.reverse()
            return path

        x, y = current
        for dx, dy in [(1, 0), (-1, 0), (0, 1), (0, -1)]:
            nx, ny = x + dx, y + dy
            if not (0 <= nx < GRID_SIZE and 0 <= ny < GRID_SIZE):
                continue
            if grid[ny][nx] != 0:
                continue
            neighbor = (nx, ny)
            tentative_g = g_score[current] + 1
            if tentative_g < g_score.get(neighbor, 10**9):
                came_from[neighbor] = current
                g_score[neighbor] = tentative_g
                f = tentative_g + heuristic(neighbor, end)
                heapq.heappush(open_set, (f, tentative_g, neighbor))

    return []  # 経路なし


# ---------------------------------------------------------------------------
# シミュレーター
# ---------------------------------------------------------------------------
class Simulator:
    def __init__(self):
        self.base_grid: List[List[int]] = [row[:] for row in DEFAULT_MAP]  # ユーザー編集済みグリッド
        self.grid: List[List[int]] = [row[:] for row in DEFAULT_MAP]
        self.shelf: Tuple[int, int] = SHELF_POS
        self.goal: Tuple[int, int] = GOAL_POS
        self.start_pos: Tuple[int, int] = START_POS
        self.robot: Robot = Robot(*START_POS)
        self.tick: int = 0
        self.phase: str = "to_shelf"   # "to_shelf" | "to_goal"
        self.running: bool = False
        self.task_done: bool = False
        self.history: List[dict] = []

    # ------------------------------------------------------------------
    def _snapshot(self) -> dict:
        return {
            "tick": self.tick,
            "robot_x": self.robot.x,
            "robot_y": self.robot.y,
            "robot_state": self.robot.state,
            "robot_path": list(self.robot.path),
            "robot_path_index": self.robot.path_index,
            "phase": self.phase,
            "running": self.running,
            "task_done": self.task_done,
        }

    def _restore(self, snap: dict) -> None:
        self.tick = snap["tick"]
        self.robot.x = snap["robot_x"]
        self.robot.y = snap["robot_y"]
        self.robot.state = snap["robot_state"]
        self.robot.path = list(snap["robot_path"])
        self.robot.path_index = snap["robot_path_index"]
        self.phase = snap["phase"]
        self.running = snap["running"]
        self.task_done = snap["task_done"]

    # ------------------------------------------------------------------
    def _set_path_to(self, destination: Tuple[int, int]) -> None:
        path = a_star(self.grid, (self.robot.x, self.robot.y), destination)
        self.robot.path = path
        self.robot.path_index = 0
        self.robot.state = RobotState.MOVING if len(path) > 1 else RobotState.IDLE

    # ------------------------------------------------------------------
    def configure(self, data: dict) -> dict:
        """スタート・ゴール・棚位置、壁トグルを更新する"""
        def clamp(v: int) -> int:
            return max(0, min(GRID_SIZE - 1, v))
        if "start_x" in data and "start_y" in data:
            self.start_pos = (clamp(int(data["start_x"])), clamp(int(data["start_y"])))
        if "goal_x" in data and "goal_y" in data:
            self.goal = (clamp(int(data["goal_x"])), clamp(int(data["goal_y"])))
        if "shelf_x" in data and "shelf_y" in data:
            self.shelf = (clamp(int(data["shelf_x"])), clamp(int(data["shelf_y"])))
        if "wall_x" in data and "wall_y" in data:
            wx, wy = clamp(int(data["wall_x"])), clamp(int(data["wall_y"]))
            self.base_grid[wy][wx] = 1 - self.base_grid[wy][wx]
            self.grid[wy][wx] = self.base_grid[wy][wx]
        return self.get_state()

    # ------------------------------------------------------------------
    def start(self) -> dict:
        self.grid = [row[:] for row in self.base_grid]  # ユーザー編集済みグリッドを使用
        self.robot = Robot(*self.start_pos)
        self.tick = 0
        self.phase = "to_shelf"
        self.running = True
        self.task_done = False
        self.history = []
        self._set_path_to(self.shelf)
        return self.get_state()

    # ------------------------------------------------------------------
    def step(self) -> dict:
        if not self.running or self.task_done:
            return self.get_state()

        self.history.append(self._snapshot())
        self.tick += 1

        if self.robot.state == RobotState.MOVING:
            next_index = self.robot.path_index + 1
            if next_index < len(self.robot.path):
                self.robot.path_index = next_index
                self.robot.x, self.robot.y = self.robot.path[next_index]

            # 現在の目標に到達したか確認
            if self.robot.path_index >= len(self.robot.path) - 1:
                self.robot.state = RobotState.IDLE
                if self.phase == "to_shelf":
                    # 棚に到着 → ゴールへ向かう
                    self.phase = "to_goal"
                    self._set_path_to(self.goal)
                    if self.robot.state == RobotState.IDLE:
                        # ゴールと棚が同一セル (エッジケース)
                        self.task_done = True
                        self.running = False
                else:
                    # ゴールに到着 → タスク完了
                    self.task_done = True
                    self.running = False

        return self.get_state()

    # ------------------------------------------------------------------
    def step_back(self) -> dict:
        if not self.history:
            return self.get_state()
        snap = self.history.pop()
        self._restore(snap)
        return self.get_state()

    # ------------------------------------------------------------------
    def get_state(self) -> dict:
        return {
            "tick": self.tick,
            "robot": {
                "x": self.robot.x,
                "y": self.robot.y,
                "state": self.robot.state,
                "path": [{"x": p[0], "y": p[1]} for p in self.robot.path],
                "path_index": self.robot.path_index,
            },
            "grid": self.grid,
            "shelf": {"x": self.shelf[0], "y": self.shelf[1]},
            "goal": {"x": self.goal[0], "y": self.goal[1]},
            "start": {"x": self.start_pos[0], "y": self.start_pos[1]},
            "phase": self.phase,
            "running": self.running,
            "task_done": self.task_done,
            "can_step_back": len(self.history) > 0,
        }


# ---------------------------------------------------------------------------
# HTTP サーバー (標準ライブラリのみ)
# ---------------------------------------------------------------------------
_simulator = Simulator()
_lock = threading.Lock()

CORS_HEADERS = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
}


class SimHandler(BaseHTTPRequestHandler):
    def log_message(self, format: str, *args) -> None:  # noqa: A002
        pass  # 標準ログを抑制

    def _send_json(self, data: dict, status: int = 200) -> None:
        body = json.dumps(data).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        for k, v in CORS_HEADERS.items():
            self.send_header(k, v)
        self.end_headers()
        self.wfile.write(body)

    def do_OPTIONS(self) -> None:  # noqa: N802
        self.send_response(204)
        for k, v in CORS_HEADERS.items():
            self.send_header(k, v)
        self.end_headers()

    def do_GET(self) -> None:  # noqa: N802
        if self.path == "/state":
            with _lock:
                self._send_json(_simulator.get_state())
        else:
            self._send_json({"error": "Not Found"}, 404)

    def _read_body(self) -> dict:
        length = int(self.headers.get("Content-Length", 0))
        return json.loads(self.rfile.read(length)) if length > 0 else {}

    def do_POST(self) -> None:  # noqa: N802
        if self.path == "/start":
            with _lock:
                self._send_json(_simulator.start())
        elif self.path == "/step":
            with _lock:
                self._send_json(_simulator.step())
        elif self.path == "/stepback":
            with _lock:
                self._send_json(_simulator.step_back())
        elif self.path == "/config":
            body = self._read_body()
            with _lock:
                self._send_json(_simulator.configure(body))
        else:
            self._send_json({"error": "Not Found"}, 404)


# ---------------------------------------------------------------------------
# エントリーポイント
# ---------------------------------------------------------------------------
if __name__ == "__main__":
    HOST, PORT = "0.0.0.0", 8000
    server = HTTPServer((HOST, PORT), SimHandler)
    print(f"[Simulator] Listening on http://{HOST}:{PORT}", flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("[Simulator] Stopped.", flush=True)
