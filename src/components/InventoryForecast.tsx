import { useEffect, useMemo, useState } from "react";
import {
  calculateSevenDayForecast,
  type DailyDemand,
} from "../services/forecastingService";
import {
  getProductDailyDemand,
  type DailyProductDemand,
} from "../services/salesDemandService";
import {
  getProductAccuracyReport,
  type ProductAccuracyReport,
} from "../services/forecastAccuracyService";
import type { InventoryProduct } from "../services/inventoryService";


type Props = {
  products: InventoryProduct[];
};

export default function InventoryForecast({ products }: Props) {
  const [demandHistory, setDemandHistory] = useState<DailyProductDemand[]>([]);
  const [accuracyReports, setAccuracyReports] = useState<ProductAccuracyReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [accuracyLoading, setAccuracyLoading] = useState(true);
  const [error, setError] = useState("");
  const [accuracyError, setAccuracyError] = useState("");

  const productIds = useMemo(
    () => products.map((product) => product.id).sort(),
    [products],
  );

  useEffect(() => {
    let cancelled = false;

    async function loadDemand() {
      if (productIds.length === 0) {
        setDemandHistory([]);
        setAccuracyReports([]);
        setError("");
        setAccuracyError("");
        setLoading(false);
        setAccuracyLoading(false);
        return;
      }

      setLoading(true);
      setAccuracyLoading(true);
      setError("");
      setAccuracyError("");

      const demandPromise = getProductDailyDemand(productIds, 90);
      const accuracyPromise = Promise.allSettled(
        productIds.map((id) => getProductAccuracyReport(id)),
      );

      try {
        const history = await demandPromise;

        if (!cancelled) {
          setDemandHistory(history);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load billing history.",
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }

      try {
        const results = await accuracyPromise;

        if (!cancelled) {
          const successful = results
            .filter((result) => result.status === "fulfilled")
            .map((result) => result.value);

          const failedCount = results.length - successful.length;

          setAccuracyReports(successful);

          if (failedCount > 0) {
            setAccuracyError(
              `Accuracy reports could not be loaded for ${failedCount} product(s).`,
            );
          }
        }
      } finally {
        if (!cancelled) {
          setAccuracyLoading(false);
        }
      }
    }

    void loadDemand();

    return () => {
      cancelled = true;
    };
  }, [productIds]);

  const forecasts = useMemo(
    () =>
      products.map((product) => {
        const history: DailyDemand[] = demandHistory
          .filter((item) => item.productId === product.id)
          .map((item) => ({
            date: item.date,
            quantity: item.demand,
          }));

        return {
          product,
          forecast:
            history.length === 90
              ? calculateSevenDayForecast(history, product.quantity)
              : null,
        };
      }),
    [products, demandHistory],
  );

  const reorderItems = forecasts.filter(
    ({ forecast }) =>
      forecast !== null && forecast.suggestedReorderQuantity > 0,
  );

  return (
    <section className="stock-section">
      <div className="stock-section-heading">
        <div>
          <h3>7-Day Inventory Forecast</h3>
          <p>Purchase planning based on actual billing history</p>
        </div>
      </div>

      <div className="stock-stats">
        <div className="stock-stat-card">
          <p>Products analysed</p>
          <strong>{forecasts.filter((item) => item.forecast !== null).length}</strong>
        </div>

        <div className="stock-stat-card">
          <p>Products needing reorder</p>
          <strong>{reorderItems.length}</strong>
        </div>

        <div className="stock-stat-card">
          <p>Forecast period</p>
          <strong>7 days</strong>
        </div>
      </div>

      {loading && (
        <p className="forecast-note">
          Loading actual sales history...
        </p>
      )}

      {error && (
        <p className="forecast-note" role="alert">
          Could not load sales history: {error}
        </p>
      )}

      {!loading && !error && (
        <>
          {products.length === 0 ? (
            <div className="stock-empty">
              Add products to see forecast suggestions.
            </div>
          ) : (
            <div className="stock-table-wrap">
              <table className="stock-table">
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>Current Stock</th>
                    <th>Average Daily Demand</th>
                    <th>Predicted 7-Day Demand</th>
                    <th>Suggested Reorder</th>
                  </tr>
                </thead>

                <tbody>
                  {forecasts.map(({ product, forecast }) => (
                    <tr key={product.id}>
                      <td>{product.name}</td>
                      <td>{product.quantity}</td>

                      {forecast ? (
                        <>
                          <td>{forecast.averageDailyDemand.toFixed(1)}</td>
                          <td>{forecast.totalPredictedDemand.toFixed(0)}</td>
                          <td>
                            {forecast.suggestedReorderQuantity}
                          </td>
                        </>
                      ) : (
                        <td colSpan={3}>
                          Insufficient sales history
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <p className="forecast-note">
            Forecasts use the last 90 days of recorded billing demand.
            Products without complete history are not forecast.
          </p>
        </>
      )}

    

      <div className="stock-section-heading">
        <div>
          <h3>Forecast Accuracy Report</h3>
          <p>Moving average compared with the last-week baseline</p>
        </div>
      </div>

      {accuracyLoading && (
        <p className="forecast-note">
          Evaluating forecast accuracy using the previous completed calendar month...
        </p>
      )}

      {accuracyError && (
        <p className="forecast-note" role="alert">
          {accuracyError}
        </p>
      )}

      {!accuracyLoading && accuracyReports.length > 0 && (
        <div className="stock-table-wrap">
          <table className="stock-table">
            <thead>
              <tr>
                <th>Product</th>
                <th>Evaluation Month</th>
                <th>Moving Average MAPE</th>
                <th>Last-Week MAPE</th>
                <th>Result</th>
              </tr>
            </thead>

            <tbody>
              {accuracyReports.map((report) => {
                const product = products.find(
                  (item) => item.id === report.productId,
                );

                return (
                  <tr key={report.productId}>
                    <td>{product?.name ?? report.productId}</td>
                    <td>{report.month}</td>

                    <td>
                      {report.accuracy?.movingAverageMAPE !== null &&
                      report.accuracy?.movingAverageMAPE !== undefined
                        ? `${report.accuracy.movingAverageMAPE.toFixed(2)}%`
                        : "N/A"}
                    </td>

                    <td>
                      {report.accuracy?.lastWeekMAPE !== null &&
                      report.accuracy?.lastWeekMAPE !== undefined
                        ? `${report.accuracy.lastWeekMAPE.toFixed(2)}%`
                        : "N/A"}
                    </td>

                    <td>
                      {report.status === "insufficient-data"
                        ? "Insufficient data"
                        : report.accuracy?.movingAverageIsBetter
                          ? "Beats baseline"
                          : "Does not beat baseline"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {!accuracyLoading && accuracyReports.length === 0 && (
        <p className="forecast-note">
          No accuracy reports are available yet.
        </p>
      )}
    </section>
  );
}




