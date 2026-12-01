// The route is an open path: it starts at the first destination (kept fixed) and does not return.
// matrix[i][j] is the cost (km or minutes) of going from i to j.
const EPSILON = 1e-9;

export const routeCost = (order, matrix) =>
  order.slice(1).reduce((sum, to, i) => sum + matrix[order[i]][to], 0);

export const nearestNeighbor = (matrix, start = 0) => {
  const order = [start];
  const left = new Set(matrix.map((_, i) => i).filter((i) => i !== start));
  while (left.size) {
    const from = order.at(-1);
    let best = null;
    for (const candidate of left) {
      if (best === null || matrix[from][candidate] < matrix[from][best]) best = candidate;
    }
    order.push(best);
    left.delete(best);
  }
  return order;
};

// Reverse a segment whenever that makes the route cheaper; repeat until nothing improves
export const twoOpt = (initial, matrix) => {
  let best = [...initial];
  let bestCost = routeCost(best, matrix);
  let improved = true;
  while (improved) {
    improved = false;
    for (let i = 1; i < best.length - 1; i += 1) {
      for (let k = i + 1; k < best.length; k += 1) {
        const candidate = [...best.slice(0, i), ...best.slice(i, k + 1).reverse(), ...best.slice(k + 1)];
        const cost = routeCost(candidate, matrix);
        if (cost < bestCost - EPSILON) {
          best = candidate;
          bestCost = cost;
          improved = true;
        }
      }
    }
  }
  return best;
};

// Never returns something worse than the current order
export const optimizeRoute = (matrix) => {
  const current = matrix.map((_, i) => i);
  const oldCost = routeCost(current, matrix);
  const candidates = [twoOpt(current, matrix), twoOpt(nearestNeighbor(matrix), matrix)];
  const best = candidates.reduce((a, b) => (routeCost(b, matrix) < routeCost(a, matrix) ? b : a));
  const newCost = routeCost(best, matrix);
  return newCost < oldCost - EPSILON
    ? { order: best, oldCost, newCost }
    : { order: current, oldCost, newCost: oldCost };
};
