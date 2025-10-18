
const STORAGE_KEY = "finanzas_app_v1";
const BALANCE_KEY = "finanzas_balance_v1";

let entries = [];
let assets = "";
let liabilities = "";
let filterMonth = "";

const $ = id => document.getElementById(id);

function load() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved) entries = JSON.parse(saved);
  const bal = localStorage.getItem(BALANCE_KEY);
  if (bal) {
    const p = JSON.parse(bal);
    assets = p.assets ?? "";
    liabilities = p.liabilities ?? "";
    document.getElementById('assets').value = assets;
    document.getElementById('liabilities').value = liabilities;
  }
  renderAll();
}

function save() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
  localStorage.setItem(BALANCE_KEY, JSON.stringify({assets, liabilities}));
}

function addEntry(e) {
  e.preventDefault();
  const type = document.getElementById('type').value;
  const date = document.getElementById('date').value;
  const amount = parseFloat(document.getElementById('amount').value);
  const desc = document.getElementById('desc').value;
  if (!date || !amount || isNaN(amount)) {
    return alert('Fecha y monto válidos son requeridos');
  }
  const newEntry = { id: Date.now(), type, amount: Math.abs(amount), date, desc };
  entries.unshift(newEntry);
  document.getElementById('entry-form').reset();
  save();
  renderAll();
}

function removeEntry(id) {
  if (!confirm('¿Eliminar este registro?')) return;
  entries = entries.filter(r => r.id !== id);
  save();
  renderAll();
}

function totalsCalc() {
  const incomes = entries.filter(e => e.type === 'income');
  const expenses = entries.filter(e => e.type === 'expense');
  const sum = arr => arr.reduce((a,b)=>a+b.amount,0);
  const totalIncome = sum(incomes);
  const totalExpense = sum(expenses);
  const utilidad = totalIncome - totalExpense;
  return { totalIncome, totalExpense, utilidad };
}

function filteredEntries() {
  if (!filterMonth) return entries;
  return entries.filter(e => e.date.startsWith(filterMonth));
}

function chartData() {
  const f = filteredEntries();
  if (filterMonth) {
    const map = {};
    f.forEach(e=>{
      const day = e.date.slice(8,10);
      if (!map[day]) map[day] = { dia: day, ingresos:0, gastos:0 };
      if (e.type==='income') map[day].ingresos += e.amount;
      else map[day].gastos += e.amount;
    });
    return Object.values(map).sort((a,b)=>a.dia - b.dia);
  } else {
    const map = {};
    entries.forEach(e=>{
      const m = e.date.slice(0,7);
      if (!map[m]) map[m] = { mes: m, ingresos:0, gastos:0 };
      if (e.type==='income') map[m].ingresos += e.amount;
      else map[m].gastos += e.amount;
    });
    return Object.values(map).sort((a,b)=>a.mes.localeCompare(b.mes)).map(r=>({dia:r.mes, ingresos:r.ingresos, gastos:r.gastos}));
  }
}

function renderChart() {
  const area = document.getElementById('chart-area');
  area.innerHTML = '';
  const data = chartData();
  if (!data || data.length===0) {
    area.innerHTML = '<div style="color:var(--muted)">No hay datos para mostrar en el gráfico.</div>';
    return;
  }
  let max = 0;
  data.forEach(d=>{
    const total = (d.ingresos||0) + (d.gastos||0);
    if (total > max) max = total;
  });
  if (max === 0) max = 1;
  data.forEach(d=>{
    const bar = document.createElement('div');
    bar.className = 'chart-bar';
    const wrapper = document.createElement('div');
    wrapper.style.width = '100%';
    wrapper.style.display = 'flex';
    wrapper.style.flexDirection = 'column';
    wrapper.style.justifyContent = 'flex-end';
    wrapper.style.alignItems = 'center';
    const incBox = document.createElement('div');
    incBox.style.width = '80%';
    incBox.style.height = ((d.ingresos||0)/max)*100 + '%';
    incBox.style.background = 'linear-gradient(180deg,#10b981,#059669)';
    incBox.style.borderRadius = '6px';
    incBox.title = 'Ingresos: $' + (d.ingresos||0).toFixed(2);
    const expBox = document.createElement('div');
    expBox.style.width = '80%';
    expBox.style.height = ((d.gastos||0)/max)*100 + '%';
    expBox.style.background = 'linear-gradient(180deg,#ef4444,#f97316)';
    expBox.style.borderRadius = '6px';
    expBox.style.marginTop = '-' + ((d.gastos||0)/max)*100 + '%';
    expBox.title = 'Gastos: $' + (d.gastos||0).toFixed(2);
    const stackWrapper = document.createElement('div');
    stackWrapper.style.width = '100%';
    stackWrapper.style.display = 'flex';
    stackWrapper.style.flexDirection = 'column';
    stackWrapper.style.justifyContent = 'flex-end';
    stackWrapper.style.alignItems = 'center';
    const incWrapper = document.createElement('div');
    incWrapper.style.width = '100%';
    incWrapper.style.display = 'flex';
    incWrapper.style.justifyContent = 'center';
    incWrapper.appendChild(incBox);
    const expWrapper = document.createElement('div');
    expWrapper.style.width = '100%';
    expWrapper.style.display = 'flex';
    expWrapper.style.justifyContent = 'center';
    expWrapper.style.marginTop = '-' + ((d.gastos||0)/max)*100 + '%';
    expWrapper.appendChild(expBox);
    stackWrapper.appendChild(incWrapper);
    stackWrapper.appendChild(expWrapper);
    wrapper.appendChild(stackWrapper);
    const label = document.createElement('div');
    label.className = 'bar-label';
    label.textContent = d.dia;
    bar.appendChild(wrapper);
    bar.appendChild(label);
    area.appendChild(bar);
  });
}

function renderRecords() {
  const list = document.getElementById('records-list');
  const f = filteredEntries();
  list.innerHTML = '';
  f.forEach(r=>{
    const item = document.createElement('div');
    item.className = 'record';
    const left = document.createElement('div');
    left.innerHTML = '<div>' + (r.desc || (r.type==="income"?"Ingreso":"Gasto")) + '</div><div style="color:var(--muted);font-size:0.85rem">' + r.date + '</div>';
    const right = document.createElement('div');
    right.style.textAlign = 'right';
    const amt = document.createElement('div');
    amt.className = 'amt';
    amt.style.color = r.type==="income" ? '#10b981' : '#ef4444';
    amt.textContent = (r.type==="income"?"+":"-") + '$' + r.amount.toFixed(2);
    const del = document.createElement('button');
    del.className = 'btn';
    del.textContent = 'Eliminar';
    del.style.marginTop = '6px';
    del.onclick = ()=> removeEntry(r.id);
    right.appendChild(amt);
    right.appendChild(del);
    item.appendChild(left);
    item.appendChild(right);
    list.appendChild(item);
  });
  document.getElementById('records-count').textContent = f.length;
}

function renderTotals() {
  const t = totalsCalc();
  document.getElementById('total-income').textContent = '$' + t.totalIncome.toFixed(2);
  document.getElementById('total-expense').textContent = '$' + t.totalExpense.toFixed(2);
  document.getElementById('total-profit').textContent = '$' + t.utilidad.toFixed(2);
  const profitCard = document.getElementById('profit-card');
  if (t.utilidad >= 0) { profitCard.style.background = 'rgba(255,255,255,0.03)'; }
  else { profitCard.style.background = 'linear-gradient(180deg, rgba(239,68,68,0.08), rgba(239,68,68,0.03))'; }
}

function renderBalance() {
  const a = parseFloat(document.getElementById('assets').value) || 0;
  const l = parseFloat(document.getElementById('liabilities').value) || 0;
  const eq = a - l;
  document.getElementById('equity').textContent = '$' + eq.toFixed(2);
  assets = document.getElementById('assets').value;
  liabilities = document.getElementById('liabilities').value;
  save();
}

function renderAll() {
  renderTotals();
  renderRecords();
  renderChart();
  renderBalance();
}

document.addEventListener('DOMContentLoaded', ()=>{
  document.getElementById('entry-form').addEventListener('submit', addEntry);
  document.getElementById('clear-filter').addEventListener('click', ()=>{ document.getElementById('filter-month').value = ''; filterMonth=''; renderAll(); });
  document.getElementById('filter-month').addEventListener('change', (e)=>{ filterMonth = e.target.value; renderAll(); });
  document.getElementById('assets').addEventListener('input', renderBalance);
  document.getElementById('liabilities').addEventListener('input', renderBalance);
  load();
});
