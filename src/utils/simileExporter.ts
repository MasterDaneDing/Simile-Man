import { jsPDF } from 'jspdf';
import {
  CustomCharacterData,
  LocationAsset,
  RandomPairData,
  SimilePage4State,
  SimilePage6State,
  VerdictChoice,
} from '../types';
import {
  BALLOONS_SRC,
  PAGE1_TEXT,
  parseFormattedSegments,
  resolveWheelWord,
  SIMILE_MAN_HAPPY_SRC,
  SIMILE_MAN_SRC,
  SIMILE_MAN_TOMATO_SRC,
  TOMATOES_SRC,
} from './storyData';

const STAGE_WIDTH = 1280;
const STAGE_HEIGHT = 720;
const FONT_FAMILY = "'KG Perfect Penmanship', 'Fredoka', sans-serif";

function loadImageSafe(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    if (src.startsWith('http://') || src.startsWith('https://')) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  w: number,
  h: number
) {
  const ir = img.width / img.height;
  const cr = w / h;
  let dw = w,
    dh = h,
    dx = 0,
    dy = 0;
  if (ir > cr) {
    dw = h * ir;
    dx = (w - dw) / 2;
  } else {
    dh = w / ir;
    dy = (h - dh) / 2;
  }
  ctx.drawImage(img, dx, dy, dw, dh);
}

function drawContainedImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  cx: number,
  cy: number,
  boxW: number,
  boxH: number
) {
  const ratio = Math.min(boxW / img.width, boxH / img.height);
  const w = img.width * ratio;
  const h = img.height * ratio;
  ctx.drawImage(img, cx - w / 2, cy - h / 2, w, h);
}

async function drawCustomCharacter(
  ctx: CanvasRenderingContext2D,
  char: CustomCharacterData,
  cx: number,
  cy: number,
  boxSize: number
) {
  const [bodyImg, headImg] = await Promise.all([
    char.bodyDataUrl ? loadImageSafe(char.bodyDataUrl) : Promise.resolve(null),
    char.headDataUrl ? loadImageSafe(char.headDataUrl) : Promise.resolve(null),
  ]);

  if (bodyImg) {
    drawContainedImage(ctx, bodyImg, cx, cy, boxSize, boxSize);
  }
  if (headImg) {
    const hx = cx - boxSize / 2 + char.headX * boxSize;
    const hy = cy - boxSize / 2 + char.headY * boxSize;
    const targetW = boxSize * 0.38 * char.headScale;
    const targetH = (headImg.height / headImg.width) * targetW;
    ctx.save();
    ctx.translate(hx, hy);
    ctx.rotate((char.headTilt * Math.PI) / 180);
    ctx.drawImage(headImg, -targetW / 2, -targetH / 2, targetW, targetH);
    ctx.restore();
  }
}

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawCaptionBox(
  ctx: CanvasRenderingContext2D,
  formattedText: string,
  pageNumber?: number
) {
  const boxX = 48;
  const boxW = STAGE_WIDTH - 96;
  const boxH = 148;
  const boxY = STAGE_HEIGHT - boxH - 28;

  ctx.save();
  roundRectPath(ctx, boxX, boxY, boxW, boxH, 24);
  ctx.fillStyle = 'rgba(255, 250, 240, 0.94)';
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#3a2e28';
  ctx.stroke();

  if (pageNumber !== undefined) {
    ctx.fillStyle = '#ffd93d';
    ctx.beginPath();
    ctx.arc(boxX + 34, boxY + 30, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#3a2e28';
    ctx.stroke();
    ctx.fillStyle = '#3a2e28';
    ctx.font = `bold 20px ${FONT_FAMILY}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(pageNumber), boxX + 34, boxY + 31);
  }

  // Word-wrap with *red* segments
  const fontSize = 31;
  const lineHeight = 42;
  ctx.font = `bold ${fontSize}px ${FONT_FAMILY}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';

  const maxTextW = boxW - (pageNumber !== undefined ? 110 : 64);
  const startX = boxX + (pageNumber !== undefined ? 74 : 32);

  interface WordToken {
    text: string;
    isRed: boolean;
  }

  const lines = formattedText.split('\n');
  const wrappedLines: WordToken[][] = [];

  for (const rawLine of lines) {
    const segs = parseFormattedSegments(rawLine);
    const tokens: WordToken[] = [];
    for (const seg of segs) {
      const parts = seg.text.split(/(\s+)/);
      for (const p of parts) {
        if (p.length > 0) tokens.push({ text: p, isRed: seg.isRed });
      }
    }

    let currentLine: WordToken[] = [];
    let currentWidth = 0;
    for (const tok of tokens) {
      const w = ctx.measureText(tok.text).width;
      if (currentLine.length > 0 && currentWidth + w > maxTextW && tok.text.trim() !== '') {
        wrappedLines.push(currentLine);
        currentLine = tok.text.trim() === '' ? [] : [tok];
        currentWidth = tok.text.trim() === '' ? 0 : w;
      } else {
        currentLine.push(tok);
        currentWidth += w;
      }
    }
    if (currentLine.length > 0) wrappedLines.push(currentLine);
  }

  const totalTextH = wrappedLines.length * lineHeight;
  let y = boxY + (boxH - totalTextH) / 2 + lineHeight / 2;

  for (const line of wrappedLines) {
    let x = startX;
    for (const tok of line) {
      ctx.fillStyle = tok.isRed ? '#dc2626' : '#3a2e28';
      ctx.fillText(tok.text, x, y);
      x += ctx.measureText(tok.text).width;
    }
    y += lineHeight;
  }

  ctx.restore();
}

async function createStageCanvas(bgSrc?: string): Promise<{
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
}> {
  const canvas = document.createElement('canvas');
  canvas.width = STAGE_WIDTH;
  canvas.height = STAGE_HEIGHT;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#fff5e1';
  ctx.fillRect(0, 0, STAGE_WIDTH, STAGE_HEIGHT);

  if (bgSrc) {
    const bgImg = await loadImageSafe(bgSrc);
    if (bgImg) {
      drawCoverImage(ctx, bgImg, STAGE_WIDTH, STAGE_HEIGHT);
    }
  }
  return { canvas, ctx };
}

export interface SimilePdfExportParams {
  studentName: string;
  studentClass: string;
  page1Bg: LocationAsset;
  pairBg: LocationAsset;
  page45Bg: LocationAsset;
  page67Bg: LocationAsset;
  page8Bg: LocationAsset;
  page9Bg: LocationAsset;
  randomPair: RandomPairData;
  page4: SimilePage4State;
  page6: SimilePage6State;
  verdict: VerdictChoice;
  onProgress?: (pct: number) => void;
}

export interface StoryPdfResult {
  blob: Blob;
  fileName: string;
  pdfBase64: string;
}

export function sanitizeStoryPdfFileName(
  studentName: string,
  studentClass: string
): string {
  const clean = (s: string, fb: string) =>
    (s || fb)
      .trim()
      .replace(/[^a-zA-Z0-9_-]+/g, '_')
      .replace(/^_+|_+$/g, '') || fb;
  return `Simile_Man_${clean(studentClass, 'Class')}_${clean(studentName, 'Student')}.pdf`;
}

export async function buildSimileStoryPdf(
  params: SimilePdfExportParams
): Promise<StoryPdfResult> {
  try {
    await document.fonts.ready;
  } catch {
    // ignore
  }

  const pagePngs: string[] = [];
  const update = (idx: number) => params.onProgress?.(Math.round((idx / 10) * 100));

  // 0. Cover Page
  {
    const { canvas, ctx } = await createStageCanvas();
    const grad = ctx.createLinearGradient(0, 0, 0, STAGE_HEIGHT);
    grad.addColorStop(0, '#fff5e1');
    grad.addColorStop(1, '#fde68a');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, STAGE_WIDTH, STAGE_HEIGHT);

    ctx.fillStyle = '#7c3aed';
    ctx.font = `bold 84px ${FONT_FAMILY}`;
    ctx.textAlign = 'center';
    ctx.fillText('Simile Man!', STAGE_WIDTH / 2, 120);

    const smImg = await loadImageSafe(SIMILE_MAN_SRC);
    if (smImg) {
      drawContainedImage(ctx, smImg, STAGE_WIDTH / 2, 340, 360, 320);
    }

    ctx.fillStyle = '#3a2e28';
    ctx.font = `bold 40px ${FONT_FAMILY}`;
    ctx.fillText(`By: ${params.studentName}`, STAGE_WIDTH / 2, 560);
    ctx.fillText(`Class: ${params.studentClass}`, STAGE_WIDTH / 2, 620);

    pagePngs.push(canvas.toDataURL('image/jpeg', 0.9));
    update(1);
  }

  const simileManImg = await loadImageSafe(SIMILE_MAN_SRC);

  // 1. Page 1
  {
    const { canvas, ctx } = await createStageCanvas(params.page1Bg.src);
    if (simileManImg) {
      drawContainedImage(ctx, simileManImg, STAGE_WIDTH / 2, 290, 380, 360);
    }
    drawCaptionBox(ctx, PAGE1_TEXT, 1);
    pagePngs.push(canvas.toDataURL('image/jpeg', 0.88));
    update(2);
  }

  // 2. Page 2 (Random Pair Before - large, on the ground)
  {
    const { canvas, ctx } = await createStageCanvas(params.pairBg.src);
    const beforeImg = await loadImageSafe(params.randomPair.beforeCharSrc);
    if (beforeImg) {
      drawContainedImage(ctx, beforeImg, STAGE_WIDTH / 2, 340, 470, 430);
    }
    drawCaptionBox(ctx, params.randomPair.page2Text, 2);
    pagePngs.push(canvas.toDataURL('image/jpeg', 0.88));
    update(3);
  }

  // 3. Page 3 (Simile Man flying + Random Pair After on the ground)
  {
    const { canvas, ctx } = await createStageCanvas(params.pairBg.src);
    const afterImg = await loadImageSafe(params.randomPair.afterCharSrc);
    if (simileManImg) {
      drawContainedImage(ctx, simileManImg, STAGE_WIDTH * 0.28, 210, 310, 310);
    }
    if (afterImg) {
      drawContainedImage(ctx, afterImg, STAGE_WIDTH * 0.68, 345, 440, 420);
    }
    drawCaptionBox(ctx, params.randomPair.page3Text, 3);
    pagePngs.push(canvas.toDataURL('image/jpeg', 0.88));
    update(4);
  }

  // 4. Page 4 (Student Simile 1 - large, on the ground)
  {
    const { canvas, ctx } = await createStageCanvas(params.page45Bg.src);
    await drawCustomCharacter(ctx, params.page4.character, STAGE_WIDTH / 2, 340, 410);
    const adj = resolveWheelWord(
      params.page4.adjectiveChoice,
      params.page4.customAdjective
    );
    const noun = resolveWheelWord(params.page4.nounChoice, params.page4.customNoun);
    const name = params.page4.name.trim() || '___';
    const text = `Oh look, it is ${name}. ${params.page4.pronoun} is as *${adj}* as a *${noun}*.`;
    drawCaptionBox(ctx, text, 4);
    pagePngs.push(canvas.toDataURL('image/jpeg', 0.88));
    update(5);
  }

  // 5. Page 5 (Simile Man flying + Page 4 Character on the ground)
  {
    const { canvas, ctx } = await createStageCanvas(params.page45Bg.src);
    if (simileManImg) {
      drawContainedImage(ctx, simileManImg, STAGE_WIDTH * 0.28, 210, 310, 310);
    }
    const char5 = params.page4.transformedCharacter || params.page4.character;
    await drawCustomCharacter(ctx, char5, STAGE_WIDTH * 0.68, 345, 400);
    drawCaptionBox(ctx, 'Simile Man is here to help!', 5);
    pagePngs.push(canvas.toDataURL('image/jpeg', 0.88));
    update(6);
  }

  // 6. Page 6 (Student Simile 2 - large, on the ground)
  {
    const { canvas, ctx } = await createStageCanvas(params.page67Bg.src);
    await drawCustomCharacter(ctx, params.page6.character, STAGE_WIDTH / 2, 340, 410);
    const verb = resolveWheelWord(params.page6.verbChoice, params.page6.customVerb);
    const noun = resolveWheelWord(params.page6.nounChoice, params.page6.customNoun);
    const name = params.page6.name.trim() || '___';
    const text = `Oh! I can see ${name}. ${params.page6.pronoun} *${verb}* like a *${noun}*.`;
    drawCaptionBox(ctx, text, 6);
    pagePngs.push(canvas.toDataURL('image/jpeg', 0.88));
    update(7);
  }

  // 7. Page 7 (Simile Man flying + Page 6 Character on the ground)
  {
    const { canvas, ctx } = await createStageCanvas(params.page67Bg.src);
    if (simileManImg) {
      drawContainedImage(ctx, simileManImg, STAGE_WIDTH * 0.28, 210, 310, 310);
    }
    const char7 = params.page6.transformedCharacter || params.page6.character;
    await drawCustomCharacter(ctx, char7, STAGE_WIDTH * 0.68, 345, 400);
    drawCaptionBox(ctx, 'Simile Man is here to help!', 7);
    pagePngs.push(canvas.toDataURL('image/jpeg', 0.88));
    update(8);
  }

  // 8. Page 8 (Simile Man flying + all 3 modified characters along the ground)
  {
    const { canvas, ctx } = await createStageCanvas(params.page8Bg.src);
    const after3Img = await loadImageSafe(params.randomPair.afterCharSrc);
    const char5 = params.page4.transformedCharacter || params.page4.character;
    const char7 = params.page6.transformedCharacter || params.page6.character;

    if (simileManImg) {
      drawContainedImage(ctx, simileManImg, STAGE_WIDTH * 0.14, 185, 250, 250);
    }
    if (after3Img) {
      drawContainedImage(ctx, after3Img, STAGE_WIDTH * 0.34, 355, 320, 340);
    }
    await drawCustomCharacter(ctx, char5, STAGE_WIDTH * 0.59, 360, 310);
    await drawCustomCharacter(ctx, char7, STAGE_WIDTH * 0.83, 360, 310);

    drawCaptionBox(ctx, 'Do you think Simile Man is a good superhero?', 8);
    pagePngs.push(canvas.toDataURL('image/jpeg', 0.88));
    update(9);
  }

  // 9. Page 9 (Balloons or Tomatoes)
  {
    const { canvas, ctx } = await createStageCanvas(params.page9Bg.src);
    if (params.verdict === 'terrible') {
      const [smTomato, tomatoes] = await Promise.all([
        loadImageSafe(SIMILE_MAN_TOMATO_SRC),
        loadImageSafe(TOMATOES_SRC),
      ]);
      if (smTomato) {
        drawContainedImage(ctx, smTomato, STAGE_WIDTH / 2, 290, 370, 350);
      }
      if (tomatoes) {
        drawContainedImage(ctx, tomatoes, STAGE_WIDTH * 0.23, 250, 260, 260);
        drawContainedImage(ctx, tomatoes, STAGE_WIDTH * 0.77, 250, 260, 260);
      }
      drawCaptionBox(ctx, "No, he's *terrible!* Splash!", 9);
    } else {
      const [smHappy, balloons] = await Promise.all([
        loadImageSafe(SIMILE_MAN_HAPPY_SRC),
        loadImageSafe(BALLOONS_SRC),
      ]);
      if (balloons) {
        drawContainedImage(ctx, balloons, STAGE_WIDTH * 0.24, 245, 290, 320);
        drawContainedImage(ctx, balloons, STAGE_WIDTH * 0.76, 245, 290, 320);
      }
      if (smHappy) {
        drawContainedImage(ctx, smHappy, STAGE_WIDTH / 2, 295, 370, 350);
      }
      drawCaptionBox(ctx, "Yes, he's *good!* Hooray for Simile Man!", 9);
    }
    pagePngs.push(canvas.toDataURL('image/jpeg', 0.88));
    update(10);
  }

  // Assemble PDF (Cover + Pages 1-9)
  const pdf = new jsPDF({
    orientation: 'landscape',
    unit: 'px',
    format: [STAGE_WIDTH, STAGE_HEIGHT],
    hotfixes: ['px_scaling'],
    compress: true,
  });

  pagePngs.forEach((jpeg, idx) => {
    if (idx > 0) pdf.addPage([STAGE_WIDTH, STAGE_HEIGHT], 'landscape');
    pdf.addImage(jpeg, 'JPEG', 0, 0, STAGE_WIDTH, STAGE_HEIGHT, undefined, 'FAST');
  });

  const fileName = sanitizeStoryPdfFileName(
    params.studentName,
    params.studentClass
  );
  const blob = pdf.output('blob');
  const dataUri = pdf.output('datauristring');
  const comma = dataUri.indexOf(',');
  const pdfBase64 = comma >= 0 ? dataUri.slice(comma + 1) : dataUri;

  return { blob, fileName, pdfBase64 };
}

export async function downloadStoryPdf(result: StoryPdfResult): Promise<void> {
  const objectUrl = URL.createObjectURL(result.blob);
  try {
    const a = document.createElement('a');
    a.href = objectUrl;
    a.download = result.fileName;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.type = 'application/pdf';
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  } finally {
    window.setTimeout(() => URL.revokeObjectURL(objectUrl), 60_000);
  }
}

export async function uploadStoryPdfToDrive(
  scriptUrl: string,
  studentName: string,
  studentClass: string,
  pdf: StoryPdfResult,
  password?: string
): Promise<void> {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 120_000);

  try {
    const resp = await fetch(scriptUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({
        type: 'story',
        studentName,
        studentClass,
        pdfBase64: pdf.pdfBase64,
        pdfFileName: pdf.fileName,
        mimeType: 'application/pdf',
        ...(password ? { password } : {}),
      }),
      signal: controller.signal,
      redirect: 'follow',
    });

    const text = await resp.text();
    let parsed: { ok?: boolean; status?: string; error?: string; message?: string } | null = null;
    try {
      parsed = JSON.parse(text);
    } catch {
      // Apps Script may return plain text or HTML on error
    }

    if (!resp.ok || parsed?.ok === false || parsed?.status === 'error') {
      throw new Error(parsed?.error || parsed?.message || `Upload failed (${resp.status})`);
    }
  } finally {
    window.clearTimeout(timeoutId);
  }
}
