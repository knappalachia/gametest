/*
  CHOIR OPS — starter game
  Customize ATTENDEES and MISSIONS below. No backend or external JS libraries.
*/

// Replace these sample names with the party roster before publishing.
const ATTENDEES = [
  "Joshua", "Pam", "Jeff", "Noelle", "Shayla", "Caleb", "Steve", "Maggie (Mom)", "Maggie", "Nathaniel", "Ivan", "Mickey", "Ashley", "Lillie"
];

// Mission templates. Use {target} in the description for targeted missions.
// Rarity weights are controlled in RARITY_WEIGHTS below.
const MISSIONS = [
  { id: "g01", type: "general", rarity: "common", points: 5, targeted: false, description: "Get someone to sing at least one line from a Christmas song." },
  { id: "g02", type: "general", rarity: "common", points: 5, targeted: false, description: "Work the phrase ‘festive situation’ naturally into a conversation." },
  { id: "g03", type: "general", rarity: "common", points: 5, targeted: false, description: "Get someone to tell you what their favorite Christmas movie is." },
  { id: "g04", type: "general", rarity: "common", points: 5, targeted: false, description: "Start a conversation about an entirely unnecessary Christmas tradition." },
  { id: "g05", type: "general", rarity: "common", points: 10, targeted: false, description: "Get two people to agree with the same completely unreasonable opinion." },
  { id: "g06", type: "general", rarity: "common", points: 10, targeted: false, description: "Persuade someone to give an ordinary object in the room a dramatic backstory." },
  { id: "t01", type: "targeted", rarity: "common", points: 15, targeted: true, description: "Get {target} to say the word ‘pineapple’ without saying it yourself." },
  { id: "t02", type: "targeted", rarity: "common", points: 15, targeted: true, description: "Get {target} to recommend a song that absolutely belongs on a Christmas playlist." },
  { id: "t03", type: "targeted", rarity: "common", points: 15, targeted: true, description: "Convince {target} that you have a very strong opinion about the correct way to eat a candy cane." },
  { id: "t04", type: "targeted", rarity: "common", points: 20, targeted: true, description: "Get {target} to tell you about an embarrassing or especially funny choir memory." },
  { id: "t05", type: "targeted", rarity: "common", points: 20, targeted: true, description: "Get {target} to compliment someone else's outfit, without asking them to do so." },
  { id: "t06", type: "targeted", rarity: "common", points: 20, targeted: true, description: "Get {target} to join you in a completely unnecessary toast." },
  { id: "w01", type: "collaborative", rarity: "common", points: 15, targeted: true, description: "Recruit {target} to help you invent a name for a hypothetical choir supergroup." },
  { id: "w02", type: "collaborative", rarity: "common", points: 15, targeted: true, description: "Get {target} to pose with you for an imaginary heavy-metal Christmas album cover." },
  { id: "r01", type: "rare", rarity: "rare", points: 35, targeted: false, description: "Convince three people that the choir should record a heavy-metal Christmas album." },
  { id: "r02", type: "rare", rarity: "rare", points: 30, targeted: true, description: "Get {target} to spontaneously start a round of applause for an entirely ordinary event." },
  { id: "r03", type: "rare", rarity: "rare", points: 40, targeted: true, description: "Get {target} to give you an unsolicited nickname and use it at least twice." },
  { id: "l01", type: "legendary", rarity: "legendary", points: 60, targeted: false, description: "Start a chain reaction in which at least four people join a conversation about the most ridiculous possible choir tour destination." },
  { id: "l02", type: "legendary", rarity: "legendary", points: 50, targeted: true, description: "Get {target} to deliver a sincere-sounding acceptance speech for an award you just invented." }
];

const STORAGE_KEY = "choirOpsSave_v1";
const ACTIVE_SLOTS = 3;
const RARITY_WEIGHTS = { common: 78, rare: 19, legendary: 3 };

let state = null;
let pendingMissionId = null;

const $ = (selector) => document.querySelector(selector);
const welcomeScreen = $("#welcome-screen");
const gameScreen = $("#game-screen");
const missionList = $("#mission-list");
const completeDialog = $("#complete-dialog");
const toastDialog = $("#toast-dialog");

function loadState() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY)); }
  catch { return null; }
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function shuffle(items) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function weightedRarity() {
  const total = Object.values(RARITY_WEIGHTS).reduce((sum, value) => sum + value, 0);
  let roll = Math.random() * total;
  for (const [rarity, weight] of Object.entries(RARITY_WEIGHTS)) {
    roll -= weight;
    if (roll < 0) return rarity;
  }
  return "common";
}

function chooseMission() {
  const completedIds = new Set(state.completed.map(item => item.id));
  const activeIds = new Set(state.active.map(item => item.id));
  const usedTargets = new Set(state.active.map(item => item.target).filter(Boolean));
  const availableTargets = ATTENDEES.filter(name => name.toLowerCase() !== state.player.toLowerCase() && !usedTargets.has(name));

  let candidates = MISSIONS.filter(mission => !completedIds.has(mission.id) && !activeIds.has(mission.id));
  if (!candidates.length) return null;

  // Prefer the selected rarity, but gracefully fall back if that pool is exhausted.
  const desiredRarity = weightedRarity();
  let rarityPool = candidates.filter(mission => mission.rarity === desiredRarity);
  if (!rarityPool.length) rarityPool = candidates;

  // Avoid filling all three slots with targeted missions when general ones are available.
  const targetedCount = state.active.filter(mission => mission.target).length;
  if (targetedCount >= 2) {
    const generalPool = rarityPool.filter(mission => !mission.targeted);
    if (generalPool.length) rarityPool = generalPool;
  }

  let eligible = rarityPool.filter(mission => !mission.targeted || availableTargets.length > 0);
  if (!eligible.length) eligible = candidates.filter(mission => !mission.targeted);
  if (!eligible.length) eligible = candidates;
  if (!eligible.length) return null;

  const template = shuffle(eligible)[0];
  let target = null;
  if (template.targeted) {
    const targets = availableTargets.length ? availableTargets : ATTENDEES.filter(name => name.toLowerCase() !== state.player.toLowerCase());
    if (!targets.length) return null;
    target = shuffle(targets)[0];
  }

  return {
    id: template.id,
    type: template.type,
    rarity: template.rarity,
    points: template.points,
    target,
    description: template.targeted ? template.description.replaceAll("{target}", target) : template.description,
    assignedAt: Date.now()
  };
}

function fillMissionSlots() {
  while (state.active.length < ACTIVE_SLOTS) {
    const next = chooseMission();
    if (!next) break;
    state.active.push(next);
  }
  saveState();
}

function startGame(name) {
  state = { player: name.trim(), score: 0, active: [], completed: [], createdAt: Date.now() };
  // Make a typed-in name targetable for other players using the same roster.
  if (!ATTENDEES.some(person => person.toLowerCase() === state.player.toLowerCase())) ATTENDEES.push(state.player);
  fillMissionSlots();
  render();
}

function render() {
  if (!state) return;
  welcomeScreen.classList.add("hidden");
  gameScreen.classList.remove("hidden");
  $("#player-greeting").textContent = state.player;
  $("#header-score").textContent = state.score;
  $("#mission-count").textContent = state.active.length;
  $("#slots-label").textContent = `${state.active.length} ${state.active.length === 1 ? "assignment" : "assignments"}`;
  renderMissions();
  renderProfile();
}

function renderMissions() {
  missionList.innerHTML = "";
  if (!state.active.length) {
    missionList.innerHTML = '<div class="empty-state">You have completed every mission in the current mission bank. Outstanding work, Agent.</div>';
    return;
  }
  state.active.forEach(mission => {
    const card = document.createElement("article");
    card.className = "mission-card";
    const tagText = mission.rarity === "legendary" ? "LEGENDARY" : mission.rarity === "rare" ? "RARE" : mission.target ? "TARGETED" : "GENERAL";
    const tagClass = mission.rarity === "legendary" ? "legendary" : mission.rarity === "rare" ? "rare" : mission.target ? "targeted" : "";
    card.innerHTML = `
      <div class="mission-top"><span class="mission-tag ${tagClass}">${tagText}</span><span class="mission-points">${mission.points} PTS</span></div>
      <p class="mission-text"></p>
      ${mission.target ? `<p class="mission-target">TARGET: ${escapeHtml(mission.target.toUpperCase())}</p>` : ""}
      <div class="mission-actions"><span class="mission-hint">${mission.rarity === "common" ? "STANDARD ISSUE" : "SPECIAL ASSIGNMENT"}</span><button class="complete-button" type="button" data-mission="${mission.id}">Complete mission ✓</button></div>`;
    card.querySelector(".mission-text").textContent = mission.description;
    card.querySelector("button").addEventListener("click", () => openCompleteDialog(mission.id));
    missionList.appendChild(card);
  });
}

function renderProfile() {
  $("#profile-score").textContent = state.score;
  $("#profile-completed").textContent = state.completed.length;
  $("#profile-rare").textContent = state.completed.filter(item => item.rarity === "rare" || item.rarity === "legendary").length;
  $("#history-count").textContent = `${state.completed.length} total`;
  const history = $("#history-list");
  history.innerHTML = "";
  if (!state.completed.length) {
    history.innerHTML = '<div class="empty-state">No completed missions yet. Your exploits will appear here.</div>';
    return;
  }
  [...state.completed].reverse().forEach(item => {
    const row = document.createElement("div");
    row.className = "history-item";
    const left = document.createElement("div");
    const description = document.createElement("p");
    description.textContent = item.description;
    const meta = document.createElement("small");
    meta.textContent = `${item.rarity.toUpperCase()} · ${new Date(item.completedAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}`;
    left.append(description, meta);
    const points = document.createElement("span");
    points.className = "history-points";
    points.textContent = `+${item.points}`;
    row.append(left, points);
    history.appendChild(row);
  });
}

function openCompleteDialog(missionId) {
  pendingMissionId = missionId;
  const mission = state.active.find(item => item.id === missionId);
  if (!mission) return;
  $("#confirmation-copy").textContent = `You're claiming ${mission.points} points for: “${mission.description}” Are you sure you pulled it off?`;
  completeDialog.showModal();
}

function completeMission() {
  const index = state.active.findIndex(item => item.id === pendingMissionId);
  if (index < 0) return;
  const [mission] = state.active.splice(index, 1);
  mission.completedAt = Date.now();
  state.completed.push(mission);
  state.score += mission.points;
  fillMissionSlots();
  saveState();
  completeDialog.close();
  $("#toast-title").textContent = mission.rarity === "legendary" ? "LEGENDARY WORK." : "Nicely done, Agent.";
  $("#toast-message").textContent = `${mission.points} points added to your record. A fresh assignment is waiting.`;
  render();
  toastDialog.showModal();
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;" }[char]));
}

function switchTab(tabName) {
  document.querySelectorAll(".tab").forEach(tab => tab.classList.toggle("active", tab.dataset.tab === tabName));
  $("#missions-panel").classList.toggle("hidden", tabName !== "missions");
  $("#profile-panel").classList.toggle("hidden", tabName !== "profile");
}

function exportScorecard() {
  const lines = [
    "CHOIR OPS — FINAL SCORECARD",
    `Agent: ${state.player}`,
    `Total points: ${state.score}`,
    `Missions completed: ${state.completed.length}`,
    `Rare / legendary missions: ${state.completed.filter(item => item.rarity !== "common").length}`,
    "",
    "COMPLETED MISSIONS",
    ...state.completed.map(item => `+${item.points} — ${item.description}`)
  ];
  const blob = new Blob([lines.join("\n")], { type: "text/plain" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `choir-ops-${state.player.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-scorecard.txt`;
  link.click();
  URL.revokeObjectURL(url);
}

$("#join-form").addEventListener("submit", event => {
  event.preventDefault();
  const name = $("#player-name").value.trim();
  if (name) startGame(name);
});

$("#complete-form").addEventListener("submit", event => {
  if (event.submitter && event.submitter.id === "confirm-complete") {
    event.preventDefault();
    completeMission();
  }
});

$("#toast-close").addEventListener("click", () => toastDialog.close());
document.querySelectorAll(".tab").forEach(tab => tab.addEventListener("click", () => switchTab(tab.dataset.tab)));
$("#export-button").addEventListener("click", exportScorecard);
$("#brand-home").addEventListener("click", event => { event.preventDefault(); if (state) switchTab("missions"); });

// Resume an existing local game automatically on this browser/device.
state = loadState();
if (state && state.player && Array.isArray(state.active) && Array.isArray(state.completed)) {
  if (!ATTENDEES.some(person => person.toLowerCase() === state.player.toLowerCase())) ATTENDEES.push(state.player);
  fillMissionSlots();
  render();
} else {
  state = null;
}
