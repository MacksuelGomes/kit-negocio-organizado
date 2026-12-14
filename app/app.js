"use strict";
const D = window.KIT_DATA;
const CHAVE = "kit-negocio-organizado-v1";
const $ = id => document.getElementById(id);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const moeda = v => (Number(v)||0).toLocaleString("pt-BR",{style:"currency",currency:"BRL"});
const hojeISO = () => { const d=new Date(); return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0"); };
const fmtData = iso => iso ? iso.split("-").reverse().join("/") : "—";
const diasAte = iso => { if(!iso) return null; const a=new Date(hojeISO()+"T12:00"), b=new Date(iso+"T12:00"); return Math.round((b-a)/864e5); };
const uid = () => Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const mesDe = iso => (iso||"").slice(0,7);
const mesAtual = () => hojeISO().slice(0,7);

let S = carregar();
function estadoVazio(){ return {perfil:{nome:"",whats:"",meta:5000,hora:30,pix:""},clientes:[],pedidos:[],agenda:[],fin:[],itens:[],rotina:{},implantacao:{}}; }
function carregar(){
  try{ const raw=localStorage.getItem(CHAVE); if(raw){ const p=JSON.parse(raw); const base=estadoVazio();
    return {...base,...p,perfil:{...base.perfil,...(p.perfil||{})}}; } }catch(e){}
  return estadoVazio();
}
function salvar(){ localStorage.setItem(CHAVE, JSON.stringify(S)); }
const clientePorId = id => S.clientes.find(c=>c.id===id);
const nomeCliente = id => (clientePorId(id)||{}).nome || "Cliente removido";
const etapaNome = id => (D.etapas.find(e=>e.id===id)||{}).nome || id;
const soDigitos = s => String(s||"").replace(/\D/g,"");
function linkWhats(num, texto){
  let n = soDigitos(num); if(!n) return "";
  if(n.length<=11) n = "55"+n;
  return "https://wa.me/"+n+(texto?("?text="+encodeURIComponent(texto)):"");
}

/* ---------- navegação ---------- */
document.querySelectorAll(".menu-btn").forEach(b=>b.addEventListener("click",()=>{
  document.querySelectorAll(".menu-btn").forEach(x=>x.classList.toggle("ativo",x===b));
  document.querySelectorAll(".aba").forEach(a=>a.classList.toggle("oculto",a.id!=="aba-"+b.dataset.aba));
  window.scrollTo({top:0,behavior:"smooth"});
}));
function irPara(aba){ document.querySelector(`[data-aba="${aba}"]`).click(); }

/* ---------- selects fixos ---------- */
function preencherSelect(el, valores, valorAtual){
  const atual = valorAtual ?? el.value;
  el.innerHTML = valores.map(v=>`<option value="${esc(v)}">${esc(v)}</option>`).join("");
  if(valores.includes(atual)) el.value = atual;
}
preencherSelect($("cliOrigem"), D.origens);
preencherSelect($("cliStatus"), D.statusCliente);
$("cliFiltro").innerHTML = '<option value="">Todas</option>'+D.statusCliente.map(v=>`<option>${esc(v)}</option>`).join("");
$("pedEtapa").innerHTML = D.etapas.map(e=>`<option value="${e.id}">${esc(e.nome)}</option>`).join("");
$("pedFiltro").innerHTML = '<option value="">Todas</option>'+D.etapas.map(e=>`<option value="${e.id}">${esc(e.nome)}</option>`).join("");
preencherSelect($("finCat"), D.categorias);

/* ---------- cálculos ---------- */
const pedidosAbertos = () => S.pedidos.filter(p=>!["entregue","perdido"].includes(p.etapa));
const followVencidos = () => pedidosAbertos().filter(p=>["orcamento","aguardando","novo"].includes(p.etapa) && p.follow && diasAte(p.follow)<=0);
const receberVencidos = () => S.fin.filter(f=>f.tipo==="receber" && f.data && diasAte(f.data)<0);
const pagarVencidos = () => S.fin.filter(f=>f.tipo==="pagar" && f.data && diasAte(f.data)<0);
const estoqueBaixo = () => S.itens.filter(i=>i.tipo!=="servico" && Number(i.min)>0 && Number(i.qtd)<=Number(i.min));
function somaFin(tipo, mes){ return S.fin.filter(f=>f.tipo===tipo && (!mes || mesDe(f.data||f.criado)===mes)).reduce((a,f)=>a+Number(f.valor||0),0); }
function recebidoMes(mes){ return somaFin("recebido",mes); }
function entregueMes(mes){ return S.pedidos.filter(p=>p.etapa==="entregue" && mesDe(p.entregueEm||p.prazo)===mes).reduce((a,p)=>a+Number(p.valor||0),0); }

/* ---------- HOJE ---------- */
function renderHoje(){
  const h = new Date();
  $("hojeTitulo").textContent = "Hoje — " + h.toLocaleDateString("pt-BR",{weekday:"long",day:"numeric",month:"long"});
  $("hojeIntro").textContent = S.perfil.nome ? `Painel do ${S.perfil.nome}. Comece pelas prioridades, depois a rotina de 10 minutos.` : "Comece configurando seu negócio na aba Guia — ou cadastre o primeiro cliente.";
  $("tagline").textContent = S.perfil.nome ? `${S.perfil.nome} — clientes, pedidos e dinheiro sob controle.` : "Clientes, pedidos e dinheiro sob controle — sem sair do WhatsApp.";
  const semDados = !S.clientes.length && !S.pedidos.length;
  $("setupBox").innerHTML = semDados ? `<div class="card destaque-card"><h3>Primeiros 15 minutos</h3>
    <ol class="passos"><li>Configure nome, meta e valor da hora na aba <b>Guia</b>.</li>
    <li>Cadastre quem te chamou nos últimos 30 dias em <b>Clientes</b>.</li>
    <li>Lance orçamentos sem resposta em <b>Pedidos</b>, com follow-up para amanhã.</li>
    <li>Ou toque em “Carregar dados de exemplo” na aba Guia para ver tudo funcionando.</li></ol>
    <div class="acoes"><button class="btn primario" onclick="irPara('clientes')">Cadastrar primeiro cliente</button>
    <button class="btn" onclick="irPara('guia')">Configurar negócio</button></div></div>` : "";
  const recMes = recebidoMes(mesAtual()), aReceber = somaFin("receber"), venc = receberVencidos().reduce((a,f)=>a+Number(f.valor),0);
  $("hojeCartoes").innerHTML = [
    [moeda(recMes),"recebido este mês"],[moeda(aReceber),"a receber (total)"],
    [followVencidos().length,"follow-ups para hoje"],[pedidosAbertos().length,"pedidos em aberto"],
    [moeda(venc),"vencido a cobrar"],[estoqueBaixo().length,"itens em estoque baixo"],
    [S.clientes.filter(c=>c.status==="Cliente ativo"||c.status==="Cliente fiel").length,"clientes ativos"],
    [moeda(somaFin("pagar")),"contas a pagar"]
  ].map(([v,l])=>`<div class="cartao"><strong>${v}</strong><span>${l}</span></div>`).join("");

  const pri = [];
  followVencidos().forEach(p=>pri.push({tipo:"Follow-up",txt:`${nomeCliente(p.clienteId)} — ${p.titulo} (${moeda(p.valor)})`,quando:diasAte(p.follow)<0?`atrasado ${-diasAte(p.follow)}d`:"hoje",aba:"pedidos"}));
  receberVencidos().forEach(f=>pri.push({tipo:"Cobrar",txt:`${f.desc} — ${moeda(f.valor)}`,quando:`venceu ${fmtData(f.data)}`,aba:"financeiro"}));
  pagarVencidos().forEach(f=>pri.push({tipo:"Pagar",txt:`${f.desc} — ${moeda(f.valor)}`,quando:`venceu ${fmtData(f.data)}`,aba:"financeiro"}));
  pedidosAbertos().filter(p=>p.prazo && diasAte(p.prazo)<=1 && ["aprovado","execucao"].includes(p.etapa))
    .forEach(p=>pri.push({tipo:"Entrega",txt:`${nomeCliente(p.clienteId)} — ${p.titulo}`,quando:diasAte(p.prazo)<0?"atrasada":(diasAte(p.prazo)===0?"hoje":"amanhã"),aba:"agenda"}));
  S.clientes.filter(c=>c.retorno && diasAte(c.retorno)<=0 && c.status!=="Não virou cliente")
    .forEach(c=>pri.push({tipo:"Retorno",txt:`Falar com ${c.nome}${c.interesse?" — "+c.interesse:""}`,quando:diasAte(c.retorno)<0?`atrasado ${-diasAte(c.retorno)}d`:"hoje",aba:"clientes"}));
  estoqueBaixo().forEach(i=>pri.push({tipo:"Estoque",txt:`${i.nome}: ${i.qtd} ${esc(i.un||"un")} (mínimo ${i.min})`,quando:"repor",aba:"estoque"}));
  $("prioridades").innerHTML = pri.length ? pri.slice(0,12).map(p=>
    `<button type="button" class="linha-acao" onclick="irPara('${p.aba}')"><span class="badge">${p.tipo}</span> ${esc(p.txt)} <em>${esc(p.quando)}</em></button>`).join("")
    : `<p class="nota">Nada vencido. Use o tempo para follow-up preventivo ou divulgação (aba Mensagens).</p>`;

  const meta = Number(S.perfil.meta)||0, pct = meta?Math.min(100,Math.round(recMes/meta*100)):0;
  const diaMes = h.getDate(), diasMes = new Date(h.getFullYear(),h.getMonth()+1,0).getDate();
  const esperado = meta? meta*diaMes/diasMes : 0;
  $("metaBox").innerHTML = meta ? `<div class="progresso-topo"><strong>${pct}%</strong><span>${moeda(recMes)} de ${moeda(meta)}</span></div>
    <div class="barra"><div class="barra-fill" style="width:${pct}%"></div></div>
    <p class="nota">${recMes>=esperado?"Você está no ritmo ou acima do esperado para o dia "+diaMes+".":"Para o dia "+diaMes+", o ritmo pediria "+moeda(esperado)+". Faltam "+moeda(Math.max(0,meta-recMes))+" em "+(diasMes-diaMes)+" dias — veja quantos pedidos isso é na aba Preço."}</p>`
    : `<p class="nota">Defina sua meta mensal na aba Guia para acompanhar aqui.</p>`;

  const chaveDia = hojeISO();
  $("rotinaBox").innerHTML = D.rotina.map((r,i)=>{
    const feito = !!(S.rotina[chaveDia]||{})[i];
    return `<label class="item ${feito?"feito":""}"><input type="checkbox" data-rotina="${i}" ${feito?"checked":""}><span>${esc(r)}</span></label>`;
  }).join("");
  document.querySelectorAll("[data-rotina]").forEach(cb=>cb.addEventListener("change",()=>{
    S.rotina[chaveDia] = S.rotina[chaveDia]||{}; S.rotina[chaveDia][cb.dataset.rotina]=cb.checked; salvar(); renderHoje();
  }));
}

/* ---------- CLIENTES ---------- */
function totalCliente(id){ return S.pedidos.filter(p=>p.clienteId===id && p.etapa==="entregue").reduce((a,p)=>a+Number(p.valor||0),0); }
function renderClientes(){
  const ativos = S.clientes.filter(c=>["Cliente ativo","Cliente fiel"].includes(c.status)).length;
  const novos = S.clientes.filter(c=>["Novo contato","Conversando"].includes(c.status)).length;
  const retorno = S.clientes.filter(c=>c.retorno && diasAte(c.retorno)<=0).length;
  $("clientesCartoes").innerHTML = [[S.clientes.length,"clientes cadastrados"],[ativos,"ativos / fiéis"],[novos,"em conversa"],[retorno,"retornos para hoje"]]
    .map(([v,l])=>`<div class="cartao"><strong>${v}</strong><span>${l}</span></div>`).join("");
  const busca = $("cliBusca").value.toLowerCase(), filtro = $("cliFiltro").value;
  const lista = S.clientes.filter(c=>(!filtro||c.status===filtro) &&
    (!busca || (c.nome+" "+c.whats+" "+c.tags+" "+c.interesse).toLowerCase().includes(busca)))
    .sort((a,b)=>(a.retorno||"9999").localeCompare(b.retorno||"9999") || a.nome.localeCompare(b.nome));
  $("clientesLista").innerHTML = lista.length ? lista.map(c=>{
    const w = linkWhats(c.whats);
    return `<div class="registro">
      <div class="registro-topo"><strong>${esc(c.nome)}</strong><span class="badge">${esc(c.status)}</span>
      ${c.retorno&&diasAte(c.retorno)<=0?'<span class="badge alerta-badge">retorno hoje</span>':""}</div>
      <p class="meta">${esc(c.origem)}${c.interesse?" · "+esc(c.interesse):""}${c.tags?" · "+esc(c.tags):""}</p>
      <p class="meta">Já comprou: <b>${moeda(totalCliente(c.id))}</b>${c.retorno?" · falar em "+fmtData(c.retorno):""}${c.nota?" · "+esc(c.nota):""}</p>
      <div class="registro-acoes">
        ${w?`<a class="mini primario" href="${w}" target="_blank" rel="noopener">WhatsApp</a>`:""}
        <button class="mini" onclick="novoPedidoPara('${c.id}')">+ Pedido</button>
        <button class="mini" onclick="verCliente('${c.id}')">Histórico</button>
        <button class="mini" onclick="editarCliente('${c.id}')">Editar</button>
        <button class="mini perigo-txt" onclick="excluirCliente('${c.id}')">Excluir</button>
      </div></div>`;
  }).join("") : `<p class="nota">Nenhum cliente aqui ainda. Cadastre quem já te chamou — mesmo quem não fechou.</p>`;
  preencherClientesSelects();
}
window.verCliente = id => {
  const c = clientePorId(id); if(!c) return;
  const peds = S.pedidos.filter(p=>p.clienteId===id).sort((a,b)=>(b.criado||"").localeCompare(a.criado||""));
  $("clienteDetalheCard").classList.remove("oculto");
  $("clienteDetalhe").innerHTML = `<p><b>${esc(c.nome)}</b> · ${esc(c.status)} · origem: ${esc(c.origem)} · total entregue: <b>${moeda(totalCliente(id))}</b></p>` +
    (peds.length ? peds.map(p=>`<div class="registro"><div class="registro-topo"><strong>${esc(p.titulo)}</strong><span class="badge">${esc(etapaNome(p.etapa))}</span></div>
      <p class="meta">${moeda(p.valor)} · prazo ${fmtData(p.prazo)}${p.nota?" · "+esc(p.nota):""}</p></div>`).join("")
      : `<p class="nota">Sem pedidos registrados ainda.</p>`);
  $("clienteDetalheCard").scrollIntoView({behavior:"smooth"});
};
window.editarCliente = id => {
  const c = clientePorId(id); if(!c) return;
  $("cliId").value=c.id; $("cliNome").value=c.nome; $("cliWhats").value=c.whats||"";
  $("cliOrigem").value=c.origem; $("cliStatus").value=c.status; $("cliInteresse").value=c.interesse||"";
  $("cliRetorno").value=c.retorno||""; $("cliTags").value=c.tags||""; $("cliNota").value=c.nota||"";
  $("clienteFormTitulo").textContent="Editar cliente"; $("cliCancelar").classList.remove("oculto");
  $("formCliente").scrollIntoView({behavior:"smooth"});
};
window.excluirCliente = id => {
  if(!confirm("Excluir este cliente? Os pedidos dele continuam registrados.")) return;
  S.clientes = S.clientes.filter(c=>c.id!==id); salvar(); renderTudo();
};
$("cliCancelar").addEventListener("click",()=>{ $("formCliente").reset(); $("cliId").value="";
  $("clienteFormTitulo").textContent="Novo cliente"; $("cliCancelar").classList.add("oculto"); });
$("formCliente").addEventListener("submit",e=>{
  e.preventDefault();
  const dados = {nome:$("cliNome").value.trim(),whats:$("cliWhats").value.trim(),origem:$("cliOrigem").value,
    status:$("cliStatus").value,interesse:$("cliInteresse").value.trim(),retorno:$("cliRetorno").value,
    tags:$("cliTags").value.trim(),nota:$("cliNota").value.trim()};
  if(!dados.nome) return;
  const id = $("cliId").value;
  if(id){ Object.assign(clientePorId(id),dados); }
  else S.clientes.push({id:uid(),criado:hojeISO(),...dados});
  salvar(); e.target.reset(); $("cliId").value=""; $("clienteFormTitulo").textContent="Novo cliente";
  $("cliCancelar").classList.add("oculto"); renderTudo();
});
$("cliBusca").addEventListener("input",renderClientes);
$("cliFiltro").addEventListener("change",renderClientes);

function preencherClientesSelects(){
  const opts = S.clientes.slice().sort((a,b)=>a.nome.localeCompare(b.nome))
    .map(c=>`<option value="${c.id}">${esc(c.nome)}</option>`).join("");
  const pedAtual=$("pedCliente").value, msgAtual=$("msgCliente").value;
  $("pedCliente").innerHTML = opts || '<option value="">Cadastre um cliente primeiro</option>';
  $("msgCliente").innerHTML = opts || '<option value="">Sem clientes</option>';
  if(pedAtual) $("pedCliente").value=pedAtual;
  if(msgAtual) $("msgCliente").value=msgAtual;
  preencherPedidosMsg();
}
function preencherPedidosMsg(){
  const cid = $("msgCliente").value;
  const peds = S.pedidos.filter(p=>!cid||p.clienteId===cid);
  const atual = $("msgPedido").value;
  $("msgPedido").innerHTML = '<option value="">Nenhum</option>'+peds.map(p=>`<option value="${p.id}">${esc(p.titulo)} — ${moeda(p.valor)}</option>`).join("");
  if(atual) $("msgPedido").value=atual;
}

/* ---------- PEDIDOS ---------- */
window.novoPedidoPara = clienteId => { irPara("pedidos"); preencherClientesSelects(); $("pedCliente").value=clienteId; $("pedTitulo").focus(); };
function renderPedidos(){
  const abertos = pedidosAbertos();
  const valorFunil = abertos.filter(p=>["novo","orcamento","aguardando"].includes(p.etapa)).reduce((a,p)=>a+Number(p.valor||0),0);
  const emExec = abertos.filter(p=>["aprovado","execucao"].includes(p.etapa)).reduce((a,p)=>a+Number(p.valor||0),0);
  $("pedidosCartoes").innerHTML = [[moeda(valorFunil),"em orçamento aberto"],[followVencidos().length,"follow-ups vencidos"],
    [moeda(emExec),"aprovado / em execução"],[S.pedidos.filter(p=>p.etapa==="entregue").length,"entregues (total)"]]
    .map(([v,l])=>`<div class="cartao"><strong>${v}</strong><span>${l}</span></div>`).join("");
  const max = Math.max(1,...D.etapas.map(e=>S.pedidos.filter(p=>p.etapa===e.id).length));
  $("funilBox").innerHTML = D.etapas.map(e=>{
    const q = S.pedidos.filter(p=>p.etapa===e.id);
    const v = q.reduce((a,p)=>a+Number(p.valor||0),0);
    return `<div class="graf-linha"><span>${esc(e.nome)}</span><div class="barra"><div class="barra-fill" style="width:${Math.round(q.length/max*100)}%"></div></div><b>${q.length} · ${moeda(v)}</b></div>`;
  }).join("");
  const busca=$("pedBusca").value.toLowerCase(), filtro=$("pedFiltro").value;
  const lista = S.pedidos.filter(p=>(!filtro||p.etapa===filtro) &&
    (!busca || (nomeCliente(p.clienteId)+" "+p.titulo).toLowerCase().includes(busca)))
    .sort((a,b)=>((a.follow||a.prazo||"9999")).localeCompare(b.follow||b.prazo||"9999"));
  $("pedidosLista").innerHTML = lista.length ? lista.map(p=>{
    const saldo = Math.max(0,Number(p.valor||0)-Number(p.sinal||0));
    const margem = Number(p.valor)>0 && Number(p.custo)>0 ? Math.round((1-Number(p.custo)/Number(p.valor))*100) : null;
    const prox = proximaEtapa(p.etapa);
    return `<div class="registro">
      <div class="registro-topo"><strong>${esc(p.titulo)}</strong><span class="badge">${esc(etapaNome(p.etapa))}</span>
      ${p.follow&&diasAte(p.follow)<=0&&["novo","orcamento","aguardando"].includes(p.etapa)?'<span class="badge alerta-badge">follow-up hoje</span>':""}</div>
      <p class="meta">${esc(nomeCliente(p.clienteId))} · <b>${moeda(p.valor)}</b>${saldo>0?" · saldo "+moeda(saldo):" · quitado"}${margem!==null?" · margem "+margem+"%":""}</p>
      <p class="meta">Prazo ${fmtData(p.prazo)}${p.follow?" · follow-up "+fmtData(p.follow):""}${p.motivoPerda?" · motivo: "+esc(p.motivoPerda):""}${p.nota?" · "+esc(p.nota):""}</p>
      <div class="registro-acoes">
        ${prox?`<button class="mini primario" onclick="avancarPedido('${p.id}')">${esc(prox.rotulo)}</button>`:""}
        <button class="mini" onclick="orcamentoTexto('${p.id}')">Texto do orçamento</button>
        <button class="mini" onclick="editarPedido('${p.id}')">Editar</button>
        ${!["entregue","perdido"].includes(p.etapa)?`<button class="mini" onclick="perderPedido('${p.id}')">Perdido</button>`:""}
        <button class="mini perigo-txt" onclick="excluirPedido('${p.id}')">Excluir</button>
      </div><div id="orc-${p.id}"></div></div>`;
  }).join("") : `<p class="nota">Nenhum pedido aqui. Todo orçamento enviado entra nesta lista — é o que impede a venda de sumir na conversa.</p>`;
}
function proximaEtapa(etapa){
  return {novo:{para:"orcamento",rotulo:"Orçamento enviado"},orcamento:{para:"aguardando",rotulo:"Aguardando resposta"},
    aguardando:{para:"aprovado",rotulo:"Aprovado ✓"},aprovado:{para:"execucao",rotulo:"Começar execução"},
    execucao:{para:"entregue",rotulo:"Entregue ✓"}}[etapa] || null;
}
window.avancarPedido = id => {
  const p = S.pedidos.find(x=>x.id===id); if(!p) return;
  const prox = proximaEtapa(p.etapa); if(!prox) return;
  p.etapa = prox.para;
  if(prox.para==="orcamento" && !p.follow){ const d=new Date(); d.setDate(d.getDate()+2); p.follow=d.toISOString().slice(0,10); }
  if(prox.para==="aprovado") lancarSaldoPedido(p);
  if(prox.para==="entregue"){ p.entregueEm = hojeISO(); const c=clientePorId(p.clienteId);
    if(c && ["Novo contato","Conversando"].includes(c.status)) c.status="Cliente ativo"; }
  salvar(); renderTudo();
};
function lancarSaldoPedido(p){
  const saldo = Math.max(0,Number(p.valor||0)-Number(p.sinal||0));
  if(saldo>0 && !S.fin.some(f=>f.pedidoId===p.id && f.tipo==="receber"))
    S.fin.push({id:uid(),tipo:"receber",desc:`Saldo — ${p.titulo} (${nomeCliente(p.clienteId)})`,valor:saldo,
      data:p.prazo||hojeISO(),cat:"Venda / serviço",forma:"Pix",pedidoId:p.id,criado:hojeISO()});
  if(Number(p.sinal)>0 && !S.fin.some(f=>f.pedidoId===p.id && f.tipo==="recebido"))
    S.fin.push({id:uid(),tipo:"recebido",desc:`Sinal — ${p.titulo} (${nomeCliente(p.clienteId)})`,valor:Number(p.sinal),
      data:hojeISO(),cat:"Venda / serviço",forma:"Pix",pedidoId:p.id,criado:hojeISO()});
}
window.perderPedido = id => {
  const p = S.pedidos.find(x=>x.id===id); if(!p) return;
  const motivo = prompt("Motivo da perda ("+D.motivosPerda.join(" / ")+"):", "Sumiu / não respondeu");
  if(motivo===null) return;
  p.etapa="perdido"; p.motivoPerda = D.motivosPerda.includes(motivo)?motivo:"Outro";
  salvar(); renderTudo();
};
window.orcamentoTexto = id => {
  const p = S.pedidos.find(x=>x.id===id); if(!p) return;
  const c = clientePorId(p.clienteId);
  const texto = montarMensagem("orcamento", c, p);
  const box = $("orc-"+id);
  box.innerHTML = `<textarea rows="8" readonly>${esc(texto)}</textarea>
    <div class="registro-acoes"><button class="mini primario" onclick="copiarTexto(this)">Copiar</button>
    ${c&&linkWhats(c.whats,texto)?`<a class="mini" target="_blank" rel="noopener" href="${linkWhats(c.whats,texto)}">Enviar no WhatsApp</a>`:""}</div>`;
};
window.copiarTexto = btn => {
  const ta = btn.closest(".registro").querySelector("textarea");
  ta.select(); navigator.clipboard?.writeText(ta.value);
  btn.textContent="Copiado ✓"; setTimeout(()=>btn.textContent="Copiar",1600);
};
window.editarPedido = id => {
  const p=S.pedidos.find(x=>x.id===id); if(!p) return;
  preencherClientesSelects();
  $("pedId").value=p.id; $("pedCliente").value=p.clienteId; $("pedTitulo").value=p.titulo;
  $("pedValor").value=p.valor; $("pedCusto").value=p.custo||""; $("pedSinal").value=p.sinal||0;
  $("pedEtapa").value=p.etapa; $("pedPrazo").value=p.prazo||""; $("pedFollow").value=p.follow||"";
  $("pedItens").value=p.itens||""; $("pedNota").value=p.nota||"";
  $("pedidoFormTitulo").textContent="Editar pedido"; $("pedCancelar").classList.remove("oculto");
  $("formPedido").scrollIntoView({behavior:"smooth"});
};
window.excluirPedido = id => { if(!confirm("Excluir este pedido?"))return;
  S.pedidos=S.pedidos.filter(p=>p.id!==id); salvar(); renderTudo(); };
$("pedCancelar").addEventListener("click",()=>{ $("formPedido").reset(); $("pedId").value="";
  $("pedidoFormTitulo").textContent="Novo orçamento / pedido"; $("pedCancelar").classList.add("oculto"); });
$("formPedido").addEventListener("submit",e=>{
  e.preventDefault();
  if(!$("pedCliente").value){ alert("Cadastre um cliente primeiro."); return; }
  const dados={clienteId:$("pedCliente").value,titulo:$("pedTitulo").value.trim(),valor:Number($("pedValor").value)||0,
    custo:Number($("pedCusto").value)||0,sinal:Number($("pedSinal").value)||0,etapa:$("pedEtapa").value,
    prazo:$("pedPrazo").value,follow:$("pedFollow").value,itens:$("pedItens").value.trim(),nota:$("pedNota").value.trim()};
  const id=$("pedId").value;
  let p;
  if(id){ p=S.pedidos.find(x=>x.id===id); Object.assign(p,dados); }
  else { p={id:uid(),criado:hojeISO(),...dados}; S.pedidos.push(p); }
  if(["aprovado","execucao","entregue"].includes(p.etapa)) lancarSaldoPedido(p);
  if(p.etapa==="entregue" && !p.entregueEm) p.entregueEm=hojeISO();
  salvar(); e.target.reset(); $("pedId").value=""; $("pedidoFormTitulo").textContent="Novo orçamento / pedido";
  $("pedCancelar").classList.add("oculto"); renderTudo();
});
$("pedBusca").addEventListener("input",renderPedidos);
$("pedFiltro").addEventListener("change",renderPedidos);

/* ---------- AGENDA ---------- */
function renderAgenda(){
  const itens=[];
  pedidosAbertos().filter(p=>p.prazo && diasAte(p.prazo)<=14).forEach(p=>itens.push({
    data:p.prazo,hora:"",titulo:`Entrega: ${p.titulo} — ${nomeCliente(p.clienteId)}`,meta:etapaNome(p.etapa)+" · "+moeda(p.valor),id:null}));
  S.agenda.filter(a=>diasAte(a.data)<=14).forEach(a=>itens.push({data:a.data,hora:a.hora||"",titulo:a.titulo,meta:a.nota||"",id:a.id}));
  itens.sort((a,b)=>(a.data+a.hora).localeCompare(b.data+b.hora));
  $("agendaLista").innerHTML = itens.length ? itens.map(i=>{
    const d=diasAte(i.data);
    const rotulo=d<0?`atrasado ${-d}d`:d===0?"hoje":d===1?"amanhã":`em ${d} dias`;
    return `<div class="registro"><div class="registro-topo"><strong>${esc(i.titulo)}</strong><span class="badge ${d<0?"alerta-badge":""}">${rotulo}</span></div>
    <p class="meta">${fmtData(i.data)}${i.hora?" às "+esc(i.hora):""}${i.meta?" · "+esc(i.meta):""}</p>
    ${i.id?`<div class="registro-acoes"><button class="mini perigo-txt" onclick="excluirAgenda('${i.id}')">Excluir</button></div>`:""}</div>`;
  }).join("") : `<p class="nota">Nada nos próximos 14 dias. Agenda vazia também é informação: hora de divulgar.</p>`;
}
window.excluirAgenda=id=>{ S.agenda=S.agenda.filter(a=>a.id!==id); salvar(); renderAgenda(); };
$("formAgenda").addEventListener("submit",e=>{ e.preventDefault();
  S.agenda.push({id:uid(),titulo:$("ageTitulo").value.trim(),data:$("ageData").value,hora:$("ageHora").value,nota:$("ageNota").value.trim()});
  salvar(); e.target.reset(); renderAgenda(); });

/* ---------- FINANCEIRO ---------- */
function renderFinanceiro(){
  const mes=mesAtual(), rec=recebidoMes(mes), pago=somaFin("pago",mes);
  $("finCartoes").innerHTML=[[moeda(rec),"recebido no mês"],[moeda(pago),"pago no mês"],
    [moeda(rec-pago),"sobra do mês"],[moeda(somaFin("receber")),"a receber"],
    [moeda(receberVencidos().reduce((a,f)=>a+Number(f.valor),0)),"vencido a cobrar"],
    [moeda(somaFin("pagar")),"a pagar"],[moeda(entregueMes(mes)),"entregue no mês"],
    [moeda(S.fin.filter(f=>f.recorrente==="mensal"&&f.tipo==="pagar").reduce((a,f)=>a+Number(f.valor),0)),"fixos mensais"]]
    .map(([v,l])=>`<div class="cartao"><strong>${v}</strong><span>${l}</span></div>`).join("");
  const cats={};
  S.fin.filter(f=>f.tipo==="pago"&&mesDe(f.data||f.criado)===mes).forEach(f=>cats[f.cat]=(cats[f.cat]||0)+Number(f.valor));
  const maxCat=Math.max(1,...Object.values(cats));
  $("finMes").innerHTML = `<dl class="linhas">
    <div><dt>Recebido</dt><dd>${moeda(rec)}</dd></div><div><dt>Pago</dt><dd>${moeda(pago)}</dd></div>
    <div class="total"><dt>Sobra</dt><dd>${moeda(rec-pago)}</dd></div></dl>` +
    (Object.keys(cats).length?`<h4>Para onde foi o dinheiro</h4>`+Object.entries(cats).sort((a,b)=>b[1]-a[1])
      .map(([c,v])=>`<div class="graf-linha"><span>${esc(c)}</span><div class="barra"><div class="barra-fill" style="width:${Math.round(v/maxCat*100)}%"></div></div><b>${moeda(v)}</b></div>`).join(""):"");
  const venc=[...receberVencidos().map(f=>({...f,acao:"Cobrar"})),...pagarVencidos().map(f=>({...f,acao:"Pagar"})),
    ...S.fin.filter(f=>["receber","pagar"].includes(f.tipo)&&f.data&&diasAte(f.data)>=0&&diasAte(f.data)<=7)
      .map(f=>({...f,acao:f.tipo==="receber"?"Receber":"Pagar"}))].sort((a,b)=>a.data.localeCompare(b.data));
  $("finVencendo").innerHTML = venc.length ? venc.map(f=>linhaFin(f,true)).join("")
    : `<p class="nota">Nada vencido nem vencendo em 7 dias.</p>`;
  const busca=$("finBusca").value.toLowerCase(), filtro=$("finFiltro").value;
  const lista=S.fin.filter(f=>(!filtro||f.tipo===filtro)&&(!busca||(f.desc+" "+f.cat).toLowerCase().includes(busca)))
    .sort((a,b)=>(b.data||b.criado||"").localeCompare(a.data||a.criado||"")).slice(0,60);
  $("finLista").innerHTML = lista.length ? lista.map(f=>linhaFin(f,false)).join("") : `<p class="nota">Sem lançamentos ainda.</p>`;
}
const rotuloFin={receber:"A receber",recebido:"Recebido",pagar:"A pagar",pago:"Pago"};
function linhaFin(f,comAcao){
  const d=f.data?diasAte(f.data):null;
  return `<div class="registro"><div class="registro-topo"><strong>${esc(f.desc)}</strong>
    <span class="badge">${rotuloFin[f.tipo]}</span>${d!==null&&d<0&&["receber","pagar"].includes(f.tipo)?'<span class="badge alerta-badge">vencido</span>':""}</div>
    <p class="meta"><b>${moeda(f.valor)}</b> · ${fmtData(f.data)} · ${esc(f.cat)} · ${esc(f.forma||"")}${f.recorrente?" · mensal":""}</p>
    <div class="registro-acoes">
    ${f.tipo==="receber"?`<button class="mini primario" onclick="baixarFin('${f.id}','recebido')">Recebi ✓</button>`:""}
    ${f.tipo==="pagar"?`<button class="mini primario" onclick="baixarFin('${f.id}','pago')">Paguei ✓</button>`:""}
    <button class="mini perigo-txt" onclick="excluirFin('${f.id}')">Excluir</button></div></div>`;
}
window.baixarFin=(id,novoTipo)=>{
  const f=S.fin.find(x=>x.id===id); if(!f) return;
  const eraRecorrente=f.recorrente==="mensal";
  f.tipo=novoTipo; f.data=hojeISO(); f.recorrente="";
  if(eraRecorrente){ const d=new Date(); d.setMonth(d.getMonth()+1);
    S.fin.push({...f,id:uid(),tipo:novoTipo==="pago"?"pagar":"receber",data:d.toISOString().slice(0,10),recorrente:"mensal",criado:hojeISO()}); }
  salvar(); renderTudo();
};
window.excluirFin=id=>{ if(!confirm("Excluir lançamento?"))return; S.fin=S.fin.filter(f=>f.id!==id); salvar(); renderTudo(); };
$("formFin").addEventListener("submit",e=>{ e.preventDefault();
  S.fin.push({id:uid(),tipo:$("finTipo").value,desc:$("finDesc").value.trim(),valor:Number($("finValor").value)||0,
    data:$("finData").value||hojeISO(),cat:$("finCat").value,forma:$("finForma").value,
    recorrente:$("finRecorrente").value,criado:hojeISO()});
  salvar(); e.target.reset(); preencherSelect($("finCat"),D.categorias); renderTudo(); });
$("finBusca").addEventListener("input",renderFinanceiro);
$("finFiltro").addEventListener("change",renderFinanceiro);

/* ---------- ESTOQUE ---------- */
function renderEstoque(){
  const valorEstoque=S.itens.filter(i=>i.tipo!=="servico").reduce((a,i)=>a+Number(i.qtd||0)*Number(i.custo||0),0);
  $("estoqueCartoes").innerHTML=[[S.itens.length,"itens no catálogo"],[estoqueBaixo().length,"em estoque baixo"],
    [moeda(valorEstoque),"valor parado em estoque"],[S.itens.filter(i=>i.tipo==="servico").length,"serviços"]]
    .map(([v,l])=>`<div class="cartao"><strong>${v}</strong><span>${l}</span></div>`).join("");
  const busca=$("itemBusca").value.toLowerCase();
  const lista=S.itens.filter(i=>!busca||i.nome.toLowerCase().includes(busca))
    .sort((a,b)=>(estoqueBaixo().includes(b)-estoqueBaixo().includes(a))||a.nome.localeCompare(b.nome));
  $("itensLista").innerHTML = lista.length ? lista.map(i=>{
    const margem=Number(i.preco)>0&&Number(i.custo)>0?Math.round((1-Number(i.custo)/Number(i.preco))*100):null;
    const baixo=i.tipo!=="servico"&&Number(i.min)>0&&Number(i.qtd)<=Number(i.min);
    return `<div class="registro"><div class="registro-topo"><strong>${esc(i.nome)}</strong>
      <span class="badge">${i.tipo==="servico"?"Serviço":i.tipo==="insumo"?"Insumo":"Produto"}</span>
      ${baixo?'<span class="badge alerta-badge">estoque baixo</span>':""}</div>
      <p class="meta">Custo ${moeda(i.custo)} · preço <b>${moeda(i.preco)}</b>${margem!==null?" · margem "+margem+"%":""}${i.tipo!=="servico"?` · estoque ${i.qtd} ${esc(i.un||"un")} (mín. ${i.min})`:""}</p>
      <div class="registro-acoes">
      ${i.tipo!=="servico"?`<button class="mini" onclick="moverEstoque('${i.id}',1)">+ Entrou</button>
      <button class="mini" onclick="moverEstoque('${i.id}',-1)">− Saiu</button>`:""}
      <button class="mini" onclick="editarItem('${i.id}')">Editar</button>
      <button class="mini perigo-txt" onclick="excluirItem('${i.id}')">Excluir</button></div></div>`;
  }).join("") : `<p class="nota">Catálogo vazio. Cadastre o que você vende e os materiais que não podem faltar.</p>`;
}
window.moverEstoque=(id,delta)=>{ const i=S.itens.find(x=>x.id===id); if(!i)return;
  const q=prompt(delta>0?"Quantas unidades entraram?":"Quantas unidades saíram?","1");
  if(q===null) return; i.qtd=Math.max(0,Number(i.qtd||0)+delta*(Number(q)||0)); salvar(); renderTudo(); };
window.editarItem=id=>{ const i=S.itens.find(x=>x.id===id); if(!i)return;
  $("itemId").value=i.id;$("itemNome").value=i.nome;$("itemTipo").value=i.tipo;$("itemCusto").value=i.custo||"";
  $("itemPreco").value=i.preco||"";$("itemQtd").value=i.qtd||0;$("itemMin").value=i.min||0;$("itemUn").value=i.un||"";
  $("itemFormTitulo").textContent="Editar item";$("itemCancelar").classList.remove("oculto");
  $("formItem").scrollIntoView({behavior:"smooth"}); };
window.excluirItem=id=>{ if(!confirm("Excluir item?"))return; S.itens=S.itens.filter(i=>i.id!==id); salvar(); renderTudo(); };
$("itemCancelar").addEventListener("click",()=>{ $("formItem").reset();$("itemId").value="";
  $("itemFormTitulo").textContent="Novo item do catálogo";$("itemCancelar").classList.add("oculto"); });
$("formItem").addEventListener("submit",e=>{ e.preventDefault();
  const dados={nome:$("itemNome").value.trim(),tipo:$("itemTipo").value,custo:Number($("itemCusto").value)||0,
    preco:Number($("itemPreco").value)||0,qtd:Number($("itemQtd").value)||0,min:Number($("itemMin").value)||0,un:$("itemUn").value.trim()};
  const id=$("itemId").value;
  if(id) Object.assign(S.itens.find(x=>x.id===id),dados); else S.itens.push({id:uid(),...dados});
  salvar(); e.target.reset(); $("itemId").value=""; $("itemFormTitulo").textContent="Novo item do catálogo";
  $("itemCancelar").classList.add("oculto"); renderTudo(); });
$("itemBusca").addEventListener("input",renderEstoque);

/* ---------- PREÇO ---------- */
function renderPreco(){
  const mat=Number($("prMateriais").value)||0, out=Number($("prOutros").value)||0,
    horas=Number($("prHoras").value)||0, hora=Number($("prHora").value)||0,
    margem=(Number($("prMargem").value)||0)/100, taxa=(Number($("prTaxa").value)||0)/100,
    desc=(Number($("prDesconto").value)||0)/100;
  const custo=mat+out+horas*hora;
  const minimo=taxa<1?custo/(1-taxa):custo;
  const sugerido=(margem+taxa)<1?custo/(1-margem-taxa):custo;
  const comDesconto=sugerido*(1-desc);
  const lucro=comDesconto*(1-taxa)-custo;
  $("precoResultado").innerHTML=`<dl class="linhas">
    <div><dt>Custo total (material + tempo)</dt><dd>${moeda(custo)}</dd></div>
    <div><dt>Preço mínimo (sem prejuízo)</dt><dd>${moeda(minimo)}</dd></div>
    <div class="total ouro"><dt>Preço sugerido</dt><dd>${moeda(sugerido)}</dd></div>
    ${desc>0?`<div><dt>Com desconto de ${Math.round(desc*100)}%</dt><dd>${moeda(comDesconto)}</dd></div>
    <div><dt>Lucro depois do desconto</dt><dd>${moeda(lucro)}</dd></div>`:""}</dl>
    <p class="alerta ${desc>0&&lucro<0?"bad":desc>0&&comDesconto<minimo?"warn":"ok"}">${
      desc>0&&lucro<0?"Com esse desconto você paga para trabalhar. Reduza o escopo, não o preço.":
      desc>0?"Desconto cabe, mas confira se ainda vale seu tempo.":
      "Abaixo do preço mínimo, você trabalha de graça. Desconto se troca por escopo menor."}</p>`;
  const meta=Number($("prMeta").value)||0, ticket=Number($("prTicket").value)||0, fixos=Number($("prFixos").value)||0;
  const pedidosMes=ticket>0?Math.ceil(meta/ticket):0;
  $("metaResultado").innerHTML=`<dl class="linhas">
    <div><dt>Pedidos por mês para bater a meta</dt><dd>${pedidosMes}</dd></div>
    <div><dt>Pedidos por semana</dt><dd>${pedidosMes?Math.ceil(pedidosMes/4.3):0}</dd></div>
    <div><dt>Sobra se bater a meta (antes de custos variáveis)</dt><dd>${moeda(meta-fixos)}</dd></div></dl>
    <p class="nota">Se o número de pedidos não cabe na sua agenda, o caminho é subir ticket (preço/escopo), não trabalhar mais horas.</p>`;
}
["prMateriais","prOutros","prHoras","prHora","prMargem","prTaxa","prDesconto","prMeta","prTicket","prFixos"]
  .forEach(id=>$(id).addEventListener("input",renderPreco));

/* ---------- MENSAGENS ---------- */
function montarMensagem(id, cliente, pedido){
  const m=D.mensagens.find(x=>x.id===id); if(!m) return "";
  const nome=(cliente?.nome||"").split(" ")[0]||"tudo bem";
  const saldo=pedido?Math.max(0,Number(pedido.valor||0)-Number(pedido.sinal||0)):0;
  return m.texto
    .replaceAll("{nome}",nome)
    .replaceAll("{negocio}",S.perfil.nome||"nosso negócio")
    .replaceAll("{interesse}",cliente?.interesse||pedido?.titulo||"seu pedido")
    .replaceAll("{pergunta}","qual o prazo e o endereço de entrega?")
    .replaceAll("{pedido}",pedido?.titulo||"seu pedido")
    .replaceAll("{itens}",pedido?.itens?pedido.itens.split("\n").map(i=>"• "+i).join("\n"):"")
    .replaceAll("{valor}",pedido?moeda(pedido.valor):"")
    .replaceAll("{valorMenor}",pedido?moeda(Number(pedido.valor)*0.85):"")
    .replaceAll("{item}","um item do escopo")
    .replaceAll("{prazo}",pedido?.prazo?fmtData(pedido.prazo):"a combinar")
    .replaceAll("{sinal}",pedido?moeda(Number(pedido.sinal)>0?pedido.sinal:Number(pedido.valor)*0.3):"")
    .replaceAll("{saldo}",moeda(saldo))
    .replaceAll("{vencimento}",pedido?.prazo?fmtData(pedido.prazo):"")
    .replaceAll("{pix}",S.perfil.pix||"(sua chave Pix — cadastre na aba Guia)");
}
function renderMensagens(){
  preencherPedidosMsg();
  const cliente=clientePorId($("msgCliente").value);
  const pedido=S.pedidos.find(p=>p.id===$("msgPedido").value);
  $("mensagensLista").innerHTML=D.mensagens.map(m=>{
    const texto=montarMensagem(m.id,cliente,pedido);
    const w=cliente?linkWhats(cliente.whats,texto):"";
    return `<div class="registro"><div class="registro-topo"><strong>${esc(m.titulo)}</strong></div>
      <textarea rows="5" readonly>${esc(texto)}</textarea>
      <div class="registro-acoes"><button class="mini primario" onclick="copiarTexto(this)">Copiar</button>
      ${w?`<a class="mini" target="_blank" rel="noopener" href="${w}">Abrir no WhatsApp</a>`:""}</div></div>`;
  }).join("");
}
$("msgCliente").addEventListener("change",renderMensagens);
$("msgPedido").addEventListener("change",renderMensagens);

/* ---------- RELATÓRIOS ---------- */
function barras(dados, formatar){
  const max=Math.max(1,...dados.map(d=>d.valor));
  return dados.length?dados.map(d=>`<div class="graf-linha"><span>${esc(d.rotulo)}</span>
    <div class="barra"><div class="barra-fill" style="width:${Math.round(d.valor/max*100)}%"></div></div>
    <b>${formatar?formatar(d.valor):d.valor}</b></div>`).join(""):`<p class="nota">Sem dados ainda.</p>`;
}
function renderRelatorios(){
  const entregues=S.pedidos.filter(p=>p.etapa==="entregue");
  const perdidos=S.pedidos.filter(p=>p.etapa==="perdido");
  const decididos=entregues.length+S.pedidos.filter(p=>["aprovado","execucao"].includes(p.etapa)).length+perdidos.length;
  const aprovados=entregues.length+S.pedidos.filter(p=>["aprovado","execucao"].includes(p.etapa)).length;
  const conversao=decididos?Math.round(aprovados/decididos*100):0;
  const ticket=entregues.length?entregues.reduce((a,p)=>a+Number(p.valor||0),0)/entregues.length:0;
  $("relCartoes").innerHTML=[[conversao+"%","conversão de orçamento"],[moeda(ticket),"ticket médio entregue"],
    [entregues.length,"pedidos entregues"],[moeda(somaFin("recebido")),"recebido (total)"]]
    .map(([v,l])=>`<div class="cartao"><strong>${v}</strong><span>${l}</span></div>`).join("");
  const meses=[]; const hoje=new Date();
  for(let i=5;i>=0;i--){ const d=new Date(hoje.getFullYear(),hoje.getMonth()-i,1);
    const chave=d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0");
    meses.push({rotulo:d.toLocaleDateString("pt-BR",{month:"short"}),rec:recebidoMes(chave),pago:somaFin("pago",chave)}); }
  const maxFluxo=Math.max(1,...meses.flatMap(m=>[m.rec,m.pago]));
  $("grafFluxo").innerHTML=meses.map(m=>`<div class="graf-mes"><span>${esc(m.rotulo)}</span>
    <div class="graf-par"><div class="barra"><div class="barra-fill" style="width:${Math.round(m.rec/maxFluxo*100)}%"></div></div><b>${moeda(m.rec)}</b></div>
    <div class="graf-par"><div class="barra"><div class="barra-fill pago" style="width:${Math.round(m.pago/maxFluxo*100)}%"></div></div><b>${moeda(m.pago)}</b></div></div>`).join("")
    +`<p class="nota">Barra dourada: recebido. Barra cinza: pago.</p>`;
  const origens={}; S.clientes.forEach(c=>origens[c.origem]=(origens[c.origem]||0)+1);
  $("grafOrigem").innerHTML=barras(Object.entries(origens).sort((a,b)=>b[1]-a[1]).map(([r,v])=>({rotulo:r,valor:v})));
  const motivos={}; perdidos.forEach(p=>motivos[p.motivoPerda||"Outro"]=(motivos[p.motivoPerda||"Outro"]||0)+1);
  $("grafPerdas").innerHTML=perdidos.length?barras(Object.entries(motivos).sort((a,b)=>b[1]-a[1]).map(([r,v])=>({rotulo:r,valor:v})))
    :`<p class="nota">Nenhum orçamento perdido registrado. Quando perder, anote o motivo — é ele que mostra o que corrigir.</p>`;
  const top=S.clientes.map(c=>({nome:c.nome,total:totalCliente(c.id)})).filter(c=>c.total>0)
    .sort((a,b)=>b.total-a.total).slice(0,5);
  $("topClientes").innerHTML=top.length?barras(top.map(c=>({rotulo:c.nome,valor:c.total})),moeda)
    :`<p class="nota">Entregue o primeiro pedido para ver quem mais compra de você.</p>`;
  const leituras=[];
  if(followVencidos().length) leituras.push(`${followVencidos().length} follow-up(s) vencido(s): orçamento parado não vira venda sozinho.`);
  if(receberVencidos().length) leituras.push(`${moeda(receberVencidos().reduce((a,f)=>a+Number(f.valor),0))} vencido a cobrar: use a mensagem de cobrança educada hoje.`);
  if(decididos>=5&&conversao<30) leituras.push(`Conversão de ${conversao}% está baixa: revise preço, prazo de resposta e follow-up antes de baixar preço.`);
  if(decididos>=5&&conversao>=50) leituras.push(`Conversão de ${conversao}% é forte: talvez caiba testar preço um pouco maior nos próximos orçamentos.`);
  if(estoqueBaixo().length) leituras.push(`${estoqueBaixo().length} item(ns) em estoque baixo: reponha antes de aceitar pedido que depende deles.`);
  if(!leituras.length) leituras.push("Sem alertas. Mantenha a rotina de 10 minutos e a revisão de sexta.");
  $("leituraSemana").innerHTML=leituras.map(l=>`<p>• ${esc(l)}</p>`).join("");
}

/* ---------- GUIA / BACKUP ---------- */
function renderGuia(){
  $("perNome").value=S.perfil.nome||""; $("perWhats").value=S.perfil.whats||"";
  $("perMeta").value=S.perfil.meta||""; $("perHora").value=S.perfil.hora||""; $("perPix").value=S.perfil.pix||"";
  $("implantacaoBox").innerHTML=D.implantacao.map((d,i)=>{
    const feito=!!S.implantacao[i];
    return `<label class="item ${feito?"feito":""}"><input type="checkbox" data-impl="${i}" ${feito?"checked":""}>
      <span><b>${esc(d.dia)} — ${esc(d.titulo)}.</b> ${esc(d.texto)}</span></label>`;
  }).join("");
  document.querySelectorAll("[data-impl]").forEach(cb=>cb.addEventListener("change",()=>{
    S.implantacao[cb.dataset.impl]=cb.checked; salvar(); renderGuia(); }));
  $("regrasBox").innerHTML="<ol class='passos'>"+D.regras.map(r=>`<li>${esc(r)}</li>`).join("")+"</ol>";
}
$("formPerfil").addEventListener("submit",e=>{ e.preventDefault();
  S.perfil={nome:$("perNome").value.trim(),whats:$("perWhats").value.trim(),
    meta:Number($("perMeta").value)||0,hora:Number($("perHora").value)||0,pix:$("perPix").value.trim()};
  if(S.perfil.hora) $("prHora").value=S.perfil.hora;
  if(S.perfil.meta) $("prMeta").value=S.perfil.meta;
  salvar(); renderTudo(); $("backupStatus").textContent="Configurações salvas ✓"; });
function baixar(nome,conteudo,tipo){
  const a=document.createElement("a");
  a.href=URL.createObjectURL(new Blob([conteudo],{type:tipo})); a.download=nome; a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),2000);
}
$("btnBackup").addEventListener("click",()=>{
  baixar("kit-negocio-organizado-backup-"+hojeISO()+".json",JSON.stringify(S,null,2),"application/json");
  $("backupStatus").textContent="Backup exportado ✓ Guarde fora do celular também."; });
$("btnImportar").addEventListener("click",()=>$("arquivoImport").click());
$("arquivoImport").addEventListener("change",e=>{
  const arq=e.target.files[0]; if(!arq) return;
  arq.text().then(t=>{ try{ const p=JSON.parse(t);
    if(!p||!Array.isArray(p.clientes)) throw new Error("formato");
    if(!confirm("Importar substitui os dados atuais. Continuar?")) return;
    S={...estadoVazio(),...p}; salvar(); renderTudo();
    $("backupStatus").textContent="Backup importado ✓";
  }catch(err){ $("backupStatus").textContent="Arquivo inválido — nada foi alterado."; } });
});
function csv(linhas){ return linhas.map(l=>l.map(v=>`"${String(v??"").replaceAll('"','""')}"`).join(";")).join("\n"); }
$("btnCsvClientes").addEventListener("click",()=>{
  baixar("clientes.csv",csv([["Nome","WhatsApp","Origem","Situação","Interesse","Total entregue"],
    ...S.clientes.map(c=>[c.nome,c.whats,c.origem,c.status,c.interesse,totalCliente(c.id).toFixed(2)])]),"text/csv"); });
$("btnCsvFin").addEventListener("click",()=>{
  baixar("financeiro.csv",csv([["Tipo","Descrição","Valor","Data","Categoria","Forma"],
    ...S.fin.map(f=>[rotuloFin[f.tipo],f.desc,Number(f.valor).toFixed(2),f.data,f.cat,f.forma])]),"text/csv"); });
$("btnLimpar").addEventListener("click",()=>{
  if(!confirm("Apagar TODOS os dados deste aparelho? Exporte o backup antes.")) return;
  if(!confirm("Tem certeza? Isso não tem volta sem backup.")) return;
  S=estadoVazio(); salvar(); renderTudo(); $("backupStatus").textContent="Dados apagados."; });
$("btnExemplo").addEventListener("click",()=>{
  if(S.clientes.length && !confirm("Isso adiciona dados de exemplo aos atuais. Continuar?")) return;
  const c1=uid(),c2=uid(),c3=uid();
  S.clientes.push(
    {id:c1,criado:hojeISO(),nome:"Maria Silva (exemplo)",whats:"81 99999-0001",origem:"Indicação",status:"Cliente ativo",interesse:"Bolo de aniversário",retorno:"",tags:"vip",nota:"Gosta de chocolate"},
    {id:c2,criado:hojeISO(),nome:"João Santos (exemplo)",whats:"81 99999-0002",origem:"Instagram",status:"Conversando",interesse:"Orçamento de serviço",retorno:hojeISO(),tags:"",nota:""},
    {id:c3,criado:hojeISO(),nome:"Ana Costa (exemplo)",whats:"81 99999-0003",origem:"WhatsApp direto",status:"Cliente fiel",interesse:"Pedido mensal",retorno:"",tags:"recorrente",nota:""});
  const p1=uid();
  S.pedidos.push(
    {id:p1,criado:hojeISO(),clienteId:c2,titulo:"Serviço completo (exemplo)",valor:450,custo:180,sinal:0,etapa:"aguardando",prazo:"",follow:hojeISO(),itens:"1x serviço\nMaterial incluso",nota:""},
    {id:uid(),criado:hojeISO(),clienteId:c1,titulo:"Bolo 2kg (exemplo)",valor:180,custo:70,sinal:90,etapa:"execucao",prazo:hojeISO(),follow:"",itens:"Bolo chocolate 2kg",nota:"Entregar 15h"},
    {id:uid(),criado:hojeISO(),clienteId:c3,titulo:"Pedido do mês (exemplo)",valor:320,custo:140,sinal:320,etapa:"entregue",prazo:hojeISO(),follow:"",itens:"",nota:"",entregueEm:hojeISO()});
  S.fin.push(
    {id:uid(),tipo:"recebido",desc:"Sinal — Bolo 2kg (exemplo)",valor:90,data:hojeISO(),cat:"Venda / serviço",forma:"Pix",criado:hojeISO()},
    {id:uid(),tipo:"receber",desc:"Saldo — Bolo 2kg (exemplo)",valor:90,data:hojeISO(),cat:"Venda / serviço",forma:"Pix",criado:hojeISO()},
    {id:uid(),tipo:"pagar",desc:"Internet (exemplo)",valor:99.9,data:hojeISO(),cat:"Energia / internet / telefone",forma:"Boleto",recorrente:"mensal",criado:hojeISO()});
  S.itens.push(
    {id:uid(),nome:"Farinha de trigo 1kg (exemplo)",tipo:"insumo",custo:6,preco:0,qtd:2,min:5,un:"pacote"},
    {id:uid(),nome:"Bolo 1kg (exemplo)",tipo:"produto",custo:45,preco:110,qtd:0,min:0,un:"un"});
  salvar(); renderTudo(); $("backupStatus").textContent="Exemplos carregados. Apague quando for usar de verdade.";
  irPara("hoje");
});

function renderTudo(){
  renderHoje(); renderClientes(); renderPedidos(); renderAgenda();
  renderFinanceiro(); renderEstoque(); renderPreco(); renderMensagens();
  renderRelatorios(); renderGuia();
}
if(S.perfil.hora) $("prHora").value=S.perfil.hora;
if(S.perfil.meta) $("prMeta").value=S.perfil.meta;
renderTudo();
