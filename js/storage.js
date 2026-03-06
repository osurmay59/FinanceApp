import { state } from "./state.js";

const STORAGE_KEY = "finance_app_v1";

export function saveState() {
  const data = {
    transactions: state.transactions,
    search: state.search,
  };

  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

export function loadState() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return;

  try {
    const data = JSON.parse(raw);

    if (Array.isArray(data.transactions)) {
      state.transactions = data.transactions;
    }
    if (typeof data.search === "string") {
      state.search = data.search;
    }
  } catch (err) {
    console.warn("Corrupt state in localStorage", err);
  }
}
