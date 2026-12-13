import { Group, Loader, Stack } from "@mantine/core";
import { UserBindSection } from "@/components/Profile/UserBindSection.tsx";
import { UserTokenSection } from "@/components/Profile/UserTokenSection.tsx";
import { UserOAuthSection } from "@/components/Profile/UserOAuthSection.tsx";
import { useUser } from "@/hooks/queries/useUser.ts";
import { QueryErrorState } from "@/components/QueryErrorState";

export const ProfileThirdPartySection = () => {
  const { user, isLoading, error, invalidate } = useUser();

  if (isLoading) {
    return (
      <Group justify="center" mt="xl">
        <Loader />
      </Group>
    );
  }

  return (
    <Stack gap="md">
      <UserOAuthSection />
      {error && !user ? (
        <QueryErrorState title="账号信息加载失败" description={error} onRetry={invalidate} />
      ) : (
        <>
          <UserBindSection />
          <UserTokenSection />
        </>
      )}
    </Stack>
  );
};
