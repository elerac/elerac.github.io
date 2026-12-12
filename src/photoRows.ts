// Choose line breaks for the whole sequence. Each row costs more the further
// its height is from the target, so a short last row can borrow earlier photos.
export function photoRows(ratios: number[], width: number, gap: number) {
  // Aim for two to five landscape photos (3:2) across the available space.
  const columns = width < 580 ? 2 : width < 900 ? 3 : width < 1340 ? 4 : 5;
  const target = width / (columns * 1.5);
  const n = ratios.length;
  const cost = new Float64Array(n + 1);
  const next = new Uint32Array(n);
  const heights = new Float64Array(n);

  for (let start = n - 1; start >= 0; start--) {
    cost[start] = Infinity;
    let sum = 0;
    for (let end = start; end < n; end++) {
      sum += ratios[end];
      const height = (width - gap * (end - start)) / sum;
      if (height <= 0) break;
      const last = end === n - 1;
      const penalty = Math.log(height / target) ** 2;
      // A partial final line is preferable to shrinking every other row.
      const total = cost[end + 1] + (last ? Math.min(penalty, .25) : penalty);
      // Keep the earlier break on a tie, including floating-point roundoff.
      if (total < cost[start] - 1e-8) {
        cost[start] = total;
        next[start] = end + 1;
        heights[start] = height;
      }
      // Adding more photos can only shrink this line.
      if (height < target * .55) break;
    }
  }

  const result = new Array<number>(n);
  let sumHeight = 0;
  let rows = 0;
  for (let i = 0; i < n; i = next[i]) {
    let height = heights[i];
    if (next[i] === n) {
      // Leave space at the right of an incomplete row instead of enlarging it.
      const average = rows ? sumHeight / rows : width / 4.5;
      if (height > average * 1.2) height = average;
    }
    result.fill(height, i, next[i]);
    sumHeight += height;
    rows++;
  }
  return result;
}
