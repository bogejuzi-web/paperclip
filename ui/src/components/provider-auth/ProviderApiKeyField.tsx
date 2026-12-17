import { OnboardingCardField } from "../AdapterLoginChrome";
import { useOnboardingCopy } from "../onboarding/OnboardingCopyContext";
import { ANALYTICS_MASK_CLASS, ANALYTICS_NO_CAPTURE_CLASS } from "@/lib/analytics/privacy";
import {
  detectMismatchedApiKeyProvider,
  normalizeApiKeyInput,
  providerApiKeysHelp,
} from "../../lib/onboarding-login-helpers";
import { cn } from "@/lib/utils";

export type ProviderAuthAdapterType =
  | "claude_local"
  | "codex_local"
  | "grok_local"
  | "antigravity_runtime";

export function ProviderApiKeyField({
  adapterType,
  value,
  describedBy,
  description,
  placeholder,
  rejected = false,
  disabled = false,
  autoFocus = true,
  onChange,
  onSubmit,
  onSwitchProvider,
  availableAdapterTypes,
}: {
  adapterType: string;
  value: string;
  describedBy?: string;
  description?: string;
  placeholder?: string;
  rejected?: boolean;
  disabled?: boolean;
  autoFocus?: boolean;
  onChange: (normalizedValue: string) => void;
  onSubmit: () => void;
  onSwitchProvider?: (targetAdapterType: ProviderAuthAdapterType) => void;
  availableAdapterTypes?: ReadonlySet<string>;
}) {
  const zh = useOnboardingCopy();
  const mismatchedProvider = detectMismatchedApiKeyProvider(value, adapterType);
  const canSwitch = Boolean(
    mismatchedProvider &&
      onSwitchProvider &&
      (!availableAdapterTypes || availableAdapterTypes.has(mismatchedProvider.targetAdapterType)),
  );
  const apiKeysHelp = rejected ? providerApiKeysHelp(adapterType, zh) : null;
  const article = mismatchedProvider && ["Anthropic", "OpenAI", "xAI", "Antigravity"].includes(mismatchedProvider.detectedLabel) ? "an" : "a";
  return (
    <div className="flex flex-col gap-2">
      <OnboardingCardField
        label={zh ? "API 密钥" : "API key"}
        describedBy={describedBy}
        description={description}
        placeholder={placeholder ?? (zh ? "在此输入 API 密钥" : "Enter API key here")}
        className={cn(ANALYTICS_MASK_CLASS, ANALYTICS_NO_CAPTURE_CLASS)}
        masked
        autoFocus={autoFocus}
        disabled={disabled}
        value={value}
        onChange={(next) => onChange(normalizeApiKeyInput(next))}
        onSubmit={onSubmit}
      />
      {mismatchedProvider && (
        <p role="status" className="flex flex-wrap items-center gap-x-2 gap-y-1 px-2 text-xs text-muted-foreground">
          <span>
            {zh ? `这似乎是 ${mismatchedProvider.detectedLabel} 的 API 密钥。` : `That looks like ${article} ${mismatchedProvider.detectedLabel} API key.`}
            {availableAdapterTypes && !availableAdapterTypes.has(mismatchedProvider.targetAdapterType)
              ? (zh ? ` 此实例无法使用 ${mismatchedProvider.detectedLabel}。` : ` ${mismatchedProvider.detectedLabel} is not available on this instance.`)
              : null}
          </span>
          {canSwitch && (
            <button
              type="button"
              disabled={disabled}
              className="font-medium text-foreground underline underline-offset-2"
              onClick={() => onSwitchProvider!(mismatchedProvider.targetAdapterType)}
            >
              {zh ? `切换到 ${mismatchedProvider.detectedLabel}` : `Switch to ${mismatchedProvider.detectedLabel}`}
            </button>
          )}
        </p>
      )}
      {apiKeysHelp && (
        <p role="status" className="px-2 text-xs text-muted-foreground">
          {apiKeysHelp.hint}{" "}
          <a
            href={apiKeysHelp.url}
            target="_blank"
            rel="noreferrer noopener"
            className="font-medium text-foreground underline underline-offset-2"
          >
            {zh ? "打开" : "Open"} {apiKeysHelp.label}
          </a>
        </p>
      )}
    </div>
  );
}
