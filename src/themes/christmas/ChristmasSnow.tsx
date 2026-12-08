import { useReducedMotion } from "@mantine/hooks";
import { useEffect, useRef } from "react";
import classes from "./ChristmasSnow.module.css";

const MAX_PARTICLES = 120;
const WIDTH_PER_PARTICLE = 12;
const MIN_TARGET_PARTICLES = 28;
const FADE_IN_MS = 200;
const LIFE_TIME_MS = 2000;
const LIFE_TIME_JITTER_MS = 100;
const VELOCITY_MIN = 20;
const VELOCITY_SPREAD = 4;
const ANGLE_SPREAD_DEG = 40;
const SCALE_MIN = 0.45;
const SCALE_MAX = 1.2;
const MAX_FRAME_MS = 50;
const BOTTOM_SPAWN_MARGIN = 16;
const SPRITE_SIZE = 10;
const ARM_LENGTH = 4;
const TWIG_START_RATIO = 0.66;
const TWIG_FORWARD = 3.1;
const TWIG_SPREAD = 1.14;
const SNOWFLAKE_LINE_WIDTH = 0.55;
const DOT_RADIUS = 0.75;
const BRANCH_COUNT = 6;

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  velocity: number;
  alpha: number;
  lifeTime: number;
  currentTime: number;
  scale: number;
  point: boolean;
}

const easeIn = (progress: number) => progress * progress;
const easeOut = (progress: number) => 1 - (1 - progress) * (1 - progress);

function createSnowflakeSprite(color: string, dpr: number): HTMLCanvasElement {
  const spriteScale = Math.max(2, dpr * 1.5);
  const sprite = document.createElement("canvas");
  sprite.width = Math.ceil(SPRITE_SIZE * spriteScale);
  sprite.height = Math.ceil(SPRITE_SIZE * spriteScale);

  const context = sprite.getContext("2d");
  if (!context) return sprite;

  const center = SPRITE_SIZE / 2;
  context.scale(spriteScale, spriteScale);
  context.strokeStyle = color;
  context.lineWidth = SNOWFLAKE_LINE_WIDTH;
  context.lineCap = "round";
  context.beginPath();

  for (let index = 0; index < BRANCH_COUNT; index++) {
    const angle = -Math.PI / 2 + (index * 2 * Math.PI) / BRANCH_COUNT;
    const forwardX = Math.cos(angle);
    const forwardY = Math.sin(angle);
    const sideX = -forwardY;
    const sideY = forwardX;

    context.moveTo(center, center);
    context.lineTo(center + forwardX * ARM_LENGTH, center + forwardY * ARM_LENGTH);

    const twigX = center + forwardX * ARM_LENGTH * TWIG_START_RATIO;
    const twigY = center + forwardY * ARM_LENGTH * TWIG_START_RATIO;
    for (const side of [-1, 1]) {
      context.moveTo(twigX, twigY);
      context.lineTo(
        center + forwardX * TWIG_FORWARD + sideX * TWIG_SPREAD * side,
        center + forwardY * TWIG_FORWARD + sideY * TWIG_SPREAD * side,
      );
    }
  }

  context.stroke();
  return sprite;
}

function createParticle(width: number, height: number): Particle {
  const angle = ((Math.random() * ANGLE_SPREAD_DEG - ANGLE_SPREAD_DEG / 2 + 90) * Math.PI) / 180;
  const spawnHeight = Math.max(1, height - BOTTOM_SPAWN_MARGIN);

  return {
    x: Math.random() * width,
    y: Math.random() * spawnHeight,
    vx: Math.cos(angle),
    vy: Math.sin(angle),
    velocity: VELOCITY_MIN + Math.random() * VELOCITY_SPREAD,
    alpha: 0,
    lifeTime: LIFE_TIME_MS + Math.random() * LIFE_TIME_JITTER_MS,
    currentTime: 0,
    scale: SCALE_MIN + Math.random() * (SCALE_MAX - SCALE_MIN),
    point: Math.random() < 0.5,
  };
}

function getTargetCount(width: number): number {
  return Math.min(
    MAX_PARTICLES,
    Math.max(MIN_TARGET_PARTICLES, Math.round(width / WIDTH_PER_PARTICLE)),
  );
}

function updateAlpha(particle: Particle) {
  if (particle.currentTime < FADE_IN_MS) {
    particle.alpha = easeIn(particle.currentTime / FADE_IN_MS);
  } else {
    particle.alpha =
      1 - easeOut((particle.currentTime - FADE_IN_MS) / (particle.lifeTime - FADE_IN_MS));
  }
}

export function ChristmasSnow() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;

    let particles: Particle[] = [];
    let frame = 0;
    let lastTime = performance.now();
    let spawnCarry = 0;
    let width = 0;
    let height = 0;
    let dpr = 0;
    let staticSeededWidth = 0;
    let spriteColor = "";
    let spriteDpr = 0;
    let sprite: HTMLCanvasElement | null = null;

    const syncAppearance = (): boolean => {
      const nextColor = getComputedStyle(canvas).color;
      const nextDpr = window.devicePixelRatio || 1;
      if (nextColor === spriteColor && nextDpr === spriteDpr && sprite) return false;
      spriteColor = nextColor;
      spriteDpr = nextDpr;
      sprite = createSnowflakeSprite(spriteColor, spriteDpr);
      return true;
    };

    const resize = (): boolean => {
      const rect = canvas.getBoundingClientRect();
      const nextWidth = rect.width;
      const nextHeight = rect.height;
      const nextDpr = window.devicePixelRatio || 1;
      const nextPixelWidth = Math.max(1, Math.floor(nextWidth * nextDpr));
      const nextPixelHeight = Math.max(1, Math.floor(nextHeight * nextDpr));

      width = nextWidth;
      height = nextHeight;

      let updated = false;
      if (canvas.width !== nextPixelWidth || canvas.height !== nextPixelHeight) {
        canvas.width = nextPixelWidth;
        canvas.height = nextPixelHeight;
        updated = true;
      }

      if (updated || nextDpr !== dpr) {
        dpr = nextDpr;
        context.setTransform(dpr, 0, 0, dpr, 0, 0);
        updated = true;
      }

      if (syncAppearance()) {
        updated = true;
      }

      return updated;
    };

    const draw = () => {
      if (!sprite || width <= 0 || height <= 0) return;
      context.clearRect(0, 0, width, height);
      context.fillStyle = spriteColor;

      for (const particle of particles) {
        context.globalAlpha = particle.alpha;
        if (particle.point) {
          context.beginPath();
          context.arc(particle.x, particle.y, DOT_RADIUS, 0, Math.PI * 2);
          context.fill();
          continue;
        }

        const drawSize = SPRITE_SIZE * particle.scale;
        context.drawImage(
          sprite,
          particle.x - drawSize / 2,
          particle.y - drawSize / 2,
          drawSize,
          drawSize,
        );
      }

      context.globalAlpha = 1;
    };

    const createStaticParticle = (offsetX: number, spanWidth: number): Particle => {
      const particle = createParticle(spanWidth, height);
      particle.x += offsetX;
      particle.currentTime = FADE_IN_MS;
      particle.alpha = 0.55;
      return particle;
    };

    const seedInitialParticles = (staticMode: boolean) => {
      if (width <= 0 || height <= 0) return;
      const targetCount = getTargetCount(width);
      const seedCount = staticMode ? Math.round(targetCount * 0.6) : targetCount;
      particles = Array.from({ length: seedCount }, () => {
        if (staticMode) {
          return createStaticParticle(0, width);
        }
        const particle = createParticle(width, height);
        particle.currentTime = Math.random() * particle.lifeTime;
        updateAlpha(particle);
        return particle;
      });
      if (staticMode) {
        staticSeededWidth = width;
      }
    };

    const extendStaticParticles = (): boolean => {
      if (width <= staticSeededWidth || height <= 0) return false;
      const targetCount = Math.round(getTargetCount(width) * 0.6);
      const needed = targetCount - particles.length;
      if (needed > 0) {
        const span = width - staticSeededWidth;
        for (let index = 0; index < needed; index++) {
          particles.push(createStaticParticle(staticSeededWidth, span));
        }
      }
      staticSeededWidth = width;
      return needed > 0;
    };

    const step = (now: number) => {
      const dt = Math.max(0, Math.min(MAX_FRAME_MS, now - lastTime));
      lastTime = now;

      for (let index = particles.length - 1; index >= 0; index--) {
        const particle = particles[index];
        if (particle.currentTime >= particle.lifeTime) {
          particles.splice(index, 1);
          continue;
        }

        updateAlpha(particle);
        particle.x += (particle.vx * particle.velocity * dt) / 500;
        particle.y += (particle.vy * particle.velocity * dt) / 500;
        particle.currentTime += dt;
      }

      if (width > 0 && height > 0) {
        const targetCount = getTargetCount(width);
        spawnCarry += (targetCount / LIFE_TIME_MS) * dt;
        while (spawnCarry >= 1 && particles.length < targetCount) {
          spawnCarry -= 1;
          particles.push(createParticle(width, height));
        }
        if (particles.length >= targetCount) {
          spawnCarry = Math.min(spawnCarry, 1);
        }
      }

      draw();
      frame = requestAnimationFrame(step);
    };

    const startLoop = () => {
      if (frame !== 0 || reduceMotion || document.hidden) return;
      lastTime = performance.now();
      frame = requestAnimationFrame(step);
    };

    const stopLoop = () => {
      if (frame === 0) return;
      cancelAnimationFrame(frame);
      frame = 0;
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        stopLoop();
      } else {
        startLoop();
      }
    };

    resize();
    seedInitialParticles(reduceMotion);
    draw();

    const resizeObserver = new ResizeObserver(() => {
      let needsDraw = resize();
      if (particles.length === 0 && width > 0 && height > 0) {
        seedInitialParticles(reduceMotion);
        needsDraw = true;
      } else if (reduceMotion && extendStaticParticles()) {
        needsDraw = true;
      }
      if (needsDraw) {
        draw();
      }
    });
    resizeObserver.observe(canvas);

    const themeObserver = new MutationObserver(() => {
      if (syncAppearance() && reduceMotion) {
        draw();
      }
    });
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-mantine-color-scheme"],
    });

    document.addEventListener("visibilitychange", handleVisibilityChange);
    startLoop();

    return () => {
      stopLoop();
      resizeObserver.disconnect();
      themeObserver.disconnect();
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [reduceMotion]);

  return <canvas ref={canvasRef} className={classes.canvas} aria-hidden="true" />;
}
