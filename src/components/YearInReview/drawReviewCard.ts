import "@fontsource/noto-sans-sc/900.css";
import "@fontsource/barlow-condensed/latin-800-italic.css";
import {
  mdiAlbum,
  mdiCalendarMonth,
  mdiCloudUpload,
  mdiHeadphones,
  mdiStarFourPoints,
  mdiTrophy,
} from "@mdi/js";
import Vibrant from "node-vibrant/lib/bundle";
import qrcode from "qrcode-generator";
import { ASSET_URL } from "@/main";
import type { YearInReviewProps } from "@/pages/public/YearInReview";
import { reviewCardSize, reviewRating } from "@/utils/yearInReview";

const { width, height } = reviewCardSize;
const textFont = (size: number) => `900 ${size}px "Noto Sans SC"`;
const displayFont = (size: number) => `italic 800 ${size}px "Barlow Condensed"`;

async function loadArtwork(src: string) {
  const image = new Image();
  image.crossOrigin = "anonymous";
  image.src = src;
  await image.decode();
  return image;
}

async function artworkColors(cover: HTMLImageElement | null, mai: boolean) {
  if (!cover) {
    return {
      ink: (alpha = 1) => `rgb(16 20 44 / ${alpha})`,
      accent: mai ? "#5df4e1" : "#ffda4c",
      shadow: mai ? "#157d88" : "#b05521",
      muted: "#c7cce4",
    };
  }

  const extractor = Vibrant.from(cover).maxDimension(80).maxColorCount(24).build();
  const palette = await extractor.getPalette();
  const dark = extractor.result.colors
    .filter((color) => color.hsl[2] < 0.4)
    .sort((a, b) => b.population - a.population)[0];
  const highlight = palette.Vibrant ?? palette.Muted;
  const [hue, saturation] = highlight?.hsl ?? [0, 0];
  const [baseHue, baseSaturation] = dark?.hsl ?? [hue, saturation];
  const base = `${baseHue * 360} ${Math.min(55, baseSaturation * 135)}%`;
  const accent = `${hue * 360} ${Math.min(95, saturation * 195)}%`;
  return {
    ink: (alpha = 1) => `hsl(${base} 11% / ${alpha})`,
    accent: `hsl(${accent} 76%)`,
    shadow: `hsl(${hue * 360} ${saturation * 95}% 36%)`,
    muted: `hsl(${hue * 360} ${saturation * 48}% 86%)`,
  };
}

function drawBackdrop(
  ctx: CanvasRenderingContext2D,
  cover: HTMLImageElement | null,
  { ink, accent }: Awaited<ReturnType<typeof artworkColors>>,
) {
  ctx.fillStyle = ink();
  ctx.fillRect(0, 0, width, height);
  ctx.save();
  if (cover) {
    const leftEdge = 260;
    const size = width - leftEdge;
    ctx.drawImage(cover, leftEdge, 0, size, size);
    const left = ctx.createLinearGradient(leftEdge, 0, 700, 0);
    left.addColorStop(0, ink());
    left.addColorStop(0.48, ink(0.92));
    left.addColorStop(1, ink(0));
    ctx.fillStyle = left;
    ctx.fillRect(leftEdge, 0, size, size);
    const bottom = ctx.createLinearGradient(0, 420, 0, size);
    bottom.addColorStop(0, ink(0));
    bottom.addColorStop(0.62, ink(0.88));
    bottom.addColorStop(1, ink());
    ctx.fillStyle = bottom;
    ctx.fillRect(leftEdge, 420, size, size - 420);
  } else {
    ctx.save();
    ctx.fillStyle = accent;
    ctx.globalAlpha = 0.23;
    ctx.translate(440, 12);
    ctx.scale(28, 28);
    ctx.fill(new Path2D(mdiAlbum));
    ctx.restore();
  }

  ctx.strokeStyle = accent;
  ctx.globalAlpha = 0.12;
  for (const radius of [389, 424, 436, 494]) {
    ctx.lineWidth = radius === 424 ? 9 : 2;
    ctx.beginPath();
    ctx.arc(70, 236, radius, 0, 2 * Math.PI);
    ctx.stroke();
  }
  ctx.fillStyle = accent;
  ctx.globalAlpha = 0.21;
  for (let y = 0; y < 660; y += 18) {
    for (let x = 0; x < 540; x += 18) {
      if (Math.hypot(x - 70, y - 236) > 438) ctx.fillRect(x, y, 4, 4);
    }
  }
  ctx.restore();
}

function drawUploadDays(ctx: CanvasRenderingContext2D, data: YearInReviewProps, accent: string) {
  const daily = data.player_daily_uploads;
  if (!daily) return;
  const peak = Math.max(...Object.values(daily));
  if (!(peak > 0)) return;
  const date = new Date(Date.UTC(data.year, 0, 1));
  let week = 0;
  ctx.save();
  while (date.getUTCFullYear() === data.year) {
    const weekday = date.getUTCDay();
    const uploads = daily[date.toISOString().slice(0, 10)] ?? 0;
    ctx.fillStyle = uploads ? accent : "#ffffff16";
    ctx.globalAlpha = uploads ? 0.25 + (0.75 * Math.log1p(uploads)) / Math.log1p(peak) : 1;
    ctx.beginPath();
    ctx.roundRect(65 + week * 18, 1112 + weekday * 18, 14, 14, 3);
    ctx.fill();
    if (weekday === 6) week++;
    date.setUTCDate(date.getUTCDate() + 1);
  }
  ctx.restore();
}

const product = "maimai DX 查分器";
const scanPrompt = "扫码查看";
const reviewTitle = "年度总结";

function drawFooter(
  ctx: CanvasRenderingContext2D,
  { accent, muted }: Awaited<ReturnType<typeof artworkColors>>,
  logo: HTMLImageElement | null,
  qrLink: string,
) {
  const top = 1278;
  const center = (top + height) / 2;
  const margin = 64;
  ctx.save();
  ctx.fillStyle = accent;
  ctx.globalAlpha = 0.11;
  ctx.fillRect(0, top, width, height - top);
  ctx.restore();

  if (logo) {
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(logo, margin, center - 102, 140, 140);
  }

  ctx.font = textFont(40);
  ctx.textAlign = "left";
  ctx.fillStyle = "#fff";
  ctx.fillText(product, margin, center + (logo ? 94 : 14));
  if (!qrLink) return;

  const code = qrcode(0, "M");
  code.addData(qrLink);
  code.make();
  const modules = code.getModuleCount();
  const size = 198;
  const x = width - margin - size;
  const y = center - size / 2;
  ctx.textAlign = "right";
  ctx.font = textFont(36);
  ctx.fillStyle = muted;
  ctx.fillText(scanPrompt, x - 48, center - 12);
  ctx.fillStyle = accent;
  ctx.fillText(reviewTitle, x - 48, center + 40);

  // 固定二维码外沿，按模块边界取整，避免不同密度下出现缝隙或尺寸偏差。
  const edges = Array.from({ length: modules + 1 }, (_, i) => Math.round((i * size) / modules));
  for (let row = 0; row < modules; row++) {
    for (let col = 0; col < modules; col++) {
      if (code.isDark(row, col)) {
        ctx.fillRect(
          x + edges[col],
          y + edges[row],
          edges[col + 1] - edges[col],
          edges[row + 1] - edges[row],
        );
      }
    }
  }
}

export async function drawReviewCard(
  data: YearInReviewProps,
  anonymous: boolean,
  favorite: { jacket: string; title: string; artist?: string; count: number } | null,
  shareLink: string,
) {
  const mai = data.game === "maimai";
  const avatar = `${ASSET_URL}/${data.game}/${mai ? "icon" : "character"}/${data.player_avatar_id}.png!webp`;
  const name = anonymous ? "我的年度记录" : data.player_name;
  const game = mai ? "舞萌 DX" : "中二节奏";
  const total = Object.values(data.player_total_uploads).reduce((sum, value) => sum + value, 0);
  const rating = reviewRating(data);
  const stats = [
    { icon: mdiCalendarMonth, label: "上传天数", value: String(data.player_upload_days) },
    { icon: mdiCloudUpload, label: "谱面成绩", value: total.toLocaleString("en-US") },
  ];
  if (rating)
    stats.push({ icon: mdiTrophy, label: "年末 Rating", value: rating.format(rating.end) });
  const count = favorite ? "上传 " + favorite.count + " 次" : "";
  const labels = [
    name,
    game,
    product,
    scanPrompt,
    reviewTitle,
    "年度曲目",
    favorite?.title,
    favorite?.artist,
    count,
    "…",
    ...stats.map((s) => s.label),
  ];
  const [, , [jacket, profile, logo]] = await Promise.all([
    document.fonts.load(textFont(32), labels.join("")),
    document.fonts.load(displayFont(64), "0123456789,."),
    Promise.allSettled([
      favorite && loadArtwork(favorite.jacket),
      !anonymous && data.player_avatar_id ? loadArtwork(avatar) : null,
      loadArtwork("/favicon.webp"),
    ]),
  ]);

  const cover = jacket.status === "fulfilled" ? jacket.value : null;
  const icon = profile.status === "fulfilled" ? profile.value : null;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("浏览器无法绘制图片");
  const colors = await artworkColors(cover, mai);
  const { accent, shadow, muted } = colors;
  const white = "#ffffff";

  const label = (
    value: string,
    x: number,
    y: number,
    font: string,
    color: string,
    maxWidth = width - x - 60,
  ) => {
    ctx.font = font;
    ctx.fillStyle = color;
    let text = value;
    if (ctx.measureText(value).width > maxWidth) {
      const parts = Array.from(value);
      while (parts.length && ctx.measureText(parts.join("") + "…").width > maxWidth) parts.pop();
      text = parts.join("") + "…";
    }
    ctx.fillText(text, x, y);
  };
  const symbol = (path: string, x: number, y: number, size: number, color: string) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size / 24, size / 24);
    ctx.fillStyle = color;
    ctx.fill(new Path2D(path));
    ctx.restore();
  };

  const fitText = (text: string, size: number, minSize: number, maxWidth: number) => {
    ctx.font = textFont(size);
    const measured = ctx.measureText(text).width;
    return measured > maxWidth
      ? textFont(Math.max(minSize, Math.floor((size * maxWidth) / measured)))
      : ctx.font;
  };

  drawBackdrop(ctx, cover, colors);
  if (icon) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(110, 108, 48, 0, 2 * Math.PI);
    ctx.fillStyle = white;
    ctx.fill();
    ctx.clip();
    ctx.drawImage(icon, 62, 60, 96, 96);
    ctx.restore();
  } else {
    symbol(mdiHeadphones, 60, 60, 96, accent);
  }
  label(name, 184, 125, fitText(name, 46, 32, 356), white, 356);

  label(String(data.year), 60, 350, displayFont(220), shadow);
  label(String(data.year), 54, 340, displayFont(220), accent);
  label(game, 66, 421, textFont(53), accent);
  label(reviewTitle, 61, 532, textFont(94), white);
  symbol(mdiStarFourPoints, 440, 364, 68, accent);
  symbol(mdiStarFourPoints, 497, 349, 32, white);

  if (favorite) {
    symbol(mdiAlbum, 60, 631, 54, accent);
    label("年度曲目", 130, 674, textFont(38), accent);
    label(count, 320, 674, textFont(36), muted);
    label(favorite.title, 60, 778, fitText(favorite.title, 80, 48, 950), white);
    if (favorite.artist) label(favorite.artist, 64, 840, textFont(40), muted);
  }

  ctx.fillStyle = "#ffffff35";
  ctx.fillRect(64, 888, 952, 2);
  stats.forEach(({ icon, label: title, value }, i) => {
    const x = 64 + i * (stats.length === 3 ? 320 : 480);
    symbol(icon, x, 934, 42, accent);
    label(title, x + 55, 968, textFont(36), muted);
    label(value, x, 1069, displayFont(value.length > 6 ? 76 : 110), white);
  });
  drawUploadDays(ctx, data, accent);

  drawFooter(
    ctx,
    colors,
    logo.status === "fulfilled" ? logo.value : null,
    anonymous ? "" : shareLink,
  );

  const blob = await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error("图片编码失败"));
    }, "image/png"),
  );
  return {
    blob,
    missingArtwork: [jacket, profile, logo].some((item) => item.status === "rejected"),
  };
}
