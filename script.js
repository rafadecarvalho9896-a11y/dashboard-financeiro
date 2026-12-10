/* Dashboard Financeiro — lógica principal.
   Dados persistidos em localStorage. Gráficos com Chart.js (CDN). */
'use strict';

const STORAGE_KEY = 'dashboard-financeiro-transacoes-v1';

const CATEGORIAS = {
  receita: ['Salário', 'Freelance', 'Vendas', 'Outros'],
  despesa: ['Aluguel', 'Mercado', 'Contas', 'Transporte', 'Lazer', 'Saúde', 'Educação', 'Outros'],
};

const CORES_PIZZA = ['#6c2bd9', '#ff6a1a', '#15803d', '#b91c1c', '#0e7490', '#a16207', '#be185d', '#475569'];

const fmtMoeda = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

const $ = (seletor) => document.querySelector(seletor);

/* ---------- datas ---------- */

function dataISO(ano, mesZeroBased, dia) {
  const m = String(mesZeroBased + 1).padStart(2, '0');
  const d = String(dia).padStart(2, '0');
  return `${ano}-${m}-${d}`;
}

function chaveMes(dataISO) {
  return dataISO.slice(0, 7); // "AAAA-MM"
}

function nomeMes(chave) {
  const [ano, mes] = chave.split('-').map(Number);
  return new Date(ano, mes - 1, 1).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
}

function nomeMesCurto(chave) {
  const [ano, mes] = chave.split('-').map(Number);
  return new Date(ano, mes - 1, 1).toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '');
}

function formatarData(dataISO) {
  const [ano, mes, dia] = dataISO.split('-').map(Number);
  return new Date(ano, mes - 1, dia).toLocaleDateString('pt-BR');
}

function ultimosMeses(quantidade) {
  const hoje = new Date();
  const meses = [];
  for (let i = quantidade - 1; i >= 0; i--) {
    const d = new Date(hoje.getFullYear(), hoje.getMonth() - i, 1);
    meses.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
  }
  return meses;
}

/* ---------- dados iniciais ---------- */

function gerarDadosIniciais() {
  const transacoes = [];
  let id = 1;
  const hoje = new Date();
  const variacao = (base, fator) => Math.round(base * (1 + fator) * 100) / 100;

  for (let i = 5; i >= 0; i--) {
    const base = new Date(hoje.getFullYear(), hoje.getMonth() - i, 1);
    const ano = base.getFullYear();
    const mes = base.getMonth();
    const d = (dia) => dataISO(ano, mes, dia);

    // Receitas
    transacoes.push({ id: id++, descricao: 'Salário — Barbosa Contabilidade', valor: 3800, tipo: 'receita', categoria: 'Salário', data: d(5) });
    if (i % 2 === 0) {
      transacoes.push({ id: id++, descricao: 'Freelance — site institucional', valor: 650 + i * 50, tipo: 'receita', categoria: 'Freelance', data: d(18) });
    }
    if (i === 1) {
      transacoes.push({ id: id++, descricao: 'Venda de PC usado', valor: 900, tipo: 'receita', categoria: 'Vendas', data: d(22) });
    }

    // Despesas fixas
    transacoes.push({ id: id++, descricao: 'Aluguel', valor: 1100, tipo: 'despesa', categoria: 'Aluguel', data: d(10) });
    transacoes.push({ id: id++, descricao: 'Conta de energia', valor: variacao(185, (i % 4) * 0.04), tipo: 'despesa', categoria: 'Contas', data: d(12) });
    transacoes.push({ id: id++, descricao: 'Internet fibra 500 MB', valor: 99.9, tipo: 'despesa', categoria: 'Contas', data: d(15) });
    transacoes.push({ id: id++, descricao: 'Academia', valor: 89.9, tipo: 'despesa', categoria: 'Saúde', data: d(3) });
    transacoes.push({ id: id++, descricao: 'Transporte — combustível', valor: variacao(240, (i % 3) * 0.06), tipo: 'despesa', categoria: 'Transporte', data: d(9) });

    // Despesas variáveis
    transacoes.push({ id: id++, descricao: 'Mercado — compras da semana', valor: variacao(320, (i % 3) * 0.05), tipo: 'despesa', categoria: 'Mercado', data: d(7) });
    transacoes.push({ id: id++, descricao: 'Mercado — feira e hortifruti', valor: variacao(180, (i % 2) * 0.08), tipo: 'despesa', categoria: 'Mercado', data: d(21) });
    if (i % 2 === 1) {
      transacoes.push({ id: id++, descricao: 'Cinema com a família', valor: 120, tipo: 'despesa', categoria: 'Lazer', data: d(24) });
    }
    if (i === 2) {
      transacoes.push({ id: id++, descricao: 'Curso online — JavaScript', valor: 149.9, tipo: 'despesa', categoria: 'Educação', data: d(16) });
    }
  }
  return transacoes;
}

function carregarTransacoes() {
  try {
    const salvo = localStorage.getItem(STORAGE_KEY);
    if (salvo) {
      const dados = JSON.parse(salvo);
      if (Array.isArray(dados) && dados.length > 0) return dados;
    }
  } catch (e) {
    console.warn('Não foi possível ler o localStorage:', e);
  }
  const iniciais = gerarDadosIniciais();
  salvarTransacoes(iniciais);
  return iniciais;
}

function salvarTransacoes(lista) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(lista));
  } catch (e) {
    console.warn('Não foi possível salvar no localStorage:', e);
  }
}

/* ---------- estado ---------- */

let transacoes = carregarTransacoes();
const mesesDisponiveis = ultimosMeses(6);
let mesSelecionado = mesesDisponiveis[mesesDisponiveis.length - 1]; // mês atual
let categoriaFiltro = '';
let textoBusca = '';

let graficoMensal = null;
let graficoCategorias = null;

/* ---------- filtros ---------- */

function transacoesDoMes(mes) {
  return mes === 'todos'
    ? transacoes
    : transacoes.filter((t) => chaveMes(t.data) === mes);
}

function transacoesFiltradas() {
  const base = transacoesDoMes(mesSelecionado);
  return base.filter((t) => {
    const porCategoria = !categoriaFiltro || t.categoria === categoriaFiltro;
    const porBusca = !textoBusca || t.descricao.toLowerCase().includes(textoBusca);
    return porCategoria && porBusca;
  });
}

/* ---------- renderização ---------- */

function renderResumo() {
  const doMes = transacoesDoMes(mesSelecionado);
  const receitas = doMes.filter((t) => t.tipo === 'receita').reduce((s, t) => s + t.valor, 0);
  const despesas = doMes.filter((t) => t.tipo === 'despesa').reduce((s, t) => s + t.valor, 0);
  const saldo = transacoes.reduce((s, t) => s + (t.tipo === 'receita' ? t.valor : -t.valor), 0);

  $('#saldo-total').textContent = fmtMoeda.format(saldo);
  $('#receitas-mes').textContent = fmtMoeda.format(receitas);
  $('#despesas-mes').textContent = fmtMoeda.format(despesas);

  const rotulo = mesSelecionado === 'todos' ? 'todos os meses' : nomeMes(mesSelecionado);
  $('#label-receitas-mes').textContent = `Em ${rotulo}`;
  $('#label-despesas-mes').textContent = `Em ${rotulo}`;
  $('#titulo-pizza-mes').textContent = mesSelecionado === 'todos' ? 'todos os meses' : nomeMes(mesSelecionado);
}

function renderTabela() {
  const lista = transacoesFiltradas()
    .slice()
    .sort((a, b) => (a.data < b.data ? 1 : -1));
  const corpo = $('#tabela-transacoes');
  $('#sem-transacoes').hidden = lista.length > 0;

  corpo.innerHTML = lista.map((t) => `
    <tr>
      <td>${formatarData(t.data)}</td>
      <td>${escapeHtml(t.descricao)}</td>
      <td>${escapeHtml(t.categoria)}</td>
      <td><span class="etiqueta ${t.tipo}">${t.tipo === 'receita' ? 'Receita' : 'Despesa'}</span></td>
      <td class="valor ${t.tipo}">${t.tipo === 'receita' ? '+' : '−'} ${fmtMoeda.format(t.valor)}</td>
      <td><button type="button" class="btn-excluir" data-excluir="${t.id}" aria-label="Excluir ${escapeHtml(t.descricao)}">Excluir</button></td>
    </tr>`).join('');
}

function renderGraficos() {
  if (typeof Chart === 'undefined') {
    $('#aviso-grafico').hidden = false;
    return;
  }
  $('#aviso-grafico').hidden = true;

  const rotulos = mesesDisponiveis.map(nomeMesCurto);
  const receitasPorMes = mesesDisponiveis.map((mes) =>
    transacoes.filter((t) => chaveMes(t.data) === mes && t.tipo === 'receita')
      .reduce((s, t) => s + t.valor, 0));
  const despesasPorMes = mesesDisponiveis.map((mes) =>
    transacoes.filter((t) => chaveMes(t.data) === mes && t.tipo === 'despesa')
      .reduce((s, t) => s + t.valor, 0));

  if (graficoMensal) graficoMensal.destroy();
  graficoMensal = new Chart($('#grafico-mensal'), {
    type: 'bar',
    data: {
      labels: rotulos,
      datasets: [
        { label: 'Receitas', data: receitasPorMes, backgroundColor: '#15803d' },
        { label: 'Despesas', data: despesasPorMes, backgroundColor: '#b91c1c' },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { position: 'bottom' },
        tooltip: { callbacks: { label: (ctx) => ` ${ctx.dataset.label}: ${fmtMoeda.format(ctx.parsed.y)}` } },
      },
      scales: { y: { ticks: { callback: (v) => fmtMoeda.format(v) } } },
    },
  });

  const despesasMes = transacoesDoMes(mesSelecionado).filter((t) => t.tipo === 'despesa');
  const porCategoria = {};
  despesasMes.forEach((t) => { porCategoria[t.categoria] = (porCategoria[t.categoria] || 0) + t.valor; });
  const categorias = Object.keys(porCategoria);
  $('#sem-dados-pizza').hidden = categorias.length > 0;

  if (graficoCategorias) graficoCategorias.destroy();
  graficoCategorias = new Chart($('#grafico-categorias'), {
    type: 'doughnut',
    data: {
      labels: categorias,
      datasets: [{ data: categorias.map((c) => porCategoria[c]), backgroundColor: CORES_PIZZA }],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { position: 'bottom' },
        tooltip: { callbacks: { label: (ctx) => ` ${ctx.label}: ${fmtMoeda.format(ctx.parsed)}` } },
      },
    },
  });
}

function renderTudo() {
  renderResumo();
  renderTabela();
  renderGraficos();
}

function escapeHtml(texto) {
  return String(texto).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));
}

/* ---------- formulário / modal ---------- */

function atualizarCategoriasDoFormulario() {
  const tipo = $('#campo-tipo').value;
  const select = $('#campo-categoria');
  select.innerHTML = CATEGORIAS[tipo].map((c) => `<option value="${c}">${c}</option>`).join('');
}

function abrirModal() {
  atualizarCategoriasDoFormulario();
  $('#campo-data').value = new Date().toISOString().slice(0, 10);
  $('#modal').hidden = false;
  $('#campo-descricao').focus();
}

function fecharModal() {
  $('#modal').hidden = true;
  $('#form-transacao').reset();
  atualizarCategoriasDoFormulario();
}

function adicionarTransacao(evento) {
  evento.preventDefault();
  const descricao = $('#campo-descricao').value.trim();
  const valor = Number($('#campo-valor').value);
  const tipo = $('#campo-tipo').value;
  const categoria = $('#campo-categoria').value;
  const data = $('#campo-data').value;
  if (!descricao || !valor || valor <= 0 || !data) return;

  const proximoId = transacoes.reduce((max, t) => Math.max(max, t.id), 0) + 1;
  transacoes.push({ id: proximoId, descricao, valor, tipo, categoria, data });
  salvarTransacoes(transacoes);
  fecharModal();
  renderTudo();
}

function excluirTransacao(id) {
  const t = transacoes.find((item) => item.id === id);
  if (!t) return;
  if (!window.confirm(`Excluir a transação "${t.descricao}" (${fmtMoeda.format(t.valor)})?`)) return;
  transacoes = transacoes.filter((item) => item.id !== id);
  salvarTransacoes(transacoes);
  renderTudo();
}

/* ---------- inicialização ---------- */

function inicializar() {
  const selectMes = $('#filtro-mes');
  selectMes.innerHTML =
    mesesDisponiveis.map((mes) => `<option value="${mes}">${nomeMes(mes)}</option>`).join('') +
    '<option value="todos">Todos os meses</option>';
  selectMes.value = mesSelecionado;
  selectMes.addEventListener('change', () => { mesSelecionado = selectMes.value; renderTudo(); });

  const selectCategoria = $('#filtro-categoria');
  const todasCategorias = [...new Set([...CATEGORIAS.receita, ...CATEGORIAS.despesa])].sort();
  selectCategoria.innerHTML = '<option value="">Todas as categorias</option>' +
    todasCategorias.map((c) => `<option value="${c}">${c}</option>`).join('');
  selectCategoria.addEventListener('change', () => { categoriaFiltro = selectCategoria.value; renderTabela(); });

  $('#busca').addEventListener('input', (e) => {
    textoBusca = e.target.value.trim().toLowerCase();
    renderTabela();
  });

  $('#btn-nova-transacao').addEventListener('click', abrirModal);
  $('#btn-cancelar').addEventListener('click', fecharModal);
  $('#campo-tipo').addEventListener('change', atualizarCategoriasDoFormulario);
  $('#form-transacao').addEventListener('submit', adicionarTransacao);
  $('#modal').addEventListener('click', (e) => { if (e.target === e.currentTarget) fecharModal(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('#modal').hidden) fecharModal(); });

  $('#tabela-transacoes').addEventListener('click', (e) => {
    const botao = e.target.closest('[data-excluir]');
    if (botao) excluirTransacao(Number(botao.dataset.excluir));
  });

  renderTudo();
}

document.addEventListener('DOMContentLoaded', inicializar);
