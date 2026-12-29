import { YearInReviewProps } from "@/pages/public/YearInReview.tsx";
import { ReviewJacket } from "./ReviewSong";
import classes from "./SongTimelineSection.module.css";
import { ASSET_URL } from "@/main";
import { IconPhotoOff } from "@tabler/icons-react";
import { Avatar, Box } from "@mantine/core";
import { useEffect, useState } from "react";
import { ColorExtractor } from "react-color-extractor";
import { Game } from "@/types/game";
import LazyLoad from "@/components/LazyLoad";
import { forceCheck } from "react-lazyload";
import useSongListStore from "@/hooks/useSongListStore.ts";
import { useShallow } from "zustand/react/shallow";
import { useShellViewportRef } from "@/components/Shell/ShellViewportContext.ts";

const SongImage = ({ game, id }: { game: Game; id: number }) => {
  const [colors, setColors] = useState<string[]>([]);

  return (
    <>
      <ColorExtractor
        src={`${ASSET_URL}/${game}/jacket/${id}.png!webp`}
        getColors={(colors: string[]) => setColors(colors)}
      />
      <Box
        className={classes.jacket}
        style={{
          "--primary-color": colors && colors[0],
          "--secondary-color": colors && colors[1],
        }}
      >
        <Avatar
          src={`${ASSET_URL}/${game}/jacket/${id}.png!webp`}
          size={115}
          w="100%"
          h="auto"
          miw={0}
          mih={0}
          style={{ aspectRatio: "1" }}
          radius="md"
          mx="auto"
        >
          <IconPhotoOff />
        </Avatar>
      </Box>
    </>
  );
};

export const SongTimelineSection = ({
  data,
  selected,
}: {
  data: YearInReviewProps;
  selected?: number;
}) => {
  const { songList } = useSongListStore(useShallow((state) => ({ songList: state[data.game] })));
  const viewportRef = useShellViewportRef();

  useEffect(() => {
    const scrollArea = viewportRef.current;

    if (!scrollArea) return;

    forceCheck();

    scrollArea.addEventListener("scroll", forceCheck);

    return () => {
      scrollArea.removeEventListener("scroll", forceCheck);
    };
  }, [viewportRef]);

  return (
    <div className={classes.timeline}>
      {Object.entries(data.player_song_timeline).map(([month, songIds]) => (
        <div key={month} tabIndex={-1} id={"month-" + month} className={classes.timelineMonth}>
          <div className={classes.timelineMonthTitle}>{month} 月</div>
          <div className={classes.timelineMonthContent}>
            {songIds?.map((id, index) => {
              const count =
                data.year === 2026 ? data.player_song_uploads?.[Number(month)]?.[id] : undefined;
              return (
                <div key={id} className={classes.timelineMonthContentItem}>
                  <ReviewJacket
                    game={data.game}
                    id={id}
                    highlighted={id === selected}
                    label={
                      month +
                      " 月第 " +
                      (index + 1) +
                      " 名" +
                      (count ? " · 上传 " + count + " 条" : "")
                    }
                  >
                    <LazyLoad placeholder={<Box style={{ aspectRatio: "1" }} />} offset={200}>
                      <SongImage game={data.game} id={songList.getSongResourceId(id)} />
                    </LazyLoad>
                  </ReviewJacket>
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
};
