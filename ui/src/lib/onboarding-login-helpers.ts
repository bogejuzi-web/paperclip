import { isValidBrowserCode } from "@paperclipai/shared";

/**
 * Clean up pasted authorization codes from mobile/desktop clipboards:
 * - Strip surrounding quotes/backticks and leading/trailing whitespace.
 * - Strip embedded line breaks (common when wrapping long codes on mobile).
 * - If the user pasted the full OAuth callback URL instead of just the code,
 *   extract the `code` query parameter (and `#state` if present).
 */
export function normalizeSubmittedBrowserCode(raw: string): string {
  const withoutNewlines = raw.replace(/[\r\n]+/g, "").trim();
  const unwrapped = withoutNewlines.replace(/^["'`]+|["'`]+$/g, "").trim();
  if (!unwrapped) return "";

  if (/^https?:\/\//i.test(unwrapped)) {
    try {
      const parsed = new URL(unwrapped);
      const code = parsed.searchParams.get("code")?.trim();
      if (code) {
        const stateFromQuery = parsed.searchParams.get("state")?.trim();
        const stateFromHash = parsed.hash.replace(/^#/, "").trim();
        const state = stateFromQuery || stateFromHash;
        return state && !code.includes("#") ? `${code}#${state}` : code;
      }
    } catch {
      // Fall through to raw string so validation reports the bad format.
    }
  }

  return unwrapped;
}

/**
 * Returns a user-facing inline validation error when a non-empty pasted or
 * submitted browser code cannot be sent to the login runner, or null if valid.
 */
export function validateSubmittedBrowserCode(raw: string, zh = false): string | null {
  const normalized = normalizeSubmittedBrowserCode(raw);
  if (!normalized) {
    return zh ? "请粘贴登录窗口中的授权代码，然后重试。" : "Paste the authorization code from your sign-in window, then try again.";
  }
  if (!isValidBrowserCode(normalized)) {
    return zh ? "这似乎不是授权代码。请复制登录后显示的代码并粘贴到此处。" : "That doesn’t look like an authorization code. Copy the code shown after signing in and paste it here.";
  }
  return null;
}

/** Strip surrounding whitespace and embedded newlines/tabs from a pasted API key. */
export function normalizeApiKeyInput(raw: string): string {
  return raw.replace(/[\r\n\t]+/g, "").trim();
}

export interface MismatchedApiKeyProvider {
  targetAdapterType: "claude_local" | "codex_local" | "grok_local" | "antigravity_runtime";
  detectedLabel: string;
}

/**
 * Detect obvious provider mismatches before submitting an API key so users
 * pasting an Anthropic, OpenAI, xAI, or Google AI Studio key into the wrong
 * provider get a 1-click fix.
 */
export function detectMismatchedApiKeyProvider(
  rawKey: string,
  currentAdapterType: string,
): MismatchedApiKeyProvider | null {
  const key = normalizeApiKeyInput(rawKey);
  if (key.length < 10) return null;

  if (key.startsWith("xai-") && currentAdapterType !== "grok_local") {
    return { targetAdapterType: "grok_local", detectedLabel: "xAI" };
  }
  if (key.startsWith("sk-ant-") && currentAdapterType !== "claude_local") {
    return { targetAdapterType: "claude_local", detectedLabel: "Anthropic" };
  }
  if (
    currentAdapterType !== "codex_local" &&
    (key.startsWith("sk-proj-") || (key.startsWith("sk-") && !key.startsWith("sk-ant-") && !key.startsWith("sk-or-")))
  ) {
    return { targetAdapterType: "codex_local", detectedLabel: "OpenAI" };
  }
  if (key.startsWith("AIza") && currentAdapterType !== "antigravity_runtime") {
    return { targetAdapterType: "antigravity_runtime", detectedLabel: "Antigravity" };
  }
  return null;
}

export interface ProviderApiKeysHelp {
  url: string;
  label: string;
  hint: string;
}

export function providerApiKeysHelp(adapterType: string, zh = false): ProviderApiKeysHelp | null {
  switch (adapterType) {
    case "codex_local":
      return {
        url: "https://platform.openai.com/api-keys",
        label: "OpenAI API keys",
        hint: zh ? "请检查是否复制了完整的 sk-… 密钥、密钥是否已被撤销，以及项目密钥是否有权访问模型。" : "Check that you copied the full sk-… key, that it hasn’t been revoked, and that project keys have models access.",
      };
    case "claude_local":
      return {
        url: "https://console.anthropic.com/settings/keys",
        label: "Anthropic API keys",
        hint: zh ? "请检查是否复制了完整的 sk-ant-… 密钥，以及密钥是否已被撤销。" : "Check that you copied the full sk-ant-… key and that it hasn’t been revoked.",
      };
    case "grok_local":
      return {
        url: "https://console.x.ai",
        label: "xAI API keys",
        hint: zh ? "请检查是否复制了完整的 xai-… 密钥，以及密钥是否已被撤销。" : "Check that you copied the full xai-… key and that it hasn’t been revoked.",
      };
    case "gemini_local":
    case "antigravity_runtime":
      return {
        url: "https://aistudio.google.com/apikey",
        label: "Google AI Studio API keys",
        hint: zh ? "请检查是否复制了完整的 API 密钥，以及密钥是否有效。" : "Check that you copied the full API key and that it is active.",
      };
    default:
      return null;
  }
}
