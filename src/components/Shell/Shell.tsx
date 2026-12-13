import { Overlay, ScrollArea, Transition, useMantineTheme } from "@mantine/core";
import { useDisclosure, useMediaQuery } from "@mantine/hooks";
import Navbar from "./Navbar/Navbar.tsx";
import Header from "./Header/Header.tsx";
import classes from "./Shell.module.css";
import React, { useEffect, useRef, useState } from "react";
import { CreateScoreModalProvider } from "../ModalProvider/CreateScoreModalProvider.tsx";
import { OverlayNavigationProvider } from "../ModalProvider/OverlayNavigationProvider";
import { CreateAliasModalProvider } from "../ModalProvider/CreateAliasModalProvider.tsx";
import { UrgentNotificationModal } from "@/components/Notifications/UrgentNotificationModal.tsx";
import { VersionPill } from "./VersionPill/VersionPill.tsx";
import { usePageContext } from "vike-react/usePageContext";
import { ShellViewportProvider, type ShellViewportRef } from "./ShellViewportContext.ts";

export const NAVBAR_BREAKPOINT = 992;

const popCenter = {
  in: { opacity: 1, transform: "scale(1)" },
  out: { opacity: 0, transform: "scale(0.8)" },
  common: { transformOrigin: "center center" },
  transitionProperty: "transform, opacity",
};

interface ShellProps {
  viewportRef: ShellViewportRef;
  children: React.ReactNode;
}

export default function Shell({ viewportRef, children }: ShellProps) {
  const { breakpoints } = useMantineTheme();
  const desktop = useMediaQuery(`(min-width: ${breakpoints.md})`, true);
  const [navbarOpened, { toggle: toggleNavbar, close: closeNavbar }] = useDisclosure();

  useEffect(() => {
    if (desktop) closeNavbar();
  }, [desktop, closeNavbar]);

  const [chromeVisible, setChromeVisible] = useState(true);
  const lastScrollTop = useRef(0);

  const handleScroll = ({ currentTarget }: React.UIEvent<HTMLDivElement>) => {
    const { scrollTop, dataset } = currentTarget;
    if (scrollTop <= 0) {
      setChromeVisible(true);
    } else if (dataset.scrollingToAnchor === undefined) {
      if (Math.abs(lastScrollTop.current - scrollTop) <= 50) return;
      setChromeVisible(scrollTop < lastScrollTop.current);
    }
    lastScrollTop.current = scrollTop;
  };

  const resumeScrollDirection = ({ currentTarget }: React.SyntheticEvent<HTMLDivElement>) => {
    delete currentTarget.dataset.scrollingToAnchor;
  };

  const mobileNavbarOpened = !desktop && navbarOpened;
  const gameTabsVisible = chromeVisible || mobileNavbarOpened;
  const isHome = usePageContext().urlPathname === "/";

  return (
    <ShellViewportProvider value={viewportRef}>
      <div
        id="shell-root"
        style={
          {
            "--navbar-width": "300px",
          } as React.CSSProperties
        }
      >
        {desktop ? (
          <Navbar visibleFrom="md" onClose={closeNavbar} />
        ) : (
          <Transition
            mounted={navbarOpened}
            transition="slide-right"
            duration={300}
            timingFunction="ease"
          >
            {(styles) => <Navbar style={styles} onClose={closeNavbar} />}
          </Transition>
        )}

        <Header
          navbarOpened={mobileNavbarOpened}
          onNavbarToggle={toggleNavbar}
          gameTabsVisible={gameTabsVisible}
        />

        <ScrollArea
          className={classes.routesWrapper}
          classNames={{ viewport: classes.viewport }}
          type="scroll"
          viewportRef={viewportRef}
          mod={{ "game-tabs-visible": gameTabsVisible }}
          viewportProps={{
            id: "shell-viewport",
            onScroll: handleScroll,
            onScrollEnd: resumeScrollDirection,
            onPointerDown: resumeScrollDirection,
            onWheel: resumeScrollDirection,
            onKeyDown: resumeScrollDirection,
          }}
        >
          <Transition
            mounted={mobileNavbarOpened}
            transition="fade"
            duration={300}
            timingFunction="ease"
          >
            {(styles) => <Overlay color="#000" style={styles} onClick={closeNavbar} zIndex={100} />}
          </Transition>
          {children}
        </ScrollArea>

        <OverlayNavigationProvider />
        <CreateScoreModalProvider />
        <CreateAliasModalProvider />
        <UrgentNotificationModal />

        <Transition
          mounted={isHome && chromeVisible}
          transition={popCenter}
          duration={300}
          timingFunction="ease"
        >
          {(styles) => <VersionPill style={styles} />}
        </Transition>
      </div>
    </ShellViewportProvider>
  );
}
