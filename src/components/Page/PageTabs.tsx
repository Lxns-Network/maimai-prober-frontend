import { PageProps } from "./Page.tsx";
import { Scroller, Tabs } from "@mantine/core";
import { useEffect, useRef } from "react";
import classes from "./PageTabs.module.css";
import { usePageContext } from "vike-react/usePageContext";
import { navigate } from "vike/client/router";

export const PageTabs = (props: PageProps) => {
  const requestedTab = usePageContext().urlParsed.search.tab;
  const activeTab = props.tabs?.find((tab) => tab.id === requestedTab)?.id ?? props.tabs?.[0]?.id;
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = wrapperRef.current?.querySelector<HTMLElement>(
      `.${classes.scrollerContainer}`,
    );
    const tab = container?.querySelector<HTMLElement>('[role="tab"][data-active]');
    if (!container || !tab) return;
    const bounds = container.getBoundingClientRect();
    const { left, right } = tab.getBoundingClientRect();
    if (left < bounds.left) container.scrollLeft += left - bounds.left;
    else if (right > bounds.right) container.scrollLeft += right - bounds.right;
  }, [activeTab]);

  return (
    <Tabs
      variant="outline"
      value={activeTab}
      classNames={{ list: classes.tabsList, tab: classes.tab }}
      keepMounted={false}
      radius="md"
      onChange={(tab) => {
        if (!tab || tab === activeTab) return;
        const url = new URL(window.location.href);
        url.searchParams.set("tab", tab);
        void navigate(`${url.pathname}${url.search}${url.hash}`, {
          overwriteLastHistoryEntry: true,
          keepScrollPosition: true,
        });
      }}
    >
      <div ref={wrapperRef} className={classes.tabsWrapper}>
        <Tabs.List>
          <Scroller
            classNames={{ container: classes.scrollerContainer, control: classes.scrollerControl }}
            edgeGradientColor="light-dark(var(--mantine-color-gray-0), var(--mantine-color-dark-8))"
          >
            {props.tabs?.map((tab) => (
              <Tabs.Tab key={tab.id} value={tab.id}>
                {tab.name}
              </Tabs.Tab>
            ))}
          </Scroller>
        </Tabs.List>
      </div>

      {props.tabs?.map((tab) => (
        <Tabs.Panel key={tab.id} value={tab.id}>
          <div className={classes.tabContent}>{tab.children}</div>
        </Tabs.Panel>
      ))}
    </Tabs>
  );
};
