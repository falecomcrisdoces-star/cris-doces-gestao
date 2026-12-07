// Dados DEMONSTRATIVOS (fictícios). Todas as datas são relativas a "hoje" para a demo nunca ficar velha.
import { addDays, monthKey, addMonths, monthRange, fromIso, iso } from '../domain/dates.js';
import { round2 } from '../domain/format.js';

export const DEMO_EMAIL = 'demo@gestao.app';
export const DEMO_BUSINESS = 'Confeitaria Flor de Açúcar';

// Imagens de EXEMPLO geradas em SVG (não são fotos de pessoas reais).
const sample = (label, c1, c2, tone) => `data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 450"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs><rect width="600" height="450" fill="url(#g)"/><ellipse cx="300" cy="360" rx="190" ry="26" fill="rgba(0,0,0,.12)"/><rect x="170" y="230" width="260" height="120" rx="16" fill="${tone}"/><rect x="190" y="180" width="220" height="70" rx="14" fill="#fff" opacity=".85"/><circle cx="300" cy="160" r="16" fill="#b8603f"/><text x="300" y="60" font-family="Georgia,serif" font-size="34" text-anchor="middle" fill="#3b2a22">${label}</text><text x="300" y="420" font-family="sans-serif" font-size="16" text-anchor="middle" fill="#3b2a22" opacity=".7">imagem de exemplo</text></svg>`)}`;

export function defaultSettings(overrides = {}) {
  return {
    id: 'main', mode: 'empty', businessName: 'Minha Confeitaria', ownerName: 'Confeiteira', account: null, session: null,
    communityRole: 'aluna', announcement: null, greetingOn: true, verseOn: false, verse: '', verseRef: '', menuTitle: 'Nosso cardápio',
    menuSubtitle: 'Delícias feitas com carinho para adoçar seus momentos.', menuNote: 'Consulte disponibilidade e faça seu pedido diretamente com a confeitaria.',
    subscription: { state: 'ativa', plan: 'mensal', startedAt: null }, checklist: { date: null, done: [] }, ...overrides,
  };
}

export function buildDemo(today) {
  const D = (n) => addDays(today, n);
  const mk = (id, o) => ({ id, demo: true, ...o });
  const stockRows = [
    ['chocolate-m', 'Chocolate meio amargo', 'Ingrediente', 'kg', 1.2, 2, 42],
    ['chocolate-l', 'Chocolate ao leite', 'Ingrediente', 'kg', 3, 2, 38],
    ['leite-cond', 'Leite condensado (395 g)', 'Ingrediente', 'un', 14, 8, 6.9],
    ['creme-leite', 'Creme de leite (200 g)', 'Ingrediente', 'un', 18, 10, 3.8],
    ['morango', 'Morango', 'Ingrediente', 'bandeja', 2, 3, 11],
    ['farinha', 'Farinha de trigo', 'Ingrediente', 'kg', 8, 5, 5.2],
    ['acucar', 'Açúcar refinado', 'Ingrediente', 'kg', 6, 4, 4.5],
    ['ovos', 'Ovos', 'Ingrediente', 'un', 30, 24, 0.9],
    ['manteiga', 'Manteiga', 'Ingrediente', 'kg', 1.5, 1, 42],
    ['granulado', 'Granulado de chocolate', 'Ingrediente', 'kg', 0.8, 0.5, 28],
    ['cx-bolo', 'Caixa para bolo', 'Embalagem', 'un', 6, 8, 4.5],
    ['cx-fatia', 'Caixa para fatia', 'Embalagem', 'un', 12, 20, 1.2],
    ['forminha', 'Forminha de brigadeiro', 'Embalagem', 'un', 250, 100, 0.09],
    ['cx-bombom', 'Caixa para bombons (6 un)', 'Embalagem', 'un', 15, 10, 2.8],
    ['leite-ninho', 'Leite em pó (Ninho)', 'Ingrediente', 'kg', 0.5, 1, 48],
    ['abacaxi', 'Abacaxi', 'Ingrediente', 'un', 1, 2, 9],
    ['coco', 'Coco ralado', 'Ingrediente', 'kg', 0.4, 0.3, 26],
    ['cafe', 'Café solúvel', 'Ingrediente', 'kg', 0.1, 0.1, 120],
    ['doce-leite', 'Doce de leite', 'Ingrediente', 'kg', 0.8, 0.5, 24],
    ['chocolate-b', 'Chocolate branco', 'Ingrediente', 'kg', 0.5, 0.5, 40],
    ['corante', 'Corante vermelho', 'Ingrediente', 'un', 0, 1, 6.5],
  ];
  const stockItems = stockRows.map(([id, name, kind, unit, qty, min, unitCost]) => mk(id, { name, kind, unit, qty, min, unitCost }));
  const L = (itemId, qty) => ({ itemId, qty });
  const recipes = [
    mk('r-bolo', { name: 'Bolo Dois Amores', category: 'Bolos', description: 'Massa de chocolate com recheio de brigadeiro branco e morangos.', yieldQty: 1, yieldUnit: 'bolo', price: 145, notes: 'Serve 12 fatias.', lines: [L('leite-cond', 2), L('creme-leite', 2), L('chocolate-m', 0.3), L('farinha', 0.3), L('acucar', 0.2), L('ovos', 4), L('manteiga', 0.1), L('morango', 1), L('cx-bolo', 1)] }),
    mk('r-brig', { name: 'Brigadeiro gourmet', category: 'Doces finos', description: 'Brigadeiro cremoso de chocolate ao leite, enrolado na hora.', yieldQty: 25, yieldUnit: 'un', price: 3, notes: '', lines: [L('leite-cond', 3), L('chocolate-l', 0.15), L('manteiga', 0.03), L('granulado', 0.1), L('forminha', 25)] }),
    mk('r-bombom', { name: 'Bombom de morango', category: 'Bombons', description: 'Morango fresco coberto com chocolate meio amargo.', yieldQty: 20, yieldUnit: 'un', price: 5.5, notes: '', lines: [L('chocolate-m', 0.5), L('morango', 1), L('creme-leite', 1), L('cx-bombom', 3)] }),
    mk('r-fatia', { name: 'Fatia Chocolatudo', category: 'Fatias', description: 'Fatia generosa de bolo de chocolate com ganache.', yieldQty: 10, yieldUnit: 'fatias', price: 18, notes: '', lines: [L('chocolate-m', 0.4), L('leite-cond', 2), L('creme-leite', 2), L('farinha', 0.3), L('ovos', 4), L('acucar', 0.2), L('cx-fatia', 10)] }),
    mk('r-bolo-choc', { name: 'Bolo grande chocolatudo', category: 'Bolos', description: 'Bolo grande de chocolate com ganache.', yieldQty: 1, yieldUnit: 'bolo', price: 180, notes: '', lines: [L('chocolate-m', 0.35), L('leite-cond', 2), L('creme-leite', 2), L('farinha', 0.4), L('acucar', 0.25), L('ovos', 5), L('manteiga', 0.12), L('cx-bolo', 1)] }),
    mk('r-bolo-ninho', { name: 'Bolo grande morango com ninho', category: 'Bolos', description: 'Creme de leite Ninho com morangos frescos.', yieldQty: 1, yieldUnit: 'bolo', price: 175, notes: '', lines: [L('leite-ninho', 0.3), L('leite-cond', 2), L('creme-leite', 2), L('morango', 2), L('farinha', 0.4), L('acucar', 0.2), L('ovos', 5), L('manteiga', 0.1), L('cx-bolo', 1)] }),
    mk('r-bolo-abacaxi', { name: 'Bolo grande abacaxi com coco', category: 'Bolos', description: 'Recheio de abacaxi com coco.', yieldQty: 1, yieldUnit: 'bolo', price: 165, notes: '', lines: [L('abacaxi', 2), L('coco', 0.3), L('leite-cond', 2), L('creme-leite', 1), L('farinha', 0.4), L('acucar', 0.3), L('ovos', 5), L('manteiga', 0.1), L('cx-bolo', 1)] }),
    mk('r-bolo-cafe', { name: 'Bolo slice café com caramelo', category: 'Bolos', description: 'Bolo slice com creme de café e caramelo.', yieldQty: 1, yieldUnit: 'bolo', price: 120, notes: '', lines: [L('cafe', 0.02), L('doce-leite', 0.4), L('creme-leite', 2), L('farinha', 0.3), L('acucar', 0.2), L('ovos', 4), L('manteiga', 0.1), L('cx-bolo', 1)] }),
    mk('r-bom-vermelho', { name: 'Bombom de morango vermelho', category: 'Bombons', description: 'Morango com cobertura de chocolate branco vermelho.', yieldQty: 20, yieldUnit: 'un', price: 6.5, notes: '', lines: [L('chocolate-b', 0.5), L('corante', 1), L('morango', 1), L('cx-bombom', 4)] }),
    mk('r-bom-trad', { name: 'Bombom tradicional de morango', category: 'Bombons', description: 'Morango com chocolate meio amargo.', yieldQty: 20, yieldUnit: 'un', price: 5.5, notes: '', lines: [L('chocolate-m', 0.5), L('morango', 1), L('creme-leite', 1), L('cx-bombom', 4)] }),
  ];
  const menuItems = [
    mk('m1', { name: 'Bolo Dois Amores', category: 'Bolos', description: 'Chocolate com brigadeiro branco e morangos. Serve 12 fatias.', price: 145, available: true, recipeId: 'r-bolo', photo: null }),
    mk('m2', { name: 'Bolo de aniversário personalizado', category: 'Bolos', description: 'Escolha sabor, recheio e tema. Sob encomenda com 3 dias de antecedência.', price: 185, available: true, recipeId: null, photo: null }),
    mk('m3', { name: 'Fatia Chocolatudo', category: 'Fatias', description: 'Bolo de chocolate com ganache cremosa.', price: 18, available: true, recipeId: 'r-fatia', photo: null }),
    mk('m4', { name: 'Brigadeiro gourmet (unidade)', category: 'Doces finos', description: 'Pedido mínimo de 25 unidades.', price: 3, available: true, recipeId: 'r-brig', photo: null }),
    mk('m5', { name: 'Bombom de morango', category: 'Bombons', description: 'Morango fresco com cobertura de chocolate meio amargo.', price: 5.5, available: true, recipeId: 'r-bombom', photo: null }),
    mk('m6', { name: 'Torta de limão', category: 'Tortas', description: 'Disponível apenas em algumas semanas.', price: 95, available: false, recipeId: null, photo: null }),
  ];
  const O = (id, client, phone, product, quantity, d, time, total, deposit, status, kind, notes) => mk(id, { client, phone, product, quantity, date: d, time, total, deposit, status, kind, notes, createdAt: D(-4), history: [{ at: D(-4), text: 'Encomenda criada' }] });
  const orders = [
    O('o1', 'Mariana Souza', '(11) 98888-1001', 'Bolo de aniversário • Dois Amores', 1, D(1), '14:00', 185, 90, 'Confirmado', 'Encomenda', 'Decoração delicada em tons rosé.'),
    O('o2', 'Fernanda Lima', '(11) 97777-2002', 'Doces finos para evento', 100, D(2), '10:30', 320, 160, 'Em produção', 'Evento', 'Brigadeiro e beijinho.'),
    O('o3', 'Paula Mendes', '(21) 96666-3003', 'Bolo • Chocolate com morango', 1, D(3), '16:00', 145, 0, 'Orçamento', 'Encomenda', 'Cliente vai confirmar até amanhã.'),
    O('o4', 'Ana Carolina', '(31) 95555-4004', 'Kit festa', 1, D(5), '12:00', 260, 100, 'Confirmado', 'Retirada', ''),
    O('o5', 'Roberta Alves', '(11) 94444-5005', 'Fatias Chocolatudo (10 un)', 10, D(8), '09:30', 180, 60, 'Confirmado', 'Encomenda', 'Alergia: sem castanhas.'),
    O('o6', 'Juliana Rocha', '(11) 93333-6006', 'Bolo • Dois Amores', 1, D(-2), '15:00', 210, 210, 'Entregue', 'Encomenda', ''),
    O('o7', 'Camila Torres', '(21) 92222-7007', 'Bombons de morango (40 un)', 40, D(-6), '11:00', 220, 220, 'Entregue', 'Encomenda', ''),
    O('o8', 'Beatriz Nunes', '(31) 91111-8008', 'Bolo personalizado', 1, D(-9), '17:00', 240, 0, 'Cancelado', 'Encomenda', 'Cliente desistiu.'),
  ];
  // Caixa: um lançamento de sinal por encomenda com sinal (coerente com os pedidos).
  const transactions = [];
  let n = 0; const T = (date, desc, type, amount, category, orderId = null) => transactions.push(mk(`t${++n}`, { date, desc, type, amount: round2(amount), category, orderId }));
  for (const o of orders.filter((x) => x.deposit > 0)) {
    const dd = o.date < today ? addDays(o.date, -3) : (today);
    T(dd > today ? today : dd, `${o.status === 'Entregue' ? 'Pagamento' : 'Sinal'} · ${o.client}`, 'Entrada', o.deposit, 'Encomendas', o.id);
  }
  // Mês atual: vendas e despesas proporcionais ao ritmo (para metas e gráficos fazerem sentido em qualquer dia).
  const key = monthKey(today), day = fromIso(today).getDate(), dim = monthRange(key).to.slice(8) * 1;
  const monthBudget = 8000 * (day / dim) * 0.8;
  const steps = Math.min(day, 5);
  for (let i = 0; i < steps; i++) {
    const d = `${key}-${String(Math.max(1, Math.round(((i + 1) * day) / steps))).padStart(2, '0')}`;
    T(d, i % 2 ? 'Venda no balcão' : 'Venda na feira', 'Entrada', monthBudget / steps, 'Vendas');
    if (i % 2 === 0) T(d, i === 0 ? 'Compra de ingredientes' : 'Embalagens e etiquetas', 'Saída', (monthBudget / steps) * 0.3, i === 0 ? 'Ingredientes' : 'Embalagens');
  }
  T(`${key}-01`, 'Conta de gás e energia (parte da cozinha)', 'Saída', 120, 'Contas e taxas');
  // Meses anteriores: resumo para os gráficos.
  [[-1, 6900, 2400], [-2, 6200, 2150], [-3, 5400, 1900], [-4, 5800, 2050], [-5, 4700, 1750]].forEach(([m, inc, out]) => {
    const k = addMonths(key, m);
    T(`${k}-12`, 'Vendas do mês (feira, balcão e encomendas)', 'Entrada', inc * 0.55, 'Vendas');
    T(`${k}-20`, 'Encomendas do mês', 'Entrada', inc * 0.45, 'Encomendas');
    T(`${k}-08`, 'Compras de ingredientes', 'Saída', out * 0.65, 'Ingredientes');
    T(`${k}-15`, 'Embalagens e contas', 'Saída', out * 0.35, 'Embalagens');
  });
  const goals = [mk(`g-${key}`, { month: key, monthly: 8000, weekly: 2000 })];
  [-1, -2, -3].forEach((m, i) => { const k = addMonths(key, m); goals.push(mk(`g-${k}`, { month: k, monthly: [7000, 6500, 6000][i], weekly: [1750, 1600, 1500][i] })); });
  const P = (id, o) => mk(id, { type: 'texto', photos: [], consent: false, mine: false, comments: [], liked: false, pinned: false, ...o });
  const posts = [
    P('p1', { author: 'Equipe da comunidade', role: 'Comunicado', text: 'Bem-vinda! Este espaço é para trocar experiências, celebrar conquistas e aprender com quem vive a confeitaria na prática.', createdAt: D(-6), likes: 12, pinned: true }),
    P('p4', { author: 'Priscila Moura', role: 'Aluna', type: 'antes-depois', photos: [sample('ANTES', '#f1e3d3', '#e5cdb5', '#d9b99a'), sample('DEPOIS', '#f6e4da', '#f0c9b6', '#b8603f')], consent: true, text: 'Em 2 meses meus bolos saíram do “caseiro simples” para encomendas de festa. Ainda não acredito na diferença! Obrigada pela força de vocês.', createdAt: D(-1), likes: 21, comments: [{ author: 'Lúcia Ferreira', text: 'Ficou lindo demais! Parabéns! 👏', createdAt: D(-1) }] }),
    P('p5', { author: 'Marcela Duarte', role: 'Aluna', type: 'conquista', photos: [sample('1ª ENCOMENDA', '#e4eee3', '#cfe0cd', '#8fae93'), sample('FEIRA', '#f8ebd2', '#efd9a8', '#c99a4b')], consent: true, text: 'Fechei minha primeira encomenda de 100 docinhos e participei da feira do bairro neste fim de semana!', createdAt: D(-3), likes: 14 }),
    P('p2', { author: 'Lúcia Ferreira', role: 'Confeiteira', text: 'Acabei de recalcular o preço do meu bolo de pote e descobri que eu estava vendendo quase no custo. Vale muito a pena revisar! 💛', createdAt: D(-2), likes: 8, comments: [{ author: 'Priscila Moura', text: 'Aconteceu o mesmo comigo mês passado. Depois do ajuste, a margem subiu bem.', createdAt: D(-2) }] }),
    P('p3', { author: 'Equipe da comunidade', role: 'Desafio da semana', text: 'Escolha um produto, calcule o custo real e confira se seu preço paga o trabalho e os custos do negócio. Conte aqui o que descobriu!', createdAt: D(-1), likes: 5 }),
  ];
  const payments = [
    mk('pay1', { date: addMonths(key, -2) + '-' + today.slice(8), desc: 'Plano mensal · primeiro mês', amount: 7.99, status: 'Pago', simulated: true }),
    mk('pay2', { date: addMonths(key, -1) + '-' + today.slice(8), desc: 'Plano mensal · renovação', amount: 14, status: 'Pago', simulated: true }),
    mk('pay3', { date: today, desc: 'Plano mensal · renovação', amount: 14, status: 'Pago', simulated: true }),
  ];
  const productionPlans = [mk('plan1', { name: 'Evento do fim de semana', date: D(5), note: 'Exemplo: 4 bolos e 200 bombons de morango.', status: 'planejado', producedAt: null,
    lines: [{ recipeId: 'r-bolo-choc', qty: 1 }, { recipeId: 'r-bolo-ninho', qty: 1 }, { recipeId: 'r-bolo-abacaxi', qty: 1 }, { recipeId: 'r-bolo-cafe', qty: 1 }, { recipeId: 'r-bom-vermelho', qty: 100 }, { recipeId: 'r-bom-trad', qty: 100 }] })];
  const settings = defaultSettings({
    mode: 'demo', communityRole: 'admin', businessName: DEMO_BUSINESS, ownerName: 'Lívia', account: { name: 'Lívia (demonstração)', email: DEMO_EMAIL },
    menuTitle: 'Cardápio Flor de Açúcar', menuSubtitle: 'Doces artesanais feitos com carinho, do jeitinho que você sonhou.',
    subscription: { state: 'ativa', plan: 'mensal', startedAt: addMonths(key, -2) + '-01' },
    announcement: { on: true, title: 'Live toda quinta-feira, às 20h', text: 'Toda semana nos encontramos ao vivo para tirar dúvidas, mostrar bastidores e comemorar as conquistas de vocês. Chegue com a sua pergunta!', youtubeUrl: 'https://www.youtube.com/', contactKind: 'whatsapp', contact: '(11) 90000-0000', updatedAt: today },
  });
  return { orders, recipes, stockItems, stockMoves: [], menuItems, transactions, goals, posts, payments, productionPlans, settings: [settings] };
}
export const buildEmpty = () => ({ orders: [], recipes: [], stockItems: [], stockMoves: [], menuItems: [], transactions: [], goals: [], posts: [], payments: [], productionPlans: [], settings: [] });
export { iso };
