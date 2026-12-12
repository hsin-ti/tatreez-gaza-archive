const SVG_NS = "http://www.w3.org/2000/svg";

let archiveItems = [];
let activeId = null;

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

    renderTabs();
    selectMotif(archiveItems[0].id);
  } catch (error) {
    console.error(error);
    document.getElementById("motif-title-zh").textContent =
      "讀取 data.json 失敗，請確認檔案已上傳至同一資料夾。";
  }
}

function renderTabs() {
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

function selectMotif(id) {
  const item = archiveItems.find((entry) => entry.id === id);
  if (!item) return;

  activeId = id;

  // 更新選單按鈕狀態
  document.querySelectorAll(".motif-tab").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.id === id);
  });

  // 繪製真實十字繡 SVG 網格
  renderCrossStitchSVG(item.svg_grid, item.colors);

  // 更新左欄圖騰資訊
  document.getElementById("motif-title-zh").textContent =
    `${item.motif_name_zh}（${item.motif_name_en}）`;
  document.getElementById("motif-title-ar").textContent = item.motif_name_ar;
  document.getElementById("motif-region").textContent = `傳統地域：${item.region}`;
  document.getElementById("symbol-traditional").textContent = item.symbolism.traditional;
  document.getElementById("symbol-contemporary").textContent = item.symbolism.contemporary;
  document.getElementById("motif-source-link").href = item.motif_source_url;

  // 更新右欄詩歌與阿拉伯文語義導讀
  const { poetry } = item;
  document.getElementById("author-name").textContent =
    `${poetry.author_zh}（${poetry.author_ar} / ${poetry.author_en}）`;
  document.getElementById("author-context").textContent = poetry.context;
  document.getElementById("arabic-text").textContent = poetry.arabic_text;
  document.getElementById("zh-translation").textContent = poetry.zh_translation;
  document.getElementById("en-translation").textContent = poetry.en_translation;
  document.getElementById("poetry-source-link").href = poetry.source_url;

  // 更新詞彙語法解析卡片
  const grammarGrid = document.getElementById("grammar-grid");
  grammarGrid.innerHTML = "";

  poetry.grammar_notes.forEach((note) => {
    const card = document.createElement("div");
    card.className = "grammar-card";
    card.innerHTML = `
      <div class="grammar-word-row">
        <span class="grammar-translit">${note.transliteration}</span>
        <span class="grammar-ar" dir="rtl" lang="ar">${note.word}</span>
      </div>
      <p class="grammar-tag">${note.grammar}</p>
      <p class="grammar-meaning">${note.meaning_zh}</p>
      <p class="grammar-nuance">${note.nuance}</p>
    `;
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

  // 繪製亞麻布底格線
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
      bgRect.setAttribute("stroke", "rgba(130, 105, 80, 0.16)");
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

document.addEventListener("DOMContentLoaded", initArchive);
