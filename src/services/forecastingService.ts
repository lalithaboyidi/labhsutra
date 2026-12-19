export type DailyDemand = {
  date: string;
  quantity: number;
};

export type ProductForecast = {
  averageDailyDemand: number;
  predictedDailyDemand: number[];
  totalPredictedDemand: number;
  suggestedReorderQuantity: number;
};

export type ForecastAccuracy = {
  movingAverageMAPE: number | null;
  lastWeekMAPE: number | null;
  evaluatedDays: number;
  movingAverageIsBetter: boolean;
};

const FORECAST_DAYS = 7;
const HISTORY_DAYS = 7;

function validateDemand(data: DailyDemand[]): void {
  const dates = new Set<string>();

  for (const item of data) {
    if (!Number.isFinite(item.quantity) || item.quantity < 0) {
      throw new Error("Demand must be a non-negative number.");
    }

    if (!/^\d{4}-\d{2}-\d{2}$/.test(item.date)) {
      throw new Error("Demand dates must use YYYY-MM-DD format.");
    }

    const parsed = new Date(`${item.date}T00:00:00Z`);

    if (
      Number.isNaN(parsed.getTime()) ||
      parsed.toISOString().slice(0, 10) !== item.date
    ) {
      throw new Error("Invalid demand date.");
    }

    if (dates.has(item.date)) {
      throw new Error("Duplicate demand dates are not allowed.");
    }

    dates.add(item.date);
  }
}

function getSortedDemand(data: DailyDemand[]): DailyDemand[] {
  validateDemand(data);
  return [...data].sort((a, b) => a.date.localeCompare(b.date));
}

function ensureConsecutiveDates(data: DailyDemand[]): void {
  for (let i = 1; i < data.length; i++) {
    const previous = new Date(`${data[i - 1].date}T00:00:00Z`);
    const current = new Date(`${data[i].date}T00:00:00Z`);

    const difference =
      (current.getTime() - previous.getTime()) / 86400000;

    if (difference !== 1) {
      throw new Error("Demand history must contain consecutive daily records.");
    }
  }
}

export function calculateSevenDayForecast(
  history: DailyDemand[],
  currentStock: number
): ProductForecast {
  if (!Number.isFinite(currentStock) || currentStock < 0) {
    throw new Error("Current stock must be non-negative.");
  }

  const sorted = getSortedDemand(history);
  ensureConsecutiveDates(sorted);

  if (sorted.length < HISTORY_DAYS) {
    throw new Error("At least seven days of demand history are required.");
  }

  const recentHistory = sorted.slice(-HISTORY_DAYS);

  const averageDailyDemand =
    recentHistory.reduce((sum, day) => sum + day.quantity, 0) /
    HISTORY_DAYS;

  const predictedDailyDemand = Array(FORECAST_DAYS).fill(
    averageDailyDemand
  ) as number[];

  const totalPredictedDemand = predictedDailyDemand.reduce(
    (sum, value) => sum + value,
    0
  );

  return {
    averageDailyDemand,
    predictedDailyDemand,
    totalPredictedDemand,
    suggestedReorderQuantity: Math.max(
      0,
      Math.ceil(totalPredictedDemand - currentStock)
    ),
  };
}

function calculateMAPE(
  actual: number[],
  predicted: number[]
): number | null {
  let totalError = 0;
  let evaluatedDays = 0;

  for (let i = 0; i < actual.length; i++) {
    if (actual[i] === 0) continue;

    totalError += Math.abs(actual[i] - predicted[i]) / actual[i];
    evaluatedDays++;
  }

  if (evaluatedDays === 0) return null;

  return (totalError / evaluatedDays) * 100;
}

export function evaluateForecastAccuracy(
  trainingHistory: DailyDemand[],
  heldOutMonth: DailyDemand[]
): ForecastAccuracy {
  const history = getSortedDemand(trainingHistory);
  const testData = getSortedDemand(heldOutMonth);

  ensureConsecutiveDates(history);
  ensureConsecutiveDates(testData);

  if (history.length < HISTORY_DAYS) {
    throw new Error("Seven training days are required.");
  }

  if (testData.length === 0) {
    throw new Error("Held-out evaluation data is required.");
  }

  const expectedNextDate = new Date(
    `${history[history.length - 1].date}T00:00:00Z`
  );

  expectedNextDate.setUTCDate(expectedNextDate.getUTCDate() + 1);

  if (
    testData[0].date !== expectedNextDate.toISOString().slice(0, 10)
  ) {
    throw new Error("Held-out data must immediately follow training history.");
  }

  const actual: number[] = [];
  const movingAveragePredictions: number[] = [];
  const lastWeekPredictions: number[] = [];

  for (const testDay of testData) {
    const previousSevenDays = history.slice(-HISTORY_DAYS);

    const average =
      previousSevenDays.reduce((sum, day) => sum + day.quantity, 0) /
      HISTORY_DAYS;

    actual.push(testDay.quantity);
    movingAveragePredictions.push(average);

    // Predict using demand from the same weekday in the previous week.
    lastWeekPredictions.push(previousSevenDays[0].quantity);

    // Rolling evaluation: use actual observations for subsequent days.
    history.push(testDay);
  }

  const evaluatedDays = actual.filter((quantity) => quantity > 0).length;

  const movingAverageMAPE = calculateMAPE(
    actual,
    movingAveragePredictions
  );

  const lastWeekMAPE = calculateMAPE(
    actual,
    lastWeekPredictions
  );

  return {
    movingAverageMAPE,
    lastWeekMAPE,
    evaluatedDays,
    movingAverageIsBetter:
      movingAverageMAPE !== null &&
      lastWeekMAPE !== null &&
      movingAverageMAPE < lastWeekMAPE,
  };
}
