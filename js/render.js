import { state } from "./state.js";
import { DOM } from "./DOM.js";

let incomeExpenseChart = null;
let expenseDonutChart = null;
let balanceLineChart = null;

export function render() {
  const visibleTransactions = getVisibleTransactions();

  DOM.transactionsList.innerHTML = "";

  if (visibleTransactions.length === 0) {
    DOM.emptyState.style.display = "block";
    return;
  }
  DOM.emptyState.style.display = "none";

  visibleTransactions.forEach((transaction) => {
    const li = document.createElement("li");

    li.dataset.type = transaction.type;

    li.innerHTML = `
      <div class="transaction__content">
        <h3 class="transaction__title">${transaction.description}</h3>
        <p class="transaction__amount">$ ${transaction.amount.toFixed(2)} USD</p>
        <p class="transaction__type">${transaction.type}</p>
        <p class="transaction__date">${new Date(transaction.createdAt).toLocaleString()}</p>
      </div>
      <button class="transaction__delete" data-id="${transaction.id}" type="button">Delete</button>
      <button class="transaction__update" data-id="${transaction.id}" type="button">Update</button>
    `;

    DOM.transactionsList.appendChild(li);
  });

  DOM.incomeTotal.textContent = "$ " + getTransacionsTotal("income").toFixed(2);
  DOM.totalIncomeTransactions.textContent =
    getTransactionsQuantity("income") + " transactions";
  DOM.expenseTotal.textContent =
    "$ " + getTransacionsTotal("expense").toFixed(2);
  DOM.totalExpenseTransactions.textContent =
    getTransactionsQuantity("expense") + " transactions";

  DOM.balanceTotal.textContent = "$ " + getTotalBalance().toFixed(2);

  let response = getInsights();
  DOM.averageIncome.textContent =
    "$ " + response.aveIncomes.toFixed(2) + " is your average income";
  DOM.averageExpenses.textContent =
    "$ " + response.aveExpenses.toFixed(2) + " is your average expense";

  DOM.highestBalance.textContent =
    "$ " +
    response.highestIncome.toFixed(2) +
    " was your highest income on " +
    new Date(response.date).toLocaleDateString();

  renderIncomeExpenseChart();
  renderExpenseDonutChart();
  renderBalanceLineChart();
}

function getVisibleTransactions() {
  const q = state.search;
  if (!q) return state.transactions;

  return state.transactions.filter((t) => {
    const haystack =
      `${t.description} ${t.amount} ${t.type} ${new Date(t.createdAt).toLocaleDateString()}`.toLowerCase();
    return haystack.includes(q.toLowerCase());
  });
}

function getTransacionsTotal(type) {
  let total = 0;

  if (state.length === 0) return;

  state.transactions.forEach((tr) => {
    if (tr.type.toLowerCase() === type.trim().toLowerCase()) {
      total += tr.amount;
    }
  });

  return total;
}

function getTransactionsQuantity(type) {
  let quantity = 0;

  if (state.transactions.length === 0) return;

  state.transactions.forEach((tr) => {
    if (tr.type.toLowerCase() === type.trim().toLowerCase()) {
      quantity++;
    }
  });

  return quantity;
}

function getTotalBalance() {
  let total = 0;

  let incomes = Number(getTransacionsTotal("income"));
  let expenses = Number(getTransacionsTotal("expense"));

  total = incomes - expenses;

  return total;
}

function getInsights() {
  let incomes = Number(getTransacionsTotal("income"));
  let expenses = Number(getTransacionsTotal("expense"));

  let aveIncomes = incomes / getTransactionsQuantity("income");
  let aveExpenses = expenses / getTransactionsQuantity("expense");
  let highestIncome = Math.max(...state.transactions.map((tr) => tr.amount));

  let index = state.transactions.findIndex((tr) => tr.amount === highestIncome);

  let date = state.transactions[index].createdAt;

  return { aveIncomes, aveExpenses, highestIncome, date };
}

//Charts

function renderIncomeExpenseChart() {
  const income = state.transactions
    .filter((t) => t.type === "income")
    .reduce((sum, t) => sum + t.amount, 0);

  const expense = state.transactions
    .filter((t) => t.type === "expense")
    .reduce((sum, t) => sum + t.amount, 0);

  const hasData = income > 0 || expense > 0;
  DOM.barChartEmptyNote.classList.toggle("is-hidden", hasData);

  if (typeof Chart === "undefined") return;

  if (!incomeExpenseChart) {
    incomeExpenseChart = new Chart(DOM.barChartCanvas, {
      type: "bar",
      data: {
        labels: ["Income", "Expense"],
        datasets: [
          {
            label: "Total",
            data: [income, expense],
            borderWidth: 0,
            borderRadius: 10,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: (ctx) => `$ ${Number(ctx.raw).toFixed(2)}`,
            },
          },
        },
        scales: {
          y: {
            beginAtZero: true,
            ticks: {
              callback: (v) => `$${v}`,
            },
            grid: {},
          },
          x: {
            grid: { display: false },
          },
        },
      },
    });

    return;
  }

  // Actualizar sin destruir
  incomeExpenseChart.data.datasets[0].data = [income, expense];
  incomeExpenseChart.update();
}

function renderExpenseDonutChart() {
  const expenses = state.transactions.filter((t) => t.type === "expense");

  DOM.donutChartEmptyNote.classList.toggle("is-hidden", expenses.length > 0);

  if (typeof Chart === "undefined") return;

  const totalsByDesc = expenses.reduce((acc, t) => {
    const key = (t.description || "Unknown").trim();
    acc[key] = (acc[key] ?? 0) + Number(t.amount || 0);
    return acc;
  }, {});

  const sorted = Object.entries(totalsByDesc)
    .map(([label, total]) => ({ label, total }))
    .sort((a, b) => b.total - a.total);

  const TOP_N = 6;
  const top = sorted.slice(0, TOP_N);
  const rest = sorted.slice(TOP_N);

  const otherTotal = rest.reduce((sum, x) => sum + x.total, 0);

  const labels = top.map((x) => x.label);
  const data = top.map((x) => x.total);

  if (otherTotal > 0) {
    labels.push("Other");
    data.push(otherTotal);
  }

  const hasMeaningfulData = data.some((v) => Number.isFinite(v) && v > 0);
  DOM.donutChartEmptyNote.classList.toggle("is-hidden", hasMeaningfulData);

  // 3) Crear 1 vez
  if (!expenseDonutChart) {
    expenseDonutChart = new Chart(DOM.donutChartCanvas, {
      type: "doughnut",
      data: {
        labels,
        datasets: [
          {
            label: "Expenses",
            data,
            borderWidth: 0,
            hoverOffset: 8,
            cutout: "68%",
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: "bottom",
            labels: {
              boxWidth: 10,
              boxHeight: 10,
            },
          },
          tooltip: {
            callbacks: {
              label: (ctx) => {
                const val = Number(ctx.raw || 0);
                return `${ctx.label}: $ ${val.toFixed(2)}`;
              },
            },
          },
        },
      },
    });

    return;
  }

  expenseDonutChart.data.labels = labels;
  expenseDonutChart.data.datasets[0].data = data;
  expenseDonutChart.update();
}
function renderBalanceLineChart() {
  const txs = [...state.transactions];

  const hasTx = txs.length > 0;
  DOM.lineChartEmptyNote.classList.toggle("is-hidden", hasTx);

  if (typeof Chart === "undefined") return;

  if (!hasTx) {
    if (balanceLineChart) {
      balanceLineChart.data.labels = [];
      balanceLineChart.data.datasets[0].data = [];
      balanceLineChart.update();
    }
    return;
  }

  txs.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));

  let running = 0;
  const labels = [];
  const data = [];

  for (const t of txs) {
    const amount = Number(t.amount) || 0;
    const sign = t.type === "expense" ? -1 : 1;
    running += sign * amount;

    const d = new Date(t.createdAt);
    const label = d.toLocaleString(undefined, {
      month: "short",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });

    labels.push(label);
    data.push(Number(running.toFixed(2)));
  }

  if (!balanceLineChart) {
    balanceLineChart = new Chart(DOM.lineChartCanvas, {
      type: "line",
      data: {
        labels,
        datasets: [
          {
            label: "Balance",
            data,
            tension: 0.35,
            pointRadius: 3,
            pointHoverRadius: 5,
            fill: true,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: (ctx) => `$ ${Number(ctx.raw).toFixed(2)} USD`,
            },
          },
        },
        scales: {
          y: {
            ticks: {
              callback: (v) => `$${v}`,
            },
            grid: {},
          },
          x: {
            grid: { display: false },
            ticks: {
              maxRotation: 0,
              autoSkip: true,
              maxTicksLimit: 6,
            },
          },
        },
      },
    });

    return;
  }

  balanceLineChart.data.labels = labels;
  balanceLineChart.data.datasets[0].data = data;
  balanceLineChart.update();
}
