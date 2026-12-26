import { lazy, Suspense, useState } from "react";
import { Center, Loader, Modal } from "@mantine/core";
import useAliasStore from "@/hooks/useAliasStore.ts";
import { useBackDismiss } from "@/hooks/useBackDismiss.ts";

const CreateAliasContent = lazy(() =>
  import("../Alias/CreateAliasModal.tsx").then((module) => ({
    default: module.CreateAliasContent,
  })),
);

/** 内容在首次打开时才加载，之后保持挂载，以保留关闭前未提交的别名。 */
export function CreateAliasModalProvider() {
  const { opened, game, songId, closeModal } = useAliasStore();
  const [requested, setRequested] = useState(opened);
  if (opened && !requested) setRequested(true);

  useBackDismiss(opened, closeModal);

  return (
    <Modal.Root
      opened={opened}
      onClose={closeModal}
      keepMounted
      keepMountedMode="display-none"
      centered
    >
      <Modal.Overlay />
      <Modal.Content>
        <Modal.Header>
          <Modal.Title>创建曲目别名</Modal.Title>
          <Modal.CloseButton />
        </Modal.Header>
        <Modal.Body>
          {requested && (
            <Suspense
              fallback={
                <Center py="xl">
                  <Loader />
                </Center>
              }
            >
              <CreateAliasContent
                game={game}
                defaultSongId={songId ?? undefined}
                onClose={closeModal}
              />
            </Suspense>
          )}
        </Modal.Body>
      </Modal.Content>
    </Modal.Root>
  );
}
