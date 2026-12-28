const listEl = document.getElementById("transaction-list");
const emptyEl = document.getElementById("empty-state");
const modal = document.getElementById("modal");
const form = document.getElementById("transaction-form");
const categoryEl = document.getElementById("category");
const typeFilter = document.getElementById("type-filter");
const monthFilter = document.getElementById("month-filter");
let transactions = [];
let editingId = null;

const categories = {
  expense: ["Food", "Transport", "Shopping", "Bills", "Health", "Education", "Entertainment", "Other"],
  income: ["Salary", "Freelance", "Business", "Gift", "Investment", "Other"]
};
const money = value => new Intl.NumberFormat("en-IN", {style:"currency", currency:"INR"}).format(value);
const today = new Date();
document.getElementById("today-label").textContent = today.toLocaleDateString("en-IN", {day:"numeric", month:"short", year:"numeric"});
document.getElementById("transaction-date").value = today.toISOString().slice(0,10);

function updateCategories(selected) {
  const kind = form.elements.kind.value;
  categoryEl.innerHTML = categories[kind].map(c => `<option value="${c}">${c}</option>`).join("");
  if (selected && categories[kind].includes(selected)) categoryEl.value = selected;
}
form.elements.kind.addEventListener("change", () => updateCategories());
updateCategories();

async function api(url, options = {}) {
  const response = await fetch(url, {headers: {"Content-Type":"application/json"}, ...options});
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "Something went wrong.");
  return data;
}
async function loadTransactions() {
  try { transactions = await api("/api/transactions"); render(); }
  catch (error) { alert(error.message); }
}
function render() {
  const type = typeFilter.value, month = monthFilter.value;
  const filtered = transactions.filter(t => (type === "all" || t.kind === type) && (!month || t.transaction_date.startsWith(month)));
  const income = transactions.filter(t => t.kind === "income").reduce((s,t) => s + Number(t.amount), 0);
  const expenses = transactions.filter(t => t.kind === "expense").reduce((s,t) => s + Number(t.amount), 0);
  document.getElementById("income").textContent = money(income);
  document.getElementById("expenses").textContent = money(expenses);
  document.getElementById("balance").textContent = money(income - expenses);
  emptyEl.classList.toggle("hidden", filtered.length > 0);
  listEl.innerHTML = filtered.map(t => {
    const date = new Date(t.transaction_date + "T00:00:00").toLocaleDateString("en-IN", {day:"2-digit",month:"short",year:"numeric"});
    const sign = t.kind === "income" ? "+" : "−";
    return `<tr><td><div class="transaction-name">${escapeHtml(t.title)}</div>${t.note ? `<div class="transaction-note">${escapeHtml(t.note)}</div>` : ""}</td><td><span class="category-pill">${escapeHtml(t.category)}</span></td><td>${date}</td><td class="amount ${t.kind}">${sign}${money(Number(t.amount))}</td><td><div class="row-actions"><button class="icon-btn" data-edit="${t.id}" type="button">Edit</button><button class="icon-btn" data-delete="${t.id}" type="button">Delete</button></div></td></tr>`;
  }).join("");
}
function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, char => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));
}
function openModal(transaction = null) {
  editingId = transaction ? transaction.id : null;
  form.reset();
  form.elements.kind.value = transaction?.kind || "expense";
  updateCategories(transaction?.category);
  form.elements.title.value = transaction?.title || "";
  form.elements.amount.value = transaction?.amount || "";
  form.elements.transaction_date.value = transaction?.transaction_date || today.toISOString().slice(0,10);
  form.elements.note.value = transaction?.note || "";
  document.getElementById("modal-title").textContent = transaction ? "Edit transaction" : "Add transaction";
  document.getElementById("save-btn").textContent = transaction ? "Save changes" : "Save transaction";
  document.getElementById("form-error").textContent = "";
  modal.classList.add("open");
  modal.setAttribute("aria-hidden", "false");
  form.elements.title.focus();
}
function closeModal() { modal.classList.remove("open"); modal.setAttribute("aria-hidden", "true"); }
document.getElementById("add-top-btn").addEventListener("click", () => openModal());
document.getElementById("empty-add-btn").addEventListener("click", () => openModal());
document.getElementById("close-modal").addEventListener("click", closeModal);
document.getElementById("cancel-modal").addEventListener("click", closeModal);
modal.addEventListener("click", event => { if (event.target === modal) closeModal(); });
document.addEventListener("keydown", event => { if (event.key === "Escape") closeModal(); });
typeFilter.addEventListener("change", render);
monthFilter.addEventListener("change", render);

form.addEventListener("submit", async event => {
  event.preventDefault();
  const data = Object.fromEntries(new FormData(form).entries());
  document.getElementById("form-error").textContent = "";
  try {
    await api(editingId ? `/api/transactions/${editingId}` : "/api/transactions", {
      method: editingId ? "PUT" : "POST", body: JSON.stringify(data)
    });
    closeModal();
    await loadTransactions();
  } catch (error) { document.getElementById("form-error").textContent = error.message; }
});
listEl.addEventListener("click", async event => {
  const editButton = event.target.closest("[data-edit]");
  const deleteButton = event.target.closest("[data-delete]");
  if (editButton) {
    const transaction = transactions.find(t => t.id === Number(editButton.dataset.edit));
    if (transaction) openModal(transaction);
  }
  if (deleteButton) {
    const id = Number(deleteButton.dataset.delete);
    if (!confirm("Delete this transaction?")) return;
    try { await api(`/api/transactions/${id}`, {method:"DELETE"}); await loadTransactions(); }
    catch (error) { alert(error.message); }
  }
});
loadTransactions();
