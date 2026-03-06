import { state } from "./state.js";
import { saveState } from "./storage.js";
import { render } from "./render.js";

export function setState(partialState) {
  state.transactions = partialState.transactions ?? state.transactions;
  state.search = partialState.search ?? state.search;
  saveState();
  render();
}

export function addTransaction(description, amount, type) {
  const cleanDescription = description.trim();
  const cleanAmount = parseFloat(amount);
  const cleanType = type.trim().toLowerCase();

  const validTypes = ["income", "expense"];
  const isValidType = validTypes.includes(cleanType);

  const transaction = {
    id: Date.now(),
    description: cleanDescription,
    amount: cleanAmount,
    type: cleanType,
    createdAt: new Date().toISOString(),
  };

  if (!cleanDescription || isNaN(cleanAmount) || !isValidType) {
    alert(
      "Please provide a valid description, amount, and type (income or expense).",
    );
    return false;
  }

  setState({
    transactions: [...state.transactions, transaction],
  });

  return true;
}

export function deleteTransaction(transactionId) {
  setState({
    transactions: state.transactions.filter((t) => t.id !== transactionId),
  });
}

export function setSearch(value) {
  setState({
    search: value.trim().toLowerCase(),
  });
}


export function updateTransaction(payload) {
  let id = Number(payload.id);
  let description = payload.description.trim();
  let amount = parseFloat(payload.amount);
  let type = payload.type.trim().toLowerCase();

  if (!id) {
    return { ok: false, message: "Transaction not found.", section: "id" };
  }

  if (!description || description.length < 4) {
    return {
      ok: false,
      message: "Description must be at least 4 characters.",
      section: "description",
    };
  }
  if (!Number.isFinite(amount) || amount <= 0) {
    return {
      ok: false,
      message: "Amount must be a positive number.",
      section: "amount",
    };
  }
  if (type !== "income" && type !== "expense") {
    return {
      ok: false,
      message: "Type must be 'income' or 'expense'.",
      section: "type",
    };
  }

  const index = state.transactions.findIndex((t) => t.id === id);
  if (index === -1) {
    return { ok: false, message: "Transaction not found.", section: "id" };
  }

  const updatedTransactions = state.transactions.map((t) =>
    t.id === id
      ? { ...t, description, amount, type, updatedAt: new Date().toISOString() }
      : t,
  );

  setState({ transactions: updatedTransactions });

  return { ok: true };
}
