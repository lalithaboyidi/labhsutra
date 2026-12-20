import { useEffect, useState } from "react";
import { Volume2, VolumeX } from "lucide-react";
import { useTranslation } from "react-i18next";

const speechLanguages: Record<string, string> = {
  en: "en-IN",
  te: "te-IN",
  hi: "hi-IN",
};

type Props = { text: string; className?: string };

export default function ReadAloudButton({ text, className = "" }: Props) {
  const { t, i18n } = useTranslation();
  const [supported, setSupported] = useState(false);
  const [speaking, setSpeaking] = useState(false);

  useEffect(() => {
    setSupported(typeof window !== "undefined" && "speechSynthesis" in window);
    return () => window.speechSynthesis?.cancel();
  }, []);

  if (!supported || !text.trim()) return null;

  const stop = () => {
    window.speechSynthesis.cancel();
    setSpeaking(false);
  };

  const speak = () => {
    stop();
    const utterance = new SpeechSynthesisUtterance(text);
    const language = i18n.resolvedLanguage?.slice(0, 2) ?? "en";
    utterance.lang = speechLanguages[language] ?? speechLanguages.en;
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    setSpeaking(true);
    window.speechSynthesis.speak(utterance);
  };

  return (
    <button
      type="button"
      className={`read-aloud-button ${className}`}
      onClick={speaking ? stop : speak}
      aria-label={speaking ? t("speech.stop") : t("speech.readAloud")}
    >
      {speaking ? <VolumeX size={17} /> : <Volume2 size={17} />}
      <span>{speaking ? t("speech.stop") : t("speech.readAloud")}</span>
    </button>
  );
}
