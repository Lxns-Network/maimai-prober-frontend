import { lazy, Suspense } from "react";
import useCreateScoreStore from "@/hooks/useCreateScoreStore.ts";
import { ChunithmScoreProps, MaimaiScoreProps } from "@/types/score";
import { Center, Loader, Modal } from "@mantine/core";
import { useBackDismiss } from "@/hooks/useBackDismiss.ts";

const MaimaiCreateScoreContent = lazy(() =>
  import("../Scores/maimai/CreateScoreModal.tsx").then((module) => ({
    default: module.MaimaiCreateScoreContent,
  })),
);
const ChunithmCreateScoreModalContent = lazy(() =>
  import("../Scores/chunithm/CreateScoreModal.tsx").then((module) => ({
    default: module.ChunithmCreateScoreModalContent,
  })),
);

export function CreateScoreModalProvider() {
  const { opened, game, score, closeModal } = useCreateScoreStore();

  useBackDismiss(opened, closeModal);

  return (
    <Modal.Root
      opened={opened}
      onClose={closeModal}
      onExitTransitionEnd={() => {
        useCreateScoreStore.setState({
          score: null,
        });
      }}
      centered
    >
      <Modal.Overlay />
      <Modal.Content>
        <Modal.Header>
          <Modal.Title>创建成绩</Modal.Title>
          <Modal.CloseButton />
        </Modal.Header>
        <Modal.Body>
          <Suspense
            fallback={
              <Center py="xl">
                <Loader />
              </Center>
            }
          >
            {game === "maimai" && (
              <MaimaiCreateScoreContent
                score={score as MaimaiScoreProps}
                onSubmit={(values) => closeModal(values)}
                onClose={closeModal}
              />
            )}
            {game === "chunithm" && (
              <ChunithmCreateScoreModalContent
                score={score as ChunithmScoreProps}
                onSubmit={(values) => closeModal(values)}
                onClose={closeModal}
              />
            )}
          </Suspense>
        </Modal.Body>
      </Modal.Content>
    </Modal.Root>
  );
}
