"use strict";
window.KIT_DATA = {
  origens: ["WhatsApp direto","Indicação","Instagram","Google / mapa","Passou na frente","Cliente antigo","Outro"],
  statusCliente: ["Novo contato","Conversando","Cliente ativo","Cliente fiel","Inativo","Não virou cliente"],
  etapas: [
    {id:"novo", nome:"Novo contato"},
    {id:"orcamento", nome:"Orçamento enviado"},
    {id:"aguardando", nome:"Aguardando resposta"},
    {id:"aprovado", nome:"Aprovado"},
    {id:"execucao", nome:"Em execução / produção"},
    {id:"entregue", nome:"Entregue"},
    {id:"perdido", nome:"Perdido"}
  ],
  motivosPerda: ["Preço","Prazo","Fechou com outro","Sumiu / não respondeu","Desistiu","Outro"],
  categorias: ["Venda / serviço","Material / insumo","Deslocamento","Aluguel / espaço","Energia / internet / telefone","Equipamento / ferramenta","Marketing / anúncio","Taxa / imposto","Ajuda / diarista","Retirada do dono","Outro"],
  mensagens: [
    {id:"atendimento", titulo:"Primeiro atendimento", texto:"Olá, {nome}! Tudo bem? Aqui é do {negocio}. Recebi sua mensagem sobre {interesse}. Para te passar o valor certinho, me conta: {pergunta} Assim já te mando o orçamento completo, sem surpresa."},
    {id:"orcamento", titulo:"Enviar orçamento", texto:"{nome}, preparei seu orçamento:\n\n{pedido}\n{itens}\nValor total: {valor}\nPrazo: {prazo}\n\nPara reservar sua data, peço um sinal de {sinal} e o restante na entrega. Posso deixar reservado para você?"},
    {id:"followup", titulo:"Follow-up (sem resposta)", texto:"Oi, {nome}! Passando para saber se você conseguiu ver o orçamento de {pedido} ({valor}). Se o valor ou o prazo não couber agora, me fala que a gente ajusta o escopo. Quer que eu segure sua data?"},
    {id:"followup2", titulo:"Follow-up final (educado)", texto:"{nome}, vou encerrar por aqui para não te incomodar. Se precisar de {pedido} mais para frente, é só me chamar que preparo um orçamento novo. Obrigado pela confiança!"},
    {id:"confirmacao", titulo:"Confirmar serviço / entrega", texto:"Confirmado, {nome}! {pedido} para {prazo}. Qualquer mudança me avisa por aqui, por favor. Obrigado pela preferência!"},
    {id:"sinal", titulo:"Pedir sinal", texto:"{nome}, para garantir sua data de {pedido}, o sinal é de {sinal}. Minha chave Pix: {pix}. Assim que cair, te mando a confirmação por aqui."},
    {id:"cobranca", titulo:"Cobrança educada (vencido)", texto:"Oi, {nome}, tudo bem? Passando para lembrar do saldo de {saldo} referente a {pedido}, que venceu em {vencimento}. Se já pagou, me manda o comprovante que dou baixa aqui. Se precisar, a gente combina uma nova data. Chave Pix: {pix}."},
    {id:"entrega", titulo:"Entrega concluída + avaliação", texto:"{nome}, entregue! Espero que tenha ficado do seu gosto. Se puder, me conta o que achou — sua opinião me ajuda muito. E se conhecer alguém que precise, sua indicação vale ouro para mim."},
    {id:"indicacao", titulo:"Pedir indicação", texto:"Oi, {nome}! Você ficou satisfeito com {pedido}? Se conhecer alguém precisando do mesmo serviço, pode passar meu WhatsApp. Cliente indicado por você tem atendimento prioritário."},
    {id:"reativacao", titulo:"Reativar cliente antigo", texto:"Oi, {nome}, quanto tempo! Aqui é do {negocio}. Estou com agenda aberta esta semana e lembrei de você. Precisa de alguma coisa ou quer que eu prepare um orçamento novo?"},
    {id:"agenda", titulo:"Agenda aberta (divulgação)", texto:"Agenda aberta! Esta semana tenho horários para {interesse}. Quem fechar até sexta garante a data. Me chama aqui que preparo seu orçamento sem compromisso."},
    {id:"desconto", titulo:"Responder pedido de desconto", texto:"{nome}, entendo. O valor de {valor} já está calculado com material, tempo e garantia. O que consigo é ajustar o escopo: tirando {item}, cai para {valorMenor}. Prefere assim ou mantemos o completo?"}
  ],
  implantacao: [
    {dia:"Dia 1", titulo:"Cadastre quem já chamou", texto:"Na aba Clientes, lance todo mundo que te chamou nos últimos 30 dias: nome, WhatsApp, origem e o que pediu. Não precisa estar perfeito."},
    {dia:"Dia 2", titulo:"Orçamentos abertos no funil", texto:"Na aba Pedidos, lance os orçamentos enviados e sem resposta, com data de follow-up para amanhã. É aqui que a venda escondida aparece."},
    {dia:"Dia 3", titulo:"Agenda e entregas", texto:"Lance serviços combinados e entregas da semana com prazo. Confira conflitos de data antes de aceitar pedido novo."},
    {dia:"Dia 4", titulo:"Dinheiro na mesa", texto:"No Financeiro, lance tudo que tem a receber (com vencimento) e as contas a pagar do mês. Marque as recorrentes."},
    {dia:"Dia 5", titulo:"Catálogo e preço", texto:"Cadastre seus produtos/serviços com custo e preço. Rode a calculadora nos 3 itens que mais vende e corrija o que estiver abaixo do mínimo."},
    {dia:"Dia 6", titulo:"Mensagens e follow-up", texto:"Use as mensagens prontas para fazer follow-up de todos os orçamentos parados e cobrar os vencidos, com educação."},
    {dia:"Dia 7", titulo:"Revisão e backup", texto:"Abra Relatórios, veja conversão e origem dos clientes, ajuste a meta do mês e exporte o backup. Repita a rotina de 10 minutos todo dia."}
  ],
  regras: [
    "Todo pedido vira registro — nada fica só na conversa do WhatsApp.",
    "Orçamento sem resposta em 2 dias recebe follow-up. A maioria das vendas acontece no retorno.",
    "Serviço só entra na agenda com sinal ou combinado claro registrado.",
    "Recebeu, registra na hora. Pagou, registra na hora. Memória não é financeiro.",
    "Desconto se troca por escopo menor, nunca por prejuízo: nunca abaixo do preço mínimo.",
    "Sexta-feira, 20 minutos: orçamentos perdidos (anote o motivo), cobranças atrasadas e preços.",
    "Backup toda semana. Celular quebra, dado organizado não precisa quebrar junto."
  ],
  rotina: [
    "Abrir o Hoje e fazer os follow-ups vencidos",
    "Confirmar entregas/serviços de hoje e amanhã",
    "Cobrar recebimentos vencidos (mensagem pronta)",
    "Registrar pedidos e pagamentos de ontem",
    "Conferir estoque abaixo do mínimo"
  ]
};
