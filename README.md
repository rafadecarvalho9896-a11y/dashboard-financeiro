# Dashboard Financeiro

Dashboard pessoal de controle financeiro, feito em **HTML, CSS e JavaScript puros** (sem frameworks de build). Projeto de portfólio de Rafael Carvalho.

## O que faz

- **Cards de resumo:** saldo total (todas as transações), receitas do mês e despesas do mês, em R$ no formato pt-BR.
- **Gráfico de barras** (Chart.js) com receitas x despesas dos últimos 6 meses.
- **Gráfico de pizza** com as despesas por categoria do mês selecionado.
- **Tabela de transações** com filtro por mês, filtro por categoria e busca por descrição.
- **Adicionar transação** por modal (descrição, valor, tipo receita/despesa, categoria e data) e **excluir** transação com confirmação.
- **Persistência em localStorage:** as transações ficam salvas no navegador. Na primeira abertura, o app gera dados realistas de exemplo (salário, aluguel, mercado, contas, transporte etc.) dos últimos 6 meses.

## Como rodar

Não precisa instalar nada. Basta abrir o arquivo `index.html` no navegador — ou servir a pasta como site estático, por exemplo:

```bash
python3 -m http.server 8000
# depois abra http://localhost:8000
```

> O gráfico usa o Chart.js via CDN, então é preciso estar online para os gráficos aparecerem. Sem internet, a tabela e os cards continuam funcionando e um aviso é exibido no lugar do gráfico.

## Tecnologias

- HTML5 semântico
- CSS3 responsivo (mobile-first, grid e flexbox)
- JavaScript (ES6+) — manipulação de DOM, `localStorage`, `Intl.NumberFormat` para valores em R$
- Chart.js 4 (via CDN) para os gráficos

## Arquivos

| Arquivo | Descrição |
| --- | --- |
| `index.html` | Estrutura da página, cards, gráficos, tabela e modal |
| `style.css` | Estilos, paleta laranja/roxo e layout responsivo |
| `script.js` | Dados, filtros, gráficos, modal e persistência |
| `README.md` | Este arquivo |

## Possíveis evoluções

- Edição de transações existentes
- Exportar transações para CSV
- Meta mensal de gastos por categoria com alerta
