import { createCanvas, loadImage } from "@napi-rs/canvas";

export interface WelcomeCoords {
  avatarX: number;
  avatarY: number;
  avatarSize: number;
  nameX: number;
  nameY: number;
  nameSize?: number;
  nameColor?: string;
}

const CANVAS_W = 800;
const CANVAS_H = 300;

export async function generateWelcomeImage(
  backgroundUrl: string,
  avatarUrl: string,
  username: string,
  coords: WelcomeCoords,
): Promise<Buffer> {
  const canvas = createCanvas(CANVAS_W, CANVAS_H);
  const ctx = canvas.getContext("2d");

  // ── Background ──
  try {
    const bg = await loadImage(backgroundUrl);
    ctx.drawImage(bg, 0, 0, CANVAS_W, CANVAS_H);
  } catch {
    const grad = ctx.createLinearGradient(0, 0, CANVAS_W, CANVAS_H);
    grad.addColorStop(0, "#2b2d31");
    grad.addColorStop(0.5, "#23272a");
    grad.addColorStop(1, "#1e1f22");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  }

  // ── Dark overlay ──
  ctx.fillStyle = "rgba(0,0,0,0.4)";
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  // ── Avatar (circular) ──
  const { avatarX, avatarY, avatarSize } = coords;
  const r = avatarSize / 2;
  try {
    const avatar = await loadImage(avatarUrl);
    ctx.save();
    ctx.beginPath();
    ctx.arc(avatarX, avatarY, r, 0, Math.PI * 2);
    ctx.clip();
    ctx.drawImage(avatar, avatarX - r, avatarY - r, avatarSize, avatarSize);
    ctx.restore();

    // Border ring
    ctx.beginPath();
    ctx.arc(avatarX, avatarY, r + 3, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(255,255,255,0.9)";
    ctx.lineWidth = 4;
    ctx.stroke();

    // Outer glow
    ctx.beginPath();
    ctx.arc(avatarX, avatarY, r + 7, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(255,255,255,0.2)";
    ctx.lineWidth = 2;
    ctx.stroke();
  } catch {
    ctx.beginPath();
    ctx.arc(avatarX, avatarY, r, 0, Math.PI * 2);
    ctx.fillStyle = "#4e5058";
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.6)";
    ctx.lineWidth = 3;
    ctx.stroke();
  }

  // ── Username text ──
  const fontSize = coords.nameSize ?? 36;
  const nameColor = coords.nameColor ?? "#ffffff";
  ctx.font = `bold ${fontSize}px "Arial", "Helvetica", sans-serif`;
  ctx.fillStyle = nameColor;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  // Drop shadow for readability
  ctx.shadowColor = "rgba(0,0,0,0.85)";
  ctx.shadowBlur = 12;
  ctx.shadowOffsetX = 1;
  ctx.shadowOffsetY = 1;
  ctx.fillText(username, coords.nameX, coords.nameY, CANVAS_W - 40);
  ctx.shadowBlur = 0;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 0;

  return canvas.toBuffer("image/png");
}
