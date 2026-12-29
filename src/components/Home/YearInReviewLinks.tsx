import { Flex, Image, NavLink, Paper, SimpleGrid, Text, ThemeIcon } from "@mantine/core";
import { useMounted } from "@mantine/hooks";
import { IconChevronRight, IconUser, IconUsers } from "@tabler/icons-react";
import { Link } from "@/components/Link";
import { useReviewWindow } from "@/hooks/queries/useYearInReview";
import type { Game } from "@/types/game";

export function YearInReviewLinks({ game }: { game: Game }) {
  const mounted = useMounted();
  const { upcoming } = useReviewWindow(2026);
  const links = [
    {
      icon: IconUser,
      label: "我的年度总结",
      description: mounted && upcoming ? "2027 年元旦开放" : "最爱曲目与 Rating",
      to: `/year-in-review/2026?game=${game}`,
    },
    {
      icon: IconUsers,
      label: "查分器年度总结",
      description: "全站成绩与人气榜",
      to: `/site-year-in-review/2026?game=${game}`,
    },
  ];

  return (
    <Paper
      component="nav"
      aria-label="2026 年度总结"
      display="flex"
      radius="lg"
      mb="sm"
      bd="1px solid var(--home-border)"
    >
      <Flex
        direction={{ base: "column-reverse", xs: "row" }}
        align="center"
        justify="space-between"
        bg="var(--mantine-primary-color-light)"
        pl={{ base: 4, xs: 6 }}
        pr={{ base: 4, xs: "sm", lg: "xl" }}
        bdrs="var(--mantine-radius-lg) 0 0 var(--mantine-radius-lg)"
        aria-hidden
      >
        <Image
          src="/year_in_review_cover.webp"
          alt=""
          w={{ base: 84, xs: 94, lg: 110 }}
          h={{ base: 77, xs: 86, lg: 100 }}
          mt={{ xs: "auto" }}
          opacity={1}
          style={{ objectPosition: "top" }}
        />
        <Text
          c="var(--mantine-primary-color-light-color)"
          fz={{ base: 26, lg: 38 }}
          fw={900}
          ml={{ xs: 4, lg: "xs" }}
          my="auto"
        >
          2026
        </Text>
      </Flex>
      <SimpleGrid flex={1} cols={{ base: 1, xs: 2 }} spacing={0} p={{ base: 6, sm: "xs" }}>
        {links.map(({ icon: Icon, label, description, to }) => (
          <NavLink
            key={label}
            component={Link}
            to={to}
            bdrs="md"
            px={{ base: 4, lg: "md" }}
            label={
              <Text span fw={700} fz={{ base: "sm", sm: "md" }}>
                {label}
              </Text>
            }
            description={
              <Text span inherit c="var(--home-muted)">
                {description}
              </Text>
            }
            leftSection={
              <ThemeIcon visibleFrom="sm" size={40} radius="md" variant="light">
                <Icon size={22} stroke={1.5} aria-hidden />
              </ThemeIcon>
            }
            rightSection={<IconChevronRight size={18} stroke={1.5} aria-hidden />}
          />
        ))}
      </SimpleGrid>
    </Paper>
  );
}
