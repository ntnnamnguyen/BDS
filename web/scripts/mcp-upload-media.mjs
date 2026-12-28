import { readFile } from "node:fs/promises";
import path from "node:path";
import { parseArgs } from "node:util";
import sharp from "sharp";

const FLOOR_PLAN_PNG_KEEP_LIMIT_BYTES = 2.5 * 1024 * 1024;
const FLOOR_PLAN_MAX_EDGE = 3600;
const FLOOR_PLAN_WEBP_QUALITY = 94;
const DEFAULT_MAX_EDGE = 2400;
const DEFAULT_WEBP_QUALITY = 88;

const PREVIEW_MAX_EDGE = 768;
const PREVIEW_WEBP_QUALITY = 78;
const PREVIEW_FALLBACK_WEBP_QUALITY = 68;
const PREVIEW_MAX_BYTES = 512 * 1024;
const MAX_UPLOAD_FILE_BYTES = 15 * 1024 * 1024;

const HIGH_DETAIL_TARGETS = new Set([
  "floor-plans",
  "floor_plan",
  "chart_map",
  "chart-map",
]);

const MIME_BY_EXT = new Map([
  [".jpg", "image/jpeg"],
  [".jpeg", "image/jpeg"],
  [".png", "image/png"],
  [".webp", "image/webp"],
  [".avif", "image/avif"],
  [".gif", "image/gif"],
  [".pdf", "application/pdf"],
]);

const PREVIEW_MIME_ALLOWLIST = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
]);

function isHighDetailTarget(folderOrKind) {
  if (!folderOrKind) return false;
  const normalized = String(folderOrKind)
    .trim()
    .toLowerCase()
    .replace(/^ho-so-chung-cu\//, "")
    .replace(/^\/+|\/+$/g, "");
  return Boolean(normalized && HIGH_DETAIL_TARGETS.has(normalized));
}

function replaceExtWithWebp(fileName) {
  const withoutExt = fileName.replace(/\.[^/.]+$/, "").trim();
  return `${withoutExt || "image"}.webp`;
}

function printHelp() {
  process.stderr.write(`Usage:
  Single file:
    node scripts/mcp-upload-media.mjs --file <path> [options]

  Batch manifest:
    node scripts/mcp-upload-media.mjs --manifest <manifest.json> [options]

Environment variables:
  MCP_INTERNAL_TOKEN   Required. Bearer token for Internal MCP (never printed).
  MCP_BASE_URL         Optional. Defaults to http://localhost:3001.

Options:
  --file <path>            Local image or PDF path (SVG/HEIC rejected)
  --preview <path>         Optional explicit preview raster image (<= 512KB)
  --manifest <path>        Batch JSON manifest with { defaults?, items[] }
  --asset-kind <kind>      RENDER | ACTUAL_PHOTO | FLOOR_PLAN | FACILITY | CHART_MAP | LEGAL_DOC | SALES_DOC | EDITORIAL
  --project-id <id>        Adds { entityType: "PROJECT", entityId } scope
  --article-id <id>        Adds { entityType: "ARTICLE", entityId } scope
  --area <areaKey>         Adds { entityType: "AREA", entityId } scope
  --scopes <json>          JSON array of { entityType, entityId }
  --folder <name>          Optional legacy folder hint
  --title <text>           Media title
  --alt <text>             SEO alt text
  --caption <text>         Display caption
  --captured-at <text>     Photo/document date string
  --source-credit <text>   Source attribution
  --preserve-original      Skip main image WebP compression (preview still generated)
  --no-preview             Skip automatic 768px preview WebP generation
  --client-name <name>     X-MCP-Client-Name header (default: antigravity-media-cli)
  --concurrency <1|2>      Manifest upload concurrency (default: 1, max: 2)
  --max-retries <n>        Max retries on HTTP 429 (default: 3)
  --help                   Show this help text
`);
}

function resolveFileMime(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  if (ext === ".svg" || ext === ".svgz") {
    throw new Error(
      `Định dạng SVG bị chặn vì lý do bảo mật (${path.basename(filePath)}).`,
    );
  }
  if (ext === ".heic" || ext === ".heif") {
    throw new Error(
      `Định dạng HEIC/HEIF chưa được hỗ trợ (${path.basename(filePath)}). Vui lòng chuyển sang JPEG, PNG hoặc WebP trước khi tải lên.`,
    );
  }
  const mime = MIME_BY_EXT.get(ext);
  if (!mime) {
    throw new Error(
      `Phần mở rộng không được hỗ trợ (${ext || "không có"}). Chỉ chấp nhận JPEG, PNG, WEBP, AVIF, GIF hoặc PDF.`,
    );
  }
  return { ext, mime };
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function parseRetryAfterMs(headerValue) {
  const raw = headerValue?.trim();
  if (!raw) return 60_000;
  const seconds = Number(raw);
  if (Number.isFinite(seconds) && seconds > 0) {
    return Math.ceil(seconds * 1000);
  }
  const dateMs = Date.parse(raw);
  if (!Number.isNaN(dateMs)) {
    return Math.max(1000, dateMs - Date.now());
  }
  return 60_000;
}

function buildScopes(item) {
  const scopes = [];
  if (item.scopes !== undefined && item.scopes !== null && item.scopes !== "") {
    const decoded =
      typeof item.scopes === "string" ? JSON.parse(item.scopes) : item.scopes;
    if (!Array.isArray(decoded)) {
      throw new Error("Trường scopes phải là mảng JSON hợp lệ.");
    }
    for (const scope of decoded) {
      if (scope && typeof scope === "object") {
        scopes.push(scope);
      }
    }
  }
  if (item.projectId) {
    scopes.push({ entityType: "PROJECT", entityId: String(item.projectId).trim() });
  }
  if (item.articleId) {
    scopes.push({ entityType: "ARTICLE", entityId: String(item.articleId).trim() });
  }
  if (item.area) {
    scopes.push({ entityType: "AREA", entityId: String(item.area).trim() });
  }
  return scopes;
}

async function generatePreviewWebp(sourceBuffer) {
  const primary = await sharp(sourceBuffer)
    .rotate()
    .resize({
      width: PREVIEW_MAX_EDGE,
      height: PREVIEW_MAX_EDGE,
      fit: "inside",
      withoutEnlargement: true,
    })
    .webp({ quality: PREVIEW_WEBP_QUALITY })
    .toBuffer();

  if (primary.length <= PREVIEW_MAX_BYTES) {
    return primary;
  }

  const fallback = await sharp(sourceBuffer)
    .rotate()
    .resize({
      width: PREVIEW_MAX_EDGE,
      height: PREVIEW_MAX_EDGE,
      fit: "inside",
      withoutEnlargement: true,
    })
    .webp({ quality: PREVIEW_FALLBACK_WEBP_QUALITY })
    .toBuffer();

  return fallback.length <= PREVIEW_MAX_BYTES ? fallback : null;
}

async function prepareUploadPayload(item) {
  const absoluteFile = path.resolve(item.file);
  const { ext, mime } = resolveFileMime(absoluteFile);
  const originalBuffer = await readFile(absoluteFile);
  const baseName = path.basename(absoluteFile);

  if (originalBuffer.length === 0) {
    throw new Error(`Tệp rỗng: ${baseName}`);
  }

  let uploadBuffer = originalBuffer;
  let uploadName = baseName;
  let uploadMime = mime;
  let compressionSkipped = true;

  let previewBuffer = null;
  let previewName = null;
  let previewMime = null;

  const isNonCompressible = mime === "application/pdf" || mime === "image/gif";

  if (!isNonCompressible) {
    const highDetail =
      isHighDetailTarget(item.assetKind) || isHighDetailTarget(item.folder);
    const keepSmallHighDetailPng =
      highDetail &&
      ext === ".png" &&
      originalBuffer.length <= FLOOR_PLAN_PNG_KEEP_LIMIT_BYTES;

    if (!item.preserveOriginal && !keepSmallHighDetailPng) {
      const maxEdge = highDetail ? FLOOR_PLAN_MAX_EDGE : DEFAULT_MAX_EDGE;
      const quality = highDetail
        ? FLOOR_PLAN_WEBP_QUALITY
        : DEFAULT_WEBP_QUALITY;
      const compressed = await sharp(originalBuffer)
        .rotate()
        .resize({
          width: maxEdge,
          height: maxEdge,
          fit: "inside",
          withoutEnlargement: true,
        })
        .webp({ quality })
        .toBuffer();

      if (compressed.length < originalBuffer.length) {
        uploadBuffer = compressed;
        uploadName = replaceExtWithWebp(baseName);
        uploadMime = "image/webp";
        compressionSkipped = false;
      }
    }

    if (item.preview) {
      const absolutePreview = path.resolve(item.preview);
      const previewInfo = resolveFileMime(absolutePreview);
      if (!PREVIEW_MIME_ALLOWLIST.has(previewInfo.mime)) {
        throw new Error(
          `Ảnh preview chỉ chấp nhận JPEG, PNG, WEBP, AVIF (${path.basename(absolutePreview)}).`,
        );
      }
      const explicitPreview = await readFile(absolutePreview);
      if (explicitPreview.length > PREVIEW_MAX_BYTES) {
        throw new Error(
          `Ảnh preview vượt quá 512KB (${explicitPreview.length} bytes).`,
        );
      }
      previewBuffer = explicitPreview;
      previewName = path.basename(absolutePreview);
      previewMime = previewInfo.mime;
    } else if (!item.noPreview) {
      const autoPreview = await generatePreviewWebp(originalBuffer);
      if (autoPreview) {
        previewBuffer = autoPreview;
        previewName = `${baseName.replace(/\.[^/.]+$/, "").trim() || "image"}-preview.webp`;
        previewMime = "image/webp";
      }
    }
  }

  if (uploadBuffer.length > MAX_UPLOAD_FILE_BYTES) {
    throw new Error(
      `Dung lượng tệp sau xử lý vượt quá giới hạn 15MB (${uploadBuffer.length} bytes): ${uploadName}`,
    );
  }

  const formData = new FormData();
  formData.append(
    "file",
    new Blob([uploadBuffer], { type: uploadMime }),
    uploadName,
  );
  if (previewBuffer && previewName && previewMime) {
    formData.append(
      "preview",
      new Blob([previewBuffer], { type: previewMime }),
      previewName,
    );
  }
  if (item.folder) formData.append("folder", String(item.folder).trim());
  if (item.assetKind) {
    formData.append("assetKind", String(item.assetKind).trim().toUpperCase());
  }
  const scopes = buildScopes(item);
  if (scopes.length > 0) {
    formData.append("scopes", JSON.stringify(scopes));
  }
  if (item.title !== undefined && item.title !== null) {
    formData.append("title", String(item.title));
  }
  const altValue = item.alt ?? item.altText;
  if (altValue !== undefined && altValue !== null) {
    formData.append("altText", String(altValue));
  }
  if (item.caption !== undefined && item.caption !== null) {
    formData.append("caption", String(item.caption));
  }
  if (item.capturedAt !== undefined && item.capturedAt !== null) {
    formData.append("capturedAt", String(item.capturedAt));
  }
  if (item.sourceCredit !== undefined && item.sourceCredit !== null) {
    formData.append("sourceCredit", String(item.sourceCredit));
  }

  return {
    formData,
    compression: {
      skipped: compressionSkipped,
      originalBytes: originalBuffer.length,
      uploadedBytes: uploadBuffer.length,
      previewBytes: previewBuffer?.length ?? 0,
    },
  };
}

async function uploadSingleItem(item, config) {
  const endpoint = `${config.baseUrl}/api/mcp/internal/media/upload`;
  const { formData, compression } = await prepareUploadPayload(item);

  for (let attempt = 0; attempt <= config.maxRetries; attempt++) {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${config.token}`,
        "X-MCP-Client-Name": config.clientName,
      },
      body: formData,
    });

    if (response.status === 429 && attempt < config.maxRetries) {
      const waitMs = parseRetryAfterMs(response.headers.get("retry-after"));
      process.stderr.write(
        `[mcp-upload-media] HTTP 429 for ${path.basename(item.file)}; waiting ${Math.ceil(waitMs / 1000)}s before retry ${attempt + 1}/${config.maxRetries}...\n`,
      );
      await sleep(waitMs);
      continue;
    }

    let body = null;
    try {
      body = await response.json();
    } catch {
      body = null;
    }

    if (!response.ok || !body?.success) {
      return {
        ok: false,
        status: response.status,
        file: path.basename(item.file),
        code: body?.code ?? "MEDIA_UPLOAD_FAILED",
        error: body?.error ?? `HTTP ${response.status}`,
      };
    }

    const media = body.media ?? {};
    return {
      ok: true,
      status: response.status,
      file: path.basename(item.file),
      deduplicated: Boolean(body.deduplicated),
      compression,
      media: {
        id: media.id,
        url: media.url,
        publicId: media.publicId,
        assetKind: media.assetKind,
        aiStatus: media.aiStatus,
        scopes: media.scopes ?? [],
      },
    };
  }

  return {
    ok: false,
    status: 429,
    file: path.basename(item.file),
    code: "MCP_RATE_LIMITED",
    error: "Vượt quá số lần thử lại khi gặp HTTP 429.",
  };
}

async function runManifestMode(manifestPath, config, options) {
  const absoluteManifest = path.resolve(manifestPath);
  const manifestDir = path.dirname(absoluteManifest);
  const raw = JSON.parse(await readFile(absoluteManifest, "utf8"));
  const defaults = raw && typeof raw === "object" && raw.defaults ? raw.defaults : {};
  const items = Array.isArray(raw?.items) ? raw.items : [];

  if (items.length === 0) {
    throw new Error("Manifest JSON phải có mảng items[] không rỗng.");
  }

  const normalizedItems = items.map((entry) => {
    const merged = {
      ...defaults,
      ...entry,
      preserveOriginal:
        entry.preserveOriginal ??
        defaults.preserveOriginal ??
        options.preserveOriginal,
      noPreview: entry.noPreview ?? defaults.noPreview ?? options.noPreview,
    };
    if (!merged.file) {
      throw new Error("Mỗi phần tử trong manifest.items[] phải có trường 'file'.");
    }
    return {
      ...merged,
      file: path.isAbsolute(merged.file)
        ? merged.file
        : path.resolve(manifestDir, merged.file),
      preview: merged.preview
        ? path.isAbsolute(merged.preview)
          ? merged.preview
          : path.resolve(manifestDir, merged.preview)
        : undefined,
    };
  });

  const results = new Array(normalizedItems.length);
  let nextIndex = 0;

  const runWorker = async () => {
    while (nextIndex < normalizedItems.length) {
      const idx = nextIndex++;
      const current = normalizedItems[idx];
      process.stderr.write(
        `[mcp-upload-media] [${idx + 1}/${normalizedItems.length}] Uploading ${path.basename(current.file)}...\n`,
      );
      try {
        results[idx] = await uploadSingleItem(current, config);
      } catch (err) {
        results[idx] = {
          ok: false,
          status: 0,
          file: path.basename(current.file),
          code: "LOCAL_PREPARE_FAILED",
          error: err instanceof Error ? err.message : String(err),
        };
      }
    }
  };

  const workerCount = Math.min(config.concurrency, normalizedItems.length);
  await Promise.all(Array.from({ length: workerCount }, () => runWorker()));

  let succeeded = 0;
  let deduplicated = 0;
  let failed = 0;
  for (const res of results) {
    if (res?.ok) {
      succeeded++;
      if (res.deduplicated) deduplicated++;
    } else {
      failed++;
    }
  }

  const summary = {
    ok: failed === 0,
    total: normalizedItems.length,
    succeeded,
    deduplicated,
    failed,
    results,
  };
  process.stdout.write(`${JSON.stringify(summary, null, 2)}\n`);
  if (failed > 0) process.exitCode = 1;
}

async function main() {
  const { values } = parseArgs({
    options: {
      file: { type: "string" },
      preview: { type: "string" },
      manifest: { type: "string" },
      "asset-kind": { type: "string" },
      "project-id": { type: "string" },
      "article-id": { type: "string" },
      area: { type: "string" },
      scopes: { type: "string" },
      folder: { type: "string" },
      title: { type: "string" },
      alt: { type: "string" },
      caption: { type: "string" },
      "captured-at": { type: "string" },
      "source-credit": { type: "string" },
      "preserve-original": { type: "boolean", default: false },
      "no-preview": { type: "boolean", default: false },
      "client-name": { type: "string", default: "antigravity-media-cli" },
      concurrency: { type: "string", default: "1" },
      "max-retries": { type: "string", default: "3" },
      help: { type: "boolean", default: false },
    },
    strict: true,
  });

  if (values.help) {
    printHelp();
    return;
  }

  const token = (process.env.MCP_INTERNAL_TOKEN ?? "").trim();
  if (!token) {
    process.stderr.write(
      `${JSON.stringify({
        ok: false,
        code: "MCP_TOKEN_MISSING",
        error:
          "Thiếu biến môi trường MCP_INTERNAL_TOKEN. Hãy export/set biến trước khi chạy script.",
      })}\n`,
    );
    process.exitCode = 1;
    return;
  }

  const baseUrl = (
    process.env.MCP_BASE_URL?.trim() || "http://localhost:3001"
  ).replace(/\/+$/, "");

  const parsedConcurrency = Number(values.concurrency);
  const concurrency = Math.max(
    1,
    Math.min(2, Number.isFinite(parsedConcurrency) ? Math.floor(parsedConcurrency) : 1),
  );
  const parsedMaxRetries = Number(values["max-retries"]);
  const maxRetries = Math.max(
    0,
    Number.isFinite(parsedMaxRetries) ? Math.floor(parsedMaxRetries) : 3,
  );

  const config = {
    baseUrl,
    token,
    clientName: values["client-name"]?.trim() || "antigravity-media-cli",
    concurrency,
    maxRetries,
  };

  if (values.manifest) {
    await runManifestMode(values.manifest, config, {
      preserveOriginal: Boolean(values["preserve-original"]),
      noPreview: Boolean(values["no-preview"]),
    });
    return;
  }

  if (!values.file) {
    printHelp();
    process.stderr.write(
      `${JSON.stringify({
        ok: false,
        code: "MISSING_REQUIRED_ARGUMENT",
        error: "Vui lòng truyền --file <path> hoặc --manifest <path.json>.",
      })}\n`,
    );
    process.exitCode = 1;
    return;
  }

  const result = await uploadSingleItem(
    {
      file: values.file,
      preview: values.preview,
      assetKind: values["asset-kind"],
      projectId: values["project-id"],
      articleId: values["article-id"],
      area: values.area,
      scopes: values.scopes,
      folder: values.folder,
      title: values.title,
      alt: values.alt,
      caption: values.caption,
      capturedAt: values["captured-at"],
      sourceCredit: values["source-credit"],
      preserveOriginal: Boolean(values["preserve-original"]),
      noPreview: Boolean(values["no-preview"]),
    },
    config,
  );

  if (result.ok) {
    process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
  } else {
    process.stderr.write(`${JSON.stringify(result, null, 2)}\n`);
    process.exitCode = 1;
  }
}

main().catch((err) => {
  process.stderr.write(
    `${JSON.stringify({
      ok: false,
      code: "CLI_ERROR",
      error: err instanceof Error ? err.message : String(err),
    })}\n`,
  );
  process.exitCode = 1;
});
