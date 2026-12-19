import { describe, it, expect } from "vitest";
import {
  calculateSevenDayForecast,
  evaluateForecastAccuracy,
  type DailyDemand,
} from "./forecastingService";

function makeDemand(
  startDate: string,
  quantities: number[]
): DailyDemand[] {
  const start = new Date(`${startDate}T00:00:00Z`);

  return quantities.map((quantity, index) => {
    const date = new Date(start);
    date.setUTCDate(date.getUTCDate() + index);

    return {
      date: date.toISOString().slice(0, 10),
      quantity,
    };
  });
}

describe("calculateSevenDayForecast", () => {
  it("calculates seven-day average and reorder quantity", () => {
    const history = makeDemand(
      "2026-01-01",
      [1, 2, 3, 4, 5, 6, 7]
    );

    const result = calculateSevenDayForecast(history, 20);

    expect(result.averageDailyDemand).toBe(4);
    expect(result.predictedDailyDemand).toHaveLength(7);
    expect(result.totalPredictedDemand).toBe(28);
    expect(result.suggestedReorderQuantity).toBe(8);
  });

  it("does not suggest reorder when stock is sufficient", () => {
    const history = makeDemand("2026-01-01", [5, 5, 5, 5, 5, 5, 5]);

    const result = calculateSevenDayForecast(history, 100);

    expect(result.suggestedReorderQuantity).toBe(0);
  });

  it("handles unsorted history", () => {
    const history = makeDemand("2026-01-01", [1, 2, 3, 4, 5, 6, 7]).reverse();

    const result = calculateSevenDayForecast(history, 20);

    expect(result.averageDailyDemand).toBe(4);
  });

  it("rejects insufficient history", () => {
    const history = makeDemand("2026-01-01", [2, 3, 4]);

    expect(() =>
      calculateSevenDayForecast(history, 10)
    ).toThrow("At least seven days");
  });

  it("rejects negative stock", () => {
    const history = makeDemand("2026-01-01", [1, 2, 3, 4, 5, 6, 7]);

    expect(() =>
      calculateSevenDayForecast(history, -5)
    ).toThrow("Current stock");
  });

  it("rejects negative demand", () => {
    const history = makeDemand("2026-01-01", [1, 2, 3, 4, 5, 6, 7]);
    history[0].quantity = -1;

    expect(() =>
      calculateSevenDayForecast(history, 10)
    ).toThrow("non-negative");
  });

  it("rejects duplicate dates", () => {
    const history = makeDemand("2026-01-01", [1, 2, 3, 4, 5, 6, 7]);
    history[1].date = history[0].date;

    expect(() =>
      calculateSevenDayForecast(history, 10)
    ).toThrow("Duplicate");
  });

  it("rejects missing days in history", () => {
    const history = makeDemand("2026-01-01", [1, 2, 3, 4, 5, 6, 7]);
    history[3].date = "2026-01-10";

    expect(() =>
      calculateSevenDayForecast(history, 10)
    ).toThrow("consecutive");
  });
});

describe("evaluateForecastAccuracy", () => {
  it("calculates MAPE and compares with last-week baseline", () => {
    const training = makeDemand("2026-01-01", Array(35).fill(10));
    const heldOut = makeDemand("2026-02-05", Array(28).fill(20));

    const result = evaluateForecastAccuracy(training, heldOut);

    expect(result.evaluatedDays).toBe(28);
    expect(result.movingAverageMAPE).not.toBeNull();
    expect(result.lastWeekMAPE).not.toBeNull();
    expect(result.movingAverageIsBetter).toBe(true);
  });


  it("evaluates changing demand and beats the last-week baseline on a held-out month", () => {
    const training = makeDemand(
      "2026-01-01",
      Array(35).fill(10)
    );

    // Synthetic test data: demand increases gradually from 10 to 20.
    // The moving average adapts to the trend while the last-week
    // baseline continues using the previous week's same weekday.
    const heldOut = makeDemand(
      "2026-02-05",
      Array.from({ length: 28 }, (_, index) => 11 + Math.floor(index / 3))
    );

    const result = evaluateForecastAccuracy(training, heldOut);

    expect(result.evaluatedDays).toBe(28);
    expect(result.movingAverageMAPE).not.toBeNull();
    expect(result.lastWeekMAPE).not.toBeNull();
    expect(result.movingAverageIsBetter).toBe(true);
    expect(result.movingAverageMAPE!).toBeLessThan(result.lastWeekMAPE!);
  });
  it("returns null MAPE when all actual demand is zero", () => {
    const training = makeDemand("2026-01-01", Array(7).fill(5));
    const heldOut = makeDemand("2026-01-08", [0, 0, 0]);

    const result = evaluateForecastAccuracy(training, heldOut);

    expect(result.movingAverageMAPE).toBeNull();
    expect(result.lastWeekMAPE).toBeNull();
    expect(result.evaluatedDays).toBe(0);
    expect(result.movingAverageIsBetter).toBe(false);
  });

  it("rejects empty evaluation data", () => {
    const training = makeDemand("2026-01-01", Array(7).fill(5));

    expect(() =>
      evaluateForecastAccuracy(training, [])
    ).toThrow("Held-out evaluation data");
  });

  it("rejects insufficient training data", () => {
    const training = makeDemand("2026-01-01", [5, 5, 5]);
    const heldOut = makeDemand("2026-01-04", [5]);

    expect(() =>
      evaluateForecastAccuracy(training, heldOut)
    ).toThrow("Seven training days");
  });

  it("rejects a held-out period that does not follow training", () => {
    const training = makeDemand("2026-01-01", Array(7).fill(5));
    const heldOut = makeDemand("2026-01-10", [5]);

    expect(() =>
      evaluateForecastAccuracy(training, heldOut)
    ).toThrow("immediately follow");
  });
});

