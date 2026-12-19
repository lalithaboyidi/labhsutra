import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("./salesDemandService", () => ({
  getProductDailyDemand: vi.fn(),
}));

import { getProductDailyDemand } from "./salesDemandService";
import { getProductAccuracyReport } from "./forecastAccuracyService";

const mockedGetDemand = vi.mocked(getProductDailyDemand);

function createDailyHistory(days: number) {
  const today = new Date();
  const end = Date.UTC(
    today.getUTCFullYear(),
    today.getUTCMonth(),
    today.getUTCDate(),
  );

  return Array.from({ length: days }, (_, index) => {
    const date = new Date(end - (days - 1 - index) * 86400000);

    return {
      productId: "product-1",
      date: date.toISOString().slice(0, 10),
      demand: 10,
    };
  });
}

describe("getProductAccuracyReport", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("requests 150 days of actual demand", async () => {
    mockedGetDemand.mockResolvedValue([]);

    await getProductAccuracyReport("product-1");

    expect(mockedGetDemand).toHaveBeenCalledWith(
      ["product-1"],
      150,
    );
  });

  it("reports insufficient data when history is incomplete", async () => {
    mockedGetDemand.mockResolvedValue(createDailyHistory(30));

    const result = await getProductAccuracyReport("product-1");

    expect(result.status).toBe("insufficient-data");
    expect(result.accuracy).toBeNull();
  });

  it("evaluates a complete held-out calendar month", async () => {
    mockedGetDemand.mockResolvedValue(createDailyHistory(150));

    const result = await getProductAccuracyReport("product-1");

    expect(result.status).toBe("evaluated");
    expect(result.accuracy).not.toBeNull();
    expect(result.accuracy?.movingAverageMAPE).toBe(0);
    expect(result.accuracy?.lastWeekMAPE).toBe(0);
    expect(result.accuracy?.movingAverageIsBetter).toBe(false);
  });
});
