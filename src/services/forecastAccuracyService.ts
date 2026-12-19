import {
  evaluateForecastAccuracy,
  type DailyDemand,
  type ForecastAccuracy,
} from "./forecastingService";
import { getProductDailyDemand } from "./salesDemandService";

export type ProductAccuracyReport = {
  productId: string;
  month: string;
  accuracy: ForecastAccuracy | null;
  status: "evaluated" | "insufficient-data";
  message: string;
};

export async function getProductAccuracyReport(
  productId: string,
): Promise<ProductAccuracyReport> {
  const today = new Date();

  const monthStart = new Date(Date.UTC(
    today.getUTCFullYear(),
    today.getUTCMonth() - 1,
    1,
  ));

  const monthEnd = new Date(Date.UTC(
    today.getUTCFullYear(),
    today.getUTCMonth(),
    0,
  ));

  const monthStartDate = monthStart.toISOString().slice(0, 10);
  const monthEndDate = monthEnd.toISOString().slice(0, 10);
  const month = monthStartDate.slice(0, 7);

  const dailyData = await getProductDailyDemand([productId], 150);

  const history: DailyDemand[] = dailyData.map((item) => ({
    date: item.date,
    quantity: item.demand,
  }));

  const training = history.filter(
    (item) => item.date < monthStartDate,
  );

  const heldOutMonth = history.filter(
    (item) =>
      item.date >= monthStartDate &&
      item.date <= monthEndDate,
  );

  const expectedDays = monthEnd.getUTCDate();

  if (
    training.length < 7 ||
    heldOutMonth.length !== expectedDays ||
    !heldOutMonth.some((item) => item.quantity > 0)
  ) {
    return {
      productId,
      month,
      accuracy: null,
      status: "insufficient-data",
      message: "Insufficient historical sales for a complete held-out month evaluation.",
    };
  }

  try {
    const accuracy = evaluateForecastAccuracy(
      training,
      heldOutMonth,
    );

    return {
      productId,
      month,
      accuracy,
      status: accuracy.movingAverageMAPE === null
        ? "insufficient-data"
        : "evaluated",
      message: accuracy.movingAverageMAPE === null
        ? "Insufficient non-zero demand to calculate MAPE."
        : accuracy.movingAverageIsBetter
          ? "Moving average beats the last-week baseline."
          : "Moving average does not beat the last-week baseline.",
    };
  } catch (error) {
    return {
      productId,
      month,
      accuracy: null,
      status: "insufficient-data",
      message: error instanceof Error
        ? error.message
        : "Accuracy evaluation failed.",
    };
  }
}
