const STORAGE_KEY = "studynest.v1";

const ranks = [
  { name: "Seedling Scholar", emoji: "🌱", hours: 0 },
  { name: "Cozy Learner", emoji: "🧸", hours: 5 },
  { name: "Focus Fox", emoji: "🦊", hours: 15 },
  { name: "Study Sprout", emoji: "🌿", hours: 30 },
  { name: "Exam Knight", emoji: "🛡️", hours: 60 },
  { name: "Knowledge Mage", emoji: "🪄", hours: 100 },
  { name: "Academic Royalty", emoji: "👑", hours: 175 },
  { name: "Legendary Scholar", emoji: "🌌", hours: 300 },
];

const backgrounds = [
  { id: "cozy-cafe", name: "Cozy Cafe", className: "bg-cozy-cafe", price: 0, description: "Warm lights, coffee energy and soft focus." },
  { id: "library", name: "Old Money Library", className: "bg-library", price: 120, description: "Dark wood, golden lamps and elite study vibes." },
  { id: "sakura", name: "Sakura Desk", className: "bg-sakura", price: 160, description: "Pink petals and soft spring motivation." },
  { id: "ocean", name: "Ocean Window", className: "bg-ocean", price: 180, description: "Fresh blue focus with calm sea air." },
  { id: "dark-academia", name: "Dark Academia", className: "bg-dark-academia", price: 240, description: "Candlelight, prestige and exam-war energy." },
  { id: "space", name: "Starry Study", className: "bg-space", price: 320, description: "Cosmic room for legendary scholars." },
];

const petCatalog = [
  { id: "mochi", name: "Mochi", emoji: "🐱", price: 0, rarity: "Starter", description: "A soft cat who naps beside your timer." },
  { id: "boba", name: "Boba", emoji: "🐶", price: 180, rarity: "Common", description: "A puppy who celebrates every goal." },
  { id: "nori", name: "Nori", emoji: "🐸", price: 220, rarity: "Common", description: "A frog who believes in tiny progress." },
  { id: "lumi", name: "Lumi", emoji: "🐧", price: 260, rarity: "Rare", description: "A penguin who keeps cool under exam pressure." },
  { id: "ember", name: "Ember", emoji: "🐉", price: 480, rarity: "Epic", description: "A baby dragon for hard-mode study sessions." },
  { id: "nova", name: "Nova", emoji: "🦉", price: 620, rarity: "Legendary", description: "A wise owl that loves late-night notes." },
];

const itemCatalog = [
  { id: "strawberry-milk", name: "Strawberry Milk", emoji: "🥛", price: 20, type: "food", description: "+8 pet happiness" },
  { id: "sushi-snack", name: "Sushi Snack", emoji: "🍣", price: 35, type: "food", description: "+15 pet happiness" },
  { id: "star-ball", name: "Star Ball", emoji: "⭐", price: 45, type: "toy", description: "+12 pet energy" },
  { id: "tiny-crown", name: "Tiny Crown", emoji: "👑", price: 90, type: "toy", description: "Your pet feels iconic" },
  { id: "cozy-blanket", name: "Cozy Blanket", emoji: "🧺", price: 120, type: "toy", description: "Perfect for break time" },
];

const defaultState = {
  user: {
    name: "Wish",
    aiPersona: "gentle",
    aiEndpoint: "",
  },
  social: {
    supabaseUrl: "",
    supabaseAnonKey: "",
    username: "",
    status: "Studying softly ✨",
    currentChatFriendId: null,
  },
  stats: {
    coins: 80,
    xp: 0,
    totalStudySeconds: 0,
    streak: 0,
    lastStudyDate: null,
  },
  selectedBackground: "cozy-cafe",
  ownedBackgrounds: ["cozy-cafe"],
  ownedPets: ["mochi"],
  activePets: ["mochi"],
  petStats: {
    mochi: { happiness: 70, energy: 70, level: 1 },
  },
  inventory: {
    "strawberry-milk": 1,
    "star-ball": 1,
  },
  goals: [
    { id: cryptoId(), text: "Start a 25 minute focus session", type: "study", done: false, createdAt: Date.now() },
    { id: cryptoId(), text: "Write one useful note today", type: "notes", done: false, createdAt: Date.now() },
  ],
  notebooks: [
    { id: "nb-physics", name: "PHYS1001", createdAt: Date.now() },
    { id: "nb-cits", name: "CITS1401", createdAt: Date.now() },
  ],
  notes: [
    {
      id: "note-waves",
      notebookId: "nb-physics",
      title: "Waves quick notes",
      content: "Standing waves happen when waves reflect and interfere to form nodes and antinodes. For a string fixed at both ends, the allowed wavelengths satisfy L = nλ/2. Wave speed is v = fλ. In exam answers, always define the harmonic, draw the node pattern, then use the equations clearly.",
      updatedAt: Date.now(),
    },
  ],
  activeNotebookId: "nb-physics",
  activeNoteId: "note-waves",
  rewards: [],
  achievements: {},
};

let state = loadState();
let activeShop = "pets";
let timer = {
  modeMinutes: 25,
  totalSeconds: 25 * 60,
  remainingSeconds: 25 * 60,
  elapsedSeconds: 0,
  running: false,
  intervalId: null,
  stopwatch: false,
};
let saveNoteTimeout = null;

let socialRuntime = {
  client: null,
  configKey: "",
  user: null,
  profile: null,
  friends: [],
  pendingRequests: [],
  sentRequests: [],
  messages: [],
  onlineIds: new Set(),
  presenceChannel: null,
  messageChannel: null,
  initialized: false,
};

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];

function cryptoId() {
  if (window.crypto?.randomUUID) return window.crypto.randomUUID();
  return `id-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function loadState() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return structuredClone(defaultState);
    const parsed = JSON.parse(saved);
    return mergeDeep(structuredClone(defaultState), parsed);
  } catch (error) {
    console.warn("Failed to load saved app state", error);
    return structuredClone(defaultState);
  }
}

function mergeDeep(base, saved) {
  if (!saved || typeof saved !== "object") return base;
  for (const key of Object.keys(saved)) {
    if (Array.isArray(saved[key])) base[key] = saved[key];
    else if (saved[key] && typeof saved[key] === "object" && base[key] && typeof base[key] === "object") {
      base[key] = mergeDeep(base[key], saved[key]);
    } else {
      base[key] = saved[key];
    }
  }
  return base;
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function formatTime(seconds) {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function formatHours(seconds) {
  const hours = seconds / 3600;
  if (hours < 1) return `${Math.floor(seconds / 60)}m`;
  return `${hours.toFixed(hours >= 10 ? 1 : 2)}h`;
}

function currentRankInfo() {
  const hours = state.stats.totalStudySeconds / 3600;
  let current = ranks[0];
  let next = ranks[1];
  for (let i = 0; i < ranks.length; i++) {
    if (hours >= ranks[i].hours) {
      current = ranks[i];
      next = ranks[i + 1] || null;
    }
  }
  const previousHours = current.hours;
  const nextHours = next ? next.hours : current.hours;
  const progress = next ? ((hours - previousHours) / (nextHours - previousHours)) * 100 : 100;
  return { current, next, progress: Math.max(0, Math.min(100, progress)), hours };
}

function renderAll() {
  applyBackground();
  renderProfile();
  renderTimer();
  renderPetsInRoom();
  renderBackgroundSelector();
  renderRank();
  renderGoals();
  renderNotes();
  renderShop();
  renderOwnedPets();
  renderRewards();
  renderSocial();
  renderSettings();
}

function renderProfile() {
  const name = state.user.name || "Bestie";
  const rank = currentRankInfo().current;
  const firstLetter = name.trim()[0]?.toUpperCase() || "B";
  const hour = new Date().getHours();
  const day = new Intl.DateTimeFormat("en", { weekday: "long", month: "short", day: "numeric" }).format(new Date());
  let greeting = "Good evening";
  if (hour < 12) greeting = "Good morning";
  else if (hour < 17) greeting = "Good afternoon";

  $("#profileAvatar").textContent = firstLetter;
  $("#profileName").textContent = name;
  $("#profileRank").textContent = rank.name;
  $("#greeting").textContent = `${greeting}, ${name === "Wish" ? "bestie" : name} ✨`;
  $("#todayText").textContent = `${day} focus session`;
  $("#coinCount").textContent = state.stats.coins;
  $("#xpCount").textContent = `${state.stats.xp} XP`;
  $("#streakCount").textContent = `${state.stats.streak}d`;
  $("#shopCoins").textContent = state.stats.coins;
}

function applyBackground() {
  const app = $("#app");
  backgrounds.forEach((bg) => app.classList.remove(bg.className));
  const bg = backgrounds.find((item) => item.id === state.selectedBackground) || backgrounds[0];
  app.classList.add(bg.className);
  $("#roomTitle").textContent = bg.name;
}

function renderBackgroundSelector() {
  const select = $("#backgroundSelect");
  select.innerHTML = "";
  for (const bg of backgrounds) {
    const option = document.createElement("option");
    option.value = bg.id;
    option.textContent = state.ownedBackgrounds.includes(bg.id) ? bg.name : `${bg.name} 🔒`;
    option.disabled = !state.ownedBackgrounds.includes(bg.id);
    option.selected = bg.id === state.selectedBackground;
    select.appendChild(option);
  }
}

function renderRank() {
  const { current, next, progress, hours } = currentRankInfo();
  $("#rankName").textContent = current.name;
  $("#rankBadge").textContent = current.emoji;
  $("#profileRank").textContent = current.name;
  $("#rankFill").style.width = `${progress}%`;
  if (next) {
    const remaining = Math.max(0, next.hours - hours);
    $("#rankProgressText").textContent = `${formatHours(state.stats.totalStudySeconds)} studied · ${remaining.toFixed(1)}h until ${next.name}`;
  } else {
    $("#rankProgressText").textContent = `${formatHours(state.stats.totalStudySeconds)} studied · max rank reached`;
  }
}

function renderPetsInRoom() {
  const petArea = $("#petArea");
  petArea.innerHTML = "";
  const active = state.activePets.length ? state.activePets : state.ownedPets.slice(0, 1);
  for (const petId of active.slice(0, 3)) {
    const pet = petCatalog.find((item) => item.id === petId);
    if (!pet) continue;
    const div = document.createElement("div");
    div.className = "pet";
    div.title = pet.name;
    div.textContent = pet.emoji;
    petArea.appendChild(div);
  }
}

function setPetSpeech(text) {
  $("#petSpeech").textContent = text;
}

function renderTimer() {
  $("#timerTime").textContent = timer.stopwatch ? formatTime(timer.elapsedSeconds) : formatTime(timer.remainingSeconds);
  const circle = $("#timerProgress");
  const circumference = 603;
  let progress = 0;
  if (timer.stopwatch) {
    progress = Math.min(1, (timer.elapsedSeconds % 1500) / 1500);
  } else {
    progress = timer.totalSeconds ? 1 - timer.remainingSeconds / timer.totalSeconds : 0;
  }
  circle.style.strokeDashoffset = `${circumference * (1 - progress)}`;
  $("#startPauseBtn").textContent = timer.running ? "Pause" : "Start";
  $$(".mode-btn").forEach((btn) => {
    btn.classList.toggle("active", Number(btn.dataset.minutes) === timer.modeMinutes);
  });
}

function configureTimer(minutes) {
  stopTimer();
  timer.modeMinutes = minutes;
  timer.stopwatch = minutes === 0;
  timer.totalSeconds = minutes * 60;
  timer.remainingSeconds = minutes * 60;
  timer.elapsedSeconds = 0;
  renderTimer();
}

function startTimer() {
  if (timer.running) return;
  timer.running = true;
  setPetSpeech(timer.stopwatch ? "I’ll keep count while you study ✨" : "I’m sitting quietly while you focus." );
  timer.intervalId = setInterval(() => {
    timer.elapsedSeconds += 1;
    if (!timer.stopwatch) {
      timer.remainingSeconds -= 1;
      if (timer.remainingSeconds <= 0) {
        completeStudySession(timer.totalSeconds, true);
        configureTimer(timer.modeMinutes);
        return;
      }
    }
    renderTimer();
  }, 1000);
  renderTimer();
}

function stopTimer() {
  timer.running = false;
  if (timer.intervalId) clearInterval(timer.intervalId);
  timer.intervalId = null;
  renderTimer();
}

function toggleTimer() {
  if (timer.running) {
    stopTimer();
    setPetSpeech("Breaks count too. Come back when you’re ready 💗");
  } else {
    startTimer();
  }
}

function completeStudySession(seconds = null, naturalFinish = false) {
  const studied = seconds ?? Math.max(timer.elapsedSeconds, timer.stopwatch ? timer.elapsedSeconds : timer.totalSeconds - timer.remainingSeconds);
  if (studied < 60) {
    toast("Study at least 1 minute to claim rewards ✨");
    return;
  }
  stopTimer();
  const minutes = Math.max(1, Math.round(studied / 60));
  const coins = Math.max(5, Math.round(minutes * 0.65));
  const xp = minutes;
  state.stats.totalStudySeconds += studied;
  state.stats.coins += coins;
  state.stats.xp += xp;
  updateStreak();
  improveActivePets(Math.min(20, Math.round(minutes / 3) + 5));
  addReward(`Focused for ${minutes} minute${minutes === 1 ? "" : "s"}`, `+${coins} coins · +${xp} XP · pets happier`);
  unlockAchievements();
  saveState();
  renderAll();
  setPetSpeech(naturalFinish ? `Timer complete! You earned ${coins} coins 🪙` : `Session saved! ${coins} coins for you bestie 🪙`);
  toast(`+${coins} coins, +${xp} XP`);
  configureTimer(timer.modeMinutes);
}

function updateStreak() {
  const today = new Date().toISOString().slice(0, 10);
  const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
  if (state.stats.lastStudyDate === today) return;
  if (state.stats.lastStudyDate === yesterday) state.stats.streak += 1;
  else state.stats.streak = 1;
  state.stats.lastStudyDate = today;
}

function improveActivePets(amount) {
  for (const id of state.activePets) {
    if (!state.petStats[id]) state.petStats[id] = { happiness: 50, energy: 50, level: 1 };
    state.petStats[id].happiness = Math.min(100, state.petStats[id].happiness + amount);
    state.petStats[id].energy = Math.min(100, state.petStats[id].energy + Math.round(amount / 2));
    state.petStats[id].level = 1 + Math.floor((state.stats.totalStudySeconds / 3600) / 5);
  }
}

function renderGoals() {
  const list = $("#goalsList");
  const preview = $("#goalPreview");
  list.innerHTML = "";
  preview.innerHTML = "";

  if (!state.goals.length) {
    preview.innerHTML = `<div class="preview-goal">No goals yet. Add one from the Goals page.</div>`;
  }

  state.goals.slice(0, 3).forEach((goal) => {
    const div = document.createElement("div");
    div.className = "preview-goal";
    div.textContent = `${goal.done ? "✅" : "📝"} ${goal.text}`;
    preview.appendChild(div);
  });

  for (const goal of state.goals.sort((a, b) => Number(a.done) - Number(b.done) || b.createdAt - a.createdAt)) {
    const card = document.createElement("div");
    card.className = `item-card ${goal.done ? "done" : ""}`;
    const details = document.createElement("div");
    const strong = document.createElement("strong");
    strong.textContent = goal.text;
    const p = document.createElement("p");
    p.textContent = `${goal.type} goal · ${goal.done ? "reward claimed" : "waiting for you"}`;
    details.append(strong, p);

    const actions = document.createElement("div");
    const doneBtn = document.createElement("button");
    doneBtn.className = goal.done ? "secondary-btn" : "primary-btn";
    doneBtn.textContent = goal.done ? "Done" : "Complete";
    doneBtn.disabled = goal.done;
    doneBtn.addEventListener("click", () => completeGoal(goal.id));
    const deleteBtn = document.createElement("button");
    deleteBtn.className = "ghost-btn";
    deleteBtn.textContent = "Delete";
    deleteBtn.addEventListener("click", () => deleteGoal(goal.id));
    actions.append(doneBtn, deleteBtn);
    card.append(details, actions);
    list.appendChild(card);
  }
}

function addGoal(text, type) {
  state.goals.unshift({ id: cryptoId(), text, type, done: false, createdAt: Date.now() });
  saveState();
  renderGoals();
  toast("Goal added 🎯");
}

function completeGoal(id) {
  const goal = state.goals.find((item) => item.id === id);
  if (!goal || goal.done) return;
  goal.done = true;
  const reward = goal.type === "exam" ? 45 : goal.type === "quiz" ? 30 : 22;
  state.stats.coins += reward;
  state.stats.xp += reward;
  addReward(`Completed goal`, `${goal.text} · +${reward} coins`);
  updateStreak();
  unlockAchievements();
  saveState();
  renderAll();
  setPetSpeech(`Goal crushed. I’m so proud of you 💫`);
  toast(`Goal complete: +${reward} coins`);
}

function deleteGoal(id) {
  state.goals = state.goals.filter((item) => item.id !== id);
  saveState();
  renderGoals();
}

function renderNotes() {
  const notebooksList = $("#notebooksList");
  const notesList = $("#notesList");
  notebooksList.innerHTML = "";
  notesList.innerHTML = "";

  if (!state.activeNotebookId && state.notebooks[0]) state.activeNotebookId = state.notebooks[0].id;

  for (const notebook of state.notebooks) {
    const row = document.createElement("div");
    row.className = "notebook-row";

    const btn = document.createElement("button");
    btn.className = `notebook-btn ${notebook.id === state.activeNotebookId ? "active" : ""}`;
    const count = state.notes.filter((note) => note.notebookId === notebook.id).length;
    btn.innerHTML = `<span></span><small></small>`;
    btn.querySelector("span").textContent = notebook.name;
    btn.querySelector("small").textContent = `${count} page${count === 1 ? "" : "s"}`;
    btn.addEventListener("click", () => {
      state.activeNotebookId = notebook.id;
      const firstNote = state.notes.find((note) => note.notebookId === notebook.id);
      state.activeNoteId = firstNote?.id || null;
      saveState();
      renderNotes();
    });

    const deleteBtn = document.createElement("button");
    deleteBtn.className = "delete-list-btn";
    deleteBtn.type = "button";
    deleteBtn.title = `Delete ${notebook.name}`;
    deleteBtn.setAttribute("aria-label", `Delete notebook ${notebook.name}`);
    deleteBtn.textContent = "🗑️";
    deleteBtn.addEventListener("click", () => deleteNotebook(notebook.id));

    row.append(btn, deleteBtn);
    notebooksList.appendChild(row);
  }

  const notebookNotes = state.notes.filter((note) => note.notebookId === state.activeNotebookId);
  for (const note of notebookNotes) {
    const row = document.createElement("div");
    row.className = "note-row";

    const btn = document.createElement("button");
    btn.className = `note-list-btn ${note.id === state.activeNoteId ? "active" : ""}`;
    btn.innerHTML = `<span></span><small></small>`;
    btn.querySelector("span").textContent = note.title || "Untitled";
    btn.querySelector("small").textContent = `updated ${new Date(note.updatedAt).toLocaleDateString()}`;
    btn.addEventListener("click", () => {
      state.activeNoteId = note.id;
      saveState();
      renderNotes();
    });

    const deleteBtn = document.createElement("button");
    deleteBtn.className = "delete-list-btn";
    deleteBtn.type = "button";
    deleteBtn.title = `Delete ${note.title || "Untitled"}`;
    deleteBtn.setAttribute("aria-label", `Delete page ${note.title || "Untitled"}`);
    deleteBtn.textContent = "🗑️";
    deleteBtn.addEventListener("click", () => deleteNote(note.id));

    row.append(btn, deleteBtn);
    notesList.appendChild(row);
  }

  const activeNote = getActiveNote();
  $("#activeNoteTitle").value = activeNote?.title || "";
  $("#noteEditor").value = activeNote?.content || "";
  $("#noteEditor").disabled = !activeNote;
  $("#activeNoteTitle").disabled = !activeNote;
  $("#currentNoteTitle").textContent = activeNote?.title || "No note selected";
  $("#currentNotePreview").textContent = activeNote?.content ? trimText(activeNote.content, 180) : "Open the notes drawer to create notebooks and write unlimited pages.";
}

function getActiveNote() {
  return state.notes.find((note) => note.id === state.activeNoteId) || null;
}

function addNotebook(name) {
  const notebook = { id: cryptoId(), name, createdAt: Date.now() };
  state.notebooks.unshift(notebook);
  state.activeNotebookId = notebook.id;
  state.activeNoteId = null;
  saveState();
  renderNotes();
  toast("Notebook created 📚");
}

function deleteNotebook(id) {
  const notebook = state.notebooks.find((item) => item.id === id);
  if (!notebook) return;
  const noteCount = state.notes.filter((note) => note.notebookId === id).length;
  const message = noteCount
    ? `Delete “${notebook.name}” and its ${noteCount} page${noteCount === 1 ? "" : "s"}? This cannot be undone.`
    : `Delete “${notebook.name}”? This cannot be undone.`;
  if (!window.confirm(message)) return;

  state.notebooks = state.notebooks.filter((item) => item.id !== id);
  state.notes = state.notes.filter((note) => note.notebookId !== id);

  if (state.activeNotebookId === id) {
    const nextNotebook = state.notebooks[0] || null;
    state.activeNotebookId = nextNotebook?.id || null;
    const nextNote = nextNotebook ? state.notes.find((note) => note.notebookId === nextNotebook.id) : null;
    state.activeNoteId = nextNote?.id || null;
  } else if (state.activeNoteId && !state.notes.some((note) => note.id === state.activeNoteId)) {
    state.activeNoteId = null;
  }

  saveState();
  renderNotes();
  toast("Notebook deleted 🗑️");
}

function addNote(title) {
  if (!state.activeNotebookId) {
    addNotebook("My Notebook");
  }
  const note = {
    id: cryptoId(),
    notebookId: state.activeNotebookId,
    title,
    content: "",
    updatedAt: Date.now(),
  };
  state.notes.unshift(note);
  state.activeNoteId = note.id;
  saveState();
  renderNotes();
  toast("Note page created ✍️");
}

function deleteNote(id) {
  const note = state.notes.find((item) => item.id === id);
  if (!note) return;
  if (!window.confirm(`Delete page “${note.title || "Untitled"}”? This cannot be undone.`)) return;

  const notebookId = note.notebookId;
  state.notes = state.notes.filter((item) => item.id !== id);

  if (state.activeNoteId === id) {
    const nextNote = state.notes.find((item) => item.notebookId === notebookId) || null;
    state.activeNoteId = nextNote?.id || null;
  }

  saveState();
  renderNotes();
  toast("Page deleted 🗑️");
}

function saveActiveNote() {
  const activeNote = getActiveNote();
  if (!activeNote) return;
  activeNote.title = $("#activeNoteTitle").value.trim() || "Untitled";
  activeNote.content = $("#noteEditor").value;
  activeNote.updatedAt = Date.now();
  saveState();
  renderCurrentNotePreviewOnly();
}

function renderCurrentNotePreviewOnly() {
  const activeNote = getActiveNote();
  $("#currentNoteTitle").textContent = activeNote?.title || "No note selected";
  $("#currentNotePreview").textContent = activeNote?.content ? trimText(activeNote.content, 180) : "Open the notes drawer to create notebooks and write unlimited pages.";
}

function renderOwnedPets() {
  const grid = $("#ownedPetsGrid");
  grid.innerHTML = "";
  for (const petId of state.ownedPets) {
    const pet = petCatalog.find((item) => item.id === petId);
    const stats = state.petStats[petId] || { happiness: 50, energy: 50, level: 1 };
    const card = document.createElement("article");
    card.className = "shop-card";
    card.innerHTML = `
      <div class="shop-icon">${pet.emoji}</div>
      <h3>${pet.name}</h3>
      <p>${pet.rarity} · Level ${stats.level}<br>Happiness ${stats.happiness}/100 · Energy ${stats.energy}/100</p>
      <footer></footer>
    `;
    const footer = card.querySelector("footer");
    const activeBtn = document.createElement("button");
    activeBtn.className = state.activePets.includes(petId) ? "secondary-btn" : "primary-btn";
    activeBtn.textContent = state.activePets.includes(petId) ? "In room" : "Add to room";
    activeBtn.addEventListener("click", () => toggleActivePet(petId));
    const feedBtn = document.createElement("button");
    feedBtn.className = "ghost-btn";
    feedBtn.textContent = "Feed/play";
    feedBtn.addEventListener("click", () => useAnyPetItem(petId));
    footer.append(activeBtn, feedBtn);
    grid.appendChild(card);
  }
}

function toggleActivePet(petId) {
  if (state.activePets.includes(petId)) {
    if (state.activePets.length > 1) state.activePets = state.activePets.filter((id) => id !== petId);
  } else {
    state.activePets.push(petId);
    state.activePets = state.activePets.slice(-3);
  }
  saveState();
  renderAll();
}

function useAnyPetItem(petId) {
  const itemId = Object.keys(state.inventory).find((id) => state.inventory[id] > 0);
  if (!itemId) {
    toast("Buy food or toys from the shop first 🛍️");
    return;
  }
  state.inventory[itemId] -= 1;
  if (!state.petStats[petId]) state.petStats[petId] = { happiness: 50, energy: 50, level: 1 };
  state.petStats[petId].happiness = Math.min(100, state.petStats[petId].happiness + 15);
  state.petStats[petId].energy = Math.min(100, state.petStats[petId].energy + 8);
  const pet = petCatalog.find((item) => item.id === petId);
  const item = itemCatalog.find((item) => item.id === itemId);
  setPetSpeech(`${pet.name} loved the ${item.name}!`);
  addReward(`Used ${item.name}`, `${pet.name} got happier`);
  saveState();
  renderAll();
}

function renderShop() {
  $("#shopCoins").textContent = state.stats.coins;
  $$(".shop-tab").forEach((tab) => tab.classList.toggle("active", tab.dataset.shop === activeShop));
  const grid = $("#shopGrid");
  grid.innerHTML = "";
  const data = activeShop === "pets" ? petCatalog : activeShop === "items" ? itemCatalog : backgrounds;

  for (const item of data) {
    const owned = activeShop === "pets"
      ? state.ownedPets.includes(item.id)
      : activeShop === "backgrounds"
        ? state.ownedBackgrounds.includes(item.id)
        : false;
    const card = document.createElement("article");
    card.className = "shop-card";
    const icon = activeShop === "backgrounds" ? "🖼️" : item.emoji;
    const extra = activeShop === "items" && state.inventory[item.id] ? `Owned: ${state.inventory[item.id]}` : owned ? "Owned" : `${item.price} coins`;
    card.innerHTML = `
      <div class="shop-icon">${icon}</div>
      <h3>${item.name}</h3>
      <p>${item.description || item.rarity || "A cozy unlockable item."}</p>
      <footer><span class="price">${extra}</span></footer>
    `;
    const footer = card.querySelector("footer");
    const button = document.createElement("button");
    button.className = owned ? "secondary-btn" : "primary-btn";
    button.textContent = owned ? (activeShop === "backgrounds" ? "Use" : "Owned") : "Buy";
    button.disabled = owned && activeShop === "pets";
    button.addEventListener("click", () => buyShopItem(activeShop, item.id));
    footer.appendChild(button);
    grid.appendChild(card);
  }
}

function buyShopItem(category, id) {
  const catalog = category === "pets" ? petCatalog : category === "items" ? itemCatalog : backgrounds;
  const item = catalog.find((entry) => entry.id === id);
  if (!item) return;

  if (category === "backgrounds" && state.ownedBackgrounds.includes(id)) {
    state.selectedBackground = id;
    saveState();
    renderAll();
    toast(`${item.name} applied`);
    return;
  }

  if (category === "pets" && state.ownedPets.includes(id)) return;

  if (state.stats.coins < item.price) {
    toast("Not enough coins yet. Time to study ✨");
    return;
  }

  state.stats.coins -= item.price;
  if (category === "pets") {
    state.ownedPets.push(id);
    state.petStats[id] = { happiness: 60, energy: 60, level: 1 };
    setPetSpeech(`${item.name} joined your study room!`);
  } else if (category === "items") {
    state.inventory[id] = (state.inventory[id] || 0) + 1;
  } else {
    state.ownedBackgrounds.push(id);
    state.selectedBackground = id;
  }
  addReward(`Bought ${item.name}`, `-${item.price} coins`);
  saveState();
  renderAll();
  toast(`${item.name} unlocked`);
}

function renderRewards() {
  const grid = $("#achievementGrid");
  grid.innerHTML = "";
  const totalHours = state.stats.totalStudySeconds / 3600;
  const achievements = [
    { id: "first-session", icon: "🌟", name: "First Focus", desc: "Complete your first study session", unlocked: state.achievements["first-session"] || totalHours > 0 },
    { id: "five-hours", icon: "🌱", name: "5 Hour Bloom", desc: "Study for 5 total hours", unlocked: totalHours >= 5 },
    { id: "pet-parent", icon: "🐾", name: "Pet Parent", desc: "Own two or more pets", unlocked: state.ownedPets.length >= 2 },
    { id: "goal-crusher", icon: "🎯", name: "Goal Crusher", desc: "Complete five goals", unlocked: state.achievements["goal-crusher"] || state.goals.filter((g) => g.done).length >= 5 },
    { id: "royal-room", icon: "👑", name: "Decorator", desc: "Unlock three backgrounds", unlocked: state.ownedBackgrounds.length >= 3 },
    { id: "streak-7", icon: "🔥", name: "7 Day Flame", desc: "Reach a 7 day streak", unlocked: state.stats.streak >= 7 },
  ];
  for (const ach of achievements) {
    const card = document.createElement("article");
    card.className = "achievement-card";
    card.style.opacity = ach.unlocked ? "1" : ".55";
    card.innerHTML = `<div class="shop-icon">${ach.unlocked ? ach.icon : "🔒"}</div><h3>${ach.name}</h3><p>${ach.desc}</p>`;
    grid.appendChild(card);
  }

  const log = $("#rewardLog");
  log.innerHTML = "";
  if (!state.rewards.length) {
    log.innerHTML = `<div class="item-card"><strong>No rewards yet</strong><p>Finish a session or goal to fill this area.</p></div>`;
  }
  for (const reward of state.rewards.slice(0, 20)) {
    const div = document.createElement("div");
    div.className = "item-card";
    const date = new Date(reward.createdAt).toLocaleString([], { dateStyle: "medium", timeStyle: "short" });
    div.innerHTML = `<div><strong></strong><p></p></div>`;
    div.querySelector("strong").textContent = reward.title;
    div.querySelector("p").textContent = `${reward.detail} · ${date}`;
    log.appendChild(div);
  }
}

function addReward(title, detail) {
  state.rewards.unshift({ id: cryptoId(), title, detail, createdAt: Date.now() });
}

function unlockAchievements() {
  if (state.stats.totalStudySeconds > 0 && !state.achievements["first-session"]) {
    state.achievements["first-session"] = true;
    state.stats.coins += 25;
    addReward("Achievement unlocked: First Focus", "+25 bonus coins");
  }
  if (state.goals.filter((g) => g.done).length >= 5 && !state.achievements["goal-crusher"]) {
    state.achievements["goal-crusher"] = true;
    state.stats.coins += 60;
    addReward("Achievement unlocked: Goal Crusher", "+60 bonus coins");
  }
}


function isSocialConfigured() {
  return Boolean(state.social?.supabaseUrl && state.social?.supabaseAnonKey);
}

function getSocialConfigKey() {
  return `${state.social?.supabaseUrl || ""}|${state.social?.supabaseAnonKey || ""}`;
}

function getSupabaseClient() {
  if (!isSocialConfigured()) return null;
  if (!window.supabase?.createClient) {
    toast("Supabase script did not load. Check your internet connection.");
    return null;
  }
  const key = getSocialConfigKey();
  if (socialRuntime.client && socialRuntime.configKey === key) return socialRuntime.client;

  socialRuntime.client = window.supabase.createClient(state.social.supabaseUrl, state.social.supabaseAnonKey);
  socialRuntime.configKey = key;
  socialRuntime.initialized = false;
  return socialRuntime.client;
}

async function initializeSocial() {
  const client = getSupabaseClient();
  if (!client) {
    socialRuntime.user = null;
    socialRuntime.profile = null;
    renderSocial();
    return;
  }

  if (!socialRuntime.initialized) {
    socialRuntime.initialized = true;
    client.auth.onAuthStateChange(async (_event, session) => {
      socialRuntime.user = session?.user || null;
      if (socialRuntime.user) {
        await ensureOnlineProfile();
        await startPresence();
        await subscribeToMessages();
        await loadSocialData();
      } else {
        stopPresence();
        stopMessageSubscription();
        socialRuntime.profile = null;
        socialRuntime.friends = [];
        socialRuntime.pendingRequests = [];
        socialRuntime.sentRequests = [];
        socialRuntime.messages = [];
      }
      renderSocial();
    });
  }

  const { data, error } = await client.auth.getSession();
  if (error) console.warn("Could not read Supabase session", error);
  socialRuntime.user = data?.session?.user || null;
  if (socialRuntime.user) {
    await ensureOnlineProfile();
    await startPresence();
    await subscribeToMessages();
    await loadSocialData();
  }
  renderSocial();
}

function renderSocial() {
  const configured = isSocialConfigured();
  const user = socialRuntime.user;
  const profile = socialRuntime.profile;

  if ($("#supabaseUrlInput")) $("#supabaseUrlInput").value = state.social?.supabaseUrl || "";
  if ($("#supabaseAnonKeyInput")) $("#supabaseAnonKeyInput").value = state.social?.supabaseAnonKey || "";

  const statusText = $("#socialConnectionText");
  if (statusText) {
    if (!configured) statusText.textContent = "Local mode. Add Supabase settings to enable friends, online status and chat.";
    else if (!user) statusText.textContent = "Connected to Supabase. Log in or create an account to go online.";
    else statusText.textContent = `Online as @${profile?.username || state.social.username || "study_buddy"}. Friends can see you when this tab is open.`;
  }

  const authPanel = $("#authPanel");
  const profilePanel = $("#onlineProfilePanel");
  if (authPanel) authPanel.style.display = configured && !user ? "block" : configured ? "none" : "block";
  if (profilePanel) profilePanel.style.display = configured && user ? "block" : "block";

  if ($("#onlineAvatar")) $("#onlineAvatar").textContent = (profile?.display_name || state.user.name || "B").trim()[0]?.toUpperCase() || "B";
  if ($("#onlineDisplayName")) $("#onlineDisplayName").textContent = profile?.display_name || (user ? state.user.name : "Not logged in");
  if ($("#onlineEmailText")) $("#onlineEmailText").textContent = user?.email || "Connect Supabase and log in.";
  if ($("#onlineUsernameInput")) $("#onlineUsernameInput").value = profile?.username || state.social?.username || "";
  if ($("#onlineStatusInput")) $("#onlineStatusInput").value = profile?.status || state.social?.status || "Studying softly ✨";

  renderPendingRequests();
  renderFriendsList();
  renderChat();
}

function renderPendingRequests() {
  const box = $("#pendingRequests");
  if (!box) return;
  box.innerHTML = "";
  if (!isSocialConfigured()) {
    box.innerHTML = `<div class="item-card"><div><strong>Online mode not connected</strong><p>Add Supabase settings first.</p></div></div>`;
    return;
  }
  if (!socialRuntime.user) {
    box.innerHTML = `<div class="item-card"><div><strong>Log in needed</strong><p>Create an account to accept friend requests.</p></div></div>`;
    return;
  }
  if (!socialRuntime.pendingRequests.length) {
    box.innerHTML = `<div class="item-card"><div><strong>No pending requests</strong><p>Your study room is peaceful rn.</p></div></div>`;
    return;
  }
  for (const request of socialRuntime.pendingRequests) {
    const profile = request.requesterProfile || {};
    const div = document.createElement("div");
    div.className = "item-card friend-card";
    const info = document.createElement("div");
    info.innerHTML = `<strong></strong><p></p>`;
    info.querySelector("strong").textContent = profile.display_name || profile.username || "Study buddy";
    info.querySelector("p").textContent = `@${profile.username || "unknown"} wants to be friends`;
    const btn = document.createElement("button");
    btn.className = "primary-btn tiny-btn";
    btn.textContent = "Accept";
    btn.addEventListener("click", () => acceptFriendRequest(request.id));
    div.append(info, btn);
    box.appendChild(div);
  }
}

function renderFriendsList() {
  const box = $("#friendsList");
  if (!box) return;
  box.innerHTML = "";
  if (!isSocialConfigured()) {
    box.innerHTML = `<div class="item-card"><div><strong>Demo preview</strong><p>Once Supabase is connected, friends and online dots show here.</p></div></div>`;
    return;
  }
  if (!socialRuntime.user) {
    box.innerHTML = `<div class="item-card"><div><strong>Not logged in</strong><p>Log in to add friends and chat.</p></div></div>`;
    return;
  }
  if (!socialRuntime.friends.length) {
    box.innerHTML = `<div class="item-card"><div><strong>No friends yet</strong><p>Add someone by @username or email.</p></div></div>`;
    return;
  }
  for (const friend of socialRuntime.friends) {
    const isSelected = state.social.currentChatFriendId === friend.id;
    const isOnline = socialRuntime.onlineIds.has(friend.id);
    const button = document.createElement("button");
    button.className = `friend-list-btn ${isSelected ? "active" : ""}`;
    button.innerHTML = `<span class="online-dot ${isOnline ? "online" : ""}"></span><span><strong></strong><small></small></span>`;
    button.querySelector("strong").textContent = friend.display_name || friend.username || "Study buddy";
    button.querySelector("small").textContent = `${isOnline ? "Online" : "Offline"} · @${friend.username || "unknown"}`;
    button.addEventListener("click", async () => {
      state.social.currentChatFriendId = friend.id;
      saveState();
      await loadMessagesForSelectedFriend();
      renderSocial();
    });
    box.appendChild(button);
  }
}

function renderChat() {
  const header = $("#chatHeader");
  const messages = $("#chatMessages");
  if (!header || !messages) return;
  messages.innerHTML = "";
  const friend = getSelectedFriend();
  if (!isSocialConfigured()) {
    header.innerHTML = `<div><p class="eyebrow">Direct messages</p><h3>Connect online mode</h3></div>`;
    messages.innerHTML = `<div class="empty-chat">Add Supabase settings, create accounts, then this becomes live chat.</div>`;
    return;
  }
  if (!socialRuntime.user) {
    header.innerHTML = `<div><p class="eyebrow">Direct messages</p><h3>Log in first</h3></div>`;
    messages.innerHTML = `<div class="empty-chat">Your messages are private to your account after login.</div>`;
    return;
  }
  if (!friend) {
    header.innerHTML = `<div><p class="eyebrow">Direct messages</p><h3>Choose a friend</h3></div>`;
    messages.innerHTML = `<div class="empty-chat">Select a friend from the left to start texting.</div>`;
    return;
  }
  const isOnline = socialRuntime.onlineIds.has(friend.id);
  header.innerHTML = `<div><p class="eyebrow">Direct messages</p><h3></h3><small class="chat-status"></small></div>`;
  header.querySelector("h3").textContent = friend.display_name || friend.username || "Study buddy";
  header.querySelector(".chat-status").textContent = `${isOnline ? "🟢 Online" : "⚪ Offline"} · @${friend.username || "unknown"}`;

  if (!socialRuntime.messages.length) {
    messages.innerHTML = `<div class="empty-chat">No messages yet. Send a cute study text ✨</div>`;
    return;
  }
  for (const message of socialRuntime.messages) {
    const bubble = document.createElement("div");
    const mine = message.sender_id === socialRuntime.user.id;
    bubble.className = `chat-bubble ${mine ? "mine" : "theirs"}`;
    const body = document.createElement("p");
    body.textContent = message.body;
    const time = document.createElement("small");
    time.textContent = new Date(message.created_at || Date.now()).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    bubble.append(body, time);
    messages.appendChild(bubble);
  }
  messages.scrollTop = messages.scrollHeight;
}

function getSelectedFriend() {
  return socialRuntime.friends.find((friend) => friend.id === state.social.currentChatFriendId) || null;
}

async function saveSocialConfig() {
  state.social.supabaseUrl = $("#supabaseUrlInput").value.trim();
  state.social.supabaseAnonKey = $("#supabaseAnonKeyInput").value.trim();
  saveState();
  toast("Online settings saved");
  await initializeSocial();
}

async function handleSocialSignup(event) {
  event.preventDefault();
  const client = getSupabaseClient();
  if (!client) return;
  const email = $("#signupEmail").value.trim();
  const password = $("#signupPassword").value;
  const username = slugifyUsername($("#signupUsername").value.trim() || email.split("@")[0]);
  if (!email || !password || !username) return toast("Fill email, password and username.");
  state.social.username = username;
  saveState();
  const { data, error } = await client.auth.signUp({
    email,
    password,
    options: { data: { username, display_name: state.user.name || username } },
  });
  if (error) return toast(error.message);
  if (!data.session) toast("Account created. Check your email if confirmation is enabled.");
  else toast("Account created and logged in ✨");
  await initializeSocial();
}

async function handleSocialLogin(event) {
  event.preventDefault();
  const client = getSupabaseClient();
  if (!client) return;
  const email = $("#loginEmail").value.trim();
  const password = $("#loginPassword").value;
  if (!email || !password) return toast("Enter your email and password.");
  const { error } = await client.auth.signInWithPassword({ email, password });
  if (error) return toast(error.message);
  toast("Logged in. You are online 🟢");
  await initializeSocial();
}

async function logoutSocial() {
  const client = getSupabaseClient();
  if (!client) return;
  stopPresence();
  await client.auth.signOut();
  socialRuntime.user = null;
  socialRuntime.profile = null;
  socialRuntime.friends = [];
  socialRuntime.messages = [];
  renderSocial();
  toast("Logged out");
}

function slugifyUsername(value) {
  return (value || "study_buddy")
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, "_")
    .replace(/_+/g, "_")
    .replace(/^_|_$/g, "")
    .slice(0, 24) || `buddy_${Math.floor(Math.random() * 9999)}`;
}

async function ensureOnlineProfile() {
  const client = getSupabaseClient();
  const user = socialRuntime.user;
  if (!client || !user) return;
  const fallbackUsername = slugifyUsername(state.social.username || user.user_metadata?.username || user.email?.split("@")[0]);
  const fallbackDisplay = state.user.name || user.user_metadata?.display_name || fallbackUsername;
  let { data: profile, error } = await client.from("profiles").select("id,email,username,display_name,status,created_at").eq("id", user.id).maybeSingle();
  if (error && error.code !== "PGRST116") console.warn("Profile lookup failed", error);
  if (!profile) {
    const { data, error: upsertError } = await client.from("profiles").upsert({
      id: user.id,
      email: user.email,
      username: fallbackUsername,
      display_name: fallbackDisplay,
      status: state.social.status || "Studying softly ✨",
    }).select("id,email,username,display_name,status,created_at").single();
    if (upsertError) {
      console.warn("Profile create failed", upsertError);
      toast(upsertError.message);
      return;
    }
    profile = data;
  }
  socialRuntime.profile = profile;
  state.social.username = profile.username || fallbackUsername;
  state.social.status = profile.status || state.social.status;
  saveState();
}

async function saveOnlineProfile() {
  const client = getSupabaseClient();
  const user = socialRuntime.user;
  if (!client || !user) return toast("Log in first.");
  const username = slugifyUsername($("#onlineUsernameInput").value.trim());
  const status = $("#onlineStatusInput").value.trim() || "Studying softly ✨";
  const { data, error } = await client.from("profiles").update({
    username,
    display_name: state.user.name || username,
    status,
    updated_at: new Date().toISOString(),
  }).eq("id", user.id).select("id,email,username,display_name,status,created_at").single();
  if (error) return toast(error.message);
  socialRuntime.profile = data;
  state.social.username = username;
  state.social.status = status;
  saveState();
  await startPresence(true);
  renderSocial();
  toast("Online profile saved ✨");
}

async function loadSocialData() {
  const client = getSupabaseClient();
  const user = socialRuntime.user;
  if (!client || !user) return;

  const { data: friendRows, error: friendsError } = await client.from("user_friends").select("friend_id, created_at").eq("owner_id", user.id).order("created_at", { ascending: false });
  if (friendsError) console.warn("Friends load failed", friendsError);
  const friendIds = (friendRows || []).map((row) => row.friend_id);
  socialRuntime.friends = await fetchProfilesByIds(friendIds);
  if (!state.social.currentChatFriendId && socialRuntime.friends.length) state.social.currentChatFriendId = socialRuntime.friends[0].id;
  if (state.social.currentChatFriendId && !socialRuntime.friends.some((f) => f.id === state.social.currentChatFriendId)) {
    state.social.currentChatFriendId = socialRuntime.friends[0]?.id || null;
  }

  const { data: pendingRows, error: pendingError } = await client.from("friend_requests").select("id, requester_id, receiver_id, status, created_at").eq("receiver_id", user.id).eq("status", "pending").order("created_at", { ascending: false });
  if (pendingError) console.warn("Pending requests load failed", pendingError);
  const requesterProfiles = await fetchProfilesByIds((pendingRows || []).map((row) => row.requester_id));
  socialRuntime.pendingRequests = (pendingRows || []).map((row) => ({ ...row, requesterProfile: requesterProfiles.find((p) => p.id === row.requester_id) }));

  await loadMessagesForSelectedFriend();
  saveState();
  renderSocial();
}

async function fetchProfilesByIds(ids) {
  const unique = [...new Set((ids || []).filter(Boolean))];
  if (!unique.length) return [];
  const client = getSupabaseClient();
  const { data, error } = await client.from("profiles").select("id,email,username,display_name,status,created_at").in("id", unique);
  if (error) {
    console.warn("Profile list failed", error);
    return [];
  }
  return data || [];
}

async function sendFriendRequest(event) {
  event.preventDefault();
  const client = getSupabaseClient();
  const user = socialRuntime.user;
  if (!client || !user) return toast("Log in first.");
  let term = $("#friendSearchInput").value.trim();
  if (!term) return;
  term = term.replace(/^@/, "").toLowerCase();
  let target = null;
  let result = await client.from("profiles").select("id,email,username,display_name").eq("username", term).maybeSingle();
  if (result.data) target = result.data;
  if (!target && term.includes("@")) {
    result = await client.from("profiles").select("id,email,username,display_name").eq("email", term).maybeSingle();
    if (result.data) target = result.data;
  }
  if (!target) return toast("No user found. Ask them to create an account first.");
  if (target.id === user.id) return toast("Bestie, that is you 😭");
  if (socialRuntime.friends.some((friend) => friend.id === target.id)) return toast("You are already friends.");

  const { error } = await client.from("friend_requests").upsert({ requester_id: user.id, receiver_id: target.id, status: "pending" }, { onConflict: "requester_id,receiver_id" });
  if (error) return toast(error.message);
  $("#friendSearchInput").value = "";
  toast(`Friend request sent to @${target.username}`);
}

async function acceptFriendRequest(requestId) {
  const client = getSupabaseClient();
  const user = socialRuntime.user;
  if (!client || !user) return;
  const request = socialRuntime.pendingRequests.find((row) => row.id === requestId);
  if (!request) return;
  const { error: updateError } = await client.from("friend_requests").update({ status: "accepted", responded_at: new Date().toISOString() }).eq("id", requestId).eq("receiver_id", user.id);
  if (updateError) return toast(updateError.message);
  const { error: insertError } = await client.from("user_friends").upsert([
    { owner_id: user.id, friend_id: request.requester_id },
    { owner_id: request.requester_id, friend_id: user.id },
  ], { onConflict: "owner_id,friend_id" });
  if (insertError) return toast(insertError.message);
  toast("Friend added ✨");
  await loadSocialData();
}

async function loadMessagesForSelectedFriend() {
  const client = getSupabaseClient();
  const user = socialRuntime.user;
  const friendId = state.social.currentChatFriendId;
  if (!client || !user || !friendId) {
    socialRuntime.messages = [];
    return;
  }
  const filter = `and(sender_id.eq.${user.id},receiver_id.eq.${friendId}),and(sender_id.eq.${friendId},receiver_id.eq.${user.id})`;
  const { data, error } = await client.from("direct_messages").select("id,sender_id,receiver_id,body,created_at").or(filter).order("created_at", { ascending: true }).limit(120);
  if (error) {
    console.warn("Messages load failed", error);
    socialRuntime.messages = [];
    return;
  }
  socialRuntime.messages = data || [];
}

async function sendChatMessage(event) {
  event.preventDefault();
  const client = getSupabaseClient();
  const user = socialRuntime.user;
  const friend = getSelectedFriend();
  const input = $("#chatInput");
  const body = input.value.trim();
  if (!client || !user) return toast("Log in first.");
  if (!friend) return toast("Choose a friend first.");
  if (!body) return;
  input.value = "";
  const { error } = await client.from("direct_messages").insert({ sender_id: user.id, receiver_id: friend.id, body });
  if (error) {
    input.value = body;
    return toast(error.message);
  }
  await loadMessagesForSelectedFriend();
  renderSocial();
}

async function subscribeToMessages() {
  const client = getSupabaseClient();
  const user = socialRuntime.user;
  if (!client || !user || socialRuntime.messageChannel) return;
  socialRuntime.messageChannel = client
    .channel(`studynest-messages-${user.id}`)
    .on("postgres_changes", { event: "INSERT", schema: "public", table: "direct_messages" }, async (payload) => {
      const message = payload.new;
      if (message.sender_id === user.id || message.receiver_id === user.id) {
        await loadSocialData();
      }
    })
    .subscribe();
}

function stopMessageSubscription() {
  const client = getSupabaseClient();
  if (client && socialRuntime.messageChannel) client.removeChannel(socialRuntime.messageChannel);
  socialRuntime.messageChannel = null;
}

async function startPresence(forceRestart = false) {
  const client = getSupabaseClient();
  const user = socialRuntime.user;
  if (!client || !user) return;
  if (forceRestart) stopPresence();
  if (socialRuntime.presenceChannel) return;
  const channel = client.channel("studynest-online-room", { config: { presence: { key: user.id } } });
  channel.on("presence", { event: "sync" }, () => {
    const presenceState = channel.presenceState();
    socialRuntime.onlineIds = new Set(Object.keys(presenceState));
    renderSocial();
  });
  socialRuntime.presenceChannel = channel;
  channel.subscribe(async (status) => {
    if (status === "SUBSCRIBED") {
      await channel.track({
        user_id: user.id,
        username: socialRuntime.profile?.username || state.social.username,
        display_name: socialRuntime.profile?.display_name || state.user.name,
        status: socialRuntime.profile?.status || state.social.status,
        online_at: new Date().toISOString(),
      });
    }
  });
}

function stopPresence() {
  const client = getSupabaseClient();
  if (client && socialRuntime.presenceChannel) client.removeChannel(socialRuntime.presenceChannel);
  socialRuntime.presenceChannel = null;
  socialRuntime.onlineIds = new Set();
}

function renderSettings() {
  $("#displayNameInput").value = state.user.name;
  $("#aiPersonaSelect").value = state.user.aiPersona;
  $("#aiEndpointInput").value = state.user.aiEndpoint;
}

function saveSettings() {
  state.user.name = $("#displayNameInput").value.trim() || "Bestie";
  state.user.aiPersona = $("#aiPersonaSelect").value;
  state.user.aiEndpoint = $("#aiEndpointInput").value.trim();
  saveState();
  renderAll();
  toast("Settings saved ✨");
}

function openNotes() {
  $("#notesDrawer").classList.add("open");
  $("#notesDrawer").setAttribute("aria-hidden", "false");
  $("#drawerBackdrop").classList.add("show");
}

function closeNotes() {
  $("#notesDrawer").classList.remove("open");
  $("#notesDrawer").setAttribute("aria-hidden", "true");
  $("#drawerBackdrop").classList.remove("show");
}

function openAi() {
  $("#aiPanel").classList.add("open");
  $("#aiPanel").setAttribute("aria-hidden", "false");
  if (!$("#aiMessages").children.length) {
    addAiMessage("assistant", "Hi bestie ✨ I can explain your notes, create exam questions, make flashcards, or mark an answer. Open your notes drawer and I’ll use the current note as context.");
  }
}

function closeAi() {
  $("#aiPanel").classList.remove("open");
  $("#aiPanel").setAttribute("aria-hidden", "true");
}

function addAiMessage(role, text) {
  const box = $("#aiMessages");
  const msg = document.createElement("div");
  msg.className = `ai-message ${role}`;
  msg.textContent = text;
  box.appendChild(msg);
  box.scrollTop = box.scrollHeight;
}

async function handleAiSubmit(prompt) {
  const cleanPrompt = prompt.trim();
  if (!cleanPrompt) return;
  addAiMessage("user", cleanPrompt);
  $("#aiInput").value = "";
  const activeNote = getActiveNote();
  const context = activeNote ? `Current note title: ${activeNote.title}\nCurrent note content:\n${activeNote.content}` : "No active note selected.";
  addAiMessage("assistant", "Thinking with your study context... ✨");
  const placeholder = $("#aiMessages").lastElementChild;
  try {
    const response = await getAiResponse(cleanPrompt, context);
    placeholder.textContent = response;
  } catch (error) {
    console.error(error);
    placeholder.textContent = makeDemoAiResponse(cleanPrompt, context);
  }
}

async function getAiResponse(prompt, context) {
  if (!state.user.aiEndpoint) return makeDemoAiResponse(prompt, context);
  const res = await fetch(state.user.aiEndpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      prompt,
      context,
      persona: state.user.aiPersona,
      app: "StudyNest",
    }),
  });
  if (!res.ok) throw new Error(`AI endpoint failed with ${res.status}`);
  const data = await res.json();
  return data.answer || data.text || "The AI endpoint returned no answer.";
}

function makeDemoAiResponse(prompt, context) {
  const note = getActiveNote();
  const content = note?.content?.trim() || "";
  const lower = prompt.toLowerCase();
  const personaLine = getPersonaLine();

  if (lower.includes("flashcard")) {
    return `${personaLine}\n\nHere are flashcards from your current note:\n\n${generateFlashcards(content)}`;
  }
  if (lower.includes("exam") || lower.includes("question") || lower.includes("quiz")) {
    return `${personaLine}\n\nHere are exam-style questions from your current note:\n\n${generateExamQuestions(content)}`;
  }
  if (lower.includes("mark") || lower.includes("score") || lower.includes("answer")) {
    return `${personaLine}\n\nMarking feedback:\nScore: 3/5\nWhat is good: you have the main idea.\nWhat to improve: define the key term, include the equation or rule, and connect it directly to the situation.\nExam upgrade: write your answer in steps: definition → formula → substitution/application → final sentence.`;
  }
  if (lower.includes("summar") || lower.includes("notes")) {
    return `${personaLine}\n\nSummary of your current note:\n\n${summarizeText(content)}`;
  }

  return `${personaLine}\n\nBased on your current note, I would start here:\n\n${summarizeText(content)}\n\nFor your question: “${prompt}”\nTry answering it by first writing the definition, then the main equation/rule, then one exam-style sentence explaining why it matters. Press “Exam questions” and I’ll turn this into practice.`;
}

function getPersonaLine() {
  const persona = state.user.aiPersona;
  if (persona === "professor") return "Strict professor mode: I’ll be precise and mark gaps clearly.";
  if (persona === "exam") return "Exam coach mode: I’ll focus on marks, structure and common traps.";
  if (persona === "simple") return "Simple explainer mode: I’ll make this feel less scary.";
  return "Gentle bestie mode: you’re doing better than you think — let’s clean this up.";
}

function summarizeText(text) {
  if (!text.trim()) return "No note content yet. Write or paste notes first, then I can summarize them.";
  const sentences = text.replace(/\s+/g, " ").split(/(?<=[.!?])\s+/).filter(Boolean);
  const top = sentences.slice(0, 4);
  const keywords = extractKeywords(text).slice(0, 8);
  return `Key idea:\n- ${top.join("\n- ")}\n\nKeywords to remember:\n${keywords.map((word) => `- ${word}`).join("\n")}\n\nExam tip:\n- Turn each keyword into a definition + example + equation/rule if possible.`;
}

function generateFlashcards(text) {
  if (!text.trim()) return "Add note content first and I’ll generate flashcards from it.";
  const keywords = extractKeywords(text).slice(0, 6);
  return keywords.map((word, index) => `Card ${index + 1}\nFront: What should I remember about ${word}?\nBack: Define ${word}, explain why it matters, and connect it to the main topic in your note.`).join("\n\n");
}

function generateExamQuestions(text) {
  if (!text.trim()) return "Add note content first and I’ll create exam questions from it.";
  const keywords = extractKeywords(text).slice(0, 5);
  const base = keywords.length ? keywords : ["the main concept", "the key equation", "the process"];
  return base.map((word, index) => {
    const marks = index < 2 ? 4 : 6;
    return `Q${index + 1}. Explain ${word} using an example from your notes. [${marks} marks]\nModel answer guide: define the term, state the relevant rule/equation, apply it to the situation, and finish with a clear conclusion.`;
  }).join("\n\n");
}

function extractKeywords(text) {
  const stopWords = new Set("the and that with this from have when then than into your you are for but not use using can will would should could because happen happens where what why how its it's into onto also always there their them they was were has had been more most very exam note notes answer question questions".split(" "));
  const words = text.toLowerCase().match(/[a-zA-Z][a-zA-Z0-9-]{2,}/g) || [];
  const counts = {};
  for (const word of words) {
    if (stopWords.has(word)) continue;
    counts[word] = (counts[word] || 0) + 1;
  }
  return Object.entries(counts).sort((a, b) => b[1] - a[1]).map(([word]) => word);
}

function handleQuickAiAction(action) {
  openAi();
  const activeNote = getActiveNote();
  if (!activeNote && ["summarize", "flashcards", "exam"].includes(action)) {
    addAiMessage("assistant", "Open or create a note first, bestie. Then I can use that note as my source.");
    return;
  }
  const prompts = {
    summarize: "Summarize my current note into clear exam notes.",
    flashcards: "Create flashcards from my current note.",
    exam: "Create hard exam questions from my current note with model answer guides.",
    mark: "Mark this answer and tell me how to improve it: ",
  };
  if (action === "mark") {
    $("#aiInput").value = prompts.mark;
    $("#aiInput").focus();
    return;
  }
  handleAiSubmit(prompts[action]);
}

function trimText(text, max = 120) {
  const cleaned = text.replace(/\s+/g, " ").trim();
  return cleaned.length > max ? `${cleaned.slice(0, max)}...` : cleaned;
}

function toast(message) {
  const stack = $("#toastStack");
  const div = document.createElement("div");
  div.className = "toast";
  div.textContent = message;
  stack.appendChild(div);
  setTimeout(() => {
    div.style.opacity = "0";
    div.style.transform = "translateY(-8px)";
    setTimeout(() => div.remove(), 220);
  }, 2600);
}

function switchView(viewName) {
  $$(".view").forEach((view) => view.classList.remove("active-view"));
  $(`#view-${viewName}`)?.classList.add("active-view");
  $$(".nav-item").forEach((button) => button.classList.toggle("active", button.dataset.view === viewName));
}

function bindEvents() {
  $$(".nav-item[data-view]").forEach((btn) => btn.addEventListener("click", () => switchView(btn.dataset.view)));
  $$('[data-view="goals"]').forEach((btn) => btn.addEventListener("click", () => switchView("goals")));

  $("#openNotesBtn").addEventListener("click", openNotes);
  $("#openNotesBtn2").addEventListener("click", openNotes);
  $("#closeNotesBtn").addEventListener("click", closeNotes);
  $("#drawerBackdrop").addEventListener("click", closeNotes);

  $("#backgroundSelect").addEventListener("change", (event) => {
    state.selectedBackground = event.target.value;
    saveState();
    renderAll();
  });

  $$(".mode-btn").forEach((button) => button.addEventListener("click", () => configureTimer(Number(button.dataset.minutes))));
  $("#startPauseBtn").addEventListener("click", toggleTimer);
  $("#resetTimerBtn").addEventListener("click", () => configureTimer(timer.modeMinutes));
  $("#completeSessionBtn").addEventListener("click", () => completeStudySession());

  $("#goalForm").addEventListener("submit", (event) => {
    event.preventDefault();
    const input = $("#goalInput");
    const text = input.value.trim();
    if (!text) return;
    addGoal(text, $("#goalRewardType").value);
    input.value = "";
  });

  $("#notebookForm").addEventListener("submit", (event) => {
    event.preventDefault();
    const input = $("#notebookName");
    const name = input.value.trim();
    if (!name) return;
    addNotebook(name);
    input.value = "";
  });

  $("#noteForm").addEventListener("submit", (event) => {
    event.preventDefault();
    const input = $("#noteTitle");
    const title = input.value.trim();
    if (!title) return;
    addNote(title);
    input.value = "";
  });

  $("#noteEditor").addEventListener("input", () => {
    clearTimeout(saveNoteTimeout);
    saveNoteTimeout = setTimeout(saveActiveNote, 250);
  });
  $("#activeNoteTitle").addEventListener("input", () => {
    clearTimeout(saveNoteTimeout);
    saveNoteTimeout = setTimeout(() => {
      saveActiveNote();
      renderNotes();
    }, 350);
  });

  $("#aiSummarizeNoteBtn").addEventListener("click", () => handleQuickAiAction("summarize"));
  $("#aiQuestionsNoteBtn").addEventListener("click", () => handleQuickAiAction("exam"));

  $("#aiFab").addEventListener("click", openAi);
  $("#closeAiBtn").addEventListener("click", closeAi);
  $("#aiForm").addEventListener("submit", (event) => {
    event.preventDefault();
    handleAiSubmit($("#aiInput").value);
  });
  $$("[data-ai-action]").forEach((button) => button.addEventListener("click", () => handleQuickAiAction(button.dataset.aiAction)));

  $$(".shop-tab").forEach((tab) => tab.addEventListener("click", () => {
    activeShop = tab.dataset.shop;
    renderShop();
  }));

  $("#saveSettingsBtn").addEventListener("click", saveSettings);

  $("#saveSocialConfigBtn")?.addEventListener("click", saveSocialConfig);
  $("#socialSignupForm")?.addEventListener("submit", handleSocialSignup);
  $("#socialLoginForm")?.addEventListener("submit", handleSocialLogin);
  $("#logoutSocialBtn")?.addEventListener("click", logoutSocial);
  $("#saveOnlineProfileBtn")?.addEventListener("click", saveOnlineProfile);
  $("#friendForm")?.addEventListener("submit", sendFriendRequest);
  $("#chatForm")?.addEventListener("submit", sendChatMessage);
  $("#refreshSocialBtn")?.addEventListener("click", async () => {
    await initializeSocial();
    toast("Social refreshed");
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      closeNotes();
      closeAi();
    }
  });
}

function init() {
  bindEvents();
  renderAll();
  initializeSocial();
  setTimeout(() => setPetSpeech("Start a timer and I’ll keep you company 💫"), 800);
}

init();
