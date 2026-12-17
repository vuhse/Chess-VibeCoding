const boardElement = document.querySelector("#chess-board");
const statusTitle = document.querySelector("#status-title");
const statusCopy = document.querySelector("#status-copy");
const turnIndicator = document.querySelector("#turn-indicator");
const moveList = document.querySelector("#move-list");
const moveCount = document.querySelector("#move-count");
const promotionDialog = document.querySelector("#promotion-dialog");
const themeSelect = document.querySelector("#board-theme");
const appearanceDialog = document.querySelector("#appearance-dialog");
const languageSelect = document.querySelector("#language-select");
const boardThemes = new Set(["green", "blue", "wood"]);
const supportedLanguages = new Set(["en", "ru"]);
const textTranslations = {
  "Шахматы — главная": "Chess home",
  "Ход конём — шахматы и обучение": "Knight's Move — Chess and Learning",
  "ход конём": "knight's move",
  "Главная навигация": "Main navigation",
  "Играть": "Play",
  "Уроки и задачи": "Lessons and puzzles",
  "БЕСПЛАТНО": "FREE",
  "Язык интерфейса": "Interface language",
  "Войти": "Sign in",
  "Создать аккаунт": "Create account",
  "Настроить оформление": "Appearance settings",
  "Оформление": "Appearance",
  "ТВОЯ ШАХМАТНАЯ ПЛОЩАДКА": "YOUR CHESS SPACE",
  "Хорошая партия": "A good game",
  "начинается с хода.": "starts with a move.",
  "Играй, учись и находи красивые решения.": "Play, learn, and find beautiful moves.",
  "Без рейтингового давления — просто шахматы.": "No rating pressure — just chess.",
  "Шахматная партия": "Chess game",
  "Чёрные": "Black",
  "Белые": "White",
  "Твой соперник": "Your opponent",
  "Твой рейтинг": "Your rating",
  "Соперник": "Opponent",
  "Ты": "You",
  "Играйте по очереди": "Take turns",
  "Твои фигуры": "Your pieces",
  "Ты играешь за белых": "You are playing White",
  "Шахматная доска": "Chess board",
  "ПАРТИЯ": "GAME",
  "Всё готово": "Ready to play",
  "Подключение": "Connecting",
  "ПАРТИЯ НЕ ЗАГРУЖЕНА": "GAME NOT LOADED",
  "Режим игры": "Game mode",
  "Список ходов": "Move list",
  "Тип аккаунта": "Account type",
  "Вдвоём": "Two players",
  "Против Stockfish": "Play Stockfish",
  "Онлайн": "Online",
  "Твой цвет": "Your color",
  "Сложность": "Difficulty",
  "Начинающий": "Beginner",
  "Любитель": "Casual",
  "Клубный": "Club",
  "Сильный": "Strong",
  "Ищи соперника для рейтинговой партии.": "Find an opponent for a rated game.",
  "Ищем соперника…": "Searching for an opponent…",
  "Ищем соперника… Поиск можно отменить в любой момент.": "Searching for an opponent… You can cancel at any time.",
  "Подключаемся к поиску соперника…": "Connecting to matchmaking…",
  "Найти соперника": "Find an opponent",
  "Отменить поиск": "Cancel search",
  "Сдаться": "Resign",
  "Таблица рейтинга": "Leaderboard",
  "Соединение потеряно. Переподключаемся…": "Connection lost. Reconnecting…",
  "Ты в партии. Ходы передаются в реальном времени.": "You're in the game. Moves are live.",
  "Партия завершена. Рейтинг обновлён.": "Game finished. Ratings updated.",
  "Поиск отменён.": "Search cancelled.",
  "Проблема соединения с онлайн-партией.": "Online game connection problem.",
  "Сервер прислал некорректное состояние партии.": "The server sent an invalid game state.",
  "Нет соединения с партией.": "Not connected to the game.",
  "Онлайн-партия больше недоступна.": "This online game is no longer available.",
  "Мат! Белые победили.": "Checkmate! White wins.",
  "Мат! Чёрные победили.": "Checkmate! Black wins.",
  "Отлично! Задача решена.": "Excellent! Puzzle solved.",
  "Отличный ход! Попробуй решить следующую задачу.": "Great move! Try the next puzzle.",
  "Ход белых — поставь мат.": "White to move and checkmate.",
  "Ход чёрных — поставь мат.": "Black to move and checkmate.",
  "Найди ход, который завершит партию матом.": "Find the move that checkmates.",
  "Партия завершилась вничью.": "The game ended in a draw.",
  "Начни новую партию, чтобы сыграть ещё.": "Start a new game to play again.",
  "Начни новую партию и попробуй ещё раз.": "Start a new game and try again.",
  "Ход соперника.": "Opponent's turn.",
  "Ждём следующий ход.": "Waiting for the next move.",
  "Твой ход.": "Your turn.",
  "Выбери фигуру и найди сильный ход.": "Choose a piece and find a strong move.",
  "Ты играешь за белых — сделай первый ход.": "You are White — make the first move.",
  "Теперь ход соперника за чёрными.": "Now it is Black's turn.",
  "Найди ход, который спасёт короля.": "Find a move to save your king.",
  "Загружаем партию…": "Loading game…",
  "Подключаемся к серверу.": "Connecting to the server.",
  "Не удалось загрузить партию.": "Could not load the game.",
  "Не удалось обновить партию.": "Could not update the game.",
  "Не удалось запустить Stockfish.": "Could not start Stockfish.",
  "Шах! Stockfish ищет защиту…": "Check! Stockfish is looking for a defense…",
  "Stockfish думает…": "Stockfish is thinking…",
  "Шах белому королю!": "White's king is in check!",
  "Шах чёрному королю!": "Black's king is in check!",
  "Уровень:": "Level:",
  "Игра против Stockfish": "Playing Stockfish",
  "Ошибка": "Error",
  "Партия окончена": "Game over",
  "Задача на мат": "Mate puzzle",
  "ХОД БЕЛЫХ": "WHITE TO MOVE",
  "ХОД ЧЁРНЫХ": "BLACK TO MOVE",
  "ТВОЙ ХОД": "YOUR TURN",
  "ХОД STOCKFISH": "STOCKFISH TO MOVE",
  "БЕЛЫЕ ПОБЕДИЛИ": "WHITE WON",
  "ЧЁРНЫЕ ПОБЕДИЛИ": "BLACK WON",
  "НИЧЬЯ": "DRAW",
  "ХОДЫ ПАРТИИ": "GAME MOVES",
  "ход": "move",
  "хода": "moves",
  "ходов": "moves",
  "Твои ходы появятся здесь": "Your moves will appear here",
  "Найди решающий ход": "Find the winning move",
  "＋ Новая партия": "＋ New game",
  "Найти нового соперника": "Find a new opponent",
  "Задача дня": "Daily puzzle",
  "Бесплатно. Без регистрации.": "Free. No account required.",
  "УЧИСЬ В СВОЁМ ТЕМПЕ": "LEARN AT YOUR OWN PACE",
  "Понимай игру глубже": "Understand the game better",
  "Все материалы": "All learning materials",
  "Как ходят фигуры": "How the pieces move",
  "Пешка": "Pawn",
  "Ладья": "Rook",
  "Слон": "Bishop",
  "ферзь": "Queen",
  "Конь": "Knight",
  "Король": "King",
  "ходит вперёд на одну клетку (или на две со стартовой позиции), а бьёт по диагонали.": "moves forward one square (or two from its starting square) and captures diagonally.",
  "движется по горизонтали и вертикали.": "moves horizontally and vertically.",
  "— по диагоналям. Дальше всех ходит": "moves diagonally. The queen has the greatest range:",
  ": и так, и так.": " moves both ways.",
  "делает ход буквой «Г» и умеет перепрыгивать через фигуры.": "moves in an L-shape and can jump over pieces.",
  "ходит на одну клетку в любом направлении — защищай его!": "moves one square in any direction — protect it!",
  "Шах": "Check",
  "Мат": "Checkmate",
  "— это нападение на короля. На шах нужно ответить: уйти королём, закрыться другой фигурой или взять атакующую фигуру.": "is an attack on the king. You must respond by moving the king, blocking with another piece, or capturing the attacker.",
  "— шах, от которого нет спасения. Цель партии — поставить мат королю соперника, сохранив своего.": "is a check with no escape. The goal is to checkmate your opponent while protecting your own king.",
  "Королей нельзя оставлять рядом или делать ход под шах. Если ходов нет, но шаха нет — это пат.": "Kings cannot stand next to each other or move into check. If there are no legal moves but the king is not in check, the game is a stalemate.",
  "Шах и мат": "Check and checkmate",
  "Найди лучший ход": "Find the best move",
  "Разберись в движении каждой фигуры и не теряй материал.": "Learn how each piece moves and avoid losing material.",
  "Пойми, как защитить короля и поставить мат сопернику.": "Learn to protect your king and checkmate your opponent.",
  "Мат в один ход. Посмотри на позицию и найди решение.": "Mate in one. Study the position and find the solution.",
  "Открыть урок": "Open lesson",
  "Решить задачу": "Solve puzzle",
  "Шахматы для всех. Бесплатно и без лишнего.": "Chess for everyone. Free and simple.",
  "Авторы фигур": "Piece credits",
  "ТВОЙ ШАХМАТНЫЙ ПРОФИЛЬ": "YOUR CHESS PROFILE",
  "Войди или создай аккаунт": "Sign in or create an account",
  "Создай аккаунт": "Create an account",
  "Войди в профиль": "Sign in to your profile",
  "Вход": "Sign in",
  "Регистрация": "Register",
  "Имя игрока": "Player name",
  "Email или имя игрока": "Email or username",
  "Email": "Email",
  "Пароль": "Password",
  "Продолжить с Google": "Continue with Google",
  "или": "or",
  "Вход через Google настраивается администратором сайта.": "Google sign-in must be configured by the site administrator.",
  "Выйти": "Sign out",
  "Рейтинг:": "Rating:",
  "Закрыть окно входа": "Close sign-in dialog",
  "Закрыть настройки": "Close settings",
  "Закрыть урок": "Close lesson",
  "Отменить превращение": "Cancel promotion",
  "Настройки доски": "Board settings",
  "ПОДСТРОЙ ПОД СЕБЯ": "MAKE IT YOURS",
  "Оформление доски": "Board appearance",
  "Цвет доски": "Board color",
  "Выбери привычную палитру": "Choose a familiar palette",
  "Классическая": "Classic",
  "Сине-серая": "Blue-gray",
  "Ореховая": "Walnut",
  "Фигуры — набор Cburnett от Lichess.": "Pieces are the Cburnett set by Lichess.",
  "Лицензия и авторы": "License and credits",
  "УРОК": "LESSON",
  "Понятно, продолжаем": "Got it, continue",
  "ПОСЛЕДНЯЯ ГОРИЗОНТАЛЬ": "THE LAST RANK",
  "Выбери фигуру": "Choose a piece",
  "Ферзь": "Queen",
  "УРОК 01 · ОСНОВЫ": "LESSON 01 · BASICS",
  "УРОК 02 · ПРАВИЛА": "LESSON 02 · RULES",
  "ЗАДАЧА ДНЯ · ТАКТИКА": "DAILY PUZZLE · TACTICS",
  "Не удалось выполнить запрос. Попробуйте ещё раз.": "Request failed. Please try again.",
  "Сервер вернул некорректный ответ.": "The server returned an invalid response.",
  "Ошибка сервера:": "Server error:",
  "Имя игрока:": "Username:",
  "email:": "Email:",
  "username:": "Username:",
  "password:": "Password:",
  "Войди или создай аккаунт, чтобы играть онлайн.": "Sign in or create an account to play online.",
  "Войди, чтобы посмотреть рейтинг игроков.": "Sign in to view the leaderboard.",
  "Сеанс истёк. Войди снова, чтобы сохранить язык.": "Your session expired. Sign in again to save your language.",
  "Сеанс истёк. Войди снова, чтобы вернуться в игру.": "Your session expired. Sign in again to return to the game.",
  "Пока нет завершённых рейтинговых партий.": "No rated games have been completed yet.",
};
const originalTextNodes = new WeakMap();
const originalAttributes = new WeakMap();
const initialDocumentTitle = document.title;
let currentLanguage = supportedLanguages.has(localStorage.getItem("chess-language"))
  ? localStorage.getItem("chess-language")
  : "ru";

function translateValue(value) {
  if (currentLanguage !== "en") return value;
  const dynamicTranslations = [
    [/^(\d+) (ход|хода|ходов)$/, (_match, count) => `${count} ${count === "1" ? "move" : "moves"}`],
    [/^(Соперник|Твой рейтинг) · (\d+)$/, (_match, label, rating) => `${label === "Соперник" ? "Opponent" : "Your rating"} · ${rating}`],
    [/^Ход (белых|чёрных)\.$/, (_match, color) => `${color === "белых" ? "White" : "Black"} to move.`],
    [/^Ход (белых|чёрных) — поставь мат\.$/, (_match, color) => `${color === "белых" ? "White" : "Black"} to move and checkmate.`],
    [/^Stockfish · (Начинающий|Любитель|Клубный|Сильный)$/, (_match, level) => `Stockfish · ${textTranslations[level]}`],
    [/^Рейтинг: (\d+)$/, (_match, rating) => `Rating: ${rating}`],
    [/^Уровень: (.+)\.$/, (_match, level) => `Level: ${translateValue(level)}.`],
    [/^([a-h][1-8]), (белая|чёрная) фигура$/, (_match, square, color) => `${square}, ${color === "белая" ? "white" : "black"} piece`],
  ];
  for (const [pattern, translate] of dynamicTranslations) {
    const match = value.match(pattern);
    if (match) return translate(...match);
  }
  return textTranslations[value] || value;
}

function translateDocument() {
  document.documentElement.lang = currentLanguage;
  document.title = translateValue(initialDocumentTitle);
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const node = walker.currentNode;
    if (!originalTextNodes.has(node)) originalTextNodes.set(node, node.nodeValue);
    const original = originalTextNodes.get(node);
    const parts = original.match(/^(\s*)([\s\S]*?)(\s*)$/);
    node.nodeValue = `${parts[1]}${translateValue(parts[2])}${parts[3]}`;
  }
  for (const element of document.body.querySelectorAll("*")) {
    let attributes = originalAttributes.get(element);
    if (!attributes) {
      attributes = new Map();
      originalAttributes.set(element, attributes);
    }
    for (const name of ["aria-label", "title", "placeholder"]) {
      if (element.hasAttribute(name) && !attributes.has(name)) {
        attributes.set(name, element.getAttribute(name));
      }
      if (attributes.has(name)) {
        element.setAttribute(name, translateValue(attributes.get(name)));
      }
    }
  }
}

function applyLanguagePreference(language) {
  if (!supportedLanguages.has(language)) return;
  currentLanguage = language;
  localStorage.setItem("chess-language", language);
  languageSelect.value = language;
  translateDocument();
}

async function saveLanguagePreference() {
  if (!authenticatedUser) return;
  try {
    let response = await authRequest("/api/auth/me/", "PATCH", { language: currentLanguage });
    if (response.status === 401) {
      const refreshed = await authRequest("/api/auth/refresh/", "POST");
      if (!refreshed.ok) throw new Error("Сеанс истёк. Войди снова, чтобы сохранить язык.");
      authenticatedUser = await refreshed.json();
      response = await authRequest("/api/auth/me/", "PATCH", { language: currentLanguage });
    }
    const data = await response.json();
    if (!response.ok) throw new Error(authErrorMessage(data));
    authenticatedUser = data;
    renderAuth();
  } catch (error) {
    document.querySelector("#auth-feedback").textContent = error.message;
    translateDocument();
  }
}
const difficultyProfiles = {
  easy: { skill: 0, depth: 6, label: "Начинающий" },
  casual: { skill: 5, depth: 8, label: "Любитель" },
  club: { skill: 12, depth: 10, label: "Клубный" },
  strong: { skill: 20, depth: 12, label: "Сильный" },
};

let game = null;
let selectedSquare = null;
let moveHistory = [];
let mode = "game";
let opponentMode = localStorage.getItem("chess-opponent-mode") === "bot" ? "bot" : "local";
let humanColor = localStorage.getItem("chess-human-color") === "black" ? "black" : "white";
let botDifficulty = Object.hasOwn(difficultyProfiles, localStorage.getItem("chess-bot-difficulty"))
  ? localStorage.getItem("chess-bot-difficulty")
  : "casual";
let puzzleSolved = false;
let isSubmittingMove = false;
let isBotThinking = false;
let requestError = null;
let engineError = null;
let pendingPromotionMoves = [];
let engineWorker = null;
let engineInitialization = null;
let engineInitializationResolve = null;
let engineInitializationReject = null;
let engineFailure = null;
let engineReadyWaiters = [];
let engineSearch = null;
let gameSocket = null;
let matchmakingTimer = null;
let matchmakingActive = false;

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

function boardIsFlipped() {
  return (opponentMode === "bot" && humanColor === "black")
    || (opponentMode === "online" && game?.yourColor === "black")
    || (mode === "puzzle" && game?.puzzleColor === "black");
}

function renderCoordinates() {
  const rankCoordinates = document.querySelector("#rank-coordinates");
  const fileCoordinates = document.querySelector("#file-coordinates");
  const flipped = boardIsFlipped();
  rankCoordinates.replaceChildren();
  fileCoordinates.replaceChildren();
  for (let index = 0; index < 8; index += 1) {
    const label = document.createElement("span");
    label.textContent = flipped ? index + 1 : 8 - index;
    rankCoordinates.append(label);
  }
  for (let index = 0; index < 8; index += 1) {
    const label = document.createElement("span");
    label.textContent = String.fromCharCode(97 + (flipped ? 7 - index : index));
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
  const flipped = boardIsFlipped();
  const botTurn = opponentMode === "bot" && game.turn !== humanColor;
  const onlineOpponentTurn = opponentMode === "online" && game.turn !== game.yourColor;
  for (let displayIndex = 0; displayIndex < 64; displayIndex += 1) {
    const index = flipped ? 63 - displayIndex : displayIndex;
    const square = document.createElement("button");
    const name = squareName(index);
    const piece = position[index];
    square.type = "button";
    square.className = `square ${(Math.floor(displayIndex / 8) + displayIndex % 8) % 2 ? "dark-square" : "light-square"}`;
    square.dataset.square = name;
    square.disabled = isSubmittingMove || isBotThinking || botTurn || onlineOpponentTurn;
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

function renderPlayers() {
  if (opponentMode === "online" && game?.whitePlayer && game?.blackPlayer) {
    const topColor = game.yourColor === "white" ? "black" : "white";
    const bottomColor = game.yourColor;
    for (const [color, position] of [["top", topColor], ["bottom", bottomColor]]) {
      const player = game[`${position}Player`];
      document.querySelector(`#${color}-player-name`).textContent = player.username;
      document.querySelector(`#${color}-player-caption`).textContent = `${color === "top" ? "Соперник" : "Твой рейтинг"} · ${player.rating}`;
      const avatar = document.querySelector(`#${color}-player-avatar`);
      avatar.textContent = position === "white" ? "♙" : "♟";
      avatar.className = `player-avatar ${position === "white" ? "light-avatar" : "dark-avatar"}`;
    }
    return;
  }
  const topColor = (
    (opponentMode === "bot" && humanColor === "black")
    || (mode === "puzzle" && game?.puzzleColor === "black")
  ) ? "white" : "black";
  const bottomColor = topColor === "white" ? "black" : "white";
  const topIsHuman = opponentMode === "bot" && topColor === humanColor;
  const bottomIsHuman = opponentMode === "bot" && bottomColor === humanColor;
  const topName = document.querySelector("#top-player-name");
  const topCaption = document.querySelector("#top-player-caption");
  const topAvatar = document.querySelector("#top-player-avatar");
  const bottomName = document.querySelector("#bottom-player-name");
  const bottomCaption = document.querySelector("#bottom-player-caption");
  const bottomAvatar = document.querySelector("#bottom-player-avatar");

  topName.textContent = opponentMode === "bot" ? topIsHuman ? "Ты" : "Stockfish" : topColor === "white" ? "Белые" : "Чёрные";
  topCaption.textContent = opponentMode === "bot" ? topIsHuman ? "Твои фигуры" : `Stockfish · ${difficultyProfiles[botDifficulty].label}` : "Играйте по очереди";
  topAvatar.textContent = topColor === "white" ? "♙" : "♟";
  topAvatar.className = `player-avatar ${topColor === "white" ? "light-avatar" : "dark-avatar"}`;

  bottomName.textContent = opponentMode === "bot" ? bottomIsHuman ? "Ты" : "Stockfish" : bottomColor === "white" ? "Белые" : "Чёрные";
  bottomCaption.textContent = opponentMode === "bot" ? bottomIsHuman ? "Твои фигуры" : `Stockfish · ${difficultyProfiles[botDifficulty].label}` : "Играйте по очереди";
  bottomAvatar.textContent = bottomColor === "white" ? "♙" : "♟";
  bottomAvatar.className = `player-avatar ${bottomColor === "white" ? "light-avatar" : "dark-avatar"}`;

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
  if (engineError) {
    statusTitle.textContent = "Не удалось запустить Stockfish.";
    statusCopy.textContent = engineError;
    document.querySelector("#game-status").textContent = "Ошибка";
    return;
  }
  const isWhite = game.turn === "white";
  const isBotTurn = opponentMode === "bot" && game.turn !== humanColor;
  const isDraw = game.status === "draw" || game.result === "1/2-1/2";
  const isFinished = game.status === "checkmate" || game.status === "draw" || game.status === "finished";
  if (isFinished) {
    turnIndicator.textContent = isDraw
      ? "НИЧЬЯ"
      : game.result === "1-0" ? "БЕЛЫЕ ПОБЕДИЛИ" : "ЧЁРНЫЕ ПОБЕДИЛИ";
  } else if (opponentMode === "bot") {
    turnIndicator.textContent = isBotTurn ? "ХОД STOCKFISH" : "ТВОЙ ХОД";
  } else {
    turnIndicator.textContent = `ХОД ${isWhite ? "БЕЛЫХ" : "ЧЁРНЫХ"}`;
  }
  if (game.status === "checkmate" || (opponentMode === "online" && game.status === "finished" && !isDraw)) {
    statusTitle.textContent = `Мат! ${game.result === "1-0" ? "Белые победили." : "Чёрные победили."}`;
    statusCopy.textContent = "Начни новую партию и попробуй ещё раз.";
  } else if (isDraw) {
    statusTitle.textContent = "Партия завершилась вничью.";
    statusCopy.textContent = "Начни новую партию, чтобы сыграть ещё.";
  } else if (mode === "puzzle") {
    const puzzleColor = game.puzzleColor || game.turn;
    const puzzleColorLabel = puzzleColor === "white" ? "белых" : "чёрных";
    statusTitle.textContent = puzzleSolved
      ? "Отлично! Задача решена."
      : `Ход ${puzzleColorLabel} — поставь мат.`;
    statusCopy.textContent = puzzleSolved
      ? "Отличный ход! Попробуй решить следующую задачу."
      : "Найди ход, который завершит партию матом.";
  } else if (opponentMode === "online" && game.turn !== game.yourColor && !isFinished) {
    statusTitle.textContent = "Ход соперника.";
    statusCopy.textContent = "Ждём следующий ход.";
  } else if (opponentMode === "bot" && isBotTurn) {
    statusTitle.textContent = game.status === "check" ? "Шах! Stockfish ищет защиту…" : "Stockfish думает…";
    statusCopy.textContent = `Уровень: ${difficultyProfiles[botDifficulty].label}.`;
  } else if (game.status === "check") {
    statusTitle.textContent = `Шах ${isWhite ? "белому" : "чёрному"} королю!`;
    statusCopy.textContent = "Найди ход, который спасёт короля.";
  } else if (opponentMode === "bot") {
    statusTitle.textContent = "Твой ход.";
    statusCopy.textContent = "Выбери фигуру и найди сильный ход.";
  } else {
    statusTitle.textContent = `Ход ${isWhite ? "белых" : "чёрных"}.`;
    statusCopy.textContent = isWhite ? "Ты играешь за белых — сделай первый ход." : "Теперь ход соперника за чёрных.";
  }
  document.querySelector("#game-status").textContent = isFinished
    ? "Партия окончена"
    : mode === "puzzle" ? "Задача на мат" : opponentMode === "online" ? "Онлайн-партия" : opponentMode === "bot" ? "Игра против Stockfish" : "Всё готово";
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

function renderOpponentControls() {
  const isLocked = isSubmittingMove || isBotThinking;
  document.querySelector("#mode-local").classList.toggle("active", opponentMode === "local");
  document.querySelector("#mode-local").setAttribute("aria-pressed", opponentMode === "local");
  document.querySelector("#mode-bot").classList.toggle("active", opponentMode === "bot");
  document.querySelector("#mode-bot").setAttribute("aria-pressed", opponentMode === "bot");
  document.querySelector("#mode-online").classList.toggle("active", opponentMode === "online");
  document.querySelector("#mode-online").setAttribute("aria-pressed", opponentMode === "online");
  document.querySelector("#mode-local").disabled = isLocked;
  document.querySelector("#mode-bot").disabled = isLocked;
  document.querySelector("#mode-online").disabled = isLocked;
  document.querySelector("#bot-settings").hidden = opponentMode !== "bot";
  document.querySelector("#online-settings").hidden = opponentMode !== "online";
  document.querySelector("#human-color").value = humanColor;
  document.querySelector("#human-color").disabled = isLocked;
  document.querySelector("#bot-difficulty").value = botDifficulty;
  document.querySelector("#bot-difficulty").disabled = isLocked;
  const activeOnlineGame = opponentMode === "online" && game?.mode === "online" && game?.status === "active";
  document.querySelector("#find-match").hidden = activeOnlineGame;
  document.querySelector("#find-match").disabled = isLocked || matchmakingActive;
  document.querySelector("#cancel-match").hidden = !matchmakingActive;
  document.querySelector("#resign-game").hidden = !activeOnlineGame;
}

function render() {
  renderPlayers();
  renderOpponentControls();
  renderBoard();
  renderStatus();
  renderMoves();
  const isLocked = isSubmittingMove || isBotThinking;
  document.querySelector("#new-game").disabled = isLocked;
  document.querySelector("#start-puzzle").disabled = isLocked;
  document.querySelector(".puzzle-link").disabled = isLocked;
  document.querySelector("#new-game").textContent = opponentMode === "online" && game?.status === "finished"
    ? "Найти нового соперника"
    : "＋ Новая партия";
  translateDocument();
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
  if (response.status === 204) return null;
  let data;
  try {
    data = await response.json();
  } catch {
    throw new Error("Сервер вернул некорректный ответ.");
  }
  if (!response.ok) {
    throw new Error(data.error || data.detail || `Ошибка сервера: ${response.status}.`);
  }
  return data;
}

let authMode = "login";
let authenticatedUser = null;
const authDialog = document.querySelector("#auth-dialog");
const authForm = document.querySelector("#auth-form");

function authRequest(url, method = "GET", payload = null) {
  const options = { method, credentials: "same-origin" };
  if (method !== "GET") {
    options.headers = {
      "Content-Type": "application/json",
      "X-CSRFToken": getCsrfToken(),
    };
    options.body = JSON.stringify(payload || {});
  }
  return fetch(url, options);
}

function authErrorMessage(data) {
  if (typeof data.detail === "string") return data.detail;
  for (const [field, messages] of Object.entries(data)) {
    const message = Array.isArray(messages) ? messages[0] : messages;
    if (typeof message === "string") return `${field}: ${message}`;
  }
  return "Не удалось выполнить запрос. Попробуйте ещё раз.";
}

function renderAuth() {
  const signedIn = Boolean(authenticatedUser);
  document.querySelector("#auth-button").textContent = signedIn
    ? authenticatedUser.username
    : authMode === "register" ? "Создать аккаунт" : "Войти";
  document.querySelector("#auth-form").hidden = signedIn;
  document.querySelector(".auth-tabs").hidden = signedIn;
  document.querySelector(".auth-divider").hidden = signedIn;
  document.querySelector(".google-login")?.toggleAttribute("hidden", signedIn);
  document.querySelector(".google-unavailable")?.toggleAttribute("hidden", signedIn);
  document.querySelector("#account-summary").hidden = !signedIn;
  document.querySelector("#account-name").textContent = signedIn
    ? `${authenticatedUser.username} · ${authenticatedUser.email}`
    : "";
  document.querySelector("#account-rating").textContent = signedIn
    ? `Рейтинг: ${authenticatedUser.rating}`
    : "";
  translateDocument();
}

function setAuthMode(nextMode) {
  authMode = nextMode;
  const registering = authMode === "register";
  document.querySelector("#auth-login-tab").classList.toggle("active", !registering);
  document.querySelector("#auth-login-tab").setAttribute("aria-pressed", String(!registering));
  document.querySelector("#auth-register-tab").classList.toggle("active", registering);
  document.querySelector("#auth-register-tab").setAttribute("aria-pressed", String(registering));
  document.querySelector("#auth-title").textContent = registering ? "Создай аккаунт" : "Войди в профиль";
  document.querySelector("#auth-submit").textContent = registering ? "Зарегистрироваться" : "Войти";
  document.querySelector("#auth-username-field").hidden = !registering;
  document.querySelector("#auth-email-field").hidden = !registering;
  document.querySelector("#auth-identifier-field").hidden = registering;
  document.querySelector("#auth-username").required = registering;
  document.querySelector("#auth-email").required = registering;
  document.querySelector("#auth-identifier").required = !registering;
  document.querySelector("#auth-password").autocomplete = registering ? "new-password" : "current-password";
  document.querySelector("#auth-feedback").textContent = "";
  renderAuth();
}

async function loadAuthenticatedUser() {
  const response = await authRequest("/api/auth/me/");
  if (response.ok) {
    authenticatedUser = await response.json();
    if (authenticatedUser.language) applyLanguagePreference(authenticatedUser.language);
    renderAuth();
    await resumeOnlineGame();
    return;
  }
  if (response.status !== 401) {
    document.querySelector("#auth-feedback").textContent = "Не удалось загрузить профиль.";
    translateDocument();
    return;
  }
  const refreshed = await authRequest("/api/auth/refresh/", "POST");
  if (refreshed.ok) {
    authenticatedUser = await refreshed.json();
    if (authenticatedUser.language) applyLanguagePreference(authenticatedUser.language);
    await resumeOnlineGame();
  }
  renderAuth();
}

function stopOnlineActivities() {
  matchmakingActive = false;
  if (matchmakingTimer) {
    clearTimeout(matchmakingTimer);
    matchmakingTimer = null;
  }
  const socket = gameSocket;
  gameSocket = null;
  if (socket && socket.readyState < WebSocket.CLOSING) socket.close();
}

function connectToOnlineGame(onlineGame) {
  stopOnlineActivities();
  opponentMode = "online";
  localStorage.removeItem("chess-opponent-mode");
  game = onlineGame;
  mode = "game";
  moveHistory = onlineGame.history;
  selectedSquare = null;
  isSubmittingMove = false;
  requestError = null;
  render();
  const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
  const socket = new WebSocket(`${protocol}//${window.location.host}/ws/games/${encodeURIComponent(onlineGame.gameId)}/`);
  gameSocket = socket;
  socket.addEventListener("open", () => {
    if (gameSocket === socket) {
      document.querySelector("#queue-status").textContent = "Ты в партии. Ходы передаются в реальном времени.";
      translateDocument();
    }
  });
  socket.addEventListener("message", (event) => {
    if (gameSocket !== socket) return;
    let message;
    try {
      message = JSON.parse(event.data);
    } catch {
      requestError = "Сервер прислал некорректное состояние партии.";
      isSubmittingMove = false;
      render();
      return;
    }
    if (message.type === "error") {
      requestError = message.message;
      isSubmittingMove = false;
      render();
      return;
    }
    if (message.type === "game_state" && message.game) {
      game = message.game;
      moveHistory = message.game.history;
      requestError = null;
      isSubmittingMove = false;
      render();
      if (game.status === "finished") {
        document.querySelector("#queue-status").textContent = "Партия завершена. Рейтинг обновлён.";
        translateDocument();
      }
    }
  });
  socket.addEventListener("close", (event) => {
    if (gameSocket !== socket || game?.status !== "active") return;
    if (event.code === 4404) {
      requestError = "Онлайн-партия больше недоступна.";
      render();
      return;
    }
    document.querySelector("#queue-status").textContent = "Соединение потеряно. Переподключаемся…";
    translateDocument();
    matchmakingTimer = setTimeout(() => {
      if (gameSocket !== socket || game?.status !== "active") return;
      if (event.code === 4401) {
        authRequest("/api/auth/refresh/", "POST").then(async (response) => {
          if (!response.ok) throw new Error("Сеанс истёк. Войди снова, чтобы вернуться в игру.");
          authenticatedUser = await response.json();
          renderAuth();
          connectToOnlineGame(game);
        }).catch((error) => {
          requestError = error.message;
          document.querySelector("#queue-status").textContent = error.message;
          render();
        });
      } else {
        connectToOnlineGame(game);
      }
    }, 2000);
  });
  socket.addEventListener("error", () => {
    if (gameSocket === socket) {
      document.querySelector("#queue-status").textContent = "Проблема соединения с онлайн-партией.";
      translateDocument();
    }
  });
}

function scheduleMatchmakingPoll() {
  if (!matchmakingActive) return;
  matchmakingTimer = setTimeout(pollMatchmaking, 2500);
}

async function pollMatchmaking() {
  if (!matchmakingActive) return;
  try {
    let result = await fetchGame("/api/online/matchmaking/");
    if (result.status === "matched") {
      connectToOnlineGame(result.game);
      return;
    }
    if (result.status === "idle") {
      result = await fetchGame("/api/online/matchmaking/", "POST");
      if (result.status === "matched") {
        connectToOnlineGame(result.game);
        return;
      }
    }
    document.querySelector("#queue-status").textContent = "Ищем соперника… Поиск можно отменить в любой момент.";
  } catch (error) {
    document.querySelector("#queue-status").textContent = error.message;
  }
  translateDocument();
  scheduleMatchmakingPoll();
}

async function findOnlineMatch() {
  if (!authenticatedUser) {
    setAuthMode("login");
    authDialog.showModal();
    document.querySelector("#auth-feedback").textContent = "Войди или создай аккаунт, чтобы играть онлайн.";
    translateDocument();
    return;
  }
  stopOnlineActivities();
  opponentMode = "online";
  localStorage.removeItem("chess-opponent-mode");
  game = null;
  moveHistory = [];
  selectedSquare = null;
  requestError = null;
  matchmakingActive = true;
  document.querySelector("#queue-status").textContent = "Подключаемся к поиску соперника…";
  render();
  try {
    const result = await fetchGame("/api/online/matchmaking/", "POST");
    if (result.status === "matched") {
      connectToOnlineGame(result.game);
      return;
    }
    document.querySelector("#queue-status").textContent = "Ищем соперника…";
    translateDocument();
    scheduleMatchmakingPoll();
  } catch (error) {
    matchmakingActive = false;
    requestError = error.message;
    document.querySelector("#queue-status").textContent = error.message;
    render();
  }
}

async function cancelOnlineMatchmaking() {
  matchmakingActive = false;
  if (matchmakingTimer) {
    clearTimeout(matchmakingTimer);
    matchmakingTimer = null;
  }
  try {
    await fetchGame("/api/online/matchmaking/", "DELETE");
    document.querySelector("#queue-status").textContent = "Поиск отменён.";
  } catch (error) {
    document.querySelector("#queue-status").textContent = error.message;
  }
  render();
}

async function resumeOnlineGame() {
  if (!authenticatedUser) return;
  try {
    const result = await fetchGame("/api/online/game/current/");
    if (result.status === "matched") connectToOnlineGame(result.game);
  } catch (error) {
    document.querySelector("#auth-feedback").textContent = error.message;
    translateDocument();
  }
}

document.querySelector("#auth-button").addEventListener("click", async () => {
  if (!authenticatedUser) {
    setAuthMode("login");
    authDialog.showModal();
    return;
  }
  const response = await authRequest("/api/auth/me/");
  if (response.ok) authenticatedUser = await response.json();
  if (response.ok && authenticatedUser.language) applyLanguagePreference(authenticatedUser.language);
  renderAuth();
  authDialog.showModal();
});
document.querySelector("#auth-login-tab").addEventListener("click", () => setAuthMode("login"));
document.querySelector("#auth-register-tab").addEventListener("click", () => setAuthMode("register"));
authForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const feedback = document.querySelector("#auth-feedback");
  const formData = new FormData(authForm);
  const payload = authMode === "register"
    ? {
      username: formData.get("username"),
      email: formData.get("email"),
      password: formData.get("password"),
    }
    : {
      identifier: formData.get("identifier"),
      password: formData.get("password"),
    };
  const endpoint = authMode === "register" ? "/api/auth/register/" : "/api/auth/login/";
  document.querySelector("#auth-submit").disabled = true;
  feedback.textContent = "";
  try {
    const response = await authRequest(endpoint, "POST", payload);
    const data = await response.json();
    if (!response.ok) throw new Error(authErrorMessage(data));
    const registering = authMode === "register";
    authenticatedUser = data;
    if (registering && currentLanguage !== authenticatedUser.language) {
      await saveLanguagePreference();
    } else if (authenticatedUser.language) {
      applyLanguagePreference(authenticatedUser.language);
    }
    renderAuth();
    await resumeOnlineGame();
  } catch (error) {
    feedback.textContent = error.message;
    translateDocument();
  } finally {
    document.querySelector("#auth-submit").disabled = false;
  }
});
document.querySelector("#auth-logout").addEventListener("click", async () => {
  const response = await authRequest("/api/auth/logout/", "POST");
  if (!response.ok) {
    document.querySelector("#auth-feedback").textContent = "Не удалось завершить сеанс.";
    translateDocument();
    return;
  }
  authenticatedUser = null;
  stopOnlineActivities();
  renderAuth();
  setAuthMode("login");
});
loadAuthenticatedUser();

function rejectEngineRequests(error) {
  engineFailure = error;
  if (engineInitializationReject) engineInitializationReject(error);
  for (const waiter of engineReadyWaiters.splice(0)) {
    clearTimeout(waiter.timeout);
    waiter.reject(error);
  }
  if (engineSearch) {
    clearTimeout(engineSearch.timeout);
    engineSearch.reject(error);
    engineSearch = null;
  }
  if (engineWorker) {
    engineWorker.terminate();
    engineWorker = null;
  }
}

function handleEngineMessage(event) {
  const line = String(event.data).trim();
  if (line === "uciok" && engineInitializationResolve) {
    engineInitializationResolve();
    return;
  }
  if (line === "readyok") {
    const waiter = engineReadyWaiters.shift();
    if (waiter) {
      clearTimeout(waiter.timeout);
      waiter.resolve();
    }
    return;
  }
  if (line.startsWith("bestmove ") && engineSearch) {
    const search = engineSearch;
    engineSearch = null;
    clearTimeout(search.timeout);
    const move = line.match(/^bestmove\s+([a-h][1-8][a-h][1-8][qrbn]?)(?:\s|$)/)?.[1];
    if (move) search.resolve(move);
    else search.reject(new Error("Stockfish не нашёл допустимый ход."));
  }
}

function ensureEngine() {
  if (engineFailure) return Promise.reject(engineFailure);
  if (engineInitialization) return engineInitialization;

  engineWorker = new Worker(boardElement.dataset.engineUrl);
  engineWorker.addEventListener("message", handleEngineMessage);
  engineWorker.addEventListener("error", (event) => {
    rejectEngineRequests(new Error(event.message || "Не удалось загрузить Stockfish."));
  });
  engineInitialization = new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      rejectEngineRequests(new Error("Stockfish не ответил при запуске."));
    }, 20000);
    engineInitializationResolve = () => {
      clearTimeout(timeout);
      engineInitializationResolve = null;
      engineInitializationReject = null;
      resolve();
    };
    engineInitializationReject = (error) => {
      clearTimeout(timeout);
      engineInitializationResolve = null;
      engineInitializationReject = null;
      reject(error);
    };
  });
  engineWorker.postMessage("uci");
  return engineInitialization;
}

function waitForEngineReady() {
  return new Promise((resolve, reject) => {
    const waiter = {
      resolve,
      reject,
      timeout: setTimeout(() => {
        engineReadyWaiters = engineReadyWaiters.filter((candidate) => candidate !== waiter);
        reject(new Error("Stockfish долго отвечает на настройку."));
      }, 10000),
    };
    engineReadyWaiters.push(waiter);
    engineWorker.postMessage("isready");
  });
}

async function searchEngineMove(fen) {
  await ensureEngine();
  const profile = difficultyProfiles[botDifficulty];
  engineWorker.postMessage(`setoption name Skill Level value ${profile.skill}`);
  await waitForEngineReady();
  engineWorker.postMessage(`position fen ${fen}`);
  const movePromise = new Promise((resolve, reject) => {
    engineSearch = {
      resolve,
      reject,
      timeout: setTimeout(() => {
        engineSearch = null;
        engineWorker.postMessage("stop");
        reject(new Error("Stockfish не успел выбрать ход."));
      }, 30000),
    };
  });
  engineWorker.postMessage(`go depth ${profile.depth}`);
  return movePromise;
}

async function maybePlayBotTurn() {
  if (
    !game ||
    opponentMode !== "bot" ||
    mode === "puzzle" ||
    game.turn === humanColor ||
    game.status === "checkmate" ||
    game.status === "draw" ||
    isSubmittingMove ||
    isBotThinking
  ) return;

  isBotThinking = true;
  engineError = null;
  render();
  try {
    const move = await searchEngineMove(game.fen);
    isBotThinking = false;
    await playMove(move);
  } catch (error) {
    isBotThinking = false;
    engineError = error.message;
    render();
  }
}

function selectSquare(square) {
  if (
    !game ||
    isSubmittingMove ||
    isBotThinking ||
    (opponentMode === "bot" && game.turn !== humanColor) ||
    game.status === "checkmate" ||
    game.status === "draw"
  ) return;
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
  engineError = null;
  render();
  let awaitingOnlineUpdate = false;
  try {
    if (opponentMode === "online") {
      if (!gameSocket || gameSocket.readyState !== WebSocket.OPEN) {
        throw new Error("Нет соединения с партией. Подожди переподключения.");
      }
      gameSocket.send(JSON.stringify({ action: "move", move }));
      awaitingOnlineUpdate = true;
    } else {
      game = await fetchGame("/api/game/move/", "POST", { move });
      moveHistory = game.history;
      mode = game.mode;
      puzzleSolved = mode === "puzzle" && game.status === "checkmate";
    }
  } catch (error) {
    requestError = error.message;
  } finally {
    if (!awaitingOnlineUpdate) isSubmittingMove = false;
    render();
  }
  if (!requestError && opponentMode !== "online") await maybePlayBotTurn();
}

async function startNewGame() {
  if (opponentMode === "online") {
    if (game?.status !== "active") await findOnlineMatch();
    return;
  }
  stopOnlineActivities();
  selectedSquare = null;
  requestError = null;
  engineError = null;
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
  if (!requestError) await maybePlayBotTurn();
}

async function startPuzzle() {
  stopOnlineActivities();
  selectedSquare = null;
  requestError = null;
  engineError = null;
  opponentMode = "local";
  localStorage.setItem("chess-opponent-mode", opponentMode);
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
  if (!requestError) await maybePlayBotTurn();
}

async function changeOpponentMode(nextMode) {
  if (nextMode === opponentMode) return;
  stopOnlineActivities();
  opponentMode = nextMode;
  if (nextMode === "online") {
    localStorage.removeItem("chess-opponent-mode");
    game = null;
    moveHistory = [];
  } else {
    localStorage.setItem("chess-opponent-mode", opponentMode);
  }
  engineError = null;
  selectedSquare = null;
  render();
  if (nextMode === "online") {
    await findOnlineMatch();
    return;
  }
  await startNewGame();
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

async function toggleLeaderboard() {
  const list = document.querySelector("#leaderboard");
  if (!list.hidden) {
    list.hidden = true;
    return;
  }
  if (!authenticatedUser) {
    setAuthMode("login");
    authDialog.showModal();
    document.querySelector("#auth-feedback").textContent = "Войди, чтобы посмотреть рейтинг игроков.";
    translateDocument();
    return;
  }
  list.hidden = false;
  list.replaceChildren();
  try {
    const entries = await fetchGame("/api/online/leaderboard/");
    if (entries.length === 0) {
      list.textContent = "Пока нет завершённых рейтинговых партий.";
      translateDocument();
      return;
    }
    for (const entry of entries) {
      const row = document.createElement("li");
      const rank = document.createElement("span");
      const username = document.createElement("span");
      const rating = document.createElement("span");
      rank.textContent = `${entry.rank}.`;
      username.textContent = entry.username;
      rating.className = "leaderboard-rating";
      rating.textContent = entry.rating;
      row.append(rank, username, rating);
      list.append(row);
    }
  } catch (error) {
    list.textContent = error.message;
  }
  translateDocument();
}

document.querySelector("#new-game").addEventListener("click", startNewGame);
document.querySelector("#start-puzzle").addEventListener("click", startPuzzle);
document.querySelector(".puzzle-link").addEventListener("click", startPuzzle);
document.querySelector("#mode-local").addEventListener("click", () => changeOpponentMode("local"));
document.querySelector("#mode-bot").addEventListener("click", () => changeOpponentMode("bot"));
document.querySelector("#mode-online").addEventListener("click", () => changeOpponentMode("online"));
document.querySelector("#find-match").addEventListener("click", findOnlineMatch);
document.querySelector("#cancel-match").addEventListener("click", cancelOnlineMatchmaking);
document.querySelector("#show-leaderboard").addEventListener("click", toggleLeaderboard);
document.querySelector("#resign-game").addEventListener("click", () => {
  if (!gameSocket || gameSocket.readyState !== WebSocket.OPEN) {
    document.querySelector("#queue-status").textContent = "Нет соединения с партией.";
    translateDocument();
    return;
  }
  gameSocket.send(JSON.stringify({ action: "resign" }));
});
document.querySelector("#human-color").addEventListener("change", (event) => {
  humanColor = event.target.value;
  localStorage.setItem("chess-human-color", humanColor);
  engineError = null;
  startNewGame();
});
document.querySelector("#bot-difficulty").addEventListener("change", (event) => {
  if (!Object.hasOwn(difficultyProfiles, event.target.value)) return;
  botDifficulty = event.target.value;
  localStorage.setItem("chess-bot-difficulty", botDifficulty);
  render();
});
document.querySelector("#appearance-button").addEventListener("click", () => appearanceDialog.showModal());
languageSelect.value = currentLanguage;
languageSelect.addEventListener("change", () => {
  if (!supportedLanguages.has(languageSelect.value)) return;
  applyLanguagePreference(languageSelect.value);
  render();
  saveLanguagePreference();
});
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
    translateDocument();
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
translateDocument();
