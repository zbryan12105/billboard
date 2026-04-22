const SHEET_CSV_URL = "https://docs.google.com/spreadsheets/d/e/2PACX-1vT220tLJZasIBWc776PPnnPNjEiStmwZpZyiN98wOQSBOvGM9jefju15UuUSJAFRFEyflMYM70jquph/pub?output=csv";

const entryMessage = document.getElementById("entryMessage");
const entryMeta = document.getElementById("entryMeta");
const list = document.getElementById("list");

let entries = [];
let currentIndex = 0;
let rotateTimer = null;

async function loadData() {
  try {
    const response = await fetch(SHEET_CSV_URL, { cache: "no-store" });
    const csv = await response.text();

    const rows = parseCSV(csv);

    if (!rows.length) {
      entryMessage.textContent = "No posts yet.";
      entryMeta.textContent = "";
      list.innerHTML = "";
      return;
    }

    entries = normalizeRows(rows).filter(entry => entry.message.trim() !== "");

    if (!entries.length) {
      entryMessage.textContent = "No usable posts found.";
      entryMeta.textContent = "";
      list.innerHTML = "";
      return;
    }

    // newest post first
    entries.reverse();

    showEntry(currentIndex % entries.length);
    renderList(entries);

    if (!rotateTimer) {
      rotateTimer = setInterval(() => {
        if (!entries.length) return;
        currentIndex = (currentIndex + 1) % entries.length;
        showEntry(currentIndex);
      }, 5000);
    }
  } catch (error) {
    entryMessage.textContent = "Could not load sheet.";
    entryMeta.textContent = "Use a local server, not file://";
    console.error(error);
  }
}

function normalizeRows(rows) {
  return rows.map((row, index) => {
    const values = Object.values(row);

    const timestamp =
      row.timestamp ||
      row.time ||
      row.date ||
      values[0] ||
      "";

    const name =
      row.name ||
      row.author ||
      row.user ||
      values[1] ||
      "Anonymous";

    const message =
      row.message ||
      row.post ||
      row.text ||
      row.content ||
      values[2] ||
      values[values.length - 1] ||
      "";

    return {
      timestamp: String(timestamp).trim(),
      name: String(name).trim(),
      message: String(message).trim(),
      index
    };
  });
}

function showEntry(index) {
  const entry = entries[index];
  if (!entry) return;

  entryMessage.classList.remove("show");
  entryMessage.classList.add("fade");

  setTimeout(() => {
    entryMessage.textContent = entry.message || "";
    entryMeta.textContent = buildMeta(entry);

    entryMessage.classList.remove("fade");
    entryMessage.classList.add("show");
  }, 200);
}

function renderList(data) {
  list.innerHTML = data.map(entry => `
    <article class="item">
      <p class="item-message">${escapeHTML(entry.message)}</p>
      <p class="item-meta">${escapeHTML(buildMeta(entry))}</p>
    </article>
  `).join("");
}

function buildMeta(entry) {
  const parts = [];
  if (entry.name) parts.push(entry.name);
  if (entry.timestamp) parts.push(formatDate(entry.timestamp));
  return parts.join(" • ");
}

function formatDate(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString();
}

function parseCSV(csvText) {
  const lines = csvText.trim().split(/\r?\n/);
  if (lines.length < 2) return [];

  const headers = splitCSVLine(lines[0]).map(h => h.trim().toLowerCase());
  const rows = [];

  for (let i = 1; i < lines.length; i++) {
    if (!lines[i].trim()) continue;

    const values = splitCSVLine(lines[i]);
    const row = {};

    headers.forEach((header, index) => {
      row[header] = values[index] ? values[index].trim() : "";
    });

    rows.push(row);
  }

  return rows;
}

function splitCSVLine(line) {
  const result = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    const next = line[i + 1];

    if (char === '"' && inQuotes && next === '"') {
      current += '"';
      i++;
    } else if (char === '"') {
      inQuotes = !inQuotes;
    } else if (char === "," && !inQuotes) {
      result.push(current);
      current = "";
    } else {
      current += char;
    }
  }

  result.push(current);
  return result;
}

function escapeHTML(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

loadData();
setInterval(loadData, 15000);