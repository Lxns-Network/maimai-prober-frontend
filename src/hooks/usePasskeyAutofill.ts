import { useEffect, useEffectEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  browserSupportsWebAuthnAutofill,
  startAuthentication,
  WebAuthnAbortService,
} from "@simplewebauthn/browser";
import type {
  AuthenticationResponseJSON,
  PublicKeyCredentialRequestOptionsJSON,
} from "@simplewebauthn/browser";
import { getPasskeyLoginChallenge } from "@/utils/api/user.ts";
import { parseAPIResponse } from "@/utils/api/response.ts";
import { queryKeys } from "./queries/queryKeys.ts";

/** 后端 challenge 的有效期为 5 分钟，自动填充请求会一直挂起，需在过期前更换。 */
const CHALLENGE_REFRESH_INTERVAL = 4 * 60_000;

interface PasskeyAutofillOptions {
  enabled: boolean;
  onCredential: (credential: AuthenticationResponseJSON) => void;
}

/**
 * 在浏览器的自动填充建议中提供通行密钥，不支持的浏览器不受影响。
 *
 * 页面上需有 `autocomplete` 以 `webauthn` 结尾的输入框。同一时间只能存在一个 WebAuthn 请求，
 * 发起其他认证前应将 `enabled` 置为 `false`。请求失败时不会提示，调用方需保留手动登录入口。
 */
export function usePasskeyAutofill({ enabled, onCredential }: PasskeyAutofillOptions) {
  const queryClient = useQueryClient();
  const { data: challenge } = useQuery({
    queryKey: queryKeys.user.passkeyChallenge(),
    queryFn: async () => {
      if (!(await browserSupportsWebAuthnAutofill())) return null;
      return parseAPIResponse<{ publicKey: PublicKeyCredentialRequestOptionsJSON }>(
        await getPasskeyLoginChallenge(),
      );
    },
    enabled,
    staleTime: CHALLENGE_REFRESH_INTERVAL,
    refetchInterval: CHALLENGE_REFRESH_INTERVAL,
    gcTime: 0,
  });

  const handleCredential = useEffectEvent((credential: AuthenticationResponseJSON) => {
    // challenge 仅能使用一次，标记失效后，再次启用时会重新获取。
    void queryClient.invalidateQueries({
      queryKey: queryKeys.user.passkeyChallenge(),
      refetchType: "none",
    });
    onCredential(credential);
  });

  useEffect(() => {
    if (!enabled || !challenge) return;

    startAuthentication({ optionsJSON: challenge.publicKey, useBrowserAutofill: true }).then(
      (credential) => handleCredential(credential),
      () => undefined,
    );

    return () => WebAuthnAbortService.cancelCeremony();
  }, [enabled, challenge]);
}
