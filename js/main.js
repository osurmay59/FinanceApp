import { DOM } from "./DOM.js";
import {
  addTransaction,
  deleteTransaction,
  setSearch,
  updateTransaction,
} from "./actions.js";
import { loadState } from "./storage.js";
import { render } from "./render.js";
import { state } from "./state.js";

function onSubmitTransaction(e) {
  e.preventDefault();

  const ok = addTransaction(
    DOM.transactionDescrip.value,
    DOM.transactionAmount.value,
    DOM.transactionType.value,
  );

  if (!ok) return;

  DOM.transactionDescrip.value = "";
  DOM.transactionAmount.value = "";
  DOM.transactionType.value = "none";
}

function onSearch(e) {
  if (e.target.value === "all") {
    setSearch("");
  } else {
    setSearch(e.target.value);
  }
}

function deleteClick(e) {
  const deleteBtn = e.target.closest(".transaction__delete");
  if (!deleteBtn) return;

  const id = Number(deleteBtn.dataset.id);
  deleteTransaction(id);
}

function updateClick(e) {
  const updateBtn = e.target.closest(".transaction__update");
  if (!updateBtn) return;

  const id = Number(updateBtn.dataset.id);
  const tx = state.transactions.find((t) => t.id === id);
  if (!tx) return;

  openUpdateModal(tx);
}

export function openUpdateModal(transaction) {
  DOM.updateIdInput.value = String(transaction.id);
  DOM.updateTypeSelect.value = transaction.type;
  DOM.updateDescriptionInput.value = transaction.description;
  DOM.updateAmountInput.value = String(transaction.amount);

  DOM.updateModal.classList.remove("is-hidden");
  DOM.updateModalMessage.textContent = "";
  setTimeout(() => DOM.updateDescriptionInput.focus(), 0);
}

export function closeUpdateModal() {
  DOM.updateModal.classList.add("is-hidden");
  DOM.updateForm.reset();
  DOM.updateIdInput.value = "";
  DOM.updateModalMessage.textContent = "";
}

function init() {
  DOM.transactionForm.addEventListener("submit", onSubmitTransaction);
  DOM.searchTransactionDecrip.addEventListener("input", onSearch);
  DOM.filterTypeTransaction.addEventListener("change", onSearch);

  DOM.transactionsList.addEventListener("click", deleteClick);
  DOM.transactionsList.addEventListener("click", updateClick);
  DOM.btnEmpty.addEventListener("click", DOM.transactionType.focus());

  // modal
  DOM.updateForm.addEventListener("submit", (e) => {
    e.preventDefault();

    const result = updateTransaction({
      id: DOM.updateIdInput.value,
      description: DOM.updateDescriptionInput.value,
      amount: DOM.updateAmountInput.value,
      type: DOM.updateTypeSelect.value,
    });

    if (!result.ok) {
      DOM.updateModalMessage.textContent = result.message;
      if (result.section === "description") {
        DOM.updateDescriptionInput.focus();
      } else if (result.section === "amount") {
        DOM.updateAmountInput.focus();
      } else if (result.section === "type") {
        DOM.updateTypeSelect.focus();
      }
      return;
    }

    closeUpdateModal();
  });
  DOM.updateModalClose.addEventListener("click", closeUpdateModal);
  DOM.updateCancelBtn.addEventListener("click", closeUpdateModal);

  DOM.updateModal.addEventListener("click", (e) => {
    if (e.target?.dataset?.close === "true") closeUpdateModal();
  });

  document.addEventListener("keydown", (e) => {
    if (
      e.key === "Escape" &&
      !DOM.updateModal.classList.contains("is-hidden")
    ) {
      closeUpdateModal();
    }
  });

  loadState();
  DOM.searchTransactionDecrip.value = "";
  render();
}

init();
