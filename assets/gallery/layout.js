// Pure layout maths for the infinite gallery. No DOM access.

/** Wrap a value into [0, period). Works for negative values. */
export function wrap(value, period) {
  return ((value % period) + period) % period;
}

function mulberry32(seed) {
  return function () {
    seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Assign item ids to a cols x rows grid (grid[col][row]) so that no cell
 * holds the same id as any of its 8 neighbours, counting wrap-around on both
 * axes. Least-used ids are preferred so every id shows up; a seeded PRNG
 * breaks ties, so the same input always gives the same grid.
 */
export function buildLayout(itemIds, cols, rows, seed = 7) {
  const rand = mulberry32(seed);
  const grid = Array.from({ length: cols }, () => Array(rows).fill(null));
  const used = new Map(itemIds.map(id => [id, 0]));
  for (let c = 0; c < cols; c++) {
    for (let r = 0; r < rows; r++) {
      const banned = new Set();
      for (let dc = -1; dc <= 1; dc++) for (let dr = -1; dr <= 1; dr++) {
        const n = grid[wrap(c + dc, cols)][wrap(r + dr, rows)];
        if (n !== null) banned.add(n);
      }
      let pick = null, best = Infinity, bestTie = Infinity;
      for (const id of itemIds) {
        if (banned.has(id)) continue;
        const u = used.get(id), tie = rand();
        if (u < best || (u === best && tie < bestTie)) { pick = id; best = u; bestTie = tie; }
      }
      grid[c][r] = pick;
      used.set(pick, used.get(pick) + 1);
    }
  }
  return grid;
}

/** How many cells to lay out so one period always covers the viewport plus a margin. */
export function gridSize(viewW, viewH, cellW, cellH, minCols = 6, minRows = 5) {
  return {
    cols: Math.max(minCols, Math.ceil(viewW / cellW) + 2),
    rows: Math.max(minRows, Math.ceil(viewH / cellH) + 2),
  };
}

/**
 * Screen position of grid cell (col,row) for pan offset (offX,offY). Each
 * axis wraps into [-cell, period - cell), so one period of tiles always
 * tiles the viewport. Odd columns sit half a cell lower.
 */
export function tilePos(col, row, offX, offY, cellW, cellH, cols, rows) {
  return {
    x: wrap(col * cellW + offX, cols * cellW) - cellW,
    y: wrap(row * cellH + (col % 2) * cellH / 2 + offY, rows * cellH) - cellH,
  };
}

/** A press that moved more than 6 px is a drag, not a click. */
export function isDrag(dx, dy) {
  return Math.hypot(dx, dy) > 6;
}
