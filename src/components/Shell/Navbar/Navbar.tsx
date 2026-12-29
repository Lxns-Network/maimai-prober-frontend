import React, { useMemo } from "react";
import { usePageContext } from "vike-react/usePageContext";
import { Box, Container, Divider, ScrollArea, type BoxProps } from "@mantine/core";
import { useMounted } from "@mantine/hooks";
import { NavbarButton, NavbarButtonSkeleton } from "./NavbarButton";
import { NavbarIcon } from "./NavbarIcon";
import { NavbarUserMenu } from "./NavbarUserMenu";
import { checkPermission, isTokenUndefined, UserPermission } from "@/utils/session.ts";
import {
  IconAward,
  IconCalendar,
  IconChartBar,
  IconCloudUpload,
  IconCode,
  IconDoorEnter,
  IconGavel,
  IconHelp,
  IconHome,
  IconMusic,
  IconSettings2,
  IconTable,
  IconTransferIn,
  IconTrophy,
  IconUserCircle,
  IconUsers,
} from "@tabler/icons-react";
import classes from "./Navbar.module.css";
import { useFriendRequestCounts } from "@/hooks/queries/useFriends.ts";

interface NavbarProps {
  style?: React.CSSProperties;
  visibleFrom?: BoxProps["visibleFrom"];
  onClose(): void;
}

export default function Navbar({ style, visibleFrom, onClose }: NavbarProps) {
  const { urlPathname } = usePageContext();
  const mounted = useMounted();
  const isLoggedIn = mounted && !isTokenUndefined();
  const isLoggedOut = mounted && !isLoggedIn;
  const isDeveloper = isLoggedIn && checkPermission(UserPermission.Developer);
  const isAdmin = isLoggedIn && checkPermission(UserPermission.Administrator);
  const { incoming: pendingFriendRequests } = useFriendRequestCounts();

  const navbarData = useMemo(
    () => [
      {
        label: "2026 年度总结",
        icon: <NavbarIcon icon={IconCalendar} />,
        to: "/year-in-review/2026",
        is_new: true,
        enabled: isLoggedIn,
      },
      {
        label: "首页",
        icon: <NavbarIcon icon={IconHome} />,
        to: "/",
        enabled: true,
        divider: isLoggedIn,
      },
      {
        label: "同步游戏数据",
        icon: <NavbarIcon icon={IconCloudUpload} />,
        to: "/sync",
        enabled: true,
      },
      {
        label: "账号详情",
        icon: <NavbarIcon icon={IconUserCircle} />,
        to: "/user/profile",
        enabled: isLoggedIn,
      },
      {
        label: "成绩管理",
        icon: <NavbarIcon icon={IconChartBar} />,
        to: "/user/scores",
        enabled: isLoggedIn,
      },
      {
        label: "好友",
        icon: <NavbarIcon icon={IconUsers} />,
        to: "/friends",
        enabled: isLoggedIn,
      },
      { label: "曲目查询", icon: <NavbarIcon icon={IconMusic} />, to: "/songs", enabled: true },
      { label: "段位查询", icon: <NavbarIcon icon={IconTrophy} />, to: "/courses", enabled: true },
      {
        label: "收藏品查询",
        icon: <NavbarIcon icon={IconAward} />,
        to: "/collections",
        enabled: true,
      },
      {
        label: "登录账号",
        icon: <NavbarIcon icon={IconDoorEnter} />,
        to: "/login",
        enabled: isLoggedOut,
        divider: true,
      },
      {
        label: "新用户注册",
        icon: <NavbarIcon icon={IconTransferIn} />,
        to: "/register",
        enabled: isLoggedOut,
      },
      {
        label: "曲目别名投票",
        icon: <NavbarIcon icon={IconGavel} />,
        to: "/alias/vote",
        enabled: isLoggedIn,
        divider: true,
      },
      {
        label: "开发者面板",
        icon: <NavbarIcon icon={IconCode} />,
        to: "/developer",
        enabled: isDeveloper,
      },
      {
        label: "申请成为开发者",
        icon: <NavbarIcon icon={IconCode} />,
        to: "/developer/apply",
        enabled: isLoggedIn && !isDeveloper,
      },
      {
        label: "管理面板",
        icon: <NavbarIcon icon={IconTable} />,
        to: "/admin/panel",
        enabled: isAdmin,
        divider: true,
      },
      {
        label: "系统设置",
        icon: <NavbarIcon icon={IconSettings2} />,
        to: "/admin/settings",
        enabled: isAdmin,
      },
    ],
    [isLoggedIn, isLoggedOut, isDeveloper, isAdmin],
  );

  // 只在已启用的入口里匹配，并取最长前缀：避免「开发者面板」(/developer) 抢走 /developer/apply。
  const active =
    navbarData
      .filter(
        (item) =>
          item.enabled && (urlPathname === item.to || urlPathname.startsWith(`${item.to}/`)),
      )
      .sort((a, b) => b.to.length - a.to.length)[0]?.label ?? "";

  return (
    <Box component="nav" className={classes.navbar} style={style} visibleFrom={visibleFrom}>
      <ScrollArea className={classes.navbarMain} type="scroll">
        <Box pt="md" pb="md">
          {navbarData.map(
            (item) =>
              item.enabled && (
                <Container key={item.label}>
                  {item.divider && <Divider className={classes.divider} mt={10} mb={10} />}
                  <NavbarButton
                    {...item}
                    count={item.label === "好友" ? pendingFriendRequests : undefined}
                    active={active}
                    onClose={onClose}
                  />
                </Container>
              ),
          )}
          {!mounted && (
            <Container>
              <Divider className={classes.divider} my={10} />
              <NavbarButtonSkeleton />
              <NavbarButtonSkeleton />
            </Container>
          )}
        </Box>
      </ScrollArea>
      <div className={classes.navbarFooter}>
        <Container>
          <NavbarButton
            label="帮助文档"
            icon={<NavbarIcon icon={IconHelp} />}
            to="/docs"
            onClose={onClose}
          />
          {!mounted && <NavbarButtonSkeleton avatar />}
          {isLoggedIn && <NavbarUserMenu onClose={onClose} />}
        </Container>
      </div>
    </Box>
  );
}
