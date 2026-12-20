import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

const STORAGE_KEY = "labhsutra-tutorial-complete";
const steps = ["welcome", "dashboard", "billing", "inventory", "reports"] as const;

export default function Onboarding() {
  const { t } = useTranslation();
  const [step, setStep] = useState<number | null>(null);
  const dialogRef = useRef<HTMLElement>(null);

  useEffect(() => {
    try {
      if (!localStorage.getItem(STORAGE_KEY)) setStep(0);
    } catch {
      // The tutorial remains available from its button when storage is blocked.
    }
  }, []);

  useEffect(() => {
    if (step === null) return;
    dialogRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setStep(null);
        return;
      }
      if (event.key === "Tab" && dialogRef.current) {
        const controls = dialogRef.current.querySelectorAll<HTMLElement>("button");
        const first = controls.item(0);
        const last = controls.item(controls.length - 1);
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last?.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first?.focus();
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [step]);

  const close = () => {
    setStep(null);
    try {
      localStorage.setItem(STORAGE_KEY, "true");
    } catch {
      // Keep the tutorial dismissed for this session.
    }
  };

  const current = step === null ? null : steps[step];
  const activeStep = step ?? 0;

  return (
    <>
      <button
        type="button"
        className="tutorial-replay"
        onClick={() => setStep(0)}
        aria-label={t("onboarding.replay")}
      >
        {t("onboarding.replay")}
      </button>
      {current && (
        <div className="tutorial-backdrop" role="presentation">
          <section
            className="tutorial-dialog"
            role="dialog"
            aria-modal="true"
            tabIndex={-1}
            ref={dialogRef}
            aria-labelledby="tutorial-title"
            aria-describedby="tutorial-description"
          >
            <p className="tutorial-progress">{activeStep + 1} / {steps.length}</p>
            <h2 id="tutorial-title">{t(`onboarding.${current}`)}</h2>
            <p id="tutorial-description">{t(`onboarding.${current}Description`)}</p>
            <div className="tutorial-actions">
              <button type="button" onClick={close}>{t("onboarding.skip")}</button>
              {activeStep > 0 && (
                <button type="button" onClick={() => setStep(activeStep - 1)}>
                  {t("onboarding.back")}
                </button>
              )}
              {activeStep < steps.length - 1 ? (
                <button type="button" className="tutorial-primary" onClick={() => setStep(activeStep + 1)}>
                  {t("onboarding.next")}
                </button>
              ) : (
                <button type="button" className="tutorial-primary" onClick={close}>
                  {t("onboarding.finish")}
                </button>
              )}
            </div>
          </section>
        </div>
      )}
    </>
  );
}
