const boardElement = document.querySelector("#chess-board");
const statusTitle = document.querySelector("#status-title");
const statusCopy = document.querySelector("#status-copy");
const turnIndicator = document.querySelector("#turn-indicator");
const moveList = document.querySelector("#move-list");
const moveCount = document.querySelector("#move-count");
const promotionDialog = document.querySelector("#promotion-dialog");
const themeSelect = document.querySelector("#board-theme");
const appearanceDialog = document.querySelector("#appearance-dialog");
const boardThemes = new Set(["green", "blue", "wood"]);

let game = null;
let selectedSquare = null;
let moveHistory = [];
let mode = "game";
let puzzleSolved = false;
let isSubmittingMove = false;
let requestError = null;
let pendingPromotionMoves = [];

function parseFen(fen) {
  const rows = fen.split(" ")[0].split("/");
  return rows.flatMap((row) => {
    const squares = [];
    for (const symbol of row) {
      if (/\d/.test(symbol)) {
        for (let count = Number(symbol); count > 0; count -= 1) squares.push(null);
      } else {
        squares.push(symbol);
      }
    }
    return squares;
  });
}

function squareName(index) {
  return `${String.fromCharCode(97 + (index % 8))}${8 - Math.floor(index / 8)}`;
}

function renderCoordinates() {
  const rankCoordinates = document.querySelector("#rank-coordinates");
  const fileCoordinates = document.querySelector("#file-coordinates");
  rankCoordinates.replaceChildren();
  fileCoordinates.replaceChildren();
  for (let rank = 8; rank >= 1; rank -= 1) {
    const label = document.createElement("span");
    label.textContent = rank;
    rankCoordinates.append(label);
  }
  for (let file = 0; file < 8; file += 1) {
    const label = document.createElement("span");
    label.textContent = String.fromCharCode(97 + file);
    fileCoordinates.append(label);
  }
}

function pieceColor(piece) {
  return piece === piece.toUpperCase() ? "white" : "black";
}

function pieceAssetName(piece) {
  return `${pieceColor(piece) === "white" ? "w" : "b"}${piece.toUpperCase()}`;
}

function pieceImage(piece) {
  const image = document.createElement("img");
  image.className = `piece ${pieceColor(piece)}`;
  image.src = `${boardElement.dataset.pieceBase}/${pieceAssetName(piece)}.svg`;
  image.alt = "";
  image.draggable = false;
  return image;
}

function renderBoard() {
  boardElement.replaceChildren();
  renderCoordinates();
  if (!game) return;
  const position = parseFen(game.fen);
  for (let index = 0; index < 64; index += 1) {
    const square = document.createElement("button");
    const name = squareName(index);
    const piece = position[index];
    square.type = "button";
    square.className = `square ${(Math.floor(index / 8) + index % 8) % 2 ? "dark-square" : "light-square"}`;
    square.dataset.square = name;
    square.disabled = isSubmittingMove;
    square.setAttribute("role", "gridcell");
    square.setAttribute("aria-label", `${name}${piece ? `, ${pieceColor(piece) === "white" ? "белая" : "чёрная"} фигура` : ""}`);
    square.setAttribute("aria-pressed", selectedSquare === name ? "true" : "false");
    if (piece) {
      square.append(pieceImage(piece));
    }
    if (selectedSquare === name) square.classList.add("selected");
    if (selectedSquare && game.legalMoves.some((move) => move.startsWith(selectedSquare) && move.slice(2, 4) === name)) {
      square.classList.add(piece ? "capture-target" : "legal-target");
    }
    square.addEventListener("click", () => selectSquare(name));
    boardElement.append(square);
  }
}

function renderStatus() {
  if (!game) {
    turnIndicator.textContent = "ПАРТИЯ НЕ ЗАГРУЖЕНА";
    statusTitle.textContent = requestError ? "Не удалось загрузить партию." : "Загружаем партию…";
    statusCopy.textContent = requestError || "Подключаемся к серверу.";
    document.querySelector("#game-status").textContent = "Подключение";
    return;
  }
  if (requestError) {
    statusTitle.textContent = "Не удалось обновить партию.";
    statusCopy.textContent = requestError;
    document.querySelector("#game-status").textContent = "Ошибка";
    return;
  }
  const isWhite = game.turn === "white";
  turnIndicator.textContent = game.status === "checkmate" || game.status === "draw"
    ? game.result === "1-0" ? "БЕЛЫЕ ПОБЕДИЛИ" : game.result === "0-1" ? "ЧЁРНЫЕ ПОБЕДИЛИ" : "НИЧЬЯ"
    : `ХОД ${isWhite ? "БЕЛЫХ" : "ЧЁРНЫХ"}`;
  if (game.status === "checkmate") {
    statusTitle.textContent = `Мат! ${game.result === "1-0" ? "Белые победили." : "Чёрные победили."}`;
    statusCopy.textContent = "Начни новую партию и попробуй ещё раз.";
  } else if (game.status === "draw") {
    statusTitle.textContent = "Партия завершилась вничью.";
    statusCopy.textContent = "Начни новую партию, чтобы сыграть ещё.";
  } else if (game.status === "check") {
    statusTitle.textContent = `Шах ${isWhite ? "белому" : "чёрному"} королю!`;
    statusCopy.textContent = "Найди ход, который спасёт короля.";
  } else if (mode === "puzzle") {
    statusTitle.textContent = puzzleSolved ? "Отлично! Задача решена." : "Ход чёрных — поставь мат.";
    statusCopy.textContent = puzzleSolved ? "Ферзь поставил мат одним ходом." : "Найди ход ферзём на h4.";
  } else {
    statusTitle.textContent = `Ход ${isWhite ? "белых" : "чёрных"}.`;
    statusCopy.textContent = isWhite ? "Ты играешь за белых — сделай первый ход." : "Теперь ход соперника за чёрных.";
  }
  document.querySelector("#game-status").textContent = game.status === "checkmate" ? "Партия окончена" : mode === "puzzle" ? "Задача на мат" : "Всё готово";
}

function renderMoves() {
  moveList.replaceChildren();
  if (moveHistory.length === 0) {
    const empty = document.createElement("li");
    empty.className = "empty-moves";
    empty.textContent = mode === "puzzle" ? "Найди решающий ход" : "Твои ходы появятся здесь";
    moveList.append(empty);
  } else {
    for (let index = 0; index < moveHistory.length; index += 2) {
      const row = document.createElement("li");
      row.className = "move-row";
      const number = document.createElement("span");
      number.className = "move-number";
      number.textContent = `${Math.floor(index / 2) + 1}.`;
      row.append(number);
      for (const notation of moveHistory.slice(index, index + 2)) {
        const move = document.createElement("span");
        move.textContent = notation;
        row.append(move);
      }
      moveList.append(row);
    }
  }
  moveCount.textContent = `${moveHistory.length} ${moveHistory.length === 1 ? "ход" : moveHistory.length > 1 && moveHistory.length < 5 ? "хода" : "ходов"}`;
}

function render() {
  renderBoard();
  renderStatus();
  renderMoves();
  document.querySelector("#new-game").disabled = isSubmittingMove;
  document.querySelector("#start-puzzle").disabled = isSubmittingMove;
  document.querySelector(".puzzle-link").disabled = isSubmittingMove;
}

function getCsrfToken() {
  const cookie = document.cookie.split("; ").find((item) => item.startsWith("csrftoken="));
  return cookie ? cookie.slice("csrftoken=".length) : "";
}

async function fetchGame(url, method = "GET", payload = null) {
  const options = { method };
  if (method !== "GET") {
    options.headers = {
      "Content-Type": "application/json",
      "X-CSRFToken": getCsrfToken(),
    };
    options.body = JSON.stringify(payload || {});
  }
  const response = await fetch(url, options);
  let data;
  try {
    data = await response.json();
  } catch {
    throw new Error("Сервер вернул некорректный ответ.");
  }
  if (!response.ok) {
    throw new Error(data.error || `Ошибка сервера: ${response.status}.`);
  }
  return data;
}

function selectSquare(square) {
  if (!game || isSubmittingMove || game.status === "checkmate" || game.status === "draw") return;
  const matchingMoves = selectedSquare
    ? game.legalMoves.filter((move) => move.startsWith(selectedSquare) && move.slice(2, 4) === square)
    : [];
  if (matchingMoves.length > 1) {
    showPromotionPicker(matchingMoves);
    return;
  }
  if (matchingMoves.length === 1) {
    playMove(matchingMoves[0]);
    return;
  }
  const position = parseFen(game.fen);
  const piece = position[(8 - Number(square[1])) * 8 + square.charCodeAt(0) - 97];
  if (piece && (game.turn === "white" ? piece === piece.toUpperCase() : piece === piece.toLowerCase())) {
    selectedSquare = square;
  } else {
    selectedSquare = null;
  }
  renderBoard();
}

function showPromotionPicker(moves) {
  pendingPromotionMoves = moves;
  for (const button of promotionDialog.querySelectorAll("[data-promotion]")) {
    const piece = button.dataset.promotion;
    const asset = `${game.turn === "white" ? "w" : "b"}${piece.toUpperCase()}`;
    const image = document.createElement("img");
    image.src = `${boardElement.dataset.pieceBase}/${asset}.svg`;
    image.alt = "";
    button.replaceChildren(image);
  }
  promotionDialog.showModal();
}

async function playMove(move) {
  selectedSquare = null;
  isSubmittingMove = true;
  requestError = null;
  render();
  try {
    game = await fetchGame("/api/game/move/", "POST", { move });
    moveHistory = game.history;
    mode = game.mode;
    puzzleSolved = mode === "puzzle" && game.status === "checkmate";
  } catch (error) {
    requestError = error.message;
  } finally {
    isSubmittingMove = false;
    render();
  }
}

async function startNewGame() {
  selectedSquare = null;
  requestError = null;
  isSubmittingMove = true;
  render();
  try {
    game = await fetchGame("/api/game/new/", "POST");
    moveHistory = game.history;
    mode = game.mode;
    puzzleSolved = false;
  } catch (error) {
    requestError = error.message;
  } finally {
    isSubmittingMove = false;
    render();
  }
}

async function startPuzzle() {
  selectedSquare = null;
  requestError = null;
  isSubmittingMove = true;
  render();
  try {
    game = await fetchGame("/api/puzzle/start/", "POST");
    moveHistory = game.history;
    mode = game.mode;
    puzzleSolved = false;
  } catch (error) {
    requestError = error.message;
  } finally {
    isSubmittingMove = false;
    render();
  }
}

async function loadCurrentGame() {
  requestError = null;
  isSubmittingMove = true;
  render();
  try {
    game = await fetchGame("/api/game/");
    moveHistory = game.history;
    mode = game.mode;
    puzzleSolved = mode === "puzzle" && game.status === "checkmate";
  } catch (error) {
    requestError = error.message;
  } finally {
    isSubmittingMove = false;
    render();
  }
}

const lessons = {
  pieces: {
    eyebrow: "УРОК 01 · ОСНОВЫ",
    title: "Как ходят фигуры",
    content: "<p><strong>Пешка</strong> ходит вперёд на одну клетку (или на две со стартовой позиции), а бьёт по диагонали.</p><p><strong>Ладья</strong> движется по горизонтали и вертикали. <strong>Слон</strong> — по диагоналям. Дальше всех ходит <strong>ферзь</strong>: и так, и так.</p><p><strong>Конь</strong> делает ход буквой «Г» и умеет перепрыгивать через фигуры. <strong>Король</strong> ходит на одну клетку в любом направлении — защищай его!</p>",
  },
  check: {
    eyebrow: "УРОК 02 · ПРАВИЛА",
    title: "Шах и мат",
    content: "<p><strong>Шах</strong> — это нападение на короля. На шах нужно ответить: уйти королём, закрыться другой фигурой или взять атакующую фигуру.</p><p><strong>Мат</strong> — шах, от которого нет спасения. Цель партии — поставить мат королю соперника, сохранив своего.</p><p>Королей нельзя оставлять рядом или делать ход под шах. Если ходов нет, но шаха нет — это пат.</p>",
  },
};

document.querySelector("#new-game").addEventListener("click", startNewGame);
document.querySelector("#start-puzzle").addEventListener("click", startPuzzle);
document.querySelector(".puzzle-link").addEventListener("click", startPuzzle);
document.querySelector("#appearance-button").addEventListener("click", () => appearanceDialog.showModal());
themeSelect.addEventListener("change", () => {
  if (!boardThemes.has(themeSelect.value)) return;
  document.body.dataset.boardTheme = themeSelect.value;
  localStorage.setItem("chess-board-theme", themeSelect.value);
});
const savedTheme = localStorage.getItem("chess-board-theme");
document.body.dataset.boardTheme = boardThemes.has(savedTheme) ? savedTheme : "green";
themeSelect.value = document.body.dataset.boardTheme;
document.querySelectorAll(".lesson-card").forEach((card) => {
  card.querySelector("button").addEventListener("click", () => {
    const lesson = lessons[card.dataset.lesson];
    document.querySelector("#dialog-eyebrow").textContent = lesson.eyebrow;
    document.querySelector("#dialog-title").textContent = lesson.title;
    document.querySelector("#dialog-content").innerHTML = lesson.content;
    document.querySelector("#lesson-dialog").showModal();
  });
});
document.querySelector("#dialog-done").addEventListener("click", () => document.querySelector("#lesson-dialog").close());
promotionDialog.addEventListener("click", (event) => {
  const button = event.target instanceof Element ? event.target.closest("[data-promotion]") : null;
  if (!button) return;
  const move = pendingPromotionMoves.find((candidate) => candidate.endsWith(button.dataset.promotion));
  promotionDialog.close();
  if (move) playMove(move);
});
promotionDialog.addEventListener("close", () => {
  pendingPromotionMoves = [];
});

loadCurrentGame();
