import { Eraser, Search } from "lucide-react";
import type { RefObject } from "react";
import { useTranslation } from "../../hooks/useTranslation";
import { MAX_MESSAGE_LENGTH } from "../../lib/phishing/types";
import { Button } from "../ui/button";
import { Card } from "../ui/card";

interface MessageInputProps {
  value: string;
  onChange: (value: string) => void;
  onCheck: () => void;
  onClear: () => void;
  error: string | null;
  inputRef: RefObject<HTMLTextAreaElement | null>;
}

export function MessageInput({
  value,
  onChange,
  onCheck,
  onClear,
  error,
  inputRef,
}: MessageInputProps) {
  const { t } = useTranslation();
  const describedBy = [
    "senior-message-hint",
    "senior-message-counter",
    error ? "senior-message-error" : null,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <Card className="p-6 sm:p-7">
      <label
        htmlFor="senior-message-input"
        className="block text-xl font-semibold text-white"
      >
        {t("phishingCheck.label")}
      </label>

      <textarea
        ref={inputRef}
        id="senior-message-input"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={t("phishingCheck.placeholder")}
        maxLength={MAX_MESSAGE_LENGTH}
        rows={8}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className="focus-ring mt-3 w-full resize-y rounded-2xl border border-line/80 bg-night-850/80 p-4 text-lg leading-relaxed text-ink-100 placeholder:text-ink-500"
      />

      <div className="mt-2 flex flex-wrap items-start justify-between gap-2">
        <p id="senior-message-hint" className="max-w-xl text-base text-ink-400">
          {t("phishingCheck.hint")}
        </p>
        <p
          id="senior-message-counter"
          aria-live="polite"
          className="text-base tabular-nums text-ink-400"
        >
          {t("phishingCheck.counter", {
            count: value.length,
            max: MAX_MESSAGE_LENGTH,
          })}
        </p>
      </div>

      {error ? (
        <p
          id="senior-message-error"
          role="alert"
          className="mt-3 text-lg font-medium text-berry-400"
        >
          {error}
        </p>
      ) : null}

      <div className="mt-5 flex flex-wrap gap-3">
        <Button
          type="button"
          size="lg"
          className="min-h-14 text-lg"
          onClick={onCheck}
        >
          <Search className="h-5 w-5" aria-hidden="true" />
          {t("phishingCheck.check")}
        </Button>
        <Button
          type="button"
          variant="outline"
          size="lg"
          className="min-h-14 text-lg"
          onClick={onClear}
          disabled={!value}
        >
          <Eraser className="h-5 w-5" aria-hidden="true" />
          {t("phishingCheck.clear")}
        </Button>
      </div>
    </Card>
  );
}
