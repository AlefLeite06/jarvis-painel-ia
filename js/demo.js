/* Dados fictícios para a demonstração (index.html?demo). Nada aqui é real. */
window.JARVIS_DEMO = () => {
  const d = (dias, h = 9, m = 0) => {
      const x = new Date();
      x.setDate(x.getDate() + dias);
      x.setHours(h, m, 0, 0);
      return x.toISOString();
    },
    dia = (n) => d(n).slice(0, 10);
  const no = (titulo, pai, projeto, tipo, status, x, y, proximo = '', notas = '') => ({
    titulo,
    pai,
    projeto,
    tipo,
    status,
    x,
    y,
    proximo,
    notas,
    links: [],
    atualizadoEm: d(-1),
  });
  return {
    config: { perfil: { nome: 'Alex', sobre: 'Pessoa fictícia da demonstração.' } },
    nos: {
      root: no('J.A.R.V.I.S.', null, null, 'nucleo', 'ok', 50, 50),
      cafe: no(
        'Cafeteria Aurora',
        'root',
        'cafe',
        'projeto',
        'espera',
        24,
        34,
        'Aprovar o cardápio de verão',
        'Abertura da segunda loja em preparação.',
      ),
      podcast: no(
        'Podcast Órbita',
        'root',
        'podcast',
        'projeto',
        'ok',
        76,
        32,
        'Gravar o episódio 12',
        'Um episódio por semana, às quintas.',
      ),
      estudos: no('Estudos', 'root', 'estudos', 'projeto', 'definicao', 50, 82, 'Escolher o curso de espanhol'),
      'cafe-menu': no('Cardápio', 'cafe', 'cafe', 'area', 'espera', 10, 20, 'Aprovar 3 receitas'),
      'cafe-loja': no('Segunda loja', 'cafe', 'cafe', 'area', 'travado', 9, 48, 'Cobrar o alvará'),
      'cafe-equipe': no('Equipe', 'cafe', 'cafe', 'area', 'ok', 30, 12, 'Escala de janeiro'),
      'pod-pauta': no('Pautas', 'podcast', 'podcast', 'area', 'ok', 92, 20, 'Pauta sobre marés'),
      'pod-edicao': no('Edição', 'podcast', 'podcast', 'area', 'ok', 93, 46, 'Cortes do episódio 11'),
      'pod-conv': no('Convidados', 'podcast', 'podcast', 'area', 'espera', 70, 11, 'Confirmar a data'),
      'est-esp': no('Espanhol', 'estudos', 'estudos', 'area', 'definicao', 34, 92),
      'est-leit': no('Leituras', 'estudos', 'estudos', 'area', 'ok', 68, 92, 'Terminar o capítulo 6'),
    },
    pendencias: {
      p1: {
        titulo: 'Aprovar o cardápio de verão',
        projeto: 'cafe',
        origem: 'Rotina da manhã',
        desde: d(-2),
        feito: false,
        prioridade: 1,
        detalhe: 'Três receitas novas esperam o seu sim.',
        recomendacao: 'Aprovar as três e testar por duas semanas.',
        kit: '1. Abra a ficha das receitas.\n2. Marque o que muda.\n3. Clique em Marcar como feito.',
      },
      p2: {
        titulo: 'Confirmar a data com a convidada',
        projeto: 'podcast',
        origem: 'Chat',
        desde: d(-1),
        feito: false,
        prioridade: 2,
      },
      p3: {
        titulo: 'Escolher o curso de espanhol',
        projeto: 'estudos',
        origem: 'Chat',
        desde: d(-4),
        feito: false,
        prioridade: 3,
      },
    },
    automacoes: {
      a1: {
        nome: 'Briefing da manhã',
        projeto: 'geral',
        agenda: 'Todo dia às 7h',
        cron: '0 7 * * *',
        estado: 'ok',
        ultima: d(0, 7),
        ordem: 1,
      },
      a2: {
        nome: 'Resumo de avaliações',
        projeto: 'cafe',
        agenda: 'Seg, qua e sex às 18h',
        cron: '0 18 * * 1,3,5',
        estado: 'ok',
        ultima: d(-1, 18),
        ordem: 2,
      },
      a3: {
        nome: 'Ideias de pauta',
        projeto: 'podcast',
        agenda: 'Todo dia às 13h30',
        cron: '30 13 * * *',
        estado: 'ok',
        ultima: d(-1, 13, 30),
        ordem: 3,
      },
      a4: {
        nome: 'Revisão da semana',
        projeto: 'estudos',
        agenda: 'Domingo às 20h',
        cron: '0 20 * * 0',
        estado: 'pausada',
        ultima: d(-8, 20),
        ordem: 4,
      },
    },
    tarefas: {
      t1: {
        titulo: 'Comparar 3 fornecedores de café',
        projeto: 'cafe',
        status: 'em andamento',
        criadoEm: d(-1),
        detalhe: 'Preço, prazo e pedido mínimo.',
        pronto: 'tabela com os 3 e uma recomendação',
      },
      t2: {
        titulo: 'Roteiro do episódio 12',
        projeto: 'podcast',
        status: 'na fila',
        criadoEm: d(-1),
        pronto: 'roteiro de 20 minutos',
      },
      t3: {
        titulo: 'Lista de leituras do mês',
        projeto: 'estudos',
        status: 'feita',
        criadoEm: d(-3),
        resultado: 'Quatro livros escolhidos.',
        auditoria: 'APROVA',
      },
    },
    comandos: {
      c1: {
        acao: 'criar',
        alvoNome: 'nova automação',
        resumo: 'Criar o lembrete de estoque às sextas',
        detalhe: 'Confere o estoque e avisa o que falta.',
        status: 'aguardando aprovação',
        vital: true,
        criadoEm: d(0, 8),
      },
    },
    decisoes: {
      x1: {
        projeto: 'cafe',
        texto: 'A segunda loja abre só depois do alvará.',
        porque: 'Evita pagar aluguel parado.',
        data: d(-6),
        fonte: 'chat',
      },
      x2: {
        projeto: 'podcast',
        texto: 'Um episódio por semana, às quintas.',
        porque: 'Foi o dia com mais ouvintes.',
        data: d(-12),
        fonte: 'chat',
      },
    },
    registro: {
      r1: { projeto: 'podcast', texto: 'Episódio 11 publicado.', data: d(0, 8), fonte: 'rotina' },
      r2: { projeto: 'cafe', texto: 'Fornecedor respondeu com a nova tabela.', data: d(-1), fonte: 'rotina' },
    },
    caixa: {
      k1: { tipo: 'receita', fonte: 'Vendas da loja', valor: 4820, projeto: 'cafe', data: dia(-1) },
      k2: { tipo: 'receita', fonte: 'Patrocínio', valor: 900, projeto: 'podcast', data: dia(-3) },
      k3: { tipo: 'custo', fonte: 'Fornecedores', valor: 2140, projeto: 'cafe', data: dia(-2) },
    },
    placar: {
      l1: {
        decisao: 'Trocar o fornecedor de leite',
        criterio: 'custo cai 10% em 30 dias',
        data: d(-40),
        projeto: 'cafe',
        resultado: 'acertou',
      },
    },
    repasses: {},
    briefing: {
      atual: {
        titulo: saudacaoDemo(),
        texto:
          'Tudo em ordem. O cardápio de verão é o que mais destrava o seu dia.\nO alvará da segunda loja continua parado.',
        prioridades: ['Aprovar o cardápio de verão'],
        alertas: ['Alvará sem resposta há 5 dias'],
        geradoEm: d(0, 7),
        fonte: 'demonstração',
      },
    },
  };
  function saudacaoDemo() {
    const h = new Date().getHours();
    return (h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite') + ', Alex.';
  }
};
