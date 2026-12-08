import React, { useMemo } from "react";
import { usePageContext } from "vike-react/usePageContext";
import { Box, Container, Divider, ScrollArea } from "@mantine/core";
import { NavbarButton } from "./NavbarButton";
import { NavbarIcon } from "./NavbarIcon";
import { NavbarUserMenu } from "./NavbarUserMenu";
import { checkPermission, UserPermission } from "@/utils/session.ts";
import {
  IconAward,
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
  IconUserCircle,
  IconUsers,
} from "@tabler/icons-react";
import classes from "./Navbar.module.css";
import { useFriendRequestCounts } from "@/hooks/queries/useFriends.ts";

interface NavbarProps {
  style?: React.CSSProperties;
  onClose(): void;
}

export default function Navbar({ style, onClose }: NavbarProps) {
  const { urlPathname } = usePageContext();
  const isLoggedOut = typeof window !== "undefined" ? !localStorage.getItem("token") : true;
  const { incoming: pendingFriendRequests } = useFriendRequestCounts();

  const navbarData = useMemo(
    () => [
      { label: "首页", icon: <NavbarIcon icon={IconHome} />, to: "/", enabled: true },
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
        enabled: !isLoggedOut,
      },
      {
        label: "成绩管理",
        icon: <NavbarIcon icon={IconChartBar} />,
        to: "/user/scores",
        enabled: !isLoggedOut,
      },
      {
        label: "好友",
        icon: <NavbarIcon icon={IconUsers} />,
        to: "/friends",
        enabled: !isLoggedOut,
      },
      { label: "曲目查询", icon: <NavbarIcon icon={IconMusic} />, to: "/songs", enabled: true },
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
        enabled: !isLoggedOut,
        divider: true,
      },
      {
        label: "开发者面板",
        icon: <NavbarIcon icon={IconCode} />,
        to: "/developer",
        enabled: !isLoggedOut && checkPermission(UserPermission.Developer),
      },
      {
        label: "申请成为开发者",
        icon: <NavbarIcon icon={IconCode} />,
        to: "/developer/apply",
        enabled: !(isLoggedOut || checkPermission(UserPermission.Developer)),
      },
      {
        label: "管理面板",
        icon: <NavbarIcon icon={IconTable} />,
        to: "/admin/panel",
        enabled: checkPermission(UserPermission.Administrator),
        divider: true,
      },
      {
        label: "系统设置",
        icon: <NavbarIcon icon={IconSettings2} />,
        to: "/admin/settings",
        enabled: checkPermission(UserPermission.Administrator),
      },
    ],
    [isLoggedOut],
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
    <nav className={classes.navbar} style={style}>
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
          {!isLoggedOut && <NavbarUserMenu onClose={onClose} />}
        </Container>
      </div>
    </nav>
  );
}
