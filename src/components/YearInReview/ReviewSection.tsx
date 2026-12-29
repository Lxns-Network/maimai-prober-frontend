import { useEffect, type ReactNode } from "react";
import { Box, Center, Container, rem, Text, Title, Transition } from "@mantine/core";
import { useInViewport } from "@mantine/hooks";
import { useHistoryState } from "@/hooks/useHistoryState";
import classes from "@/pages/public/YearInReview.module.css";

export function ReviewSection({
  id,
  title,
  description,
  children,
  onEntered,
}: {
  id: string;
  title: string;
  description: string;
  children: ReactNode;
  onEntered?: () => void;
}) {
  const { ref, inViewport } = useInViewport();
  const [visible, setVisible] = useHistoryState(`review:${id}:visible`, false);

  useEffect(() => {
    if (inViewport) setVisible(true);
  }, [inViewport, setVisible]);

  const overview = id === "summary";
  return (
    <Container
      className={classes.section}
      mt={rem(overview ? 30 : 100)}
      size={overview ? "lg" : undefined}
    >
      <Center ta="center" mb={id === "tags" ? 16 : 50}>
        <div>
          <Title
            order={1}
            mb="xs"
            fw={900}
            id={id}
            tabIndex={0}
            onFocus={() => setVisible(true)}
            style={{ scrollMarginTop: 48 }}
          >
            {title}
          </Title>
          <Text size="lg" c="dimmed">
            {description}
          </Text>
        </div>
      </Center>
      <Box mih={300} ref={ref}>
        <Transition
          mounted={visible}
          transition="pop"
          duration={400}
          timingFunction="ease"
          onEntered={onEntered}
        >
          {(styles) => <div style={styles}>{children}</div>}
        </Transition>
      </Box>
    </Container>
  );
}
