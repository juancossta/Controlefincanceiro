'use strict';

let todasAsContas = [];
let categorias    = [];
let filtroAtual   = { texto: '', tipo: 'todos', status: 'todos' };
let contaParaDeletar = null;

function formatarMoeda(valor) {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(valor || 0);
}

function formatarData(iso) {
  if (!iso) return '—';
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
}

function hoje() {
  return new Date().toISOString().split('T')[0];
}

function statusVisual(conta) {
  if (conta.status === 'pago') return { label: 'Pago', cls: 'badge-pago' };
  if (conta.vencimento < hoje()) return { label: 'Atrasado', cls: 'badge-atrasado' };
  return { label: 'Pendente', cls: 'badge-pendente' };
}

function aplicarMascaraMoeda(el) {
  el.addEventListener('input', (e) => {
    let v = e.target.value.replace(/\D/g, '');
    v = (parseInt(v || '0') / 100).toFixed(2);
    e.target.value = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(v);
  });
}

function extrairValor(str) {
  return parseFloat(str.replace(/\./g, '').replace(',', '.')) || 0;
}

function toast(msg, tipo = 'sucesso') {
  const t = document.getElementById('toast');
  t.className = `toast toast-${tipo} show`;
  t.innerHTML = `<span>${msg}</span>`;
  setTimeout(() => t.classList.remove('show'), 3000);
}

function preencherCategorias(tipo) {
  const sel = document.getElementById('form-categoria');
  if (!sel) return;
  const filtradas = categorias.filter(c => c.tipo === tipo);
  sel.innerHTML = filtradas.map(c => `<option value="${c.nome}">${c.nome}</option>`).join('');
}

async function atualizarResumo() {
  try {
    const r = await window.api.contas.resumo();
    document.getElementById('kpi-entradas').textContent  = formatarMoeda(r.total_entradas);
    document.getElementById('kpi-saidas').textContent    = formatarMoeda(r.total_saidas);
    document.getElementById('kpi-pendente').textContent  = formatarMoeda(r.total_pendente);
    document.getElementById('kpi-atrasado').textContent  = formatarMoeda(r.total_atrasado);
    const saldo = r.total_entradas - r.total_saidas;
    const saldoEl = document.getElementById('kpi-saldo');
    saldoEl.textContent = formatarMoeda(saldo);
    saldoEl.className = saldo >= 0 ? 'kpi-valor positivo' : 'kpi-valor negativo';
    const b = document.getElementById('badge-atrasados');
    if (r.qtd_atrasados > 0) { b.textContent = r.qtd_atrasados; b.style.display = 'inline-flex'; }
    else { b.style.display = 'none'; }
  } catch (err) { console.error(err); }
}

function renderTabela() {
  const tbody = document.getElementById('tbody-contas');
  const filtradas = todasAsContas.filter(c => {
    const sv = statusVisual(c);
    const texto = filtroAtual.texto.toLowerCase();
    const mTexto = !texto || c.descricao.toLowerCase().includes(texto) || c.categoria.toLowerCase().includes(texto);
    const mTipo = filtroAtual.tipo === 'todos' || c.tipo === filtroAtual.tipo;
    const mStatus = filtroAtual.status === 'todos' || (filtroAtual.status === 'atrasado' ? sv.label === 'Atrasado' : c.status === filtroAtual.status);
    return mTexto && mTipo && mStatus;
  });
  const v = document.getElementById('estado-vazio');
  if (filtradas.length === 0) { tbody.innerHTML = ''; v.style.display = 'flex'; return; }
  v.style.display = 'none';
  tbody.innerHTML = filtradas.map(c => {
    const sv = statusVisual(c);
    const isPago = c.status === 'pago';
    return `<tr class="linha-conta ${sv.label === 'Atrasado' ? 'linha-atrasada' : ''}">
      <td class="td-desc"><div class="desc-wrap"><div><div class="desc-nome">${c.descricao}</div><div class="desc-obs">${c.observacao || ''}</div></div></div></td>
      <td><span class="categoria-tag">${c.categoria}</span></td>
      <td class="td-valor ${c.tipo === 'entrada' ? 'valor-entrada' : 'valor-saida'}">${formatarMoeda(c.valor)}</td>
      <td>${formatarData(c.vencimento)}</td>
      <td><span class="badge ${sv.cls}">${sv.label}</span></td>
      <td class="td-acoes">
        ${!isPago ? `<button class="btn-acao btn-pagar" onclick="marcarPago(${c.id})">✔</button>` : `<button class="btn-acao btn-reverter" onclick="reverterPago(${c.id})">↺</button>`}
        <button class="btn-acao btn-deletar" onclick="confirmarDelete(${c.id})">🗑</button>
      </td>
    </tr>`;
  }).join('');
}

async function carregarContas() {
  todasAsContas = await window.api.contas.listar();
  renderTabela();
  await atualizarResumo();
}

window.marcarPago = async (id) => { await window.api.contas.pagar(id); await carregarContas(); toast('Pago!'); };
window.reverterPago = async (id) => { await window.api.contas.reverter(id); await carregarContas(); toast('Revertido!'); };
window.confirmarDelete = (id) => { contaParaDeletar = id; document.getElementById('modal-confirm').classList.add('show'); };

document.addEventListener('DOMContentLoaded', async () => {
  categorias = await window.api.categorias.listar();
  await carregarContas();
  aplicarMascaraMoeda(document.getElementById('input-valor'));
  setInterval(() => { document.getElementById('relogio').textContent = new Date().toLocaleTimeString('pt-BR'); }, 1000);
  document.getElementById('btn-nova-conta').addEventListener('click', () => {
    document.getElementById('modal-overlay').classList.add('show');
    document.getElementById('form-tipo').value = 'saida';
    preencherCategorias('saida');
    document.getElementById('form-vencimento').value = hoje();
  });
  document.getElementById('form-tipo').addEventListener('change', (e) => preencherCategorias(e.target.value));
  const fechar = () => { document.getElementById('modal-overlay').classList.remove('show'); document.getElementById('modal-confirm').classList.remove('show'); document.getElementById('form-conta').reset(); };
  document.getElementById('btn-fechar-modal').addEventListener('click', fechar);
  document.getElementById('btn-cancelar').addEventListener('click', fechar);
  document.getElementById('btn-confirm-nao').addEventListener('click', fechar);
  document.getElementById('form-conta').addEventListener('submit', async (e) => {
    e.preventDefault();
    const c = { descricao: document.getElementById('form-descricao').value, tipo: document.getElementById('form-tipo').value, categoria: document.getElementById('form-categoria').value, valor: extrairValor(document.getElementById('input-valor').value), vencimento: document.getElementById('form-vencimento').value, observacao: document.getElementById('form-observacao').value };
    await window.api.contas.inserir(c); fechar(); await carregarContas(); toast('Salvo!');
  });
  document.getElementById('btn-confirm-sim').addEventListener('click', async () => { if (contaParaDeletar) { await window.api.contas.deletar(contaParaDeletar); contaParaDeletar = null; fechar(); await carregarContas(); toast('Excluído!', 'erro'); } });
  document.getElementById('busca').addEventListener('input', (e) => { filtroAtual.texto = e.target.value; renderTabela(); });
  document.getElementById('filtro-tipo').addEventListener('change', (e) => { filtroAtual.tipo = e.target.value; renderTabela(); });
  document.getElementById('filtro-status').addEventListener('change', (e) => { filtroAtual.status = e.target.value; renderTabela(); });
  document.getElementById('btn-minimizar').addEventListener('click', () => window.api.window.minimize());
  document.getElementById('btn-maximizar').addEventListener('click', () => window.api.window.maximize());
  document.getElementById('btn-fechar').addEventListener('click', () => window.api.window.close());
});