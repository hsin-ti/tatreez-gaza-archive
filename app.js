const SVG_NS = "http://www.w3.org/2000/svg";

let archiveItems = [];
let activeMotifId = null;
let activePoemId = null;

async function initArchive() {
  try {
    const response = await fetch("data.json");
    if (!response.ok) {
      throw new Error("無法讀取 data.json");
    }
    const data = await response.json();
    archiveItems = data.items || [];

    if (archiveItems.length === 0) {
      return;
    }

    renderMotifTabs();
    renderPoemTabs();
    initGeneratorControls();
    selectMotif(archiveItems[0].id);
  } catch (error) {
    console.error(error);
    document.getElementById("motif-title-zh").textContent =
      "讀取 data.json 失敗，請確認檔案位於同一資料夾並透過 GitHub Pages 開啟。";
  }
}

function renderMotifTabs() {
  const container = document.getElementById("motif-tabs");
  container.innerHTML = "";

  archiveItems.forEach((item) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "motif-tab";
    btn.dataset.id = item.id;
    btn.innerHTML = `
      <span class="tab-zh">${item.motif_name_zh}</span>
      <span class="tab-ar" dir="rtl" lang="ar">${item.motif_name_ar}</span>
    `;
    btn.addEventListener("click", () => selectMotif(item.id));
    container.appendChild(btn);
  });
}

function renderPoemTabs() {
  const container = document.getElementById("poem-tabs");
  container.innerHTML = "";

  archiveItems.forEach((item) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "poem-tab";
    btn.dataset.id = item.id;
    btn.innerHTML = `
      <span class="tab-zh">${item.poetry.author_zh}</span>
      <span class="tab-ar" dir="rtl" lang="ar">${item.poetry.author_ar}</span>
      <span class="tab-sub">對應圖騰：${item.motif_name_zh}</span>
    `;
    btn.addEventListener("click", () => selectPoem(item.id));
    container.appendChild(btn);
  });
}

function selectMotif(id) {
  const item = archiveItems.find((entry) => entry.id === id);
  if (!item) return;

  activeMotifId = id;

  document.querySelectorAll(".motif-tab").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.id === id);
  });

  renderCrossStitchSVG(item.svg_grid, item.colors);

  document.getElementById("motif-title-zh").textContent =
    `${item.motif_name_zh}（${item.motif_name_en}）`;
  document.getElementById("motif-title-ar").textContent = item.motif_name_ar;
  document.getElementById("motif-region").textContent = `傳統地域：${item.region}`;
  document.getElementById("symbol-traditional").textContent = item.symbolism.traditional;
  document.getElementById("symbol-contemporary").textContent = item.symbolism.contemporary;
  document.getElementById("motif-source-link").href = item.motif_source_url;

  const motifSelect = document.getElementById("card-motif-select");
  if (motifSelect) {
    motifSelect.value = id;
  }

  // 點選圖騰時，同步切換為該圖騰的配對詩文
  selectPoem(id);
}

function selectPoem(id) {
  const item = archiveItems.find((entry) => entry.id === id);
  if (!item) return;

  activePoemId = id;

  document.querySelectorAll(".poem-tab").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.id === id);
  });

  const { poetry } = item;
  document.getElementById("author-name").textContent =
    `${poetry.author_zh}（${poetry.author_ar} / ${poetry.author_en}）`;
  document.getElementById("author-context").textContent = poetry.context;
  document.getElementById("arabic-text").textContent = poetry.arabic_text;
  document.getElementById("zh-translation").textContent = poetry.zh_translation;
  document.getElementById("en-translation").textContent = poetry.en_translation;
  document.getElementById("poetry-source-link").href = poetry.source_url;

  renderGrammarCards(poetry.grammar_notes);

  const poemSelect = document.getElementById("card-poem-select");
  if (poemSelect) {
    poemSelect.value = id;
    drawStoryCard();
  }
}

function renderGrammarCards(notes) {
  const grammarGrid = document.getElementById("grammar-grid");
  grammarGrid.innerHTML = "";

  notes.forEach((note, index) => {
    const card = document.createElement("button");
    card.type = "button";
    card.className = "grammar-card";
    if (index === 0) {
      card.classList.add("is-open");
      card.setAttribute("aria-expanded", "true");
    } else {
      card.setAttribute("aria-expanded", "false");
    }

    card.innerHTML = `
      <div class="grammar-word-row">
        <span class="grammar-translit">${note.transliteration}</span>
        <span class="grammar-ar" dir="rtl" lang="ar">${note.word}</span>
      </div>
      <div class="grammar-summary">
        <span class="grammar-meaning">${note.meaning_zh}</span>
        <span class="grammar-toggle-icon" aria-hidden="true">▾</span>
      </div>
      <div class="grammar-details">
        <p class="grammar-tag">${note.grammar}</p>
        <p class="grammar-nuance">${note.nuance}</p>
      </div>
    `;

    card.addEventListener("click", () => {
      const isOpen = card.classList.toggle("is-open");
      card.setAttribute("aria-expanded", isOpen ? "true" : "false");
    });

    grammarGrid.appendChild(card);
  });
}

function renderCrossStitchSVG(grid, colors) {
  const svg = document.getElementById("tatreez-svg");
  svg.innerHTML = "";

  const rows = grid.length;
  const cols = grid[0].length;
  const cellSize = 220 / cols;
  const pad = cellSize * 0.2;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = c * cellSize;
      const y = r * cellSize;

      const bgRect = document.createElementNS(SVG_NS, "rect");
      bgRect.setAttribute("x", x);
      bgRect.setAttribute("y", y);
      bgRect.setAttribute("width", cellSize);
      bgRect.setAttribute("height", cellSize);
      bgRect.setAttribute("fill", "none");
      bgRect.setAttribute("stroke", "rgba(74, 93, 58, 0.16)");
      bgRect.setAttribute("stroke-width", "0.6");
      svg.appendChild(bgRect);

      const cellValue = grid[r][c];
      if (cellValue === 0) continue;

      const stitchColor = cellValue === 1 ? colors.primary : colors.secondary;
      drawCrossStitch(svg, x + pad, y + pad, x + cellSize - pad, y + cellSize - pad, stitchColor);
    }
  }
}

function drawCrossStitch(svg, x1, y1, x2, y2, color) {
  const line1 = document.createElementNS(SVG_NS, "line");
  line1.setAttribute("x1", x1);
  line1.setAttribute("y1", y1);
  line1.setAttribute("x2", x2);
  line1.setAttribute("y2", y2);
  line1.setAttribute("stroke", color);
  line1.setAttribute("stroke-width", "2.6");
  line1.setAttribute("stroke-linecap", "round");

  const line2 = document.createElementNS(SVG_NS, "line");
  line2.setAttribute("x1", x2);
  line2.setAttribute("y1", y1);
  line2.setAttribute("x2", x1);
  line2.setAttribute("y2", y2);
  line2.setAttribute("stroke", color);
  line2.setAttribute("stroke-width", "2.6");
  line2.setAttribute("stroke-linecap", "round");

  svg.appendChild(line1);
  svg.appendChild(line2);
}

/* ===== 03｜IG Story (1080x1920) 數位 Tatreez 應援名片生成器 ===== */
function initGeneratorControls() {
  const motifSelect = document.getElementById("card-motif-select");
  const poemSelect = document.getElementById("card-poem-select");
  const syncBtn = document.getElementById("sync-current-btn");
  const downloadBtn = document.getElementById("download-card-btn");

  motifSelect.innerHTML = "";
  poemSelect.innerHTML = "";

  archiveItems.forEach((item) => {
    const optM = document.createElement("option");
    optM.value = item.id;
    optM.textContent = `${item.motif_name_zh}（${item.motif_name_ar}）`;
    motifSelect.appendChild(optM);

    const optP = document.createElement("option");
    optP.value = item.id;
    optP.textContent = `${item.poetry.author_zh} — ${item.poetry.zh_translation.slice(0, 18)}...`;
    poemSelect.appendChild(optP);
  });

  motifSelect.addEventListener("change", drawStoryCard);
  poemSelect.addEventListener("change", drawStoryCard);

  syncBtn.addEventListener("click", () => {
    if (!activeMotifId || !activePoemId) return;
    motifSelect.value = activeMotifId;
    poemSelect.value = activePoemId;
    drawStoryCard();
  });

  downloadBtn.addEventListener("click", downloadStoryCard);
}

function drawStoryCard() {
  const motifId = document.getElementById("card-motif-select").value;
  const poemId = document.getElementById("card-poem-select").value;
  const motifItem = archiveItems.find((i) => i.id === motifId) || archiveItems[0];
  const poemItem = archiveItems.find((i) => i.id === poemId) || archiveItems[0];
  if (!motifItem || !poemItem) return;

  const canvas = document.getElementById("story-canvas");
  const ctx = canvas.getContext("2d");
  const W = canvas.width;
  const H = canvas.height;

  ctx.fillStyle = "#F3EDE1";
  ctx.fillRect(0, 0, W, H);

  ctx.save();
  ctx.strokeStyle = "rgba(17, 17, 17, 0.06)";
  ctx.lineWidth = 2;
  const step = 44;
  for (let i = -H; i < W + H; i += step) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + H, H);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(i, H);
    ctx.lineTo(i + H, 0);
    ctx.stroke();
  }
  ctx.restore();

  ctx.strokeStyle = "#4A5D3A";
  ctx.lineWidth = 5;
  ctx.strokeRect(56, 56, W - 112, H - 112);
  ctx.lineWidth = 2;
  ctx.strokeRect(74, 74, W - 148, H - 148);

  const corners = [
    [74, 74],
    [W - 74, 74],
    [74, H - 74],
    [W - 74, H - 74]
  ];
  ctx.fillStyle = "#EE2A35";
  corners.forEach(([cx, cy]) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(Math.PI / 4);
    ctx.fillRect(-7, -7, 14, 14);
    ctx.restore();
  });

  ctx.fillStyle = "#4A5D3A";
  ctx.textAlign = "center";
  ctx.font = "bold 28px 'PingFang TC', 'Noto Sans TC', sans-serif";
  ctx.fillText("繡線裡的語言｜TATREEZ & GAZA MEMORY", W / 2, 165);

  const grid = motifItem.svg_grid;
  const rows = grid.length;
  const cols = grid[0].length;
  const stitchBoxSize = 460;
  const cell = stitchBoxSize / cols;
  const startX = (W - stitchBoxSize) / 2;
  const startY = 230;

  ctx.fillStyle = "rgba(250, 247, 240, 0.86)";
  ctx.fillRect(startX - 32, startY - 32, stitchBoxSize + 64, stitchBoxSize + 64);
  ctx.strokeStyle = "rgba(74, 93, 58, 0.35)";
  ctx.lineWidth = 2;
  ctx.strokeRect(startX - 32, startY - 32, stitchBoxSize + 64, stitchBoxSize + 64);

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const val = grid[r][c];
      if (val === 0) continue;
      const x = startX + c * cell;
      const y = startY + r * cell;
      const pad = cell * 0.2;
      ctx.strokeStyle = val === 1 ? motifItem.colors.primary : motifItem.colors.secondary;
      ctx.lineWidth = 7;
      ctx.lineCap = "round";

      ctx.beginPath();
      ctx.moveTo(x + pad, y + pad);
      ctx.lineTo(x + cell - pad, y + cell - pad);
      ctx.moveTo(x + cell - pad, y + pad);
      ctx.lineTo(x + pad, y + cell - pad);
      ctx.stroke();
    }
  }

  ctx.fillStyle = "#1E1916";
  ctx.font = "bold 46px 'PingFang TC', 'Noto Sans TC', sans-serif";
  ctx.fillText(`${motifItem.motif_name_zh}  ${motifItem.motif_name_ar}`, W / 2, 795);

  ctx.fillStyle = "#544A41";
  ctx.font = "26px 'PingFang TC', 'Noto Sans TC', sans-serif";
  ctx.fillText(motifItem.region, W / 2, 845);

  ctx.strokeStyle = "rgba(74, 93, 58, 0.4)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(180, 895);
  ctx.lineTo(W - 180, 895);
  ctx.stroke();

  ctx.save();
  ctx.fillStyle = "#1E1916";
  ctx.direction = "rtl";
  ctx.textAlign = "center";
  ctx.font = "48px 'Geeza Pro', 'Amiri', 'Traditional Arabic', serif";
  const arLines = wrapText(ctx, poemItem.poetry.arabic_text, W - 220);
  let yCursor = 985;
  arLines.forEach((line) => {
    ctx.fillText(line, W / 2, yCursor);
    yCursor += 74;
  });
  ctx.restore();

  yCursor += 30;
  ctx.fillStyle = "#3D342D";
  ctx.textAlign = "center";
  ctx.font = "34px 'PingFang TC', 'Noto Sans TC', sans-serif";
  const zhLines = wrapTextByChar(ctx, poemItem.poetry.zh_translation, W - 220);
  zhLines.forEach((line) => {
    ctx.fillText(line, W / 2, yCursor);
    yCursor += 54;
  });

  ctx.fillStyle = "#4A5D3A";
  ctx.font = "bold 30px 'PingFang TC', 'Noto Sans TC', sans-serif";
  ctx.fillText(`—— ${poemItem.poetry.author_zh}（${poemItem.poetry.author_ar}）`, W / 2, Math.min(yCursor + 48, 1710));

  ctx.fillStyle = "#544A41";
  ctx.font = "24px 'PingFang TC', 'Noto Sans TC', sans-serif";
  ctx.fillText("《繡線裡的語言》數位人文典藏｜拒絕 AI 虛構圖騰，守護文化真實", W / 2, 1805);

  const previewImg = document.getElementById("story-preview-img");
  if (previewImg) {
    previewImg.src = canvas.toDataURL("image/png");
  }
}

function wrapText(ctx, text, maxWidth) {
  const paragraphs = text.split("\n");
  const lines = [];
  paragraphs.forEach((para) => {
    const words = para.trim().split(/\s+/);
    let current = "";
    words.forEach((word) => {
      const test = current ? `${current} ${word}` : word;
      if (ctx.measureText(test).width > maxWidth && current) {
        lines.push(current);
        current = word;
      } else {
        current = test;
      }
    });
    if (current) lines.push(current);
  });
  return lines;
}

function wrapTextByChar(ctx, text, maxWidth) {
  const lines = [];
  let current = "";
  for (const ch of text) {
    const test = current + ch;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = ch;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function downloadStoryCard() {
  const canvas = document.getElementById("story-canvas");
  const motifId = document.getElementById("card-motif-select").value;
  const link = document.createElement("a");
  link.download = `tatreez-story-${motifId}.png`;
  link.href = canvas.toDataURL("image/png");
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

document.addEventListener("DOMContentLoaded", initArchive);
