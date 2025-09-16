const API_KEY = "AIzaSyAfpFS8EKkYvuxliYGTG5IZlw1a87cMJBY"; // Thay bang API key cua ban
const CX = "62215cd6e0b4041f4"; // Thay bang Search Engine ID (cx)

const API_ENDPOINT = "https://www.googleapis.com/customsearch/v1";
const RESULTS_PER_REQUEST = 10;
const TOTAL_RESULTS = 50;

const form = document.getElementById("search-form");
const input = document.getElementById("search-input");
const widthInput = document.getElementById("width-input");
const heightInput = document.getElementById("height-input");
const formatSelect = document.getElementById("format-select");
const overlayInput = document.getElementById("overlay-input");
const resultsContainer = document.getElementById("results");
const message = document.getElementById("message");

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const query = input.value.trim();
  if (!query) {
    showMessage("Vui long nhap tu khoa.", "error");
    return;
  }

  if (!isConfigured()) {
    showMessage("Vui long thay API_KEY va CX bang thong tin hop le truoc khi tim kiem.", "error");
    return;
  }

  searchImages(query);
});

async function searchImages(query) {
  resultsContainer.innerHTML = "";
  showMessage("Dang tai hinh anh...", "info");

  try {
    const batches = [];
    for (let startIndex = 1; startIndex <= TOTAL_RESULTS; startIndex += RESULTS_PER_REQUEST) {
      batches.push(fetchImagesBatch(query, startIndex));
    }

    const results = await Promise.all(batches);
    const items = results.flat().slice(0, TOTAL_RESULTS);

    if (items.length === 0) {
      showMessage("Khong tim thay hinh anh phu hop voi tu khoa nay.", "info");
      return;
    }

    const fragment = document.createDocumentFragment();
    items.forEach((item) => {
      const card = createImageCard(item);
      if (card) {
        fragment.appendChild(card);
      }
    });

    resultsContainer.appendChild(fragment);
    showMessage(`Hien thi ${items.length} hinh anh cho "${query}".`, "success");
  } catch (error) {
    console.error(error);
    const hint = error.message ? ` Chi tiet: ${error.message}` : "";
    showMessage("Khong the tai hinh anh. Kiem tra lai API Key/CX hoac han muc su dung." + hint, "error");
  }
}

async function fetchImagesBatch(query, startIndex) {
  const url = new URL(API_ENDPOINT);
  url.searchParams.set("key", API_KEY);
  url.searchParams.set("cx", CX);
  url.searchParams.set("q", query);
  url.searchParams.set("searchType", "image");
  url.searchParams.set("num", RESULTS_PER_REQUEST.toString());
  url.searchParams.set("start", startIndex.toString());

  const response = await fetch(url);
  const data = await response.json();

  if (!response.ok || data.error) {
    const message = data.error?.message || `Yeu cau that bai voi trang thai ${response.status}`;
    throw new Error(message);
  }

  return data.items ?? [];
}

function createImageCard(item) {
  if (!item || !item.link) {
    return null;
  }

  const figure = document.createElement("figure");
  figure.className = "card";

  const anchor = document.createElement("a");
  anchor.href = item.image?.contextLink || item.link;
  anchor.target = "_blank";
  anchor.rel = "noopener noreferrer";

  const image = document.createElement("img");
  image.src = item.link;
  image.alt = item.title || "Ket qua tim kiem";
  image.loading = "lazy";

  const caption = document.createElement("figcaption");
  caption.textContent = item.title || "Xem chi tiet";

  const actions = document.createElement("div");
  actions.className = "actions";

  const downloadButton = document.createElement("button");
  downloadButton.type = "button";
  downloadButton.className = "download-btn";
  downloadButton.textContent = "Tai ve";
  downloadButton.addEventListener("click", () => handleDownload(item, downloadButton));

  actions.appendChild(downloadButton);

  anchor.appendChild(image);
  figure.appendChild(anchor);
  figure.appendChild(caption);
  figure.appendChild(actions);

  return figure;
}

async function handleDownload(item, button) {
  const widthValue = parsePositiveInt(widthInput.value);
  const heightValue = parsePositiveInt(heightInput.value);
  const outputFormat = formatSelect.value;
  const overlayTextRaw = overlayInput.value.trim();
  const overlayText = overlayTextRaw;
  const slugOverride = slugify(overlayTextRaw);
  let revoke = () => {};

  const requiresResize = Boolean(widthValue || heightValue);
  const requiresOverlay = Boolean(overlayText);
  const formatChanged = outputFormat !== "original";

  try {
    button.disabled = true;
    button.textContent = "Dang xu ly...";

    const blob = await fetchImageBlob(item.link);
    const formatInfo = getFormatInfo(outputFormat, blob.type, item.link);

    if (!requiresResize && !requiresOverlay && !formatChanged) {
      const fileName = buildFileName({
        slugOverride,
        title: item.title,
        extension: formatInfo.extension,
        fallbackExtension: extractExtensionFromUrl(item.link),
      });
      triggerBlobDownload(blob, fileName);
      showMessage("Da tai anh goc thanh cong.", "success");
      return;
    }

    const loaded = await loadImage(blob);
    const imageElement = loaded.element;
    revoke = loaded.revoke;

    const originalWidth = imageElement.naturalWidth || imageElement.width;
    const originalHeight = imageElement.naturalHeight || imageElement.height;

    if (!originalWidth || !originalHeight) {
      throw new Error("Khong doc duoc kich thuoc anh.");
    }

    let targetWidth = widthValue;
    let targetHeight = heightValue;

    if (targetWidth && !targetHeight) {
      const ratio = targetWidth / originalWidth;
      targetHeight = Math.max(1, Math.round(originalHeight * ratio));
    } else if (!targetWidth && targetHeight) {
      const ratio = targetHeight / originalHeight;
      targetWidth = Math.max(1, Math.round(originalWidth * ratio));
    } else if (!targetWidth && !targetHeight) {
      targetWidth = originalWidth;
      targetHeight = originalHeight;
    }

    if (!Number.isFinite(targetWidth) || !Number.isFinite(targetHeight) || targetWidth <= 0 || targetHeight <= 0) {
      throw new Error("Gia tri kich thuoc khong hop le.");
    }

    const canvas = document.createElement("canvas");
    canvas.width = targetWidth;
    canvas.height = targetHeight;

    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("Trinh duyet khong ho tro canvas 2D.");
    }

    ctx.drawImage(imageElement, 0, 0, targetWidth, targetHeight);

    if (requiresOverlay) {
      drawOverlayText(ctx, overlayText, targetWidth, targetHeight);
    }

    const processedBlob = await canvasToBlob(canvas, formatInfo.mime, formatInfo.quality);
    if (!processedBlob) {
      throw new Error("Khong the tao tep dau ra.");
    }

    const fileName = buildFileName({
      slugOverride,
      title: item.title,
      extension: formatInfo.extension,
      fallbackExtension: extractExtensionFromUrl(item.link),
    });

    triggerBlobDownload(processedBlob, fileName);
    showMessage("Da xu ly xong anh theo tuy chon.", "success");
  } catch (error) {
    console.error(error);
    showMessage(`Khong the tai anh: ${error.message || error}`, "error");
  } finally {
    revoke();
    button.disabled = false;
    button.textContent = "Tai ve";
  }
}

function parsePositiveInt(value) {
  if (!value) {
    return null;
  }
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

async function fetchImageBlob(url) {
  const response = await fetch(url, {
    mode: "cors",
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(`Tai anh that bai (status ${response.status}).`);
  }

  try {
    return await response.blob();
  } catch (error) {
    throw new Error("Khong the doc noi dung anh.");
  }
}

async function loadImage(blob) {
  const objectUrl = URL.createObjectURL(blob);
  const image = new Image();
  image.decoding = "async";
  image.src = objectUrl;

  return await new Promise((resolve, reject) => {
    image.onload = () => {
      resolve({
        element: image,
        revoke: () => URL.revokeObjectURL(objectUrl),
      });
    };
    image.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("Khong the doc du lieu anh (co the bi chan CORS)."));
    };
  });
}

function drawOverlayText(ctx, text, width, height) {
  const basePadding = Math.max(16, Math.round(Math.min(width, height) * 0.04));
  const fontSize = Math.max(18, Math.round(Math.min(width, height) * 0.07));
  ctx.font = `700 ${fontSize}px sans-serif`;
  ctx.textBaseline = "bottom";
  ctx.textAlign = "left";

  const metrics = ctx.measureText(text);
  const textHeight = metrics.actualBoundingBoxAscent && metrics.actualBoundingBoxDescent
    ? metrics.actualBoundingBoxAscent + metrics.actualBoundingBoxDescent
    : fontSize;
  const textWidth = metrics.width;

  const paddingX = basePadding * 0.75;
  const paddingY = basePadding * 0.5;
  const x = paddingX;
  const y = height - paddingY;

  ctx.fillStyle = "rgba(15, 23, 42, 0.6)";
  ctx.fillRect(
    x - paddingX,
    y - textHeight - paddingY,
    textWidth + paddingX * 2,
    textHeight + paddingY * 2,
  );

  ctx.fillStyle = "#fff";
  ctx.fillText(text, x, y);
}
function getFormatInfo(selectedMime, blobType, imageUrl) {
  if (selectedMime !== "original") {
    return {
      mime: selectedMime,
      extension: guessExtensionFromMime(selectedMime) || "img",
      quality: selectedMime === "image/jpeg" || selectedMime === "image/webp" ? 0.9 : undefined,
    };
  }

  const mime = blobType && blobType !== "application/octet-stream" ? blobType : guessMimeFromUrl(imageUrl) || "image/jpeg";
  return {
    mime,
    extension: guessExtensionFromMime(mime) || extractExtensionFromUrl(imageUrl) || "jpg",
    quality: mime === "image/jpeg" || mime === "image/webp" ? 0.9 : undefined,
  };
}

function guessMimeFromUrl(url) {
  const ext = extractExtensionFromUrl(url);
  if (!ext) {
    return null;
  }
  switch (ext.toLowerCase()) {
    case "jpg":
    case "jpeg":
      return "image/jpeg";
    case "png":
      return "image/png";
    case "webp":
      return "image/webp";
    case "gif":
      return "image/gif";
    default:
      return null;
  }
}

function guessExtensionFromMime(mime) {
  if (!mime) {
    return null;
  }
  switch (mime.toLowerCase()) {
    case "image/jpeg":
      return "jpg";
    case "image/png":
      return "png";
    case "image/webp":
      return "webp";
    case "image/gif":
      return "gif";
    default:
      return null;
  }
}

function extractExtensionFromUrl(url) {
  try {
    const pathname = new URL(url).pathname;
    const match = pathname.match(/\.([a-zA-Z0-9]+)$/);
    return match ? match[1] : null;
  } catch (error) {
    return null;
  }
}

function buildFileName({ slugOverride, title, extension, fallbackExtension }) {
  const cleanExtension = extension || fallbackExtension || "jpg";
  const base = slugOverride || slugify(title || "") || "anh-tim-kiem";
  return `${base}.${cleanExtension}`;
}

function slugify(value) {
  if (!value) {
    return "";
  }
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)+/g, "");
}

function canvasToBlob(canvas, mime, quality) {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), mime, quality);
  });
}

function triggerBlobDownload(blob, fileName) {
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = objectUrl;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(objectUrl);
}

function showMessage(text, type = "info") {
  message.textContent = text;
  message.className = `message ${type}`;
}

function isConfigured() {
  return Boolean(API_KEY && CX);
}


