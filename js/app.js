import { $, $$ } from './core/utils.js';
import { getRoute, titleFor } from './core/router.js';
import { loadDB, exportDB, importDB, resetDB, uid, initRemote, syncNow } from './core/store.js';
import { listarCultos, buscarCulto, criarCulto, atualizarCulto, iniciarCulto, advanceCulto, backCulto, addOportunidade, cancelOportunidade } from './services/cultosService.js';
import { listarModelos, criarModelo, atualizarModelo, removerModelo } from './services/modelosService.js';
import { listarMusicas, criarMusica, removerMusica } from './services/musicasService.js';
import { listarHarpa, cadastrarHino, buscarHino } from './services/harpaService.js';
import { listarGrupos, criarGrupo } from './services/gruposService.js';
import { listarHistorico, registrarEncerramento } from './services/historicoService.js';
import { SearaCentralMediaService, getCultoIdentity } from './services/centralMediaService.js';
import { supabase } from './config/supabase.js';
import { MESSAGE_CHANNELS, listarMensagens, enviarMensagem, marcarMensagemLida, assinarMensagens, uploadAnexo, apagarMensagem } from './services/mensagensService.js';
import { buscarOperacaoCulto, listarMidiasCulto, uploadMidiaCulto, salvarMidiaCulto, removerMidiaCulto, assinarOperacaoCultos } from './services/operacaoMediaService.js';

const app=$('#app'), sidebar=$('#sidebar'), overlay=$('#overlay'), pageTitle=$('#pageTitle'), toast=$('#toast'), modalRoot=$('#modalRoot'), installButton=$('#installButton'), themeButton=$('#themeButton'), themeColorMeta=$('#themeColorMeta');
let deferredInstallPrompt=null, toastTimer=null;
let mediaBridge=null;
let mediaBridgeError=null;
let centralMessagesUnsub=null;
let operacaoUnsub=null;
let selectedChatApp='seara-midia';
let centralMessages=[];
let sharedOperation=null;
let sharedMedia=[];
let chatReplyTo=null;

const OP_TYPES=[
  'Oração inicial','Harpa Cristã','Leitura oficial','Grupo de Louvor','Banda AD Seara','UMADESE','JADS','Seara Kids','Círculo de Oração','Apresentação de visitantes','Avisos','Pregação','Convite','Oração final','Santa Ceia','Testemunho','Participação especial',
  'Saudação','Cantar um louvor','Declamar poesia','Contar testemunho','Oração','Programação do culto do P.A.I','Programação do culto da JADS','Programação da UMADESE','Programação especial do culto','Programação do congresso da JADS','Outra atividade'
];
const CULT_TYPES=['Escola Bíblica','Culto de Ensino','Oração da JADS','Culto de Círculo de Oração','Culto de Adoração','Santa Ceia','Culto do PAI','Culto da JADS','Culto da UMADESE','Culto Seara Kids','Culto de Mini Vigília','Outro'];
const SECTORS=['Não direcionado','AD Seara Pastor','AD Seara Mídia','AD Seara Sonoplastia','Banda AD Seara','Grupo de Louvor'];

function esc(v=''){return String(v).replace(/[&<>'"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[c]));}
function fmtDate(v){if(!v)return 'Sem data';const d=new Date(v);return d.toLocaleString('pt-BR',{dateStyle:'short',timeStyle:'short'});}
function fmtDay(v){if(!v)return '';return new Date(v).toLocaleDateString('pt-BR',{weekday:'long',day:'2-digit',month:'long'});}
function deadline72h(v){if(!v)return null;return new Date(new Date(v).getTime()-72*60*60*1000);}
function fmtDeadline(v){const d=deadline72h(v);return d?d.toLocaleString('pt-BR',{weekday:'long',day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'}):'—';}
function showToast(message){toast.textContent=message;toast.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>toast.classList.remove('show'),3200);}
function closeMenu(){sidebar.classList.remove('open');overlay.classList.remove('show');}
function applyTheme(theme){const safe=theme==='dark'?'dark':'light';document.documentElement.dataset.theme=safe;localStorage.setItem('seara-central-theme',safe);themeButton.textContent=safe==='dark'?'☀':'☾';themeButton.title=safe==='dark'?'Modo claro':'Modo escuro';themeColorMeta.content=safe==='dark'?'#0d0e10':'#ffffff';}
applyTheme(localStorage.getItem('seara-central-theme')||'light');
themeButton.onclick=()=>applyTheme(document.documentElement.dataset.theme==='dark'?'light':'dark');
$('#menuButton').onclick=()=>{sidebar.classList.add('open');overlay.classList.add('show')};overlay.onclick=closeMenu;
function navigate(route){location.hash=route;closeMenu();}
function statusBadge(status){const labels={planejamento:'Planejamento',preparacao:'Em preparação',pronto:'Pronto',em_andamento:'Em andamento',encerrado:'Encerrado',aguardando:'Aguardando',concluida:'Concluída',cancelada:'Cancelada',aberto:'Aberto',recebido:'Recebido',pendente:'Pendente'};return `<span class="status status-${esc(status)}">${labels[status]||esc(status)}</span>`;}
function empty(title,text,button='',action=''){return `<div class="empty-card functional-empty"><div class="empty-icon">◷</div><div class="empty-copy"><h3>${esc(title)}</h3><p>${esc(text)}</p></div>${button?`<button class="secondary-button" data-action="${esc(action)}">${esc(button)}</button>`:''}</div>`;}
function modal(title,body,buttons='<button class="secondary-button" data-close-modal>Cancelar</button>'){modalRoot.innerHTML=`<div class="modal-backdrop" data-close-modal><div class="modal modal-xl" role="dialog" aria-modal="true" aria-label="${esc(title)}" onclick="event.stopPropagation()"><div class="modal-head"><div><span class="eyebrow">SEARA CENTRAL</span><h2>${esc(title)}</h2></div><button class="icon-button" data-close-modal>×</button></div><div class="modal-body">${body}</div><div class="modal-actions">${buttons}</div></div></div>`;$$('[data-close-modal]').forEach(b=>b.onclick=closeModal);}
function closeModal(){modalRoot.innerHTML='';}
function field(label,name,value='',type='text',extra=''){return `<label class="field"><span>${esc(label)}</span><input name="${esc(name)}" type="${esc(type)}" value="${esc(value)}" ${extra}></label>`;}
function textareaField(label,name,value='',extra=''){return `<label class="field full-width"><span>${esc(label)}</span><textarea name="${esc(name)}" ${extra}>${esc(value)}</textarea></label>`;}
function selectField(label,name,options,value=''){return `<label class="field"><span>${esc(label)}</span><select name="${esc(name)}">${options.map(o=>`<option value="${esc(o.value)}" ${String(o.value)===String(value)?'selected':''}>${esc(o.label)}</option>`).join('')}</select></label>`;}
function groupOptions(selected=''){return [{value:'',label:'Nenhum / não definido'},...listarGrupos().map(g=>({value:g.id,label:g.nome}))].map(o=>`<option value="${esc(o.value)}" ${String(o.value)===String(selected)?'selected':''}>${esc(o.label)}</option>`).join('');}
function sectorOptions(selected=''){return SECTORS.map(x=>`<option value="${esc(x)}" ${x===selected?'selected':''}>${esc(x)}</option>`).join('');}

function opEditor(op={},i=0){
  const musicType=['Grupo de Louvor','Banda AD Seara','Cantar um louvor','Harpa Cristã'].includes(op.tipo);
  return `<div class="op-editor op-editor-expanded" data-op-row data-id="${esc(op.id||'')}" data-status="${esc(op.status||'aguardando')}">
    <div class="op-order">${i+1}</div>
    <div class="op-fields">
      <div class="op-main-grid">
        <input name="op-title" value="${esc(op.titulo||'')}" placeholder="Nome / identificação da oportunidade">
        <select name="op-type"><option value="">Tipo da oportunidade</option>${OP_TYPES.map(t=>`<option ${t===(op.tipo||'')?'selected':''}>${esc(t)}</option>`).join('')}</select>
        <select name="op-group"><option value="">Grupo / ministério responsável</option>${groupOptions(op.grupoId)}</select>
        <select name="op-sector"><option value="">Setor responsável</option>${sectorOptions(op.setorResponsavel||'')}</select>
        ${op.tipo==='Harpa Cristã'?`<input name="op-number" inputmode="numeric" value="${esc(op.numero||'')}" placeholder="Nº da Harpa">`:''}
        ${musicType?`<input name="op-music" value="${esc(op.musicaSolicitada||'')}" placeholder="Música / louvor a enviar pelo grupo">`:''}
      </div>
      <textarea name="op-description" placeholder="Descrição da participação, atividade ou orientação específica">${esc(op.descricao||'')}</textarea>
      ${musicType?`<div class="op-note"><strong>Envio de música:</strong> ${esc(op.envioMusicaStatus||'Pendente')} · prazo padrão ${fmtDeadline(op.cultoDataInicio||new Date())}</div>`:''}
    </div>
    <div class="op-controls"><button class="icon-button" type="button" data-move-up title="Subir">↑</button><button class="icon-button" type="button" data-move-down title="Descer">↓</button><button class="icon-button danger-text" type="button" data-remove-op title="Remover">×</button></div>
  </div>`;
}
function wireOpList(list){if(!list)return;const refresh=()=>[...list.children].forEach((row,i)=>row.querySelector('.op-order').textContent=i+1);list.onclick=e=>{const row=e.target.closest('[data-op-row]');if(!row)return;if(e.target.closest('[data-remove-op]')){row.remove();refresh();}else if(e.target.closest('[data-move-up]')&&row.previousElementSibling){list.insertBefore(row,row.previousElementSibling);refresh();}else if(e.target.closest('[data-move-down]')&&row.nextElementSibling){list.insertBefore(row.nextElementSibling,row);refresh();}};refresh();}

function central(){const cultos=listarCultos();const now=Date.now();const ongoing=cultos.find(c=>c.status==='em_andamento');const upcoming=cultos.filter(c=>c.status!=='encerrado'&&new Date(c.dataInicio).getTime()>=now).slice(0,4);return `<div class="hero-card"><div class="hero-glow"></div><div class="hero-content"><span class="eyebrow">CENTRAL DE OPERAÇÕES</span><h1>SEARA <em>CENTRAL</em></h1><p>Planeje, prepare e opere os cultos da Assembleia de Deus Seara em um único lugar.</p><div class="hero-actions"><button class="primary-button" data-action="novo-culto">＋ Criar culto</button><button class="secondary-button" data-action="modelos">Ver modelos</button></div></div><div class="hero-brand"><img src="assets/branding/logo-seara-oficial.jpg" alt="Assembleia de Deus Seara — Uma Igreja com Propósito"></div></div>${ongoing?`<div class="live-card"><div><span class="eyebrow">CULTO EM ANDAMENTO</span><h2>${esc(ongoing.titulo)}</h2><p>${esc(ongoing.tipo)} · ${fmtDate(ongoing.dataInicio)}</p></div><button class="primary-button" data-action="operar" data-id="${ongoing.id}">Abrir Modo Culto →</button></div>`:''}<div class="section-heading"><div><span class="eyebrow">ACOMPANHAMENTO</span><h2>Próximos cultos</h2></div><button class="text-button" data-action="cultos">Ver todos</button></div>${upcoming.length?`<div class="list-grid">${upcoming.map(c=>cultoCard(c)).join('')}</div>`:empty('Nenhum culto cadastrado','Crie o primeiro culto para começar o fluxo de planejamento.','Criar primeiro culto','novo-culto')}<div class="module-grid"><button class="module-card" data-action="cultos"><span class="module-icon gold">◷</span><span><strong>Cultos</strong><small>Planejar e acompanhar</small></span><b>›</b></button><button class="module-card" data-action="modelos"><span class="module-icon burgundy">☷</span><span><strong>Liturgias</strong><small>Modelos e sequências</small></span><b>›</b></button><button class="module-card" data-action="musica"><span class="module-icon blue">♫</span><span><strong>Música</strong><small>Biblioteca e repertório</small></span><b>›</b></button><button class="module-card" data-action="historico"><span class="module-icon dark">◫</span><span><strong>Histórico</strong><small>O que realmente aconteceu</small></span><b>›</b></button></div><div class="principle-card"><div class="principle-mark">✦</div><div><span class="eyebrow">PRINCÍPIO DO SISTEMA</span><h3>O sistema se adapta à igreja.</h3><p>A programação pode ser criada, alterada e operada conforme a realidade da AD Seara.</p></div></div>`;}
function cultoCard(c){return `<article class="data-card"><div class="card-top"><span class="date-chip">${new Date(c.dataInicio).toLocaleDateString('pt-BR',{day:'2-digit',month:'short'})}</span><div>${statusBadge(c.status)}</div></div><h3>${esc(c.titulo)}</h3><p>${esc(c.tipo)} · ${fmtDate(c.dataInicio)}</p><p class="helper">${(c.oportunidades||[]).length} oportunidades · prazo de envios: ${fmtDeadline(c.dataInicio)}</p><div class="card-actions">${c.status==='em_andamento'?`<button class="primary-button small" data-action="operar" data-id="${c.id}">Acompanhar Mídia</button>`:`<button class="secondary-button small" data-action="editar-culto" data-id="${c.id}">Editar</button>`}</div></article>`;}
function cultos(){const items=listarCultos();return `<div class="page-header"><div><span class="eyebrow">PLANEJAMENTO</span><h1>Cultos</h1><p>Crie, edite e prepare cada culto sem alterar os modelos originais.</p></div><button class="primary-button" data-action="novo-culto">＋ Criar culto</button></div>${items.length?`<div class="list-grid two">${items.map(c=>cultoCard(c)).join('')}</div>`:empty('Nenhum culto cadastrado','O cadastro de cultos começa aqui.','Criar culto','novo-culto')}`;}
function modelos(){const items=listarModelos();return `<div class="page-header"><div><span class="eyebrow">LITURGIAS</span><h1>Modelos de Liturgia</h1><p>Modelos são bases reutilizáveis. Alterar um culto nunca altera seu modelo.</p></div><button class="primary-button" data-action="novo-modelo">＋ Novo modelo</button></div>${items.length?`<div class="list-grid two">${items.map(m=>`<article class="data-card"><div class="card-top"><span class="tag">MODELO</span><span>${m.oportunidades?.length||0} etapas</span></div><h3>${esc(m.nome)}</h3><ol class="mini-list">${(m.oportunidades||[]).slice(0,5).map(o=>`<li>${esc(o.titulo||o.tipo)}</li>`).join('')}</ol><div class="card-actions"><button class="secondary-button small" data-action="editar-modelo" data-id="${m.id}">Editar</button><button class="text-button danger-text" data-action="remover-modelo" data-id="${m.id}">Excluir</button></div></article>`).join('')}</div>`:empty('Nenhum modelo cadastrado','Crie um modelo quando quiser reutilizar uma sequência de culto.','Criar modelo','novo-modelo')}`;}
function musica(){const items=listarMusicas();return `<div class="page-header"><div><span class="eyebrow">BIBLIOTECA</span><h1>Biblioteca Musical</h1><p>Cadastre músicas uma vez e reutilize em vários cultos.</p></div><button class="primary-button" data-action="nova-musica">＋ Nova música</button></div>${items.length?`<div class="list-grid two">${items.map(m=>`<article class="data-card"><div class="card-top"><span class="tag">MÚSICA</span>${m.tom?`<span>Tom ${esc(m.tom)}</span>`:''}</div><h3>${esc(m.nome)}</h3><p>${esc(m.interprete||'Intérprete não cadastrado')}</p><div class="link-row">${m.youtube?`<a href="${esc(m.youtube)}" target="_blank" rel="noopener">YouTube</a>`:''}${m.cifra?`<a href="${esc(m.cifra)}" target="_blank" rel="noopener">Cifra Club</a>`:''}${m.playback?`<span>Playback cadastrado</span>`:''}</div><div class="card-actions"><button class="text-button danger-text" data-action="remover-musica" data-id="${m.id}">Excluir</button></div></article>`).join('')}</div>`:empty('Biblioteca musical vazia','Nenhuma música foi cadastrada. Não criamos dados fictícios.','Cadastrar música','nova-musica')}`;}
function harpa(){const items=listarHarpa();return `<div class="page-header"><div><span class="eyebrow">CATÁLOGO</span><h1>Harpa Cristã</h1><p>O hino é cadastrado uma única vez e pode ser chamado pelo número durante um culto.</p></div><button class="primary-button" data-action="novo-hino">＋ Cadastrar hino</button></div>${items.length?`<div class="table-card"><table><thead><tr><th>Nº</th><th>Hino</th><th>Tom</th></tr></thead><tbody>${items.sort((a,b)=>Number(a.numero)-Number(b.numero)).map(h=>`<tr><td><strong>${esc(h.numero)}</strong></td><td>${esc(h.nome)}</td><td>${esc(h.tom||'Não informado')}</td></tr>`).join('')}</tbody></table></div>`:empty('Catálogo da Harpa vazio','Nenhum hino foi cadastrado ainda. O sistema não inventará o catálogo.')}`;}
function grupos(){const items=listarGrupos();return `<div class="page-header"><div><span class="eyebrow">ECOSSISTEMA SEARA</span><h1>Ministérios e Grupos</h1><p>Grupos, ministérios e equipes que podem receber programação, música e avisos.</p></div><button class="primary-button" data-action="novo-grupo">＋ Adicionar grupo/equipe</button></div><div class="list-grid three">${items.map(g=>`<article class="data-card compact"><div class="group-mark">${g.tipo==='equipe'?'E':'G'}</div><div><h3>${esc(g.nome)}</h3><p>${g.tipo==='equipe'?'Equipe':'Grupo'}</p></div></article>`).join('')}</div>`;}
function historico(){const items=listarHistorico();return `<div class="page-header"><div><span class="eyebrow">MEMÓRIA OPERACIONAL</span><h1>Histórico</h1><p>O histórico registra a sequência efetivamente realizada, incluindo inserções e alterações durante o culto.</p></div></div>${items.length?`<div class="list-grid two">${items.map(h=>`<article class="data-card"><div class="card-top"><span class="tag">ENCERRADO</span><span>${fmtDate(h.endedAt)}</span></div><h3>${esc(h.titulo)}</h3><p>${esc(h.tipo)} · ${fmtDay(h.dataInicio)}</p><ol class="mini-list">${(h.oportunidades||[]).map(o=>`<li>${esc(o.titulo||o.tipo)} ${statusBadge(o.status)}</li>`).join('')}</ol></article>`).join('')}</div>`:empty('Nenhum culto encerrado','Quando um culto for encerrado, seu retrato operacional ficará disponível aqui.')}`;}

function messageChannelName(appId){return MESSAGE_CHANNELS.find(x=>x.appId===appId)?.nome||appId;}
function messageTime(v){return v?new Date(v).toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'}):'—';}
function applyMediaOperationToCentral(row){
  if(!row||row.__midia)return;
  if(row.origem_app!=='seara-midia')return;
  const local=listarCultos().find(c=>c.mediaCultoId===row.id);
  if(!local)return;
  const remoteOps=Array.isArray(row.liturgia)?row.liturgia.map((o,i)=>{const existing=(local.oportunidades||[]).find(x=>x.id===o.id)||{};return {...existing,id:o.id||existing.id||uid('op'),ordem:i+1,titulo:o.titulo||o.tipo||existing.titulo||'Oportunidade',tipo:o.tipo||existing.tipo||'Outra atividade',grupoId:o.grupoId||o.grupo||existing.grupoId||'',setorResponsavel:o.setorResponsavel||existing.setorResponsavel||'',descricao:o.descricao||existing.descricao||'',musicaSolicitada:o.musicaSolicitada||existing.musicaSolicitada||'',status:o.status||existing.status||'aguardando',inseridaDuranteCulto:Boolean(o.inseridaDuranteCulto||existing.inseridaDuranteCulto)};}):null;
  const statusMap={rascunho:'planejamento',programado:'preparacao',em_andamento:'em_andamento',encerrado:'encerrado',cancelado:'cancelada'};
  const patch={status:statusMap[row.status]||local.status,currentIndex:Number.isInteger(row.current_index)?row.current_index:local.currentIndex||0,mediaVersao:row.versao||local.mediaVersao,mediaSyncAt:row.operacao_atualizada_em||new Date().toISOString(),mediaSyncError:null};
  if(remoteOps)patch.oportunidades=remoteOps;
  atualizarCulto(local.id,patch);
  sharedOperation=row;sharedMedia=row.midias||sharedMedia;
}

function messageDay(v){return v?new Date(v).toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit',year:'numeric'}):'';}
function messageChannelName(appId){return MESSAGE_CHANNELS.find(x=>x.appId===appId)?.nome||appId;}
function messageBubble(m){
  const mine=m.origem_app==='seara-central';
  const reply=m.reply_to_id?centralMessages.find(x=>x.id===m.reply_to_id):null;
  const attachment=m.anexo_url?`<a class="wa-attachment" href="${esc(m.anexo_url)}" target="_blank" rel="noopener"><span>📎</span><span><strong>${esc(m.anexo_nome||'Arquivo')}</strong><small>${esc(m.anexo_tipo||'Anexo')}</small></span></a>`:'';
  return `<div class="wa-row ${mine?'mine':''}" data-message-id="${esc(m.id)}"><div class="wa-bubble">${reply?`<div class="wa-reply"><strong>${esc(reply.remetente_nome||reply.origem_app)}</strong><span>${esc(reply.mensagem||'Anexo')}</span></div>`:''}${m.mensagem?`<div class="wa-text">${esc(m.mensagem)}</div>`:''}${attachment}<div class="wa-meta"><span>${messageTime(m.criado_em)}</span>${mine?`<span class="wa-check ${m.lida?'read':''}">${m.lida?'✓✓':'✓'}</span>`:''}</div><div class="wa-menu"><button type="button" data-wa-reply="${esc(m.id)}">Responder</button>${mine?`<button type="button" data-wa-delete="${esc(m.id)}">Apagar</button>`:''}</div></div></div>`;
}
async function loadCentralMessages(){
  try{centralMessages=await listarMensagens({limite:300});if(getRoute()==='comunicacao')renderCommunicationChat();}
  catch(error){console.error(error);showToast(`Comunicação: ${error.message||'falha ao carregar'}`);}
}
function renderChatRooms(){
  return `<div class="wa-sidebar-head"><strong>Conversas</strong><button class="wa-new-chat" type="button" data-action="nova-mensagem">＋</button></div><div class="wa-search"><span>⌕</span><input id="waSearch" placeholder="Pesquisar conversa"></div><div class="wa-room-list">${MESSAGE_CHANNELS.map(ch=>{const items=centralMessages.filter(m=>m.origem_app===ch.appId||m.destino_app===ch.appId);const last=items[items.length-1];const unread=items.filter(m=>m.origem_app!== 'seara-central'&&!m.lida).length;return `<button type="button" class="wa-room ${ch.appId===selectedChatApp?'active':''}" data-chat-app="${esc(ch.appId)}"><span class="wa-avatar">${esc(ch.nome.slice(0,1))}</span><span class="wa-room-copy"><strong>${esc(ch.nome)}</strong><small>${esc(last?.mensagem||last?.anexo_nome||ch.descricao)}</small></span><span class="wa-room-side">${last?`<time>${messageTime(last.criado_em)}</time>`:''}${unread?`<b>${unread}</b>`:''}</span></button>`;}).join('')}</div>`;
}
function renderCommunicationChat(){
  const box=document.querySelector('[data-chat-root]');if(!box)return;
  const items=centralMessages.filter(m=>m.origem_app===selectedChatApp||m.destino_app===selectedChatApp);
  const channel=MESSAGE_CHANNELS.find(x=>x.appId===selectedChatApp)||MESSAGE_CHANNELS[0];
  box.innerHTML=`<div class="wa-shell"><aside class="wa-sidebar">${renderChatRooms()}</aside><section class="wa-main"><header class="wa-head"><span class="wa-avatar">${esc(channel.nome.slice(0,1))}</span><div><strong>${esc(channel.nome)}</strong><small>${esc(channel.descricao)}${sharedOperation?.titulo?' · '+esc(sharedOperation.titulo):''}</small></div><span class="wa-live">● conectado</span></header><div class="wa-messages" id="waMessages">${items.length?items.map(messageBubble).join(''):`<div class="wa-empty"><strong>Nenhuma mensagem nesta conversa.</strong><span>Envie uma orientação para iniciar o canal.</span></div>`}</div>${chatReplyTo?`<div class="wa-reply-compose"><div><strong>Respondendo</strong><span>${esc(chatReplyTo.mensagem||chatReplyTo.anexo_nome||'Anexo')}</span></div><button type="button" id="cancelReply">×</button></div>`:''}<form class="wa-compose" id="waForm"><button type="button" class="wa-icon" id="emojiBtn">☺</button><label class="wa-icon" title="Anexar arquivo">📎<input id="waFile" type="file" hidden accept="image/*,video/*,audio/*,.pdf,.ppt,.pptx,.doc,.docx,.xls,.xlsx"></label><input id="waText" name="mensagem" autocomplete="off" placeholder="Digite uma mensagem"/><button class="wa-send" type="submit">➤</button></form><div class="wa-emoji" id="waEmoji" hidden>${['😀','😂','😍','🙏','👏','🔥','👍','❤️','🎵','🎤','📺','📷','⚠️','✅','❌','👀','🟡','🟢'].map(e=>`<button type="button">${e}</button>`).join('')}</div></section></div>`;
  const list=document.getElementById('waMessages');if(list)list.scrollTop=list.scrollHeight;
  box.querySelectorAll('[data-chat-app]').forEach(b=>b.onclick=()=>{selectedChatApp=b.dataset.chatApp;chatReplyTo=null;renderCommunicationChat();markVisibleMessagesRead();});
  const search=document.getElementById('waSearch');search?.addEventListener('input',()=>{const q=search.value.toLowerCase();box.querySelectorAll('.wa-room').forEach(r=>r.hidden=!r.textContent.toLowerCase().includes(q));});
  document.querySelectorAll('[data-wa-reply]').forEach(b=>b.onclick=()=>{chatReplyTo=centralMessages.find(m=>m.id===b.dataset.waReply)||null;renderCommunicationChat();document.getElementById('waText')?.focus();});
  document.querySelectorAll('[data-wa-delete]').forEach(b=>b.onclick=async()=>{if(!confirm('Apagar esta mensagem?'))return;try{await apagarMensagem(b.dataset.waDelete);await loadCentralMessages();}catch(e){showToast(`Falha: ${e.message||'erro'}`);}});
  document.getElementById('cancelReply')?.addEventListener('click',()=>{chatReplyTo=null;renderCommunicationChat();});
  document.getElementById('emojiBtn')?.addEventListener('click',()=>{const e=document.getElementById('waEmoji');e.hidden=!e.hidden;});
  document.querySelectorAll('#waEmoji button').forEach(b=>b.onclick=()=>{const input=document.getElementById('waText');input.value+=b.textContent;input.focus();});
  document.getElementById('waForm')?.addEventListener('submit',async e=>{e.preventDefault();const input=document.getElementById('waText'),file=document.getElementById('waFile');const text=input.value.trim();if(!text&&!file.files[0])return;try{let anexo=null;if(file.files[0])anexo=await uploadAnexo(file.files[0],'chat/central');await enviarMensagem({destinoApp:selectedChatApp,mensagem:text,assunto:sharedOperation?.titulo?`Culto: ${sharedOperation.titulo}`:'',tipo:'operacional',cultoId:sharedOperation?.id||null,replyToId:chatReplyTo?.id||null,anexo});chatReplyTo=null;await loadCentralMessages();}catch(err){showToast(`Não foi possível enviar: ${err.message||'erro'}`);}});
  markVisibleMessagesRead();
}
async function markVisibleMessagesRead(){const incoming=centralMessages.filter(m=>(m.origem_app===selectedChatApp)&&!m.lida);for(const m of incoming){try{await marcarMensagemLida(m.id);}catch(e){console.warn(e);}}}
function comunicacao(){return `<div class="page-header"><div><span class="eyebrow">COMUNICAÇÃO OPERACIONAL</span><h1>Comunicação</h1><p>Conversa em tempo real entre o Pastor / SEARA CENTRAL e Mídia, Sonoplastia e ministérios. Texto, anexos, respostas, leitura e histórico.</p></div><button class="secondary-button" data-action="sincronizar">Sincronizar agora</button></div><div data-chat-root>${empty('Carregando comunicação','Conectando aos canais do SEARA...')}</div>`;}
function openMensagemModal(){const body=`<form id="messageForm" class="form-grid">${selectField('Destinatário','destinoApp',MESSAGE_CHANNELS.map(x=>({value:x.appId,label:x.nome})), selectedChatApp)}${selectField('Tipo','tipo',[{value:'administrativa',label:'Administrativa'},{value:'operacional',label:'Operacional'},{value:'culto',label:'Relacionada a culto'},{value:'urgente',label:'Urgente'},{value:'musica',label:'Música'}],'operacional')}${textareaField('Mensagem','mensagem','','rows="6" required placeholder="Escreva a orientação..."')}<p class="helper full-width">Ao enviar, a conversa aparece imediatamente no aplicativo de destino.</p></form>`;modal('Nova conversa / mensagem',body,`<button class="secondary-button" data-close-modal>Cancelar</button><button class="primary-button" id="sendMessage">Enviar</button>`);$('#sendMessage').onclick=async()=>{const d=Object.fromEntries(new FormData($('#messageForm')));try{await enviarMensagem({...d,cultoId:sharedOperation?.id||null});selectedChatApp=d.destinoApp;closeModal();await loadCentralMessages();showToast(`Mensagem enviada para ${messageChannelName(d.destinoApp)}.`);}catch(e){showToast(`Falha ao enviar: ${e.message||'verifique o Supabase'}`);}};}

function configuracoes(){return `<div class="page-header"><div><span class="eyebrow">SISTEMA</span><h1>Configurações</h1><p>Preferências locais e manutenção do ambiente do aplicativo.</p></div></div><div class="settings-grid"><article class="settings-card"><h3>Aparência</h3><p>O modo claro é o padrão de fábrica. A escolha fica salva neste dispositivo.</p><button class="secondary-button" data-action="toggle-theme">Alternar modo ${document.documentElement.dataset.theme==='dark'?'claro':'escuro'}</button></article><article class="settings-card"><h3>Dados</h3><p>O aplicativo salva localmente e sincroniza com o Supabase quando disponível.</p><div class="button-row"><button class="secondary-button" data-action="exportar">Exportar dados</button><button class="secondary-button" data-action="importar">Importar dados</button><button class="secondary-button" data-action="sincronizar">Sincronizar agora</button></div></article><article class="settings-card warning"><h3>Zona de manutenção</h3><p>Apagar os dados locais remove cultos, modelos, músicas, hinos e histórico deste dispositivo.</p><button class="secondary-button danger" data-action="resetar">Restaurar dados vazios</button></article></div>`;}

function render(){const route=getRoute();pageTitle.textContent=titleFor(route);$$('.nav-item').forEach(x=>x.classList.toggle('active',x.dataset.route===route));const pages={central,cultos,modelos,musica,harpa,grupos,comunicacao,historico,configuracoes};app.innerHTML=(pages[route]||central)();bindActions();if(route==='comunicacao')loadCentralMessages();}
function bindActions(){$$('[data-action]').forEach(el=>el.onclick=()=>handleAction(el.dataset.action,el.dataset.id));$$('[data-route]').forEach(el=>el.onclick=e=>{e.preventDefault();navigate(el.dataset.route)});}
function handleAction(action,id){
  if(action==='novo-culto')return openCultoModal(); if(action==='editar-culto')return openCultoModal(id); if(action==='operar')return openOperation(id);
  if(action==='modelos')return navigate('modelos'); if(action==='cultos')return navigate('cultos'); if(action==='musica')return navigate('musica'); if(action==='historico')return navigate('historico'); if(action==='comunicacao')return navigate('comunicacao');
  if(action==='novo-modelo')return openModeloModal(); if(action==='editar-modelo')return openModeloModal(id);
  if(action==='remover-modelo'){if(confirm('Excluir este modelo?')){removerModelo(id);render();showToast('Modelo excluído.');}return;}
  if(action==='nova-musica')return openMusicaModal(); if(action==='remover-musica'){if(confirm('Excluir esta música da biblioteca?')){removerMusica(id);render();showToast('Música excluída.');}return;}
  if(action==='novo-hino')return openHarpaModal(); if(action==='novo-grupo')return openGrupoModal(); if(action==='nova-mensagem')return openMensagemModal();
  if(action==='toggle-theme'){applyTheme(document.documentElement.dataset.theme==='dark'?'light':'dark');render();return;}
  if(action==='exportar'){downloadText('seara-central-dados.json',exportDB(),'application/json');return;}
  if(action==='importar'){openImportModal();return;}
  if(action==='sincronizar'){syncNow().then(r=>showToast(r.ok?'Sincronização concluída.':`Falha no Supabase: ${r.error?.message||'erro desconhecido'}`));return;}
  if(action==='resetar'){if(confirm('Restaurar o ambiente vazio? Esta ação remove os dados locais.')){resetDB();render();showToast('Dados locais restaurados.');}return;}
}
function start(id){const c=buscarCulto(id);if(!c)return;if(!(c.oportunidades||[]).length){showToast('Adicione pelo menos uma oportunidade antes de iniciar.');return;}iniciarCulto(id);render();openOperation(id);}

function collectOpportunities(list,cultoData,cExisting){
  return [...list.querySelectorAll('[data-op-row]')].map((row,i)=>{
    const type=row.querySelector('[name="op-type"]').value;
    const existing=cExisting?.oportunidades?.find(o=>o.id===row.dataset.id);
    return {
      id:row.dataset.id||uid('op'),
      titulo:row.querySelector('[name="op-title"]').value.trim()||type||'Oportunidade',
      tipo:type||row.querySelector('[name="op-title"]').value.trim()||'Outra atividade',
      numero:row.querySelector('[name="op-number"]')?.value||'',
      grupoId:row.querySelector('[name="op-group"]')?.value||'',
      setorResponsavel:row.querySelector('[name="op-sector"]')?.value||'',
      musicaSolicitada:row.querySelector('[name="op-music"]')?.value.trim()||'',
      descricao:row.querySelector('[name="op-description"]')?.value.trim()||'',
      envioMusicaStatus:existing?.envioMusicaStatus||((['Grupo de Louvor','Banda AD Seara','Cantar um louvor','Harpa Cristã'].includes(type))?'Pendente':'Não aplicável'),
      prazoEnvioMusica:existing?.prazoEnvioMusica||new Date(new Date(cultoData).getTime()-72*60*60*1000).toISOString(),
      status:existing?.status||'aguardando',
      inseridaDuranteCulto:existing?.inseridaDuranteCulto||false,
      ordem:i+1
    };
  }).filter(o=>o.titulo||o.tipo);
}
function groupProgrammingEditor(item={},cultoDate){return `<div class="group-programming-row" data-group-programming data-id="${esc(item.id||uid('gp'))}"><div class="group-programming-grid"><label class="field"><span>Grupo / ministério</span><select name="gp-group"><option value="">Selecione</option>${groupOptions(item.grupoId)}</select></label><label class="field"><span>Status do envio</span><select name="gp-status"><option value="aberto" ${item.status==='aberto'?'selected':''}>Aberto</option><option value="recebido" ${item.status==='recebido'?'selected':''}>Recebido</option><option value="pendente" ${item.status==='pendente'||!item.status?'selected':''}>Pendente</option><option value="encerrado" ${item.status==='encerrado'?'selected':''}>Encerrado</option></select></label><div class="deadline-box"><strong>Prazo automático</strong><span>${fmtDeadline(cultoDate)}</span><small>72 horas antes do culto</small></div></div>${textareaField('Programação enviada / observações','gp-programacao',item.programacao||'','placeholder="A programação específica do grupo será recebida aqui."')}<div class="helper">Quando o aplicativo independente do grupo estiver integrado, este espaço será o destino da programação enviada por ele.</div></div>`;}
async function initMediaBridge(){
  try{
    mediaBridge=await SearaCentralMediaService.init(supabase);
    mediaBridgeError=null;
    const footer=document.querySelector('.sidebar-footer small');
    if(footer)footer.textContent='Supabase + Mídia conectados';
    return mediaBridge;
  }catch(error){
    mediaBridge=null;
    mediaBridgeError=error;
    console.warn('SEARA CENTRAL → MÍDIA: integração indisponível.',error);
    return null;
  }
}

function cultoToMediaPayload(culto){
  const identidade=getCultoIdentity(culto.tipo);
  return {
    id: culto.mediaCultoId || null,
    titulo:culto.titulo,
    tipo:identidade.slug,
    data_inicio:culto.dataInicio,
    status:({planejamento:'rascunho',preparacao:'programado',pronto:'programado',em_andamento:'em_andamento',encerrado:'encerrado',cancelado:'cancelado'}[culto.status]||'programado'),
    liturgia:Array.isArray(culto.oportunidades)?culto.oportunidades.map((o,i)=>({
      id:o.id||null,
      ordem:i+1,
      titulo:o.titulo||o.tipo||'Oportunidade',
      tipo:o.tipo||'',
      grupoId:o.grupoId||null,
      setorResponsavel:o.setorResponsavel||'',
      descricao:o.descricao||'',
      numero:o.numero||'',
      musicaSolicitada:o.musicaSolicitada||'',
      status:o.status||'aguardando'
    })):[],
    observacoes:JSON.stringify({
      local:culto.local||'',
      modeloId:culto.modeloId||null,
      programacoesGrupos:culto.programacoesGrupos||[],
      prazoEnvioPadrao:culto.prazoEnvioPadrao||null,
      app_state_id:culto.id
    })
  };
}

async function publishCultoToMedia(culto){
  const bridge=mediaBridge||await initMediaBridge();
  if(!bridge)throw mediaBridgeError||new Error('Integração com o Supabase/Mídia não está disponível.');
  const source=cultoToMediaPayload(culto);
  const identity=getCultoIdentity(culto.tipo);
  return bridge.saveCulto({
    id:source.id || undefined,
    titulo:source.titulo||identity.nome,
    tipo:identity.slug,
    data_inicio:source.data_inicio,
    status:source.status,
    liturgia:source.liturgia,
    observacoes:source.observacoes,
    versao:culto.mediaVersao||0
  });
}

function openCultoModal(id){
  const c=id?buscarCulto(id):null, models=listarModelos(), ops=c?.oportunidades||[], cultDate=c?.dataInicio||new Date(Date.now()+24*60*60*1000).toISOString(), groupPrograms=c?.programacoesGrupos||[];
  const body=`<form id="cultoForm" class="form-grid">${field('Nome do culto','titulo',c?.titulo||'')}${selectField('Tipo de culto','tipo',CULT_TYPES.map(x=>({value:x,label:x})),c?.tipo||CULT_TYPES[0])}${field('Data e horário','dataInicio',c?.dataInicio?new Date(c.dataInicio).toISOString().slice(0,16):'', 'datetime-local')}${field('Local (opcional)','local',c?.local||'')}${selectField('Modelo de liturgia','modeloId',[{value:'',label:'Sem modelo — criar manualmente'},...models.map(m=>({value:m.id,label:m.nome}))],c?.modeloId||'')}
  <div class="full-width planning-alert"><strong>Envios dos grupos e equipes</strong><p>O prazo padrão é calculado automaticamente para <strong>72 horas antes do culto</strong>. Ex.: culto domingo às 19h → prazo quinta às 19h.</p></div>
  <div class="full-width"><div class="subhead"><h3>Programação específica de grupos</h3><button type="button" class="text-button" id="addGroupProgramming">＋ Adicionar grupo</button></div><div id="groupProgrammingList">${groupPrograms.map(g=>groupProgrammingEditor(g,cultDate)).join('')}</div></div>
  <div class="full-width"><div class="subhead"><h3>Liturgia / oportunidades</h3><button type="button" class="text-button" id="addOp">＋ Adicionar oportunidade</button></div><div id="opList">${ops.map((o,i)=>opEditor({...o,cultoDataInicio:cultDate},i)).join('')}</div><p class="helper">Cada oportunidade pode receber grupo responsável, setor responsável, descrição e, quando aplicável, a música que deverá ser enviada.</p></div></form>`;
  modal(id?'Editar culto':'Criar culto',body,`<button class="secondary-button" data-close-modal>Cancelar</button><button class="primary-button" id="saveCulto">Salvar culto</button>`);
  const form=$('#cultoForm'), list=$('#opList'), gpList=$('#groupProgrammingList'); wireOpList(list);
  $('#addOp').onclick=()=>{list.insertAdjacentHTML('beforeend',opEditor({cultoDataInicio:form.dataInicio.value?new Date(form.dataInicio.value).toISOString():cultDate},list.children.length));wireOpList(list);};
  $('#addGroupProgramming').onclick=()=>{gpList.insertAdjacentHTML('beforeend',groupProgrammingEditor({},form.dataInicio.value?new Date(form.dataInicio.value).toISOString():cultDate));};
  form.dataInicio.onchange=()=>{const d=new Date(form.dataInicio.value).toISOString();document.querySelectorAll('[data-group-programming]').forEach(row=>row.querySelector('.deadline-box span').textContent=fmtDeadline(d));};
  form.modeloId.onchange=()=>{if(!form.modeloId.value)return;const m=listarModelos().find(x=>x.id===form.modeloId.value);if(m){list.innerHTML=(m.oportunidades||[]).map((o,i)=>opEditor({...o,id:'',status:'aguardando',cultoDataInicio:form.dataInicio.value?new Date(form.dataInicio.value).toISOString():cultDate},i)).join('');wireOpList(list);showToast('Estrutura do modelo copiada para este culto.');}};
  $('#saveCulto').onclick=async()=>{
    try{
      const data=new FormData(form), dataInicio=data.get('dataInicio');
      if(!data.get('titulo')||!dataInicio){showToast('Informe nome e data do culto.');return;}
      const iso=new Date(dataInicio).toISOString();
      const oportunidades=collectOpportunities(list,iso,c);
      const programacoesGrupos=[...gpList.querySelectorAll('[data-group-programming]')].map(row=>({id:row.dataset.id,grupoId:row.querySelector('[name="gp-group"]').value,status:row.querySelector('[name="gp-status"]').value,programacao:row.querySelector('[name="gp-programacao"]').value.trim(),prazoEnvio:new Date(new Date(iso).getTime()-72*60*60*1000).toISOString()})).filter(x=>x.grupoId);
      const payload={titulo:data.get('titulo').trim(),tipo:data.get('tipo'),dataInicio:iso,local:data.get('local'),modeloId:data.get('modeloId')||null,oportunidades,programacoesGrupos,prazoEnvioPadrao:new Date(new Date(iso).getTime()-72*60*60*1000).toISOString()};
      const saved=id?atualizarCulto(id,payload):criarCulto(payload);
      if(!saved)throw new Error('O culto não pôde ser persistido no armazenamento local.');

      // Primeiro confirma a gravação no Central. A integração com o Mídia é uma segunda etapa,
      // para que uma indisponibilidade momentânea do barramento não apague o cadastro do culto.
      const remote=await syncNow();
      let mediaSaved=null;
      let mediaError=null;
      try{
        mediaSaved=await publishCultoToMedia(saved);
        if(mediaSaved){
          atualizarCulto(saved.id,{mediaCultoId:mediaSaved.id,mediaVersao:mediaSaved.versao||1,mediaSyncAt:new Date().toISOString(),mediaSyncError:null});
          await syncNow();
        }
      }catch(error){
        mediaError=error;
        console.error('SEARA CENTRAL → MÍDIA',error);
        atualizarCulto(saved.id,{mediaSyncError:error.message||String(error),mediaSyncAt:new Date().toISOString()});
        await syncNow();
      }

      closeModal();render();
      if(mediaSaved && remote.ok){
        showToast(id?'Culto atualizado e enviado ao Mídia Seara.':'Culto salvo e enviado ao Mídia Seara.');
      }else if(remote.ok){
        showToast(`Culto ${id?'atualizado':'salvo'} no Supabase. Mídia: ${mediaError?.message||'integração pendente'}`);
      }else{
        showToast(`Culto ${id?'atualizado':'salvo'} no dispositivo. Supabase: ${remote.error?.message||'sincronização indisponível'}`);
      }
    }catch(error){
      console.error('[SEARA CENTRAL] Falha ao salvar culto',error);
      showToast(`Não foi possível salvar: ${error.message||'erro inesperado'}`);
    }
  };
}
function openModeloModal(id){const m=id?listarModelos().find(x=>x.id===id):null;const body=`<form id="modeloForm" class="form-grid"><div class="full-width">${field('Nome do modelo','nome',m?.nome||'')}</div><div class="full-width"><div class="subhead"><h3>Estrutura base</h3><button type="button" class="text-button" id="addModelOp">＋ Adicionar</button></div><div id="modelOps">${(m?.oportunidades||[]).map((o,i)=>opEditor(o,i).replace(/<select name="op-group">[\s\S]*?<\/select>/,'').replace(/<select name="op-sector">[\s\S]*?<\/select>/,'')).join('')}</div></div></form>`;modal(id?'Editar modelo':'Novo modelo',body,`<button class="secondary-button" data-close-modal>Cancelar</button><button class="primary-button" id="saveModel">Salvar modelo</button>`);const list=$('#modelOps');wireOpList(list);$('#addModelOp').onclick=()=>list.insertAdjacentHTML('beforeend',opEditor({},list.children.length));$('#saveModel').onclick=()=>{const name=$('#modeloForm').nome.value.trim();const oportunidades=[...list.querySelectorAll('[data-op-row]')].map(row=>({id:uid('op'),titulo:row.querySelector('[name="op-title"]').value.trim(),tipo:row.querySelector('[name="op-type"]').value||row.querySelector('[name="op-title"]').value.trim()})).filter(o=>o.titulo||o.tipo);if(!name){showToast('Informe o nome do modelo.');return;}if(id)atualizarModelo(id,{nome:name,oportunidades});else criarModelo({nome:name,oportunidades});closeModal();render();showToast('Modelo salvo.');};}
function openMusicaModal(){const body=`<form id="musicForm" class="form-grid">${field('Nome da música','nome')}${field('Cantor / intérprete','interprete')}${field('Tom','tom')}${field('YouTube','youtube','', 'url')}${field('Cifra Club','cifra','', 'url')}${field('Playback (URL/identificador)','playback')}${textareaField('Letra','letra')}<p class="helper full-width">Somente cadastre informações reais. O sistema não inventa letra, tom, links ou playback.</p></form>`;modal('Nova música',body,`<button class="secondary-button" data-close-modal>Cancelar</button><button class="primary-button" id="saveMusic">Salvar música</button>`);$('#saveMusic').onclick=async()=>{const d=Object.fromEntries(new FormData($('#musicForm')));if(!d.nome){showToast('Informe o nome da música.');return;}criarMusica(d);const r=await syncNow();closeModal();render();showToast(r.ok?'Música cadastrada e sincronizada.':'Música cadastrada localmente.');};}
function openHarpaModal(){const body=`<form id="harpaForm" class="form-grid">${field('Número','numero','','number','min="1"')}${field('Nome do hino','nome')}${field('Tom','tom')}<p class="helper full-width">O catálogo será construído com dados reais. Não preencha números ou títulos por suposição.</p></form>`;modal('Cadastrar hino da Harpa',body,`<button class="secondary-button" data-close-modal>Cancelar</button><button class="primary-button" id="saveHarpa">Salvar hino</button>`);$('#saveHarpa').onclick=async()=>{const d=Object.fromEntries(new FormData($('#harpaForm')));if(!d.numero||!d.nome){showToast('Número e nome são obrigatórios.');return;}if(buscarHino(d.numero)){showToast('Esse número já está cadastrado.');return;}cadastrarHino(d);const r=await syncNow();closeModal();render();showToast(r.ok?'Hino cadastrado e sincronizado.':'Hino cadastrado localmente.');};}
function openGrupoModal(){const body=`<form id="groupForm" class="form-grid">${field('Nome do grupo/equipe','nome')}${selectField('Categoria','tipo',[{value:'grupo',label:'Grupo / Ministério'},{value:'equipe',label:'Equipe'}],'grupo')}<p class="helper full-width">O pastor poderá cadastrar novos grupos aqui. O aplicativo independente do grupo será conectado posteriormente por integração.</p></form>`;modal('Adicionar grupo ou equipe',body,`<button class="secondary-button" data-close-modal>Cancelar</button><button class="primary-button" id="saveGroup">Adicionar</button>`);$('#saveGroup').onclick=async()=>{const d=Object.fromEntries(new FormData($('#groupForm')));if(!d.nome.trim()){showToast('Informe o nome.');return;}criarGrupo(d);const r=await syncNow();closeModal();render();showToast(r.ok?'Grupo adicionado e sincronizado.':'Grupo adicionado localmente.');};}
function openImportModal(){modal('Importar dados',`<div class="import-box"><p>Selecione um arquivo JSON exportado pelo Seara Central.</p><input type="file" id="importFile" accept="application/json"></div>`,`<button class="secondary-button" data-close-modal>Cancelar</button><button class="primary-button" id="doImport">Importar</button>`);$('#doImport').onclick=async()=>{const f=$('#importFile').files[0];if(!f){showToast('Selecione um arquivo.');return;}try{importDB(await f.text());await syncNow();closeModal();render();showToast('Dados importados.');}catch(e){showToast(`Arquivo inválido: ${e.message||''}`);}};}
async function openOperation(id){
  const c=buscarCulto(id);if(!c)return;
  const bridgeId=c.mediaCultoId;
  let remote=null,midias=[];
  if(bridgeId){try{remote=await buscarOperacaoCulto(bridgeId);midias=(remote?.midias||[]).filter(m=>m.ativo);}catch(e){console.warn(e);}}
  sharedOperation=remote||sharedOperation;sharedMedia=midias;
  const ops=c.oportunidades||[];
  const remoteIndex=Number.isInteger(remote?.current_index)?remote.current_index:Number(remote?.operacao_estado?.currentIndex??0);
  const current=ops[remoteIndex]||ops[Number(c.currentIndex)||0];
  const next=ops.slice((remoteIndex||0)+1).filter(o=>o.status!=='cancelada').slice(0,4);
  const body=`<div class="operation-head"><div><span class="eyebrow">ACOMPANHAMENTO · MÍDIA SEARA</span><h1>${esc(c.titulo)}</h1><p>${fmtDate(c.dataInicio)} · ${esc(c.tipo)}</p></div>${statusBadge(remote?.status||c.status)}</div>
  <div class="sync-banner"><span class="sync-dot"></span><div><strong>Modo Culto controlado pela Mídia</strong><small>${remote?.operacao_atual?`Agora: ${esc(remote.operacao_atual)}`:'Aguardando a operação iniciar no aplicativo Mídia.'}</small></div><span class="sync-time">${remote?.operacao_atualizada_em?messageTime(remote.operacao_atualizada_em):'—'}</span></div>
  <div class="now-grid"><section class="now-card primary-now"><span>AGORA NA MÍDIA</span><h2>${current?esc(current.titulo||current.tipo):'—'}</h2><p>${current?esc(current.tipo):'A operação ainda não foi iniciada.'}</p></section><section class="now-card"><span>PRÓXIMO</span><h3>${next[0]?esc(next[0].titulo||next[0].tipo):'—'}</h3></section><section class="now-card"><span>DEPOIS</span><ol>${next.slice(1,4).map(o=>`<li>${esc(o.titulo||o.tipo)}</li>`).join('')||'<li>—</li>'}</ol></section></div>
  <div class="operation-actions"><button class="secondary-button" id="opClose">← Voltar</button><button class="secondary-button" id="opRefresh">↻ Atualizar estado</button><button class="secondary-button" id="opAddMedia">＋ Enviar mídia para o culto</button></div>
  <div class="shared-media-panel"><div class="subhead"><h3>Mídias compartilhadas do culto</h3><span>${midias.length} recurso(s)</span></div>${midias.length?`<div class="shared-media-grid">${midias.map(m=>`<article class="shared-media-card"><span class="tag">${esc(m.tipo_midia)}</span><strong>${esc(m.titulo)}</strong><small>${esc(m.observacao||'Disponível para a operação visual.')}</small><a href="${esc(m.url)}" target="_blank" rel="noopener">Abrir mídia ↗</a></article>`).join('')}</div>`:'<div class="empty-card functional-empty"><div class="empty-copy"><h3>Nenhuma mídia compartilhada</h3><p>O Pastor pode enviar uma imagem, vídeo, áudio ou apresentação e a Mídia verá o recurso dentro do mesmo culto.</p></div></div>'}</div>
  <div class="operation-list"><div class="subhead"><h3>Sequência planejada</h3><span>${ops.length} oportunidades</span></div>${ops.map((o,i)=>`<div class="timeline-row ${i===remoteIndex?'current':''} ${o.status==='cancelada'?'cancelled':''}"><span>${i+1}</span><div><strong>${esc(o.titulo||o.tipo)}</strong><small>${esc(o.tipo||'')} ${o.setorResponsavel?`· ${esc(o.setorResponsavel)}`:''}</small></div><div class="timeline-actions">${i===remoteIndex?'<span class="status status-em_andamento">AGORA</span>':''}</div></div>`).join('')}</div>`;
  modalRoot.innerHTML=`<div class="modal-backdrop operation-modal"><div class="modal modal-xl" role="dialog" aria-modal="true"><div class="modal-head"><div><span class="eyebrow">OPERAÇÃO COMPARTILHADA</span><h2>Central ↔ Mídia</h2></div><button class="icon-button" id="closeOperation">×</button></div><div class="modal-body">${body}</div></div></div>`;
  $('#closeOperation').onclick=closeModal;$('#opClose').onclick=closeModal;
  $('#opRefresh').onclick=()=>openOperation(id);
  $('#opAddMedia').onclick=()=>openSharedMediaModal(c);
}
function openSharedMediaModal(c){
  const body=`<form id="sharedMediaForm" class="form-grid">${field('Título','titulo','','text','required')}${textareaField('Observação','observacao','','placeholder="Ex.: exibir enquanto o pastor falar sobre este assunto."')}<label class="field full-width"><span>Arquivo</span><input name="arquivo" id="sharedMediaFile" type="file" accept="image/*,video/*,audio/*,.pdf,.ppt,.pptx,.doc,.docx"></label>${field('URL direta (alternativa ao arquivo)','url','','url','placeholder="https://..."')}<p class="helper full-width">A mídia será salva no culto compartilhado. A Mídia Seara verá o recurso imediatamente.</p></form>`;
  modal('Enviar mídia para o culto',body,`<button class="secondary-button" data-close-modal>Cancelar</button><button class="primary-button" id="saveSharedMedia">Enviar para Mídia</button>`);
  $('#saveSharedMedia').onclick=async()=>{const f=$('#sharedMediaForm'),titulo=f.titulo.value.trim(),observacao=f.observacao.value.trim(),file=$('#sharedMediaFile').files[0],url=f.url.value.trim();if(!titulo&&!file&&!url){showToast('Informe um título e um arquivo ou URL.');return;}try{let saved;if(file)saved=await uploadMidiaCulto(c.mediaCultoId,file,{titulo:titulo||file.name,observacao});else saved=await salvarMidiaCulto(c.mediaCultoId,{titulo,observacao,url,tipo_midia:'outro'});sharedMedia=await listarMidiasCulto(c.mediaCultoId);closeModal();showToast('Mídia compartilhada com a Mídia Seara.');openOperation(c.id);}catch(e){showToast(`Falha ao enviar mídia: ${e.message||'erro'}`);}};
}
function openInsertModal(id){const body=`<form id="insertForm" class="form-grid">${selectField('Tipo','tipo',OP_TYPES.map(x=>({value:x,label:x})),OP_TYPES[0])}${field('Título / identificação','titulo')}${field('Número da Harpa (se aplicável)','numero','','number','min="1"')}${selectField('Grupo / ministério','grupoId',[{value:'',label:'Nenhum'},...listarGrupos().map(g=>({value:g.id,label:g.nome}))],'')}${selectField('Setor responsável','setor',SECTORS.map(x=>({value:x,label:x})),'Não direcionado')}${textareaField('Descrição / orientação','descricao')}<p class="helper full-width">A oportunidade será inserida imediatamente após a oportunidade atual e será registrada como inserida durante o culto.</p></form>`;modal('Inserir oportunidade',body,`<button class="secondary-button" data-close-modal>Cancelar</button><button class="primary-button" id="saveInsert">Adicionar à sequência</button>`);$('#saveInsert').onclick=async()=>{const d=Object.fromEntries(new FormData($('#insertForm')));if(d.tipo==='Harpa Cristã'&&d.numero&&!buscarHino(d.numero)){showToast('Esse hino não está cadastrado na Harpa.');return;}addOportunidade(id,{tipo:d.tipo,titulo:d.titulo||d.tipo,numero:d.numero||'',grupoId:d.grupoId,setorResponsavel:d.setor,descricao:d.descricao},true);await syncNow();closeModal();openOperation(id);};}
function downloadText(name,text,type){const blob=new Blob([text],{type});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();URL.revokeObjectURL(a.href);}

window.addEventListener('hashchange',render);
centralMessagesUnsub=assinarMensagens(async()=>{await loadCentralMessages();});
operacaoUnsub=assinarOperacaoCultos(async row=>{
  if(row.__midia){ if(sharedOperation?.id===row.culto_id){ sharedMedia=await listarMidiasCulto(row.culto_id).catch(()=>sharedMedia); if(getRoute()==='comunicacao')renderCommunicationChat(); } return; }
  if(row.origem_app==='seara-midia'){ applyMediaOperationToCentral(row); if(getRoute()==='comunicacao')renderCommunicationChat(); }
});
initRemote().then(async result=>{const footer=document.querySelector('.sidebar-footer small');if(footer)footer.textContent=result.source==='remote'?'Supabase conectado':result.source==='local'?'Modo local':'Supabase inicializado';if(result.error)showToast(`Supabase: ${result.error.message||'verifique as migrations/RLS'}`);await initMediaBridge();
  const localCult=listarCultos().find(c=>c.mediaCultoId);
  if(localCult?.mediaCultoId){try{sharedOperation=await buscarOperacaoCulto(localCult.mediaCultoId);sharedMedia=sharedOperation?.midias||[];}catch(e){console.warn('Central não conseguiu carregar estado operacional da Mídia',e);}}
  render();}).catch(error=>{console.error(error);render();});
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferredInstallPrompt=e;installButton.hidden=false;});installButton.onclick=async()=>{if(!deferredInstallPrompt)return;deferredInstallPrompt.prompt();await deferredInstallPrompt.userChoice;deferredInstallPrompt=null;installButton.hidden=true;};
if('serviceWorker' in navigator)window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));
