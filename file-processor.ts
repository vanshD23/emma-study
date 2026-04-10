/**
 * Standalone Bun HTTP service for file text extraction.
 * Runs on port 3017 alongside the main dev server.
 * Handles PDFs (via pdftotext, fallback to AI vision), images (AI vision), DOCX (libreoffice).
 */

import { execSync, spawnSync } from "node:child_process";
import { writeFileSync, readFileSync, unlinkSync, existsSync, readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const AI_BASE = process.env.AI_GATEWAY_BASE_URL || "";
const AI_KEY = process.env.AI_GATEWAY_API_KEY || "";

function extractPdfText(buf: Buffer): string {
  const ts = Date.now() + Math.random().toString(36).slice(2);
  const pdfPath = join(tmpdir(), `ss_${ts}.pdf`);
  const txtPath = join(tmpdir(), `ss_${ts}.txt`);
  try {
    writeFileSync(pdfPath, buf);
    execSync(`pdftotext -layout "${pdfPath}" "${txtPath}"`, { timeout: 30000 });
    if (existsSync(txtPath)) {
      return readFileSync(txtPath, "utf-8").trim();
    }
    return "";
  } catch (e) {
    console.error("pdftotext error:", e);
    return "";
  } finally {
    try { unlinkSync(pdfPath); } catch {}
    try { unlinkSync(txtPath); } catch {}
  }
}

/**
 * Convert PDF pages to images and extract text via AI vision.
 * Used as fallback for scanned/image-based PDFs.
 */
async function extractPdfViaVision(buf: Buffer): Promise<string> {
  if (!AI_BASE || !AI_KEY) return "";
  const ts = Date.now() + Math.random().toString(36).slice(2);
  const pdfPath = join(tmpdir(), `ss_${ts}.pdf`);
  const outDir = join(tmpdir(), `ss_${ts}_pages`);
  try {
    writeFileSync(pdfPath, buf);
    execSync(`mkdir -p "${outDir}"`, { timeout: 5000 });

    // Convert up to first 8 pages to images using pdftoppm
    execSync(
      `pdftoppm -png -r 150 -l 8 "${pdfPath}" "${outDir}/page"`,
      { timeout: 60000 }
    );

    const pageFiles = readdirSync(outDir)
      .filter(f => f.endsWith(".png"))
      .sort()
      .slice(0, 8); // max 8 pages

    if (pageFiles.length === 0) return "";

    console.log(`PDF vision: processing ${pageFiles.length} pages`);

    const pageTexts: string[] = [];
    for (const pageFile of pageFiles) {
      const imgBuf = readFileSync(join(outDir, pageFile));
      const base64 = imgBuf.toString("base64");
      try {
        const res = await fetch(`${AI_BASE}/chat/completions`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${AI_KEY}`,
          },
          body: JSON.stringify({
            model: "anthropic/claude-haiku-4.5",
            messages: [{
              role: "user",
              content: [
                { type: "image_url", image_url: { url: `data:image/png;base64,${base64}` } },
                { type: "text", text: "Transcribe ALL text visible in this page. Preserve headings, bullet points, equations, code, and structure exactly. Return only the text, nothing else." },
              ],
            }],
            max_tokens: 2000,
          }),
        });
        const data = await res.json() as any;
        const text = data?.choices?.[0]?.message?.content || "";
        if (text) pageTexts.push(text);
      } catch (e) {
        console.error(`Vision error on ${pageFile}:`, e);
      }
    }
    return pageTexts.join("\n\n---\n\n");
  } catch (e) {
    console.error("PDF vision error:", e);
    return "";
  } finally {
    try { unlinkSync(pdfPath); } catch {}
    try { execSync(`rm -rf "${outDir}"`, { timeout: 5000 }); } catch {}
  }
}

async function extractImageText(buf: Buffer, mimeType: string): Promise<string> {
  if (!AI_BASE || !AI_KEY) return "";
  try {
    const base64 = buf.toString("base64");
    const res = await fetch(`${AI_BASE}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${AI_KEY}`,
      },
      body: JSON.stringify({
        model: "anthropic/claude-haiku-4.5",
        messages: [{
          role: "user",
          content: [
            { type: "image_url", image_url: { url: `data:${mimeType};base64,${base64}` } },
            { type: "text", text: "Transcribe ALL text visible in this image. Preserve structure, headings, bullet points, equations, and code. Return only the extracted text, nothing else." },
          ],
        }],
        max_tokens: 3000,
      }),
    });
    const data = await res.json() as any;
    return data?.choices?.[0]?.message?.content || "";
  } catch (e) {
    console.error("image extraction error:", e);
    return "";
  }
}

function extractDocxText(buf: Buffer): string {
  const ts = Date.now() + Math.random().toString(36).slice(2);
  const docxPath = join(tmpdir(), `ss_${ts}.docx`);
  try {
    writeFileSync(docxPath, buf);
    execSync(`libreoffice --headless --convert-to txt:Text "${docxPath}" --outdir "${tmpdir()}" 2>/dev/null`, { timeout: 30000 });
    const txtPath = docxPath.replace(".docx", ".txt");
    if (existsSync(txtPath)) {
      const text = readFileSync(txtPath, "utf-8").trim();
      try { unlinkSync(txtPath); } catch {}
      return text;
    }
    return "";
  } catch (e) {
    console.error("docx extraction error:", e);
    return "";
  } finally {
    try { unlinkSync(docxPath); } catch {}
  }
}

const server = Bun.serve({
  port: 3017,
  async fetch(req) {
    if (req.method !== "POST" || new URL(req.url).pathname !== "/extract") {
      return new Response("Not found", { status: 404 });
    }

    try {
      const formData = await req.formData();
      const file = formData.get("file") as File;

      if (!file) {
        return Response.json({ error: "No file" }, { status: 400 });
      }

      const fileName = file.name.toLowerCase();
      const arrayBuffer = await file.arrayBuffer();
      const buf = Buffer.from(arrayBuffer);
      let extractedText = "";

      if (fileName.endsWith(".txt") || fileName.endsWith(".md")) {
        extractedText = buf.toString("utf-8");

      } else if (fileName.endsWith(".pdf")) {
        // Try pdftotext first (fast, works for text-based PDFs)
        extractedText = extractPdfText(buf);
        console.log(`PDF pdftotext: ${extractedText.length} chars from ${file.name}`);

        // If pdftotext yielded nothing (scanned/image-based PDF), fall back to AI vision
        if (extractedText.length < 30) {
          console.log(`Falling back to AI vision for ${file.name}`);
          extractedText = await extractPdfViaVision(buf);
          console.log(`PDF vision: ${extractedText.length} chars from ${file.name}`);
        }

      } else if (
        fileName.endsWith(".png") || fileName.endsWith(".jpg") ||
        fileName.endsWith(".jpeg") || fileName.endsWith(".webp")
      ) {
        const mimeType = file.type || "image/jpeg";
        extractedText = await extractImageText(buf, mimeType);
        console.log(`Image extracted ${extractedText.length} chars from ${file.name}`);

      } else if (fileName.endsWith(".docx")) {
        extractedText = extractDocxText(buf);
        console.log(`DOCX extracted ${extractedText.length} chars from ${file.name}`);

      } else {
        extractedText = buf.toString("utf-8");
      }

      return Response.json({ text: extractedText, success: true });
    } catch (e: any) {
      console.error("Extract error:", e);
      return Response.json({ error: e.message, success: false }, { status: 500 });
    }
  },
});

console.log(`File processor running on port ${server.port}`);
