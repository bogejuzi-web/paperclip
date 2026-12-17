// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, expect, it, vi } from "vitest";
import { AiProviderSetup } from "./AiProviderSetup";
import { OnboardingCopyContext } from "../onboarding/OnboardingCopyContext";

vi.mock("@/api/ai-connections", () => ({ aiConnectionsApi: { list: async () => ({ canManageConnections: true, connections: [] }) } }));
vi.mock("@/api/agents", () => ({ agentsApi: { list: async () => [] } }));

let root: ReturnType<typeof createRoot>;
const host = document.createElement("div");
afterEach(() => { act(() => root.unmount()); host.remove(); });

it.each([false, true])("renders gateway setup in its host language (onboarding: %s)", async (zh) => {
  document.body.append(host);
  root = createRoot(host);
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  await act(async () => {
    root.render(<QueryClientProvider client={client}><OnboardingCopyContext.Provider value={zh}>
      <AiProviderSetup companyId="test" initialProvider="gateway" initialProtocol="responses" onCancel={() => {}} onComplete={() => {}} />
    </OnboardingCopyContext.Provider></QueryClientProvider>);
  });
  await vi.waitFor(() => expect(host.querySelector(`input[aria-label="${zh ? "提供商网址" : "Provider URL"}"]`)).not.toBeNull());
  expect(host.textContent).toContain(zh ? "身份验证" : "Authentication");
  expect(host.textContent).toContain(zh ? "更改" : "Change");
});
