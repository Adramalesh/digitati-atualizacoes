//=============================================================================
// DT_SaveMenu.js
//=============================================================================
/*:
 * @plugindesc v1.1 Salvar/Carregar no Visual DigiTati, com a equipe
 * disponivel em cada arquivo e animacao ao carregar. Requer DT_DTerminal e
 * DT_MainMenu acima.
 * @author Walter
 *
 * @param Header Icon
 * @text Icone do cabecalho
 * @type number
 * @desc Vazio = o icone do comando "save" no DT_MainMenu (Command Icons).
 * @default
 *
 * @param Action Icons
 * @text Icones das acoes
 * @desc acao=icone separados por ";" (load, save). Deletar usa um X
 * desenhado.
 * @default load=2562; save=2561
 *
 * @param Locked Icon
 * @text Icone de espaco desconhecido
 * @type number
 * @default 2528
 *
 * @param Save Title
 * @text Titulo (salvar)
 * @default Salvar / Carregar
 *
 * @param Load Title
 * @text Titulo (carregar)
 * @desc Titulo quando a tela abre pelo "Continuar" da tela de titulo.
 * @default Carregar Jogo
 *
 * @param Agents Common Event
 * @text Evento comum dos Agentes
 * @type common_event
 * @default 16
 *
 * @param DigiArchive Common Event
 * @text Evento comum do DigiArchive
 * @type common_event
 * @default 15
 *
 * @param Columns
 * @text Colunas da equipe
 * @type number
 * @min 1
 * @max 6
 * @desc Personagens jogaveis na grade (sobra espaco "???" para os que
 * ainda vao entrar no jogo).
 * @default 5
 *
 * @param Load Animation
 * @text Animacao ao carregar
 * @type boolean
 * @desc Liga a animacao ao carregar um save (no lugar do fade simples).
 * @default true
 *
 * @param Load Animation Tag
 * @text Carregar: selo
 * @parent Load Animation
 * @desc Linha pequena no topo do painel.
 * @default D-TERMINAL · RESTAURANDO DADOS
 *
 * @param Load Animation Steps
 * @text Carregar: etapas
 * @parent Load Animation
 * @desc Textos da barra, separados por ";" (cada um ocupa uma parte
 * igual da barra).
 * @default Lendo arquivo; Restaurando equipe; Sincronizando mapa
 *
 * @param Load Animation Done
 * @text Carregar: texto final
 * @parent Load Animation
 * @desc Texto da barra ao chegar em 100%.
 * @default Dados restaurados
 *
 * @param Load Animation Duration
 * @text Carregar: duracao
 * @parent Load Animation
 * @desc Quadros ate trocar para o mapa (60 = 1 segundo). Minimo 72.
 * @type number
 * @min 72
 * @default 84
 *
 * @param Load Animation Digimojis
 * @text Carregar: digimojis
 * @parent Load Animation
 * @desc Digimojis caindo atras do painel, em %. 0 = desliga. Usa os
 * digimojis do DT_TitleScreen.
 * @type number
 * @min 0
 * @max 300
 * @default 50
 *
 * @param Load Arrival
 * @text Chegada no mapa
 * @parent Load Animation
 * @type boolean
 * @desc Depois de carregar, o mapa aparece com uma varredura que
 * "materializa" a cena.
 * @default true
 *
 * @param Load Arrival Tag
 * @text Chegada: selo
 * @parent Load Animation
 * @desc Selo no topo da tela na chegada. %1 = numero do arquivo. Vazio =
 * sem selo.
 * @default ARQUIVO %1 RESTAURADO
 *
 * @help
 * ============================================================================
 * Salvar / Carregar
 * ============================================================================
 *
 * So muda o visual do Scene_Save / Scene_Load: gravar, carregar, deletar,
 * confirmacoes e textos continuam vindo do YEP_SaveCore.
 *
 *   Arquivos   Lista a esquerda: local, tempo de jogo e data de cada save.
 *              Esquerda/Direita (ou Q/W) pulam uma pagina.
 *   Resumo     Local, tempo de jogo, data, Bits, quantas vezes salvou e
 *              quantos agentes e Digimons estavam disponiveis.
 *   Equipe     Uma coluna por agente jogavel, com os 2 Digimons parceiros
 *              logo abaixo (na forma atual). As colunas e as linhas
 *              evolutivas vem dos pares do SRPG_BondSystem; colunas que
 *              sobram ficam como "???" (personagens que ainda vao entrar).
 *   Acoes      Popup ao lado do arquivo: Carregar / Salvar / Deletar.
 *
 * Quem esta disponivel: a mesma regra dos menus Agentes (Evento Comum 16) e
 * DigiArchive (Evento Comum 15). Os comandos "Mudar Membros do Grupo" que
 * vem antes do OpenActorSelect sao aplicados, com as condicoes de switch,
 * ao grupo e as switches do momento em que o jogo foi salvo. Nada precisa
 * ser cadastrado aqui: ao mexer nesses eventos comuns a tela acompanha.
 *
 *   Disponivel  Retrato normal e o nivel.
 *   AUSENTE     Ja entrou na historia (as switches "ligada" em volta do
 *               "adicionar" estao ligadas), mas nao esta no grupo agora.
 *   ???         Ainda nao entrou na historia (sem spoiler).
 *   Convidados  Quem esta disponivel mas nao tem coluna (ex.: Kassandra,
 *               Elizabeth, Kyuubimon) aparece no topo do painel.
 *
 * Saves novos guardam esse resumo no global.rpgsave e abrem na hora. Saves
 * antigos sao lidos quando o cursor para neles (uma vez por sessao).
 *
 * ============================================================================
 * Animacao ao carregar
 * ============================================================================
 *
 * Vale para o Carregar da tela de titulo e do menu:
 *
 *   1. O arquivo escolhido se destaca e uma faixa de leitura passa por ele.
 *   2. A tela se desfaz em blocos numa onda que sai do arquivo. Atras, a
 *      grade azul-escura e digimojis caindo.
 *   3. O arquivo vai para o centro e vira o painel do D-Terminal: o local
 *      do save decodificando de digimoji para letras, arquivo e tempo de
 *      jogo, a barra com as etapas e o anel de carregamento.
 *   4. A tela apaga (a musica sai junto) e o mapa abre com uma varredura
 *      descendo pela grade, com o selo "ARQUIVO XX RESTAURADO" no topo.
 *
 * Gravar e carregar continuam os do YEP_SaveCore; se algo falhar, volta o
 * fade simples.
 *
 * Deve ficar abaixo do YEP_SaveCore, DT_DTerminal e DT_MainMenu.
 */

(function () {
    'use strict';

    var UI = window.DTUI;
    if (!UI || !UI.Window_DTMenuHeader || !UI.drawActorPortrait) {
        console.error('DT_SaveMenu: DT_DTerminal e DT_MainMenu precisam estar acima deste plugin.');
        return;
    }
    if (!window.Imported || !window.Imported.YEP_SaveCore || typeof Window_SaveAction === 'undefined') {
        console.error('DT_SaveMenu: requer o YEP_SaveCore.');
        return;
    }

    var params = PluginManager.parameters('DT_SaveMenu');

    function parsePairs(text) {
        var map = {};
        String(text).split(';').forEach(function (pair) {
            var cut = pair.indexOf('=');
            if (cut < 0) return;
            var key = pair.slice(0, cut).trim();
            if (key) map[key] = pair.slice(cut + 1).trim();
        });
        return map;
    }

    function paramText(name, fallback) {
        var value = params[name];
        return value === undefined ? fallback : String(value);
    }

    function paramNumber(name, fallback) {
        var value = params[name];
        return value === undefined || value === '' ? fallback : Number(value);
    }

    // Icone do cabecalho = icone do comando que abriu a tela no menu
    // principal (lido em runtime, o usuario troca nos parametros).
    var _menuParams = PluginManager.parameters('DT_MainMenu');
    var _menuIcons = parsePairs(_menuParams['Command Icons'] || '');
    var _headerIcon = paramNumber('Header Icon', Number(_menuIcons.save || 1605));
    var _currencyIcon = Number(_menuParams['Currency Icon'] || 464);
    var _actionIcons = parsePairs(paramText('Action Icons', 'load=2562; save=2561'));
    var _lockedIcon = paramNumber('Locked Icon', 2528);
    var _saveTitle = paramText('Save Title', 'Salvar / Carregar');
    var _loadTitle = paramText('Load Title', 'Carregar Jogo');
    var _agentsEventId = paramNumber('Agents Common Event', 16);
    var _archiveEventId = paramNumber('DigiArchive Common Event', 15);
    var _columnCount = Math.max(1, Math.min(6, paramNumber('Columns', 5)));
    var _loadFxOn = paramText('Load Animation', 'true') === 'true';
    var _loadFxTag = paramText('Load Animation Tag', 'D-TERMINAL · RESTAURANDO DADOS');
    var _loadFxSteps = paramText('Load Animation Steps', 'Lendo arquivo; Restaurando equipe; Sincronizando mapa')
        .split(';').map(function (step) {
            return step.trim();
        }).filter(Boolean);
    var _loadFxDone = paramText('Load Animation Done', 'Dados restaurados');
    var _loadFxDuration = Math.max(72, paramNumber('Load Animation Duration', 84) || 84);
    var _loadFxDigimojis = Math.max(0, paramNumber('Load Animation Digimojis', 50)) / 100;
    var _loadArrivalOn = paramText('Load Arrival', 'true') === 'true';
    var _loadArrivalTag = paramText('Load Arrival Tag', 'ARQUIVO %1 RESTAURADO');

    var HEADER_H = 84;      // mesmo cabecalho do menu principal
    var FOOTER_H = 30;
    var EDGE = 25;          // bordas dos paineis, alinhadas ao cabecalho
    var GAP = 8;
    var TOP_H = 198;        // lista de arquivos (4 linhas) e resumo
    var LIST_W = 300;
    var ROW_H = 46;
    var ACTION_ROW_H = 40;
    var ACTION_W = 220;
    var CONFIRM_TEXT_H = 58;
    var LOAD_DELAY = 10;    // frames parado num save antigo antes de ler
    var IDLE_DELAY = 40;    // cursor parado: le as outras linhas visiveis
    var IDLE_STEP = 15;     // ...uma a cada tantos frames
    var INTRO_FRAMES = 32;
    var OUTRO_FRAMES = 18;
    var SUMMARY_VERSION = 1;
    var BAD = '#ff9a9a';
    var POPUP_BG = 'rgba(8, 16, 34, 0.97)';

    //=========================================================================
    // Layout — retangulos visiveis dos paineis. Janelas com skinWindow
    // desenham o painel 3 px para dentro; as Window_DTPanel, 9 px.
    //=========================================================================

    function makeLayout() {
        var w = Graphics.boxWidth;
        var h = Graphics.boxHeight;
        var footerY = h - FOOTER_H - 8;
        var bodyY = 12 + HEADER_H - 9 + GAP;
        var bodyBottom = footerY - 6;
        var innerW = w - EDGE * 2;
        var teamY = bodyY + TOP_H + GAP;
        return {
            list: { x: EDGE, y: bodyY, w: LIST_W, h: TOP_H },
            summary: { x: EDGE + LIST_W + GAP, y: bodyY, w: innerW - LIST_W - GAP, h: TOP_H },
            team: { x: EDGE, y: teamY, w: innerW, h: bodyBottom - teamY },
            footer: { x: EDGE, y: footerY, w: innerW, h: FOOTER_H }
        };
    }

    function skinRect(p) {
        return { x: p.x - 3, y: p.y - 3, w: p.w + 6, h: p.h + 6 };
    }

    function panelRect(p) {
        return { x: p.x - 9, y: p.y - 9, w: p.w + 18, h: p.h + 18 };
    }

    //=========================================================================
    // Helpers de desenho
    //=========================================================================

    function ease(t) {
        t = Math.max(0, Math.min(1, t));
        return 1 - Math.pow(1 - t, 3);
    }

    function pad2(n) {
        return (n < 10 ? '0' : '') + n;
    }

    function stripCodes(text) {
        return String(text || '').replace(/\\[A-Za-z]+\[[^\]]*\]/g, '').replace(/\\[{}<>|.!^]/g, '').trim();
    }

    // "02/10/2026 14:33" ou, curto, "02/10 14:33".
    function dateText(timestamp, short) {
        if (!timestamp) return '--';
        var d = new Date(timestamp);
        var day = pad2(d.getDate()) + '/' + pad2(d.getMonth() + 1);
        var time = pad2(d.getHours()) + ':' + pad2(d.getMinutes());
        return short ? day + '  ' + time : day + '/' + d.getFullYear() + '  ' + time;
    }

    // Reduz a fonte ate o texto caber (sem passar de min).
    function fitFont(bitmap, text, maxWidth, size, min) {
        bitmap.fontSize = size;
        while (size > min && bitmap.measureTextWidth(text) > maxWidth) {
            size--;
            bitmap.fontSize = size;
        }
    }

    // Reduz a fonte e, se ainda nao couber, corta com reticencias.
    function fitText(bitmap, text, maxWidth, size, min) {
        text = String(text || '');
        fitFont(bitmap, text, maxWidth, size, min);
        if (bitmap.measureTextWidth(text) <= maxWidth) return text;
        while (text.length > 1 && bitmap.measureTextWidth(text + '...') > maxWidth) text = text.slice(0, -1);
        return text.replace(/[\s\-·]+$/, '') + '...';
    }

    // "X" desenhado (a fonte do jogo pode nao ter o caractere).
    function drawCross(bitmap, cx, cy, color, r) {
        r = r || 6;
        var ctx = bitmap._context;
        ctx.save();
        ctx.strokeStyle = color;
        ctx.lineWidth = 2.5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(cx - r, cy - r);
        ctx.lineTo(cx + r, cy + r);
        ctx.moveTo(cx + r, cy - r);
        ctx.lineTo(cx - r, cy + r);
        ctx.stroke();
        ctx.restore();
        bitmap._setDirty();
    }

    function drawDot(bitmap, cx, cy, r, color) {
        var ctx = bitmap._context;
        ctx.save();
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        bitmap._setDirty();
    }

    function chipStyle(fill, stroke, color) {
        return { fill: fill, stroke: stroke, color: color };
    }

    var STYLE_LEVEL = chipStyle(UI.ACCENT, null, UI.DARK_TEXT);
    var STYLE_ACCENT = chipStyle('rgba(79, 216, 255, 0.14)', UI.ACCENT, UI.ACCENT);
    var STYLE_GOLD = chipStyle('rgba(255, 196, 64, 0.16)', UI.GOLD, UI.GOLD_TEXT);
    var STYLE_MUTED = chipStyle('rgba(255, 255, 255, 0.06)', 'rgba(255, 255, 255, 0.22)', UI.MUTED);
    var STYLE_BAD = chipStyle('rgba(255, 122, 122, 0.16)', UI.POWER, BAD);

    function drawStyledPill(bitmap, text, x, y, h, style, size, alignRight) {
        return UI.drawPill(bitmap, text, x, y, h, style.fill, style.stroke, style.color, size, alignRight);
    }

    // Selo compacto centrado em cx (cabe embaixo dos retratos pequenos).
    function drawBadge(bitmap, text, cx, y, h, style, size) {
        bitmap.fontSize = size;
        var w = Math.ceil(bitmap.measureTextWidth(text)) + 12;
        var x = Math.round(cx - w / 2);
        UI.fillRoundRect(bitmap, x, y, w, h, h / 2, style.fill, style.stroke, 1);
        bitmap.textColor = style.color;
        bitmap.drawText(text, x, y, w, h, 'center');
        return w;
    }

    // Rotulo a esquerda e valor a direita (com icone opcional).
    function drawChip(bitmap, x, y, w, h, label, value, color, icon) {
        UI.fillRoundRect(bitmap, x, y, w, h, 8, 'rgba(255, 255, 255, 0.05)', 'rgba(255, 255, 255, 0.08)', 1);
        bitmap.fontSize = 13;
        bitmap.textColor = UI.MUTED;
        bitmap.drawText(label, x + 10, y, Math.floor(w * 0.5), h);
        var right = x + w - 10;
        var maxW = Math.floor(w * 0.55) - (icon ? 24 : 0);
        bitmap.fontSize = 16;
        bitmap.textColor = color || '#ffffff';
        var tw = Math.min(bitmap.measureTextWidth(value), maxW);
        bitmap.drawText(value, right - tw, y, tw, h, 'right');
        if (icon) UI.drawIconScaled(bitmap, icon, right - tw - 24, y + Math.floor((h - 20) / 2), 20);
    }

    // Cantoneiras como sprite filho de uma janela (acompanham a janela).
    function attachCorners(win) {
        var sprite = new Sprite(new Bitmap(Math.max(1, win.width), Math.max(1, win.height)));
        UI.drawCorners(sprite.bitmap, 4, 4, win.width - 8, win.height - 8, 12, UI.ACCENT);
        win.addChild(sprite);
    }

    // Brilho pulsando em volta do item selecionado (no lugar do cursor).
    function attachGlow(win) {
        win._dtGlow = new Sprite();
        win._dtGlow.opacity = 0;
        win.addChild(win._dtGlow);
    }

    function updateGlow(win, ix, iy) {
        var glow = win._dtGlow;
        if (!glow) return;
        var index = win.index();
        if (!win.active || !win.visible || index < 0 || index >= win.maxItems() || !win.isOpen()) {
            glow.opacity = 0;
            return;
        }
        var rect = win.itemRect(index);
        if (rect.y < 0 || rect.y + rect.height > win.contentsHeight()) {
            glow.opacity = 0;
            return;
        }
        if (!glow.bitmap || glow.bitmap.width !== rect.width || glow.bitmap.height !== rect.height) {
            var bitmap = new Bitmap(rect.width, rect.height);
            UI.fillRoundRect(bitmap, ix, iy, rect.width - ix * 2, rect.height - iy * 2, 10, null, UI.ACCENT, 2.5);
            glow.bitmap = bitmap;
        }
        glow.x = win.padding + rect.x;
        glow.y = win.padding + rect.y;
        glow.opacity = 110 + (Math.sin(Graphics.frameCount / 9) + 1) / 2 * 145;
    }

    // Redesenha o item que perdeu e o que ganhou a selecao.
    function redrawSelection(win, last, index) {
        if (last === index || !win.contents) return;
        if (last >= 0 && last < win.maxItems()) win.redrawItem(last);
        if (index >= 0 && index < win.maxItems()) win.redrawItem(index);
    }

    // Selo de rolagem (mesmo do DT_ActorMenus): setinha + quantos itens
    // faltam ver, centrado na borda do painel.
    function attachScrollHints(win) {
        win._dtScrollUp = createScrollHint(-1);
        win._dtScrollDown = createScrollHint(1);
        win.addChild(win._dtScrollUp);
        win.addChild(win._dtScrollDown);
    }

    function createScrollHint(dir) {
        var sprite = new Sprite();
        sprite._dtDir = dir;
        sprite._dtCount = -1;
        sprite.visible = false;
        return sprite;
    }

    function drawChevron(bitmap, cx, cy, dir, color) {
        var ctx = bitmap._context;
        ctx.save();
        ctx.strokeStyle = color;
        ctx.lineWidth = 2;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(cx - 4, cy - 2 * dir);
        ctx.lineTo(cx, cy + 2 * dir);
        ctx.lineTo(cx + 4, cy - 2 * dir);
        ctx.stroke();
        ctx.restore();
        bitmap._setDirty();
    }

    function drawScrollHint(sprite, count) {
        var text = '+' + count + (sprite._dtDir > 0 ? ' abaixo' : ' acima');
        var h = 20;
        var measure = new Bitmap(1, 1);
        measure.fontSize = 12;
        var w = 34 + Math.ceil(measure.measureTextWidth(text));
        var bitmap = new Bitmap(w, h);
        UI.fillRoundRect(bitmap, 1, 1, w - 2, h - 2, (h - 2) / 2, 'rgba(8, 16, 34, 0.96)', UI.ACCENT, 1.5);
        drawChevron(bitmap, 13, h / 2, sprite._dtDir, UI.ACCENT);
        bitmap.fontSize = 12;
        bitmap.textColor = '#ffffff';
        bitmap.drawText(text, 23, 0, w - 29, h);
        sprite.bitmap = bitmap;
        sprite._dtCount = count;
    }

    function placeScrollHint(win, sprite, count) {
        sprite.visible = count > 0;
        if (!sprite.visible) return;
        if (sprite._dtCount !== count) drawScrollHint(sprite, count);
        var h = sprite.bitmap.height;
        var bob = Math.round(Math.sin(Graphics.frameCount / 10) + 1) * sprite._dtDir;
        sprite.x = Math.floor((win.width - sprite.bitmap.width) / 2);
        sprite.y = sprite._dtDir > 0 ? win.height - Math.round(h / 2) - 7 + bob : 7 - Math.round(h / 2) + bob;
    }

    function updateScrollHints(win) {
        if (!win._dtScrollDown) return;
        var show = win.visible && win.isOpen() && win.maxItems() > 0;
        var top = win.topRow();
        var above = show ? top : 0;
        var below = show ? Math.max(0, win.maxItems() - (top + win.maxPageRows())) : 0;
        placeScrollHint(win, win._dtScrollUp, above);
        placeScrollHint(win, win._dtScrollDown, below);
        win.upArrowVisible = false;
        win.downArrowVisible = false;
    }

    //=========================================================================
    // Equipe disponivel — mesma regra dos menus Agentes (CE 16) e
    // DigiArchive (CE 15): os "Mudar Membros do Grupo" antes do
    // OpenActorSelect, com as condicoes, aplicados ao grupo do momento.
    //=========================================================================

    function commonEventList(id) {
        var event = $dataCommonEvents ? $dataCommonEvents[id] : null;
        return event && event.list ? event.list : [];
    }

    function isOpenSelect(cmd) {
        return cmd.code === 356 && /^OpenActorSelect\b/i.test(String(cmd.parameters[0]));
    }

    // Pula o corpo de um "Se" / "Senao" (comandos com indentacao maior).
    function skipBranch(list, i) {
        var indent = list[i].indent;
        while (i + 1 < list.length && list[i + 1].indent > indent) i++;
        return i;
    }

    // Condicoes de switch e de variavel; as outras contam como verdadeiras.
    function conditionMet(p, src) {
        if (p[0] === 0) return src.switchOn(p[1]) === (p[2] === 0);
        if (p[0] === 1) {
            var a = src.variable(p[1]);
            var b = p[2] === 0 ? p[3] : src.variable(p[3]);
            switch (p[4]) {
                case 0: return a === b;
                case 1: return a >= b;
                case 2: return a <= b;
                case 3: return a > b;
                case 4: return a < b;
                case 5: return a !== b;
            }
        }
        return true;
    }

    function simulateParty(list, start, src) {
        var members = start.slice();
        var branch = {};
        for (var i = 0; i < list.length; i++) {
            var cmd = list[i];
            var p = cmd.parameters;
            if (isOpenSelect(cmd)) break;
            if (cmd.code === 111) {
                var ok = conditionMet(p, src);
                branch[cmd.indent] = ok;
                if (!ok) i = skipBranch(list, i);
            } else if (cmd.code === 411) {
                if (branch[cmd.indent] !== false) i = skipBranch(list, i);
            } else if (cmd.code === 129 && $dataActors[p[0]]) {
                var at = members.indexOf(p[0]);
                if (p[1] === 0 && at < 0) members.push(p[0]);
                if (p[1] !== 0 && at >= 0) members.splice(at, 1);
            }
        }
        return members;
    }

    // Switches "ligada" em volta de cada "adicionar" (as "desligada" sao
    // ausencias temporarias e nao contam): dizem se o ator ja entrou na
    // historia. Mesma regra do DT_AgentSelectLayout.
    function addRules(list) {
        var rules = {};
        var stack = [];
        for (var i = 0; i < list.length; i++) {
            var cmd = list[i];
            var p = cmd.parameters;
            if (isOpenSelect(cmd)) break;
            stack.length = cmd.indent;
            if (cmd.code === 111) {
                stack[cmd.indent] = p[0] === 0 && p[2] === 0 ? p[1] : 0;
            } else if (cmd.code === 411) {
                stack[cmd.indent] = 0;
            } else if (cmd.code === 129 && p[1] === 0) {
                (rules[p[0]] = rules[p[0]] || []).push(stack.filter(Boolean));
            }
        }
        return rules;
    }

    var _rules = null;

    function rosterRules() {
        if (!_rules) {
            var agents = commonEventList(_agentsEventId);
            var archive = commonEventList(_archiveEventId);
            _rules = {
                agentList: agents,
                archiveList: archive,
                agentAdds: addRules(agents),
                archiveAdds: addRules(archive)
            };
        }
        return _rules;
    }

    function rulesMet(rules, id, src, fallback) {
        var ways = rules[id];
        if (!ways) return fallback;
        return ways.some(function (needs) {
            return needs.every(function (switchId) {
                return src.switchOn(switchId);
            });
        });
    }

    // Colunas = agentes dos pares do SRPG_BondSystem, na ordem dos pares;
    // cada uma com ate 2 linhas evolutivas (digimonIds do par).
    var _columns = null;

    function rosterColumns() {
        if (_columns) return _columns;
        var pairs = [];
        try {
            pairs = JSON.parse(PluginManager.parameters('SRPG_BondSystem')['Bond Pairs'] || '[]').map(function (raw) {
                var data = JSON.parse(raw);
                return {
                    tamerId: Number(data.tamerId) || 0,
                    digimonIds: JSON.parse(data.digimonIds || '[]').map(Number)
                };
            });
        } catch (e) {
            console.error('DT_SaveMenu: erro ao ler os pares do SRPG_BondSystem', e);
            pairs = [];
        }
        var columns = [];
        pairs.forEach(function (pair) {
            if (!pair.tamerId) return;
            var column = columns.filter(function (c) {
                return c.tamerId === pair.tamerId;
            })[0];
            if (!column) {
                column = { tamerId: pair.tamerId, lines: [] };
                columns.push(column);
            }
            if (column.lines.length < 2 && pair.digimonIds.length > 0) column.lines.push(pair.digimonIds);
        });
        columns = columns.slice(0, _columnCount);
        while (columns.length < _columnCount) columns.push({ tamerId: 0, lines: [] });
        columns.forEach(function (column) {
            while (column.lines.length < 2) column.lines.push([]);
        });
        _columns = columns;
        return columns;
    }

    function isAgentActor(id) {
        var data = $dataActors[id];
        return !!(data && data.meta && data.meta.agente);
    }

    function lockedSlot() {
        return { id: 0, status: 'locked' };
    }

    // Dados do ator no momento do save (nome, nivel e rosto podem mudar).
    function slotOf(id, status, src) {
        var data = $dataActors[id] || {};
        var actor = src.actor(id);
        function pick(field, fallback) {
            return actor && actor[field] !== undefined && actor[field] !== null ? actor[field] : fallback;
        }
        return {
            id: id,
            status: status,
            name: String(pick('_name', data.name || '')),
            level: Number(pick('_level', data.initialLevel || 1)),
            faceName: String(pick('_faceName', data.faceName || '')),
            faceIndex: Number(pick('_faceIndex', data.faceIndex || 0)),
            characterName: String(pick('_characterName', data.characterName || '')),
            characterIndex: Number(pick('_characterIndex', data.characterIndex || 0))
        };
    }

    // src: { switchOn(id), variable(id), partyIds, actor(id) }
    function buildRoster(src) {
        var rules = rosterRules();
        var columns = rosterColumns();
        var tamerIds = columns.map(function (c) {
            return c.tamerId;
        }).filter(Boolean);
        function agentLike(id) {
            return isAgentActor(id) || tamerIds.indexOf(id) >= 0;
        }
        var agents = simulateParty(rules.agentList, src.partyIds, src).filter(agentLike);
        var digimons = simulateParty(rules.archiveList, src.partyIds, src).filter(function (id) {
            return !agentLike(id);
        });
        var starters = $dataSystem.partyMembers || [];
        var placed = {};
        var roster = { columns: [], guests: [], agents: agents.length, digimons: digimons.length };
        columns.forEach(function (column) {
            var id = column.tamerId;
            var tamer = lockedSlot();
            if (id) {
                placed[id] = true;
                if (agents.indexOf(id) >= 0) {
                    tamer = slotOf(id, 'ok', src);
                } else if (rulesMet(rules.agentAdds, id, src, starters.indexOf(id) >= 0)) {
                    tamer = slotOf(id, 'away', src);
                }
            }
            var lines = column.lines.map(function (line) {
                var i;
                line.forEach(function (lineId) {
                    placed[lineId] = true;
                });
                // Forma mais avancada que esta no DigiArchive.
                for (i = line.length - 1; i >= 0; i--) {
                    if (digimons.indexOf(line[i]) >= 0) return slotOf(line[i], 'ok', src);
                }
                // Senao, a forma mais avancada que ja entrou na historia.
                for (i = line.length - 1; i >= 0; i--) {
                    if (rulesMet(rules.archiveAdds, line[i], src, false)) return slotOf(line[i], 'away', src);
                }
                return lockedSlot();
            });
            roster.columns.push({ tamer: tamer, lines: lines });
        });
        agents.concat(digimons).forEach(function (id) {
            if (!placed[id]) roster.guests.push(slotOf(id, 'ok', src));
        });
        return roster;
    }

    function liveSource() {
        return {
            switchOn: function (id) {
                return $gameSwitches.value(id);
            },
            variable: function (id) {
                return $gameVariables.value(id);
            },
            partyIds: $gameParty._actors.slice(),
            actor: function (id) {
                return $gameActors._data[id] || null;
            }
        };
    }

    function contentsSource(contents) {
        var switches = contents.switches && contents.switches._data ? contents.switches._data : [];
        var variables = contents.variables && contents.variables._data ? contents.variables._data : [];
        var actors = contents.actors && contents.actors._data ? contents.actors._data : [];
        return {
            switchOn: function (id) {
                return !!switches[id];
            },
            variable: function (id) {
                return variables[id] || 0;
            },
            partyIds: contents.party && contents.party._actors ? contents.party._actors.slice() : [],
            actor: function (id) {
                return actors[id] || null;
            }
        };
    }

    // Mesma regra do YEP_SaveCore (Map Display Name): nome de exibicao,
    // senao o nome do mapa no editor.
    function locationName(mapId, displayName) {
        if (displayName) return String(displayName);
        var info = $dataMapInfos ? $dataMapInfos[mapId] : null;
        return info ? String(info.name) : '';
    }

    function liveSummary() {
        return {
            v: SUMMARY_VERSION,
            location: locationName($gameMap.mapId(), $gameMap.displayName()),
            gold: $gameParty.gold(),
            saveCount: $gameSystem.saveCount(),
            roster: buildRoster(liveSource())
        };
    }

    function contentsSummary(contents) {
        var map = contents.map || {};
        return {
            v: SUMMARY_VERSION,
            location: locationName(map._mapId, map.locationDisplayName),
            gold: contents.party ? contents.party._gold || 0 : 0,
            saveCount: contents.system ? contents.system._saveCount || 0 : 0,
            roster: buildRoster(contentsSource(contents))
        };
    }

    // O resumo vai junto das informacoes do arquivo (global.rpgsave): a
    // tela abre na hora, sem ler o save inteiro.
    var _DataManager_makeSavefileInfo = DataManager.makeSavefileInfo;
    DataManager.makeSavefileInfo = function () {
        var info = _DataManager_makeSavefileInfo.call(this);
        try {
            info.dtSave = liveSummary();
        } catch (e) {
            console.error('DT_SaveMenu: erro ao montar o resumo do save', e);
        }
        return info;
    };

    //=========================================================================
    // Arquivos — estado de cada espaco e leitura dos saves antigos
    //=========================================================================

    // Resumos lidos de saves antigos, por arquivo (valem enquanto o
    // timestamp do arquivo for o mesmo).
    var _fileCache = {};

    function isThisGame(info) {
        if (StorageManager.isLocalMode()) return true;
        return info.globalId === DataManager._globalId && info.title === $dataSystem.gameTitle;
    }

    // state: empty | invalid | ok. summary null = falta ler o arquivo.
    function fileEntry(infos, id) {
        var info = infos ? infos[id] : null;
        if (!info) return { id: id, state: 'empty', info: null, summary: null };
        if (!isThisGame(info)) return { id: id, state: 'invalid', info: info, summary: null };
        var entry = { id: id, state: 'ok', info: info, summary: null, failed: false };
        var cached = _fileCache[id];
        if (info.dtSave && info.dtSave.v === SUMMARY_VERSION) {
            entry.summary = info.dtSave;
        } else if (cached && cached.timestamp === info.timestamp) {
            entry.summary = cached.summary;
            entry.failed = !cached.summary;
        }
        return entry;
    }

    function readSummary(entry) {
        var summary = null;
        try {
            var json = StorageManager.load(entry.id);
            if (json) summary = contentsSummary(JsonEx.parse(json));
        } catch (e) {
            console.error('DT_SaveMenu: erro ao ler o arquivo ' + entry.id, e);
            summary = null;
        }
        _fileCache[entry.id] = { timestamp: entry.info.timestamp, summary: summary };
        return summary;
    }

    function portraitActor(slot) {
        return {
            faceName: function () {
                return slot.faceName;
            },
            faceIndex: function () {
                return slot.faceIndex;
            },
            characterName: function () {
                return slot.characterName || '';
            },
            characterIndex: function () {
                return slot.characterIndex || 0;
            }
        };
    }

    //=========================================================================
    // Window_DTSaveList — arquivos em "chips" (local, tempo e data)
    //=========================================================================

    function Window_DTSaveList() {
        this.initialize.apply(this, arguments);
    }

    Window_DTSaveList.prototype = Object.create(Window_SavefileList.prototype);
    Window_DTSaveList.prototype.constructor = Window_DTSaveList;

    Window_DTSaveList.prototype.initialize = function (x, y, width, height) {
        this._dtInfos = [];
        this._dtLatest = 0;
        this._dtSaved = 0;
        Window_SavefileList.prototype.initialize.call(this, x, y, width, height);
        this.loadInfos();
        UI.skinWindow(this);
        attachCorners(this);
        attachGlow(this);
        attachScrollHints(this);
    };

    Window_DTSaveList.prototype.standardPadding = function () {
        return 10;
    };

    Window_DTSaveList.prototype.itemHeight = function () {
        return ROW_H;
    };

    Window_DTSaveList.prototype.updateCursor = function () {
        this.setCursorRect(0, 0, 0, 0);
    };

    // Le o global.rpgsave uma vez por refresh (o drawItem do YEP lia o
    // arquivo de novo para cada linha).
    Window_DTSaveList.prototype.loadInfos = function () {
        var infos = DataManager.loadGlobalInfo() || [];
        var latest = 0;
        var stamp = 0;
        var saved = 0;
        for (var id = 1; id <= DataManager.maxSavefiles(); id++) {
            var info = infos[id];
            if (!info) continue;
            saved++;
            if (isThisGame(info) && info.timestamp > stamp) {
                stamp = info.timestamp;
                latest = id;
            }
        }
        this._dtInfos = infos;
        this._dtLatest = latest;
        this._dtSaved = saved;
    };

    Window_DTSaveList.prototype.dtInfos = function () {
        return this._dtInfos;
    };

    Window_DTSaveList.prototype.latestId = function () {
        return this._dtLatest;
    };

    Window_DTSaveList.prototype.savedCount = function () {
        return this._dtSaved;
    };

    Window_DTSaveList.prototype.refresh = function () {
        this.loadInfos();
        Window_SavefileList.prototype.refresh.call(this);
    };

    Window_DTSaveList.prototype.redrawFile = function (id) {
        if (id >= 1 && id <= this.maxItems()) this.redrawItem(id - 1);
    };

    // Carregar: espaco vazio nao abre as opcoes.
    Window_DTSaveList.prototype.isCurrentItemEnabled = function () {
        return this._mode === 'save' || !!this._dtInfos[this.index() + 1];
    };

    // Uma coluna so: Esquerda/Direita pulam uma pagina.
    Window_DTSaveList.prototype.processCursorMove = function () {
        if (this.isCursorMovable()) {
            var last = this.index();
            if (Input.isRepeated('right')) this.cursorPagedown();
            if (Input.isRepeated('left')) this.cursorPageup();
            if (this.index() !== last) SoundManager.playCursor();
        }
        Window_SavefileList.prototype.processCursorMove.call(this);
    };

    Window_DTSaveList.prototype.select = function (index) {
        var last = this.index();
        Window_SavefileList.prototype.select.call(this, index);
        redrawSelection(this, last, index);
        this._dtIdle = 0;
    };

    Window_DTSaveList.prototype.update = function () {
        Window_SavefileList.prototype.update.call(this);
        updateGlow(this, 2, 3);
        updateScrollHints(this);
        this.updateIdleRead();
    };

    // Saves antigos nao tem o local nas informacoes do arquivo: com o cursor
    // parado, le as linhas visiveis uma por vez (o resumo do arquivo
    // selecionado e lido pelo painel de resumo).
    Window_DTSaveList.prototype.updateIdleRead = function () {
        if (this._dtTopRow !== this.topRow()) {
            this._dtTopRow = this.topRow();
            this._dtIdle = 0;
        }
        this._dtIdle = (this._dtIdle || 0) + 1;
        if (!this.active || this._dtIdle < IDLE_DELAY || this._dtIdle % IDLE_STEP !== 0) return;
        var top = this.topRow();
        var last = Math.min(this.maxItems(), top + this.maxPageRows());
        for (var index = top; index < last; index++) {
            var entry = fileEntry(this._dtInfos, index + 1);
            if (index !== this.index() && entry.state === 'ok' && !entry.summary && !entry.failed) {
                readSummary(entry);
                this.redrawItem(index);
                return;
            }
        }
    };

    Window_DTSaveList.prototype.drawItem = function (index) {
        var id = index + 1;
        var entry = fileEntry(this._dtInfos, id);
        var rect = this.itemRect(index);
        var c = this.contents;
        var selected = index === this.index();
        var x = rect.x + 2;
        var y = rect.y + 3;
        var w = rect.width - 4;
        var h = rect.height - 6;
        UI.fillRoundRect(c, x, y, w, h, 10,
            selected ? 'rgba(79, 216, 255, 0.20)' : 'rgba(255, 255, 255, 0.05)',
            selected ? UI.ACCENT_SOFT : 'rgba(255, 255, 255, 0.08)', 1.5);
        var saved = entry.state !== 'empty';
        c.paintOpacity = saved ? 255 : 110;
        UI.drawIconScaled(c, saved ? Yanfly.Param.SaveIconSaved : Yanfly.Param.SaveIconEmpty, x + 8, y + Math.floor((h - 28) / 2), 28);
        c.paintOpacity = 255;

        var tx = x + 44;
        var right = x + w - 10;
        var rightW = 0;
        if (entry.info) {
            var play = String(entry.info.playtime || '');
            var date = dateText(entry.info.timestamp, true);
            c.fontSize = 14;
            c.textColor = '#ffffff';
            rightW = c.measureTextWidth(play);
            c.drawText(play, right - rightW, y + 3, rightW, 18, 'right');
            c.fontSize = 12;
            c.textColor = UI.MUTED;
            rightW = Math.max(rightW, c.measureTextWidth(date));
            c.drawText(date, right - rightW, y + 21, rightW, 16, 'right');
        }

        c.fontSize = 12;
        c.textColor = UI.ACCENT;
        var tag = 'ARQUIVO ' + pad2(id);
        c.drawText(tag, tx, y + 3, 120, 16);
        if (id === this._dtLatest) drawDot(c, tx + c.measureTextWidth(tag) + 8, y + 11, 3, UI.GOLD);

        var text = 'Arquivo salvo';
        var color = '#d8e4f0';
        if (entry.state === 'empty') {
            text = 'Vazio';
            color = UI.MUTED;
        } else if (entry.state === 'invalid') {
            text = 'Outro jogo';
            color = BAD;
        } else if (entry.summary && entry.summary.location) {
            text = entry.summary.location;
            color = '#ffffff';
        }
        var maxW = right - tx - (rightW ? rightW + 10 : 0);
        c.textColor = color;
        c.drawText(fitText(c, text, maxW, 16, 12), tx, y + 18, maxW, 22);
        this.resetFontSettings();
    };

    //=========================================================================
    // Window_DTSaveAction — popup Carregar / Salvar / Deletar ao lado do
    // arquivo (comandos e regras do Window_SaveAction do YEP)
    //=========================================================================

    function Window_DTSaveAction() {
        this.initialize.apply(this, arguments);
    }

    Window_DTSaveAction.prototype = Object.create(Window_SaveAction.prototype);
    Window_DTSaveAction.prototype.constructor = Window_DTSaveAction;

    Window_DTSaveAction.prototype.initialize = function (mode) {
        Window_SaveAction.prototype.initialize.call(this, 0, 0, mode);
        this.openness = 0;
        UI.skinWindow(this, POPUP_BG, UI.ACCENT);
        attachGlow(this);
    };

    Window_DTSaveAction.prototype.standardPadding = function () {
        return 10;
    };

    Window_DTSaveAction.prototype.windowWidth = function () {
        return ACTION_W;
    };

    Window_DTSaveAction.prototype.windowHeight = function () {
        return this.fittingHeight(Math.max(1, this.maxItems()));
    };

    Window_DTSaveAction.prototype.lineHeight = function () {
        return ACTION_ROW_H;
    };

    Window_DTSaveAction.prototype.maxCols = function () {
        return 1;
    };

    Window_DTSaveAction.prototype.numVisibleRows = function () {
        return Math.max(1, this.maxItems());
    };

    // Na tela de titulo (so carregar) o "Salvar" sempre desabilitado e ruido.
    Window_DTSaveAction.prototype.makeCommandList = function () {
        Window_SaveAction.prototype.makeCommandList.call(this);
        if (this._mode !== 'save') {
            this._list = this._list.filter(function (command) {
                return command.symbol !== 'save';
            });
        }
    };

    Window_DTSaveAction.prototype.updateCursor = function () {
        this.setCursorRect(0, 0, 0, 0);
    };

    Window_DTSaveAction.prototype.select = function (index) {
        var last = this.index();
        Window_SaveAction.prototype.select.call(this, index);
        redrawSelection(this, last, index);
    };

    Window_DTSaveAction.prototype.update = function () {
        Window_SaveAction.prototype.update.call(this);
        updateGlow(this, 2, 3);
    };

    Window_DTSaveAction.prototype.drawItem = function (index) {
        var rect = this.itemRect(index);
        var c = this.contents;
        var selected = index === this.index();
        var enabled = this.isCommandEnabled(index);
        var symbol = this.commandSymbol(index);
        var x = rect.x + 2;
        var y = rect.y + 3;
        var w = rect.width - 4;
        var h = rect.height - 6;
        var cy = y + h / 2;
        UI.fillRoundRect(c, x, y, w, h, 10,
            selected ? 'rgba(79, 216, 255, 0.20)' : 'rgba(255, 255, 255, 0.05)',
            selected ? UI.ACCENT_SOFT : 'rgba(255, 255, 255, 0.08)', 1.5);
        c.paintOpacity = enabled ? 255 : 110;
        if (symbol === 'delete') {
            drawCross(c, x + 21, cy, enabled ? UI.POWER : UI.MUTED);
        } else {
            UI.drawIconScaled(c, Number(_actionIcons[symbol] || 0), x + 8, cy - 13, 26);
        }
        c.paintOpacity = 255;
        c.fontSize = 18;
        c.textColor = enabled ? (selected ? '#ffffff' : '#d8e4f0') : UI.MUTED;
        c.drawText(stripCodes(this.commandName(index)), x + 42, y, w - 52, h);
        if (!enabled) {
            c.fontSize = 12;
            c.drawText(symbol === 'save' ? 'bloqueado' : 'vazio', x + 42, y, w - 54, h, 'right');
        }
        this.resetFontSettings();
    };

    //=========================================================================
    // Window_DTSaveConfirm — "Sim / Nao" do YEP no centro da tela
    //=========================================================================

    function Window_DTSaveConfirm() {
        this.initialize.apply(this, arguments);
    }

    Window_DTSaveConfirm.prototype = Object.create(Window_SaveConfirm.prototype);
    Window_DTSaveConfirm.prototype.constructor = Window_DTSaveConfirm;

    Window_DTSaveConfirm.prototype.initialize = function () {
        this._dtWidth = 340;
        this._dtTag = '';
        this._dtDanger = false;
        Window_SaveConfirm.prototype.initialize.call(this);
        // O Window_Command nasce ativo; o YEP so a deixa fechada.
        this.deactivate();
        UI.skinWindow(this, POPUP_BG, UI.ACCENT);
        attachGlow(this);
    };

    Window_DTSaveConfirm.prototype.standardPadding = function () {
        return 12;
    };

    Window_DTSaveConfirm.prototype.windowWidth = function () {
        return this._dtWidth || 340;
    };

    Window_DTSaveConfirm.prototype.windowHeight = function () {
        return CONFIRM_TEXT_H + ACTION_ROW_H + this.standardPadding() * 2;
    };

    Window_DTSaveConfirm.prototype.lineHeight = function () {
        return ACTION_ROW_H;
    };

    Window_DTSaveConfirm.prototype.maxCols = function () {
        return 2;
    };

    Window_DTSaveConfirm.prototype.numVisibleRows = function () {
        return 1;
    };

    Window_DTSaveConfirm.prototype.itemRect = function (index) {
        var rect = Window_Selectable.prototype.itemRect.call(this, index);
        rect.y += CONFIRM_TEXT_H;
        return rect;
    };

    Window_DTSaveConfirm.prototype.updateCursor = function () {
        this.setCursorRect(0, 0, 0, 0);
    };

    // Arquivo e acao em cima da pergunta ("ARQUIVO 03 · DELETAR").
    Window_DTSaveConfirm.prototype.setContext = function (fileId, symbol, name) {
        this._dtTag = 'ARQUIVO ' + pad2(fileId) + (name ? '  ·  ' + stripCodes(name).toUpperCase() : '');
        this._dtDanger = symbol === 'delete';
    };

    Window_DTSaveConfirm.prototype.setData = function (text) {
        this._text = stripCodes(text);
        var measure = new Bitmap(1, 1);
        measure.fontSize = 18;
        var tw = Math.ceil(measure.measureTextWidth(this._text));
        this._dtWidth = Math.min(Graphics.boxWidth - 80, Math.max(340, tw + 64));
        this.width = this.windowWidth();
        this.height = this.windowHeight();
        this.refresh();
        this.x = Math.floor((Graphics.boxWidth - this.width) / 2);
        this.y = Math.floor((Graphics.boxHeight - this.height) / 2);
    };

    Window_DTSaveConfirm.prototype.refresh = function () {
        Window_Command.prototype.refresh.call(this);
        var c = this.contents;
        if (!c) return;
        c.fontSize = 12;
        c.textColor = this._dtDanger ? BAD : UI.ACCENT;
        c.drawText(this._dtTag || '', 0, 4, c.width, 16, 'center');
        c.fontSize = 18;
        c.textColor = '#ffffff';
        c.drawText(this._text || '', 8, 22, c.width - 16, 28, 'center');
        this.resetFontSettings();
    };

    Window_DTSaveConfirm.prototype.select = function (index) {
        var last = this.index();
        Window_SaveConfirm.prototype.select.call(this, index);
        redrawSelection(this, last, index);
    };

    Window_DTSaveConfirm.prototype.update = function () {
        Window_SaveConfirm.prototype.update.call(this);
        updateGlow(this, 2, 3);
    };

    Window_DTSaveConfirm.prototype.drawItem = function (index) {
        var rect = this.itemRect(index);
        var c = this.contents;
        var selected = index === this.index();
        var x = rect.x + 2;
        var y = rect.y + 3;
        var w = rect.width - 4;
        var h = rect.height - 6;
        var yes = this.commandSymbol(index) === 'confirm';
        var danger = yes && this._dtDanger;
        var fill = 'rgba(255, 255, 255, 0.05)';
        var stroke = 'rgba(255, 255, 255, 0.08)';
        if (selected) {
            fill = danger ? 'rgba(255, 122, 122, 0.22)' : 'rgba(79, 216, 255, 0.20)';
            stroke = danger ? UI.POWER : UI.ACCENT_SOFT;
        }
        UI.fillRoundRect(c, x, y, w, h, 10, fill, stroke, 1.5);
        c.fontSize = 18;
        c.textColor = selected ? '#ffffff' : (danger ? BAD : '#d8e4f0');
        c.drawText(stripCodes(this.commandName(index)), x, y, w, h, 'center');
        this.resetFontSettings();
    };

    //=========================================================================
    // Window_DTSaveSummary — resumo do arquivo selecionado. E o _infoWindow
    // do YEP (que forca o redesenho mexendo em _currentFile depois de
    // salvar/deletar) e entrega os dados para o painel da equipe.
    //=========================================================================

    function Window_DTSaveSummary() {
        this.initialize.apply(this, arguments);
    }

    Window_DTSaveSummary.prototype = Object.create(UI.Window_DTPanel.prototype);
    Window_DTSaveSummary.prototype.constructor = Window_DTSaveSummary;

    Window_DTSaveSummary.prototype.initialize = function (x, y, width, height, mode, listWindow, teamWindow) {
        UI.Window_DTPanel.prototype.initialize.call(this, x, y, width, height);
        this._mode = mode;
        this._list = listWindow;
        this._team = teamWindow;
        this._currentFile = 0;
        this._waitTime = 0;
        this._entry = null;
        this.updateIndex();
        // Primeiro arquivo: le logo no primeiro frame.
        if (this._waitTime > 0) this._waitTime = 1;
    };

    Window_DTSaveSummary.prototype.savefileId = function () {
        return this._list ? this._list.index() + 1 : 0;
    };

    Window_DTSaveSummary.prototype.update = function () {
        UI.Window_DTPanel.prototype.update.call(this);
        if (this.savefileId() !== this._currentFile) this.updateIndex();
        if (this._waitTime > 0 && --this._waitTime === 0) this.readCurrent();
        // Espaco vazio ao salvar: o tempo de jogo atual continua correndo.
        var entry = this._entry;
        if (entry && entry.state === 'empty' && this._mode === 'save' && Graphics.frameCount % 60 === 0) this.refresh();
    };

    Window_DTSaveSummary.prototype.updateIndex = function () {
        this._currentFile = this.savefileId();
        var entry = fileEntry(this._list.dtInfos(), this._currentFile);
        entry.loading = entry.state === 'ok' && !entry.summary && !entry.failed;
        this._waitTime = entry.loading ? LOAD_DELAY : 0;
        this.setEntry(entry);
    };

    Window_DTSaveSummary.prototype.readCurrent = function () {
        var entry = this._entry;
        if (!entry || entry.id !== this._currentFile || !entry.loading) return;
        entry.summary = readSummary(entry);
        entry.failed = !entry.summary;
        entry.loading = false;
        this.setEntry(entry);
        // O local aparece tambem na linha do arquivo.
        this._list.redrawFile(entry.id);
    };

    Window_DTSaveSummary.prototype.setEntry = function (entry) {
        this._entry = entry;
        this.refresh();
        if (this._team) this._team.setEntry(entry, this._mode);
    };

    Window_DTSaveSummary.prototype.refresh = function () {
        var c = this.contents;
        c.clear();
        this.drawPanel();
        UI.drawCorners(c, 4, 4, c.width - 8, c.height - 8, 12, UI.ACCENT);
        var entry = this._entry;
        if (!entry) return;
        var L = 18;
        var w = c.width - L * 2;
        c.fontSize = 13;
        c.textColor = UI.ACCENT;
        c.drawText('ARQUIVO ' + pad2(entry.id), L, 12, 200, 18);
        if (entry.state === 'empty') {
            drawStyledPill(c, 'VAZIO', c.width - L, 10, 22, STYLE_MUTED, 12, true);
        } else if (entry.state === 'invalid') {
            drawStyledPill(c, 'OUTRO JOGO', c.width - L, 10, 22, STYLE_BAD, 12, true);
        } else if (entry.id === this._list.latestId()) {
            drawStyledPill(c, 'MAIS RECENTE', c.width - L, 10, 22, STYLE_GOLD, 12, true);
        }
        if (entry.state === 'empty') {
            this.drawEmpty(L, w);
        } else if (entry.state === 'invalid') {
            this.drawLocation(Yanfly.Param.SaveInfoInvalid, L, w, BAD);
        } else {
            this.drawFile(entry, L, w);
        }
        this.resetFontSettings();
    };

    Window_DTSaveSummary.prototype.drawLocation = function (text, L, w, color) {
        var c = this.contents;
        c.textColor = color;
        c.drawText(fitText(c, text, w, 24, 16), L, 32, w, 32);
    };

    // Grade 2 x 3 de chips (rotulo a esquerda, valor a direita).
    Window_DTSaveSummary.prototype.drawChips = function (chips, L, w) {
        var c = this.contents;
        var cw = Math.floor((w - 8) / 2);
        chips.forEach(function (chip, i) {
            var x = L + (i % 2) * (cw + 8);
            var y = 74 + Math.floor(i / 2) * 38;
            drawChip(c, x, y, cw, 32, chip.label, chip.value, chip.color, chip.icon);
        });
    };

    Window_DTSaveSummary.prototype.drawFile = function (entry, L, w) {
        var summary = entry.summary;
        var info = entry.info;
        var location = summary ? summary.location || 'Local desconhecido' : '';
        if (entry.loading) location = 'Lendo arquivo...';
        if (entry.failed) location = 'Não foi possível ler o arquivo';
        this.drawLocation(location, L, w, summary ? '#ffffff' : UI.MUTED);
        var none = entry.loading ? '...' : '--';
        var roster = summary ? summary.roster : null;
        this.drawChips([
            { label: 'Tempo de jogo', value: String(info.playtime || '--') },
            { label: 'Salvo em', value: dateText(info.timestamp, false) },
            { label: TextManager.currencyUnit || 'Bits', value: summary ? UI.formatNumber(summary.gold) : none, icon: summary ? _currencyIcon : 0 },
            { label: 'Salvamentos', value: summary ? String(summary.saveCount) : none },
            { label: 'Agentes', value: roster ? String(roster.agents) : none },
            { label: 'Digimons', value: roster ? String(roster.digimons) : none }
        ], L, w);
    };

    // Espaco vazio: ao salvar, mostra o que vai ser gravado.
    Window_DTSaveSummary.prototype.drawEmpty = function (L, w) {
        var c = this.contents;
        var save = this._mode === 'save';
        this.drawLocation('Espaço livre', L, w, UI.MUTED);
        if (!save) {
            c.fontSize = 15;
            c.textColor = UI.MUTED;
            c.drawText('Nenhum jogo salvo neste espaço.', L, 80, w, 24);
            return;
        }
        c.fontSize = 15;
        c.textColor = UI.MUTED;
        c.drawText('Salve aqui para criar um novo arquivo.', L, 68, w, 24);
        var cw = Math.floor((w - 8) / 2);
        drawChip(c, L, 112, w, 32, 'Local atual', locationName($gameMap.mapId(), $gameMap.displayName()) || '--');
        drawChip(c, L, 150, cw, 32, 'Tempo de jogo', $gameSystem.playtimeText());
        drawChip(c, L + cw + 8, 150, cw, 32, TextManager.currencyUnit || 'Bits', UI.formatNumber($gameParty.gold()), null, _currencyIcon);
    };

    //=========================================================================
    // Window_DTSaveTeam — uma coluna por agente, com os 2 Digimons parceiros
    // logo abaixo (ligados por uma "arvore")
    //=========================================================================

    function Window_DTSaveTeam() {
        this.initialize.apply(this, arguments);
    }

    Window_DTSaveTeam.prototype = Object.create(UI.Window_DTPanel.prototype);
    Window_DTSaveTeam.prototype.constructor = Window_DTSaveTeam;

    Window_DTSaveTeam.prototype.initialize = function (x, y, width, height, mode) {
        UI.Window_DTPanel.prototype.initialize.call(this, x, y, width, height);
        this._mode = mode;
        this._entry = null;
        this._faces = [];
        this._liveRoster = undefined;
        this.refresh();
    };

    Window_DTSaveTeam.prototype.setEntry = function (entry, mode) {
        this._entry = entry;
        this._mode = mode;
        this.refresh();
    };

    Window_DTSaveTeam.prototype.isPreview = function () {
        return !!this._entry && this._entry.state === 'empty' && this._mode === 'save';
    };

    // Equipe do jogo atual (previa ao salvar num espaco vazio).
    Window_DTSaveTeam.prototype.liveRoster = function () {
        if (this._liveRoster === undefined) {
            try {
                this._liveRoster = buildRoster(liveSource());
            } catch (e) {
                console.error('DT_SaveMenu: erro ao montar a equipe atual', e);
                this._liveRoster = null;
            }
        }
        return this._liveRoster;
    };

    Window_DTSaveTeam.prototype.roster = function () {
        var entry = this._entry;
        if (!entry) return null;
        if (this.isPreview()) return this.liveRoster();
        return entry.summary ? entry.summary.roster : null;
    };

    Window_DTSaveTeam.prototype.message = function () {
        var entry = this._entry;
        if (!entry) return '';
        if (entry.state === 'empty') return 'Nenhum jogo salvo neste espaço.';
        if (entry.state === 'invalid') return stripCodes(Yanfly.Param.SaveInfoInvalid);
        if (entry.loading) return 'Lendo arquivo...';
        return 'Não foi possível ler este arquivo.';
    };

    Window_DTSaveTeam.prototype.update = function () {
        UI.Window_DTPanel.prototype.update.call(this);
        this.updateFaces();
    };

    // Rostos ainda carregando: redesenha quando todos chegarem.
    Window_DTSaveTeam.prototype.trackFace = function (name) {
        if (!name) return;
        var bitmap = ImageManager.loadFace(name);
        if (!bitmap.isReady() && !(bitmap.isError && bitmap.isError())) this._faces.push(bitmap);
    };

    Window_DTSaveTeam.prototype.updateFaces = function () {
        if (this._faces.length === 0) return;
        var pending = this._faces.some(function (bitmap) {
            return !bitmap.isReady() && !(bitmap.isError && bitmap.isError());
        });
        if (!pending) this.refresh();
    };

    Window_DTSaveTeam.prototype.refresh = function () {
        var c = this.contents;
        if (!c) return;
        c.clear();
        this._faces = [];
        this.drawPanel();
        UI.drawCorners(c, 4, 4, c.width - 8, c.height - 8, 14, UI.ACCENT);
        var L = 16;
        var preview = this.isPreview();
        var title = preview ? 'EQUIPE ATUAL' : 'EQUIPE DISPONÍVEL';
        c.fontSize = 13;
        c.textColor = UI.ACCENT;
        c.drawText(title, L, 12, 260, 20);
        if (preview) drawStyledPill(c, 'PRÉVIA', L + c.measureTextWidth(title) + 10, 11, 20, STYLE_ACCENT, 11, false);
        var roster = this.roster();
        var gy = 42;
        var gh = c.height - gy - 12;
        if (roster) {
            this.drawGuests(roster.guests, L);
            this.drawGrid(roster, gy, gh);
        } else {
            this.drawGrid(null, gy, gh);
            var text = this.message();
            if (text) {
                c.fontSize = 15;
                var tw = c.measureTextWidth(text) + 40;
                var tx = Math.floor((c.width - tw) / 2);
                var ty = gy + Math.floor(gh / 2) - 18;
                UI.fillRoundRect(c, tx, ty, tw, 36, 18, 'rgba(8, 16, 34, 0.92)', UI.ACCENT_SOFT, 1.5);
                c.textColor = UI.MUTED;
                c.drawText(text, tx, ty, tw, 36, 'center');
            }
        }
        this.resetFontSettings();
    };

    // Quem esta disponivel sem coluna (ex.: Kassandra, Elizabeth), da
    // direita para a esquerda no topo do painel.
    Window_DTSaveTeam.prototype.drawGuests = function (guests, L) {
        if (!guests || guests.length === 0) return;
        var c = this.contents;
        var x = c.width - L;
        for (var i = guests.length - 1; i >= 0; i--) {
            var guest = guests[i];
            c.fontSize = 13;
            var nw = Math.min(96, Math.ceil(c.measureTextWidth(guest.name)));
            x -= nw;
            c.textColor = '#ffffff';
            c.drawText(guest.name, x, 10, nw, 24);
            x -= 28;
            this.drawPortrait(guest, x, 11, 22, 6);
            x -= 12;
        }
        c.fontSize = 12;
        c.textColor = UI.GOLD_TEXT;
        var label = 'CONVIDADOS';
        var lw = c.measureTextWidth(label);
        c.drawText(label, x - lw, 10, lw, 24, 'right');
    };

    Window_DTSaveTeam.prototype.drawGrid = function (roster, gy, gh) {
        var c = this.contents;
        var n = roster ? roster.columns.length : _columnCount;
        var gap = 10;
        var cw = Math.floor((c.width - 28 - gap * (n - 1)) / n);
        var x0 = Math.floor((c.width - (cw * n + gap * (n - 1))) / 2);
        for (var i = 0; i < n; i++) {
            this.drawColumn(roster ? roster.columns[i] : null, x0 + i * (cw + gap), gy, cw, gh);
        }
    };

    Window_DTSaveTeam.prototype.drawColumn = function (column, x, y, w, h) {
        var c = this.contents;
        var tamer = column ? column.tamer : lockedSlot();
        var active = tamer.status === 'ok';
        UI.fillRoundRect(c, x, y, w, h, 12,
            active ? 'rgba(79, 216, 255, 0.06)' : 'rgba(255, 255, 255, 0.03)',
            active ? UI.ACCENT_SOFT : 'rgba(255, 255, 255, 0.08)', 1.5);
        if (!column) return;
        var cx = x + w / 2;

        // Agente
        var size = 52;
        this.drawPortrait(tamer, Math.round(cx - size / 2), y + 10, size, 10);
        this.drawName(tamer, x + 6, y + 67, w - 12, 17, 13);
        this.drawStatus(tamer, cx, y + 89, 18, 13, true);

        // Ligacao com os 2 Digimons
        var pad = 6;
        var sw = Math.floor((w - pad * 3) / 2);
        var sx = [x + pad, x + pad * 2 + sw];
        var topY = y + 111;
        var forkY = y + 118;
        var subTop = y + 125;
        var lineColor = active ? UI.ACCENT_SOFT : 'rgba(255, 255, 255, 0.14)';
        var c1 = Math.round(sx[0] + sw / 2);
        var c2 = Math.round(sx[1] + sw / 2);
        c.fillRect(Math.round(cx) - 1, topY, 2, forkY - topY, lineColor);
        c.fillRect(c1 - 1, forkY - 1, c2 - c1 + 2, 2, lineColor);
        c.fillRect(c1 - 1, forkY, 2, subTop - forkY, lineColor);
        c.fillRect(c2 - 1, forkY, 2, subTop - forkY, lineColor);

        // Digimons
        var subH = y + h - 8 - subTop;
        for (var i = 0; i < 2; i++) {
            this.drawDigimon(column.lines[i] || lockedSlot(), sx[i], subTop, sw, subH);
        }
    };

    Window_DTSaveTeam.prototype.drawDigimon = function (slot, x, y, w, h) {
        var c = this.contents;
        var ok = slot.status === 'ok';
        UI.fillRoundRect(c, x, y, w, h, 10,
            ok ? 'rgba(79, 216, 255, 0.07)' : 'rgba(255, 255, 255, 0.04)',
            ok ? 'rgba(79, 216, 255, 0.28)' : 'rgba(255, 255, 255, 0.08)', 1);
        var size = 46;
        var cx = x + w / 2;
        this.drawPortrait(slot, Math.round(cx - size / 2), y + 6, size, 8);
        this.drawName(slot, x + 3, y + 55, w - 6, 13, 10);
        this.drawStatus(slot, cx, y + 73, 16, 11, false);
    };

    // Retrato em moldura arredondada: cinza quando ausente; cadeado quando
    // ainda nao entrou na historia.
    Window_DTSaveTeam.prototype.drawPortrait = function (slot, x, y, size, radius) {
        var c = this.contents;
        var ok = slot.status === 'ok';
        UI.fillRoundRect(c, x - 2, y - 2, size + 4, size + 4, radius,
            ok ? 'rgba(79, 216, 255, 0.10)' : 'rgba(255, 255, 255, 0.05)',
            ok ? UI.ACCENT_SOFT : 'rgba(255, 255, 255, 0.14)', size > 30 ? 2 : 1);
        if (slot.status === 'locked') {
            var icon = Math.round(size * 0.5);
            c.paintOpacity = 150;
            UI.drawIconScaled(c, _lockedIcon, Math.round(x + (size - icon) / 2), Math.round(y + (size - icon) / 2), icon);
            c.paintOpacity = 255;
            return;
        }
        this.trackFace(slot.faceName);
        var ctx = c._context;
        if (slot.status === 'away') {
            ctx.filter = 'grayscale(1)';
            c.paintOpacity = 130;
        }
        try {
            UI.drawActorPortrait(this, portraitActor(slot), x, y, size);
        } finally {
            ctx.filter = 'none';
            c.paintOpacity = 255;
        }
    };

    // Nomes de Digimon longos ("Thunderballmon") sao comprimidos na largura.
    Window_DTSaveTeam.prototype.drawName = function (slot, x, y, w, size, min) {
        var c = this.contents;
        var text = slot.status === 'locked' ? '???' : slot.name;
        fitFont(c, text, w, size, min);
        c.textColor = slot.status === 'ok' ? '#ffffff' : UI.MUTED;
        c.drawText(text, x, y, w, size + 4, 'center');
    };

    Window_DTSaveTeam.prototype.drawStatus = function (slot, cx, y, h, size, agent) {
        var c = this.contents;
        if (slot.status === 'ok') {
            drawBadge(c, 'Nv. ' + slot.level, cx, y, h, agent ? STYLE_LEVEL : STYLE_ACCENT, size);
        } else if (slot.status === 'away') {
            drawBadge(c, 'AUSENTE', cx, y, h, STYLE_GOLD, size);
        }
    };

    //=========================================================================
    // Scene_File — fundo, cabecalho, lista, resumo, equipe, rodape e
    // animacoes (gravar/carregar/deletar continuam os do YEP_SaveCore)
    //=========================================================================

    var _Scene_File_create = Scene_File.prototype.create;
    Scene_File.prototype.create = function () {
        this._dtLayout = makeLayout();
        _Scene_File_create.call(this);
        this._dtFrame = 0;
        this._dtFade = 1;
        this._dtOutro = null;
        this._dtHeaderKey = null;
        this._dtHintText = null;
        // O texto de ajuda aparece no subtitulo do cabecalho.
        this._helpWindow.hide();
        // O popup de acoes fica acima dos paineis (e abaixo da confirmacao).
        var layer = this._windowLayer;
        layer.removeChild(this._actionWindow);
        layer.addChildAt(this._actionWindow, layer.getChildIndex(this._confirmWindow));
        this.createDTBackground();
        this.createDTHeader();
        this.createDTFooter();
        this.createDTScanline();
        this._dtBase = {
            listX: this._listWindow.x,
            summaryX: this._infoWindow.x,
            teamY: this._dtTeamWindow.y
        };
    };

    Scene_File.prototype.createListWindow = function () {
        var r = skinRect(this._dtLayout.list);
        var win = new Window_DTSaveList(r.x, r.y, r.w, r.h);
        win.setHandler('ok', this.onSavefileOk.bind(this));
        win.setHandler('cancel', this.popScene.bind(this));
        win.setMode(this.mode());
        var first = Math.max(0, this.firstSavefileIndex());
        win.select(first);
        win.setTopRow(first - 1);
        win.refresh();
        this._listWindow = win;
        this.addWindow(win);
    };

    Scene_File.prototype.createActionWindow = function () {
        var win = new Window_DTSaveAction(this.mode());
        win.setHelpWindow(this._helpWindow);
        win.setHandler('load', this.onActionLoad.bind(this));
        win.setHandler('save', this.onActionSave.bind(this));
        win.setHandler('delete', this.onActionDelete.bind(this));
        win.setHandler('cancel', this.onActionCancel.bind(this));
        this._actionWindow = win;
        this.addWindow(win);
    };

    // Resumo = _infoWindow do YEP; a equipe vem junto, embaixo.
    Scene_File.prototype.createInfoWindow = function () {
        var s = panelRect(this._dtLayout.summary);
        var t = panelRect(this._dtLayout.team);
        this._dtTeamWindow = new Window_DTSaveTeam(t.x, t.y, t.w, t.h, this.mode());
        this._infoWindow = new Window_DTSaveSummary(s.x, s.y, s.w, s.h, this.mode(), this._listWindow, this._dtTeamWindow);
        this.addWindow(this._infoWindow);
        this.addWindow(this._dtTeamWindow);
    };

    Scene_File.prototype.createConfirmWindow = function () {
        var win = new Window_DTSaveConfirm();
        win.setHandler('confirm', this.onConfirmOk.bind(this));
        win.setHandler('cancel', this.onConfirmCancel.bind(this));
        this._confirmWindow = win;
        this.addWindow(win);
    };

    var _Scene_File_startConfirmWindow = Scene_File.prototype.startConfirmWindow;
    Scene_File.prototype.startConfirmWindow = function (text) {
        var action = this._actionWindow;
        var index = action.index();
        this._confirmWindow.setContext(this.savefileId(), action.currentSymbol(), index >= 0 ? action.commandName(index) : '');
        _Scene_File_startConfirmWindow.call(this, text);
    };

    // Popup logo abaixo (ou acima) do arquivo escolhido.
    var _Scene_File_onSavefileOk = Scene_File.prototype.onSavefileOk;
    Scene_File.prototype.onSavefileOk = function () {
        _Scene_File_onSavefileOk.call(this);
        this.placeDTActionWindow();
        this._actionWindow.open();
    };

    var _Scene_File_onActionCancel = Scene_File.prototype.onActionCancel;
    Scene_File.prototype.onActionCancel = function () {
        _Scene_File_onActionCancel.call(this);
        this._actionWindow.close();
    };

    Scene_File.prototype.placeDTActionWindow = function () {
        var win = this._actionWindow;
        var list = this._listWindow;
        var listX = this._dtBase ? this._dtBase.listX : list.x;
        var rect = list.itemRect(Math.max(0, list.index()));
        var rowTop = list.y + list.padding + rect.y;
        var y = rowTop + rect.height - 2;
        if (y + win.height > this._dtLayout.footer.y - 4) y = rowTop - win.height + 2;
        win.x = listX + list.width - win.width - 12;
        win.y = Math.max(this._dtLayout.list.y - 3, y);
    };

    Scene_File.prototype.createDTBackground = function () {
        this._dtDimmer = UI.createMenuBackdrop();
        this.addChildAt(this._dtDimmer, this.getChildIndex(this._windowLayer));
    };

    Scene_File.prototype.createDTHeader = function () {
        var scene = this;
        var save = this.mode() === 'save';
        this._dtHeader = new UI.Window_DTMenuHeader(16, 12, Graphics.boxWidth - 32, HEADER_H, {
            icon: _headerIcon,
            tag: save ? 'D-TERMINAL · MEMÓRIA' : 'D-TERMINAL · ARQUIVOS',
            title: save ? _saveTitle : _loadTitle,
            subtitle: function () {
                return scene.dtHeaderSubtitle();
            },
            right: function () {
                return scene.dtHeaderRight();
            }
        });
        this.addChildAt(this._dtHeader, this.getChildIndex(this._windowLayer));
    };

    Scene_File.prototype.dtHeaderSubtitle = function () {
        return stripCodes(this._helpWindow ? this._helpWindow._text : '');
    };

    Scene_File.prototype.dtHeaderRight = function () {
        var count = this._listWindow ? this._listWindow.savedCount() : 0;
        return [
            { text: count + ' / ' + DataManager.maxSavefiles(), icon: Yanfly.Param.SaveIconSaved },
            { text: count === 1 ? 'arquivo salvo' : 'arquivos salvos' }
        ];
    };

    Scene_File.prototype.updateDTHeader = function () {
        var key = this.dtHeaderSubtitle() + '|' + this._listWindow.savedCount();
        if (key === this._dtHeaderKey) return;
        this._dtHeaderKey = key;
        this._dtHeader.refresh();
    };

    // Barra fina no rodape com um ponto piscando e a dica de controles.
    Scene_File.prototype.createDTFooter = function () {
        var f = this._dtLayout.footer;
        this._dtFooter = new Sprite(new Bitmap(f.w, f.h));
        this._dtFooter.x = f.x;
        this._dtFooter.y = f.y;
        this.addChildAt(this._dtFooter, this.getChildIndex(this._windowLayer));
        this._dtFooterDot = UI.createDotSprite(UI.ACCENT);
        this._dtFooterDot.x = f.x + 18;
        this._dtFooterDot.y = f.y + f.h / 2;
        this.addChildAt(this._dtFooterDot, this.getChildIndex(this._windowLayer));
    };

    Scene_File.prototype.setDTHint = function (text) {
        if (this._dtHintText === text) return;
        this._dtHintText = text;
        var bmp = this._dtFooter.bitmap;
        bmp.clear();
        UI.fillRoundRect(bmp, 1, 1, bmp.width - 2, bmp.height - 2, bmp.height / 2 - 1, 'rgba(8, 16, 34, 0.80)', UI.ACCENT_SOFT, 1.5);
        bmp.fontSize = 13;
        bmp.textColor = UI.ACCENT;
        bmp.drawText('D-TERMINAL OS', 34, 0, 160, bmp.height);
        bmp.fontSize = 14;
        bmp.textColor = UI.MUTED;
        bmp.drawText(text, 150, 0, bmp.width - 170, bmp.height, 'center');
    };

    Scene_File.prototype.dtHintText = function () {
        if (this._confirmWindow.active) {
            return 'Esq. / Dir.: escolher      Confirmar: OK      Cancelar: voltar';
        }
        if (this._actionWindow.active) {
            return 'Cima / Baixo: escolher      Confirmar: selecionar      Cancelar: fechar';
        }
        return 'Cima / Baixo: arquivo      Esq. / Dir.: página      Confirmar: opções      Cancelar: voltar';
    };

    // Linha de varredura descendo pela tela ao abrir (como no D-Terminal).
    Scene_File.prototype.createDTScanline = function () {
        var bmp = new Bitmap(Graphics.boxWidth, 24);
        bmp.gradientFillRect(0, 0, bmp.width, 12, 'rgba(79, 216, 255, 0)', 'rgba(79, 216, 255, 0.35)', true);
        bmp.gradientFillRect(0, 12, bmp.width, 12, 'rgba(79, 216, 255, 0.35)', 'rgba(79, 216, 255, 0)', true);
        this._dtScanline = new Sprite(bmp);
        this._dtScanline.opacity = 0;
        this.addChild(this._dtScanline);
    };

    var _Scene_File_update = Scene_File.prototype.update;
    Scene_File.prototype.update = function () {
        _Scene_File_update.call(this);
        if (!this._dtHeader) return;
        this._dtFrame++;
        if (this._dtOutro !== null) {
            this.updateDTOutro();
        } else {
            this.updateDTIntro();
        }
        this.updateDTHeader();
        this.setDTHint(this.dtHintText());
        this._dtFooterDot.opacity = (110 + (Math.sin(Graphics.frameCount / 10) + 1) / 2 * 145) * this._dtFade;
    };

    // Entrada: cabecalho em fade, lista pela esquerda, resumo pela direita
    // e equipe subindo, com a varredura descendo pela tela.
    Scene_File.prototype.updateDTIntro = function () {
        var f = this._dtFrame;
        var base = this._dtBase;
        if (!base || f > INTRO_FRAMES + 12) return;
        var e0 = ease(f / 14);
        var e1 = ease((f - 3) / 16);
        var e2 = ease((f - 6) / 18);
        var e3 = ease((f - 9) / 18);
        this._dtHeader.alpha = e0;
        this._dtFooter.opacity = 255 * e0;
        this._dtFade = e0;
        this._listWindow.x = base.listX - Math.round((1 - e1) * 40);
        this._listWindow.alpha = e1;
        this._infoWindow.x = base.summaryX + Math.round((1 - e2) * 40);
        this._infoWindow.alpha = e2;
        this._dtTeamWindow.y = base.teamY + Math.round((1 - e3) * 30);
        this._dtTeamWindow.alpha = e3;
        var line = this._dtScanline;
        var t = f / INTRO_FRAMES;
        line.y = -24 + t * (Graphics.boxHeight + 24);
        line.opacity = t < 1 ? 255 * (1 - t) : 0;
    };

    // Saida: o inverso da entrada. O SceneManager so troca de cena quando
    // isBusy() volta a false, entao a animacao roda antes de fechar.
    var _Scene_File_stop = Scene_File.prototype.stop;
    Scene_File.prototype.stop = function () {
        _Scene_File_stop.call(this);
        this.startDTOutro();
    };

    var _Scene_File_isBusy = Scene_File.prototype.isBusy;
    Scene_File.prototype.isBusy = function () {
        var outro = this._dtOutro !== null && this._dtOutro !== undefined && this._dtOutro < OUTRO_FRAMES;
        var loading = !!this._dtLoadFx && this._dtLoadFx.isBusy();
        return outro || loading || _Scene_File_isBusy.call(this);
    };

    Scene_File.prototype.startDTOutro = function () {
        if (!this._dtHeader || this._dtOutro !== null) return;
        this._dtOutro = 0;
        var from = { header: this._dtHeader.alpha, windows: [] };
        this._windowLayer.children.forEach(function (win) {
            if (win.deactivate) win.deactivate();
            from.windows.push({ win: win, x: win.x, y: win.y, alpha: win.alpha });
        });
        this._dtOutroFrom = from;
    };

    // Popups e resumo saem primeiro, depois lista e equipe e por fim
    // cabecalho, rodape e fundo, com a varredura subindo pela tela.
    Scene_File.prototype.updateDTOutro = function () {
        var f = Math.min(++this._dtOutro, OUTRO_FRAMES);
        var from = this._dtOutroFrom;
        var kSide = 1 - ease(f / 10);
        var kList = 1 - ease((f - 3) / 11);
        var kAll = 1 - ease((f - 6) / (OUTRO_FRAMES - 6));
        var scene = this;
        from.windows.forEach(function (e) {
            var win = e.win;
            if (win === scene._listWindow) {
                win.x = e.x - Math.round((1 - kList) * 40);
                win.alpha = e.alpha * kList;
            } else if (win === scene._infoWindow) {
                win.x = e.x + Math.round((1 - kSide) * 40);
                win.alpha = e.alpha * kSide;
            } else if (win === scene._dtTeamWindow) {
                win.y = e.y + Math.round((1 - kList) * 30);
                win.alpha = e.alpha * kList;
            } else {
                win.alpha = e.alpha * kSide;
            }
        });
        this._dtHeader.alpha = from.header * kAll;
        this._dtFade = kAll;
        this._dtFooter.opacity = 255 * kAll;
        this._dtDimmer.opacity = 255 * kAll;
        var line = this._dtScanline;
        var t = f / OUTRO_FRAMES;
        line.y = Graphics.boxHeight - t * (Graphics.boxHeight + 24);
        line.opacity = t < 1 ? 255 * (1 - t) : 0;
    };

    //=========================================================================
    // Animacao ao carregar — saida da tela de save (Sprite_DTLoadFx) e
    // chegada no mapa (Sprite_DTLoadArrival), na mesma linguagem da
    // transicao de batalha (DT_BattleTransition).
    //=========================================================================

    var FX_RGB = '79, 216, 255';
    var FX_CELL = 48;           // blocos da tela
    var FX_CELL_LIFE = 9;       // quadros de cada bloco sumindo
    var FX_WAVE_AT = 6;
    var FX_WAVE = 26;           // onda do arquivo ate o canto mais longe
    var FX_FLY_AT = 18;         // o arquivo vai para o centro...
    var FX_FLY = 14;
    var FX_PANEL_AT = 24;       // ...e vira o painel
    var FX_PANEL_IN = 14;
    var FX_OUT = 16;            // tela apagando no fim
    var RING_INSET = 18;        // raio do anel = metade do quadro - isto
    var ARRIVE_BLACK = 10;
    var ARRIVE_SWEEP_AT = 6;
    var ARRIVE_SWEEP = 30;
    var ARRIVE_END = 80;
    var FX_HEX = '0123456789ABCDEF';

    function fxRgba(alpha) {
        return 'rgba(' + FX_RGB + ', ' + alpha + ')';
    }

    function clamp01(t) {
        return Math.max(0, Math.min(1, t));
    }

    function easeInOut(t) {
        t = clamp01(t);
        return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    }

    function randomInt(n) {
        return Math.floor(Math.random() * n);
    }

    // O MPP_EncounterEffect define Bitmap#destroy, que quebra se chamado duas
    // vezes no mesmo bitmap; so destroi enquanto o canvas ainda existe.
    function destroyBitmap(bitmap) {
        if (bitmap && bitmap.__canvas && typeof bitmap.destroy === 'function') bitmap.destroy();
    }

    // Cor lisa 8x8 esticada pela tela (flash e preto).
    function solidSprite(color, width, height) {
        var bitmap = new Bitmap(8, 8);
        bitmap.fillAll(color);
        var sprite = new Sprite(bitmap);
        sprite.scale.x = width / 8;
        sprite.scale.y = height / 8;
        return sprite;
    }

    function drawCaret(bitmap, x, cy, color) {
        var ctx = bitmap._context;
        ctx.save();
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(x, cy - 5);
        ctx.lineTo(x + 7, cy);
        ctx.lineTo(x, cy + 5);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
        bitmap._setDirty();
    }

    // Linha clara do atlas de digimojis do DT_TitleScreen pintada de ciano:
    // letras do titulo decodificando.
    var _fxGlyphs = null;

    function fxGlyphs() {
        if (_fxGlyphs) return _fxGlyphs;
        var title = window.DT_TitleScreen;
        var atlas = title && title.glyphAtlas ? title.glyphAtlas() : null;
        if (!atlas || !atlas.count) return null;
        var cw = Math.floor(atlas.bitmap.width / atlas.count);
        var ch = Math.floor(atlas.bitmap.height / 3);
        var bitmap = new Bitmap(atlas.count * cw, ch);
        var ctx = bitmap._context;
        ctx.drawImage(atlas.bitmap._canvas, 0, ch, bitmap.width, ch, 0, 0, bitmap.width, ch);
        ctx.globalCompositeOperation = 'source-in';
        ctx.fillStyle = UI.ACCENT;
        ctx.fillRect(0, 0, bitmap.width, ch);
        ctx.globalCompositeOperation = 'source-over';
        bitmap._setDirty();
        _fxGlyphs = { bitmap: bitmap, count: atlas.count, cw: cw, ch: ch };
        return _fxGlyphs;
    }

    // Anel de progresso, de cima no sentido horario.
    function drawProgressRing(bitmap, p) {
        var c = bitmap.width / 2;
        var ctx = bitmap._context;
        bitmap.clear();
        if (p <= 0) return;
        ctx.save();
        ctx.strokeStyle = UI.ACCENT;
        ctx.lineWidth = 6;
        ctx.lineCap = 'round';
        ctx.shadowColor = UI.ACCENT;
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.arc(c, c, c - RING_INSET, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, p));
        ctx.stroke();
        ctx.restore();
        bitmap._setDirty();
    }

    // Tres arcos finos em volta do anel (o sprite gira).
    function spinnerBitmap(size) {
        var bitmap = new Bitmap(size, size);
        var ctx = bitmap._context;
        var c = size / 2;
        ctx.save();
        ctx.strokeStyle = UI.ACCENT;
        ctx.fillStyle = UI.ACCENT;
        ctx.lineWidth = 2;
        ctx.lineCap = 'round';
        for (var i = 0; i < 3; i++) {
            var a = i * Math.PI * 2 / 3;
            ctx.beginPath();
            ctx.arc(c, c, c - 8, a, a + 0.9);
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(c + Math.cos(a + 0.9) * (c - 8), c + Math.sin(a + 0.9) * (c - 8), 2.5, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();
        bitmap._setDirty();
        return bitmap;
    }

    //-------------------------------------------------------------------------
    // Sprite_DTLoadFx — saida da tela de save
    //-------------------------------------------------------------------------

    function Sprite_DTLoadFx() {
        this.initialize.apply(this, arguments);
    }

    Sprite_DTLoadFx.prototype = Object.create(Sprite.prototype);
    Sprite_DTLoadFx.prototype.constructor = Sprite_DTLoadFx;

    // snap = a tela no momento do load; card = retangulo do arquivo escolhido
    // na tela; data = { id, location, playtime }.
    Sprite_DTLoadFx.prototype.initialize = function (snap, card, data) {
        Sprite.prototype.initialize.call(this);
        this._fxSnap = snap;
        this._fxBitmaps = [snap];
        this._fxW = snap.width;
        this._fxH = snap.height;
        this._fxRect = card;
        this._fxData = data;
        this._fxTick = 0;
        this._fxDuration = _loadFxDuration;
        this._fxOutAt = this._fxDuration - FX_OUT;
        this._fxBarFrom = FX_PANEL_AT + 8;
        this._fxBarTo = this._fxOutAt - 6;
        this._fxPct = -1;
        this._fxStep = -1;
        this._fxDoneAt = -1;
        this._fxBroken = false;
        this.createBackdrop();
        this.createField();
        this.createCells();
        this.createCard();
        this.createPanel();
        this._fxFlash = this.addSolid('#bff0ff');
        this._fxFlash.blendMode = Graphics.BLEND_ADD;
        this._fxFlash.opacity = 0;
        this._fxBlack = this.addSolid('#000000');
        this._fxBlack.opacity = 0;
    };

    Sprite_DTLoadFx.prototype.own = function (bitmap) {
        this._fxBitmaps.push(bitmap);
        return bitmap;
    };

    Sprite_DTLoadFx.prototype.addSolid = function (color) {
        var sprite = solidSprite(color, this._fxW, this._fxH);
        this.own(sprite.bitmap);
        this.addChild(sprite);
        return sprite;
    };

    Sprite_DTLoadFx.prototype.duration = function () {
        return this._fxDuration;
    };

    Sprite_DTLoadFx.prototype.createBackdrop = function () {
        var w = this._fxW;
        var h = this._fxH;
        var b = this.own(new Bitmap(w, h));
        var ctx = b._context;
        var x;
        var y;
        b.fillAll('rgb(4, 9, 20)');
        var glow = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, Math.max(w, h) * 0.65);
        glow.addColorStop(0, fxRgba(0.16));
        glow.addColorStop(1, fxRgba(0));
        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, w, h);
        for (x = 0; x < w; x += FX_CELL) b.fillRect(x, 0, 1, h, fxRgba(0.07));
        for (y = 0; y < h; y += FX_CELL) b.fillRect(0, y, w, 1, fxRgba(0.07));
        for (y = 0; y < h; y += 4) b.fillRect(0, y, w, 1, fxRgba(0.025));
        b.gradientFillRect(0, 0, w, 90, 'rgba(0, 0, 0, 0.45)', 'rgba(0, 0, 0, 0)', true);
        b.gradientFillRect(0, h - 90, w, 90, 'rgba(0, 0, 0, 0)', 'rgba(0, 0, 0, 0.45)', true);
        this.addChild(new Sprite(b));
    };

    Sprite_DTLoadFx.prototype.createField = function () {
        var title = window.DT_TitleScreen;
        if (_loadFxDigimojis <= 0 || !title || !title.DigimojiField) return;
        this._fxField = new title.DigimojiField(this._fxW, this._fxH, _loadFxDigimojis);
        this._fxField.prewarm(24);
        this.addChild(this._fxField);
    };

    // Blocos da tela; o atraso de cada um e a distancia ate o arquivo
    // escolhido (a onda sai dele). Sem zoom na camada: em escala fracionaria
    // aparecem emendas de 1 px entre os blocos.
    Sprite_DTLoadFx.prototype.createCells = function () {
        var w = this._fxW;
        var h = this._fxH;
        var r = this._fxRect;
        var ox = r.x + r.w / 2;
        var oy = r.y + r.h / 2;
        var fx = Math.max(ox, w - ox);
        var fy = Math.max(oy, h - oy);
        var far = Math.max(Math.sqrt(fx * fx + fy * fy), 1);
        var layer = new Sprite();
        var frames = new Sprite();
        var fb = this.own(new Bitmap(FX_CELL, FX_CELL));
        UI.fillRoundRect(fb, 2, 2, FX_CELL - 4, FX_CELL - 4, 6, fxRgba(0.2), UI.ACCENT, 2);
        this._fxCells = [];
        for (var y = 0; y < h; y += FX_CELL) {
            for (var x = 0; x < w; x += FX_CELL) {
                var cw = Math.min(FX_CELL, w - x);
                var ch = Math.min(FX_CELL, h - y);
                var cx = x + cw / 2;
                var cy = y + ch / 2;
                var cell = new Sprite(this._fxSnap);
                cell.setFrame(x, y, cw, ch);
                cell.anchor.x = 0.5;
                cell.anchor.y = 0.5;
                cell.x = cx;
                cell.y = cy;
                layer.addChild(cell);
                var frame = new Sprite(fb);
                frame.anchor.x = 0.5;
                frame.anchor.y = 0.5;
                frame.x = cx;
                frame.y = cy;
                frame.blendMode = Graphics.BLEND_ADD;
                frame.visible = false;
                frames.addChild(frame);
                var dist = Math.sqrt((cx - ox) * (cx - ox) + (cy - oy) * (cy - oy)) / far;
                this._fxCells.push({
                    cell: cell,
                    frame: frame,
                    baseY: cy,
                    sx: cw / FX_CELL,
                    sy: ch / FX_CELL,
                    at: FX_WAVE_AT + dist * FX_WAVE + Math.random() * 4,
                    done: false
                });
            }
        }
        layer.addChild(frames);
        this._fxCellsDone = false;
        this.addChild(layer);
    };

    // O arquivo escolhido recortado da tela, com moldura brilhando e a faixa
    // de leitura passando por ele.
    Sprite_DTLoadFx.prototype.createCard = function () {
        var r = this._fxRect;
        var card = new Sprite(this._fxSnap);
        card.setFrame(r.x, r.y, r.w, r.h);
        card.anchor.x = 0.5;
        card.anchor.y = 0.5;
        card.x = r.x + r.w / 2;
        card.y = r.y + r.h / 2;
        var gb = this.own(new Bitmap(r.w + 28, r.h + 28));
        gb._context.shadowColor = UI.ACCENT;
        gb._context.shadowBlur = 14;
        UI.fillRoundRect(gb, 14, 14, r.w, r.h, 10, null, UI.ACCENT, 2);
        gb._context.shadowBlur = 0;
        var glow = new Sprite(gb);
        glow.anchor.x = 0.5;
        glow.anchor.y = 0.5;
        glow.blendMode = Graphics.BLEND_ADD;
        glow.opacity = 0;
        card.addChild(glow);
        var sb = this.own(new Bitmap(48, Math.max(2, r.h - 6)));
        sb.gradientFillRect(0, 0, 24, sb.height, fxRgba(0), fxRgba(0.55));
        sb.gradientFillRect(24, 0, 24, sb.height, fxRgba(0.55), fxRgba(0));
        var scan = new Sprite(sb);
        scan.anchor.x = 0.5;
        scan.anchor.y = 0.5;
        scan.blendMode = Graphics.BLEND_ADD;
        scan.visible = false;
        card.addChild(scan);
        this._fxCard = card;
        this._fxCardGlow = glow;
        this._fxCardScan = scan;
        this._fxCardFrom = { x: card.x, y: card.y };
        this.addChild(card);
    };

    Sprite_DTLoadFx.prototype.createPanel = function () {
        var data = this._fxData;
        var pw = Math.min(560, this._fxW - 48);
        var x0 = 40;
        var tagY = 20;
        var titleY = 42;
        var titleH = 54;
        var infoY = 98;
        var labelY = 124;
        var barY = labelY + 22;
        var ph = barY + 6 + 22;
        var rb = Math.min(104, ph - 48);
        var rx = pw - 24 - rb;
        var ry = Math.round((ph - rb) / 2);
        var tw = rx - 18 - x0;
        var left = -pw / 2;
        var top = -ph / 2;

        var b = this.own(new Bitmap(pw, ph));
        UI.fillRoundRect(b, 2, 2, pw - 4, ph - 4, 16, 'rgba(8, 16, 34, 0.96)', UI.ACCENT_SOFT, 2);
        UI.drawCorners(b, 7, 7, pw - 14, ph - 14, 14, UI.ACCENT);
        UI.fillRoundRect(b, 20, 24, 4, ph - 48, 2, UI.ACCENT, null);
        b.fontSize = 14;
        b.textColor = UI.ACCENT;
        b.drawText(_loadFxTag, x0 + 14, tagY, tw - 14, 20);
        var info = 'Arquivo ' + pad2(data.id) + (data.playtime ? '   ·   Tempo de jogo ' + data.playtime : '');
        drawCaret(b, x0 + 1, infoY + 11, UI.ACCENT);
        b.textColor = UI.MUTED;
        b.drawText(fitText(b, info, tw - 14, 15, 12), x0 + 14, infoY, tw - 14, 22);
        UI.fillRoundRect(b, x0, barY, tw, 6, 3, 'rgba(255, 255, 255, 0.12)', null);
        this.drawRingBase(b, rx, ry, rb);

        var panel = new Sprite(b);
        panel.anchor.x = 0.5;
        panel.anchor.y = 0.5;
        panel.x = this._fxW / 2;
        panel.y = this._fxH / 2;
        panel.opacity = 0;

        // Borda com brilho, pulsando por cima do painel.
        var gb = this.own(new Bitmap(pw, ph));
        gb._context.shadowColor = UI.ACCENT;
        gb._context.shadowBlur = 14;
        UI.fillRoundRect(gb, 4, 4, pw - 8, ph - 8, 16, null, UI.ACCENT, 2);
        gb._context.shadowBlur = 0;
        var glow = new Sprite(gb);
        glow.anchor.x = 0.5;
        glow.anchor.y = 0.5;
        glow.blendMode = Graphics.BLEND_ADD;
        panel.addChild(glow);

        var dot = UI.createDotSprite(UI.ACCENT);
        this.own(dot.bitmap);
        dot.x = left + x0 + 5;
        dot.y = top + tagY + 10;
        panel.addChild(dot);

        var title = new Sprite(this.own(new Bitmap(tw, titleH)));
        title.x = left + x0;
        title.y = top + titleY;
        panel.addChild(title);

        var label = new Sprite(this.own(new Bitmap(tw - 64, 18)));
        label.x = left + x0;
        label.y = top + labelY;
        panel.addChild(label);

        var pct = new Sprite(this.own(new Bitmap(64, 18)));
        pct.x = left + x0 + tw - 64;
        pct.y = top + labelY;
        panel.addChild(pct);

        var fb = this.own(new Bitmap(tw, 6));
        fb.gradientFillRect(0, 0, tw, 6, '#2a7fff', UI.ACCENT);
        var fill = new Sprite(fb);
        fill.x = left + x0;
        fill.y = top + barY;
        fill.visible = false;
        panel.addChild(fill);

        // Clarao da barra quando chega a 100%.
        var flb = this.own(new Bitmap(tw, 6));
        UI.fillRoundRect(flb, 0, 0, tw, 6, 3, '#ffffff', null);
        var fillFlash = new Sprite(flb);
        fillFlash.x = fill.x;
        fillFlash.y = fill.y;
        fillFlash.blendMode = Graphics.BLEND_ADD;
        fillFlash.opacity = 0;
        panel.addChild(fillFlash);

        var tip = UI.createDotSprite('#ffffff');
        this.own(tip.bitmap);
        tip.blendMode = Graphics.BLEND_ADD;
        tip.y = top + barY + 3;
        tip.visible = false;
        panel.addChild(tip);

        var sb = this.own(new Bitmap(pw - 16, 16));
        sb.gradientFillRect(0, 0, sb.width, 8, fxRgba(0), fxRgba(0.14), true);
        sb.gradientFillRect(0, 8, sb.width, 8, fxRgba(0.14), fxRgba(0), true);
        var scan = new Sprite(sb);
        scan.x = left + 8;
        scan.blendMode = Graphics.BLEND_ADD;
        panel.addChild(scan);

        var cx = left + rx + rb / 2;
        var cy = top + ry + rb / 2;
        var arc = new Sprite(this.own(new Bitmap(rb, rb)));
        arc.anchor.x = 0.5;
        arc.anchor.y = 0.5;
        arc.x = cx;
        arc.y = cy;
        panel.addChild(arc);

        var spinner = new Sprite(this.own(spinnerBitmap(rb)));
        spinner.anchor.x = 0.5;
        spinner.anchor.y = 0.5;
        spinner.x = cx;
        spinner.y = cy;
        spinner.blendMode = Graphics.BLEND_ADD;
        spinner.opacity = 210;
        panel.addChild(spinner);

        this._fxPanel = panel;
        this._fxGlow = glow;
        this._fxDot = dot;
        this._fxTitleSprite = title;
        this._fxLabelSprite = label;
        this._fxPctSprite = pct;
        this._fxFill = fill;
        this._fxFillFlash = fillFlash;
        this._fxTip = tip;
        this._fxBarW = tw;
        this._fxScan = scan;
        this._fxScanTop = top + 6;
        this._fxScanRange = ph - 28;
        this._fxArc = arc;
        this._fxSpinner = spinner;
        this.setupTitle(data.location || 'CARREGANDO');
        this.addChild(panel);
    };

    // Quadro do anel: fundo, trilho apagado e o icone de Salvar/Carregar no
    // centro.
    Sprite_DTLoadFx.prototype.drawRingBase = function (b, x, y, size) {
        var c = size / 2;
        var ctx = b._context;
        UI.fillRoundRect(b, x, y, size, size, 12, fxRgba(0.06), fxRgba(0.45), 1.5);
        ctx.save();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.10)';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.arc(x + c, y + c, c - RING_INSET, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
        b._setDirty();
        UI.drawIconScaled(b, _headerIcon, Math.round(x + c - 16), Math.round(y + c - 16), 32);
    };

    // Linhas do titulo. Cabe numa linha (fonte 40 a 26): uma so. Senao,
    // "Local - Regiao" quebra em duas (nome grande, regiao pequena embaixo);
    // sem o " - ", a fonte desce ate 16 e o resto e cortado com "...".
    Sprite_DTLoadFx.prototype.titleLines = function (text) {
        var b = this._fxTitleSprite.bitmap;
        var maxW = b.width - 4;
        var h = b.height;
        var widthOf = function (chars, spacing) {
            var total = 0;
            chars.forEach(function (ch) {
                total += b.measureTextWidth(ch);
            });
            return total + spacing * Math.max(0, chars.length - 1);
        };
        var fitLine = function (str, size, min, spacing, cut) {
            var chars = String(str).split('');
            b.fontSize = size;
            while (size > min && widthOf(chars, spacing) > maxW) {
                size -= 2;
                b.fontSize = size;
            }
            var fits = widthOf(chars, spacing) <= maxW;
            if (!fits && cut) {
                while (chars.length > 1 && widthOf(chars.concat(['.', '.', '.']), spacing) > maxW) chars.pop();
                chars = chars.join('').replace(/[\s\-·]+$/, '').split('').concat(['.', '.', '.']);
            }
            return { chars: chars, size: size, spacing: spacing, fits: fits };
        };
        text = String(text || '').trim();
        var one = fitLine(text, 40, 26, 3, false);
        if (one.fits) return [{ chars: one.chars, size: one.size, spacing: 3, y: 0, h: h }];
        var sep = text.indexOf(' - ');
        if (sep > 0) {
            var main = fitLine(text.slice(0, sep).trim(), 34, 18, 2, true);
            var sub = fitLine(text.slice(sep + 3).trim(), 16, 12, 1, true);
            main.y = 0;
            main.h = 36;
            sub.y = 34;
            sub.h = h - 34;
            sub.sub = true;
            return [main, sub];
        }
        var single = fitLine(text, 26, 16, 1, true);
        single.y = 0;
        single.h = h;
        return [single];
    };

    // Cada letra do local aparece como digimoji (uma depois da outra) e
    // trava na letra certa; tudo trava antes de a barra encher.
    Sprite_DTLoadFx.prototype.setupTitle = function (text) {
        var b = this._fxTitleSprite.bitmap;
        var lines = this.titleLines(text);
        var letters = 0;
        lines.forEach(function (line) {
            letters += line.chars.filter(function (ch) {
                return ch !== ' ';
            }).length;
        });
        var start = FX_PANEL_AT + 4;
        var step = Math.max(0.5, Math.min(2, (this._fxBarTo - start - 12) / Math.max(1, letters)));
        var k = 0;
        var end = 0;
        var list = [];
        lines.forEach(function (line) {
            var x = 0;
            b.fontSize = line.size;
            line.chars.forEach(function (ch) {
                var w = b.measureTextWidth(ch);
                var c = { ch: ch, x: x, w: w, line: line, startAt: 0, lockAt: 0, glyph: -1 };
                x += w + line.spacing;
                if (ch !== ' ') {
                    c.startAt = start + k * step;
                    c.lockAt = c.startAt + 6 + randomInt(6);
                    end = Math.max(end, c.lockAt);
                    k++;
                }
                list.push(c);
            });
        });
        this._fxTitle = { chars: list, end: end + 4 };
    };

    Sprite_DTLoadFx.prototype.redrawTitle = function () {
        var t = this._fxTick;
        var b = this._fxTitleSprite.bitmap;
        var ctx = b._context;
        var glyphs = fxGlyphs();
        b.clear();
        b.outlineColor = 'rgba(2, 8, 20, 0.92)';
        this._fxTitle.chars.forEach(function (c) {
            if (c.ch === ' ' || t < c.startAt) return;
            var line = c.line;
            b.fontSize = line.size;
            b.outlineWidth = line.sub ? 3 : 5;
            if (t >= c.lockAt) {
                // Acabou de travar: um instante em ciano.
                b.textColor = t < c.lockAt + 3 ? UI.ACCENT : line.sub ? '#cfe2f2' : '#ffffff';
                ctx.shadowColor = 'rgba(79, 216, 255, 0.85)';
                ctx.shadowBlur = line.sub ? 6 : 14;
                b.drawText(c.ch, c.x - 6, line.y, c.w + 12, line.h, 'center');
                ctx.shadowBlur = 0;
            } else if (glyphs) {
                if (c.glyph < 0 || t % 2 === 0) c.glyph = randomInt(glyphs.count);
                var dh = line.size * 1.05;
                var dw = dh * glyphs.cw / glyphs.ch;
                b.blt(glyphs.bitmap, c.glyph * glyphs.cw, 0, glyphs.cw, glyphs.ch,
                    c.x + (c.w - dw) / 2, line.y + (line.h - dh) / 2, dw, dh);
            } else {
                b.textColor = UI.ACCENT;
                b.drawText(FX_HEX.charAt(randomInt(FX_HEX.length)), c.x - 6, line.y, c.w + 12, line.h, 'center');
            }
        });
    };

    Sprite_DTLoadFx.prototype.isBusy = function () {
        return !this._fxBroken && this._fxTick < this._fxDuration;
    };

    Sprite_DTLoadFx.prototype.update = function () {
        if (this._fxBroken) return;
        try {
            Sprite.prototype.update.call(this);
            this._fxTick++;
            this.updateCard();
            this.updateCells();
            this.updatePanel();
            this.updateFlash();
            this.updateOut();
        } catch (e) {
            console.error('DT_SaveMenu: animacao de carregar interrompida.', e);
            this.breakDown();
        }
    };

    // Falha no meio: tela preta e a troca para o mapa segue normalmente.
    Sprite_DTLoadFx.prototype.breakDown = function () {
        this._fxBroken = true;
        this.children.forEach(function (child) {
            child.visible = false;
        });
        this._fxBlack.visible = true;
        this._fxBlack.opacity = 255;
    };

    // O arquivo cresce um pouco com a faixa de leitura, depois vai para o
    // centro encolhendo e some dentro do painel que entra.
    Sprite_DTLoadFx.prototype.updateCard = function () {
        var card = this._fxCard;
        if (!card.visible) return;
        var t = this._fxTick;
        var from = this._fxCardFrom;
        var lift = ease(t / 8);
        var fly = easeInOut((t - FX_FLY_AT) / FX_FLY);
        card.x = from.x + (this._fxW / 2 - from.x) * fly;
        card.y = from.y + (this._fxH / 2 - from.y) * fly;
        card.scale.x = card.scale.y = (1 + 0.05 * lift) * (1 - 0.55 * fly);
        card.opacity = 255 * (1 - clamp01((t - FX_FLY_AT - FX_FLY * 0.4) / (FX_FLY * 0.6)));
        this._fxCardGlow.opacity = 255 * lift * (0.75 + 0.25 * Math.sin(t / 3));
        var w = this._fxRect.w;
        var k = (t - 2) / 14;
        var scan = this._fxCardScan;
        scan.visible = k > 0 && k < 1;
        scan.x = -w / 2 + w * clamp01(k);
        scan.opacity = 255 * Math.sin(Math.PI * clamp01(k));
        if (t > FX_FLY_AT + FX_FLY) card.visible = false;
    };

    Sprite_DTLoadFx.prototype.updateCells = function () {
        if (this._fxCellsDone) return;
        var t = this._fxTick;
        var pending = 0;
        var cells = this._fxCells;
        for (var i = 0; i < cells.length; i++) {
            var c = cells[i];
            if (c.done) continue;
            var k = (t - c.at) / FX_CELL_LIFE;
            if (k < 0) {
                pending++;
                continue;
            }
            if (k >= 1) {
                c.done = true;
                c.cell.visible = false;
                c.frame.visible = false;
                continue;
            }
            pending++;
            var e = ease(k);
            c.cell.opacity = 255 * (1 - e);
            c.cell.scale.x = c.cell.scale.y = 1 - 0.3 * e;
            c.cell.y = c.baseY - 14 * e;
            c.frame.visible = true;
            c.frame.opacity = 255 * (k < 0.25 ? k / 0.25 : 1 - (k - 0.25) / 0.75);
            c.frame.scale.x = c.sx * (1 - 0.15 * e);
            c.frame.scale.y = c.sy * (1 - 0.15 * e);
            c.frame.y = c.cell.y;
        }
        if (pending === 0) this._fxCellsDone = true;
    };

    Sprite_DTLoadFx.prototype.updatePanel = function () {
        var t = this._fxTick;
        if (t < FX_PANEL_AT) return;
        var panel = this._fxPanel;
        var e = ease((t - FX_PANEL_AT) / FX_PANEL_IN);
        var out = ease((t - this._fxOutAt) / FX_OUT);
        panel.opacity = 255 * e;
        panel.scale.x = panel.scale.y = 0.94 + 0.06 * e + 0.05 * out;
        panel.y = this._fxH / 2 + 14 * (1 - e);
        var pulse = (Math.sin(t / 10) + 1) / 2;
        var done = this._fxDoneAt >= 0 ? 1 - clamp01((t - this._fxDoneAt) / 14) : 0;
        this._fxGlow.opacity = Math.min(255, 40 + 120 * pulse + 160 * done);
        this._fxDot.opacity = 110 + (Math.sin(t / 4) + 1) / 2 * 145;
        if (t <= this._fxTitle.end) this.redrawTitle();
        this.updateBar();
        var c = ((t - FX_PANEL_AT) % 50) / 50;
        this._fxScan.y = this._fxScanTop + c * this._fxScanRange;
        this._fxScan.opacity = 255 * Math.sin(c * Math.PI);
        this._fxSpinner.rotation = (this._fxSpinner.rotation + 0.09) % (Math.PI * 2);
    };

    // Barra e anel andam juntos; o texto troca de etapa conforme enche.
    Sprite_DTLoadFx.prototype.updateBar = function () {
        var t = this._fxTick;
        var p = easeInOut((t - this._fxBarFrom) / (this._fxBarTo - this._fxBarFrom));
        var fw = Math.round(this._fxBarW * p);
        var fill = this._fxFill;
        fill.visible = fw >= 2;
        if (fill.visible) fill.setFrame(0, 0, fw, 6);
        var tip = this._fxTip;
        tip.visible = fw >= 2 && p < 1;
        tip.x = fill.x + fw;
        tip.opacity = 160 + (Math.sin(t / 3) + 1) / 2 * 95;
        if (p >= 1 && this._fxDoneAt < 0) this._fxDoneAt = t;
        this._fxFillFlash.opacity = this._fxDoneAt >= 0 ? 255 * (1 - clamp01((t - this._fxDoneAt) / 12)) : 0;
        var pct = Math.round(p * 100);
        if (pct !== this._fxPct) {
            this._fxPct = pct;
            var pb = this._fxPctSprite.bitmap;
            pb.clear();
            pb.fontSize = 13;
            pb.textColor = UI.ACCENT;
            pb.drawText(pct + '%', 0, 0, pb.width, pb.height, 'right');
            drawProgressRing(this._fxArc.bitmap, p);
        }
        var count = _loadFxSteps.length;
        var step = p >= 1 ? count : Math.min(count - 1, Math.floor(p * count));
        if (step === this._fxStep) return;
        this._fxStep = step;
        var lb = this._fxLabelSprite.bitmap;
        lb.clear();
        lb.fontSize = 13;
        lb.textColor = step >= count ? UI.ACCENT : UI.MUTED;
        lb.drawText(step >= count ? _loadFxDone : _loadFxSteps[step] || '', 0, 0, lb.width, lb.height);
    };

    Sprite_DTLoadFx.prototype.updateFlash = function () {
        var t = this._fxTick;
        this._fxFlash.opacity = t <= 8 ? 110 * (1 - t / 8) : 0;
    };

    // Preto total um pouco antes do fim (o render roda a 30 FPS).
    Sprite_DTLoadFx.prototype.updateOut = function () {
        this._fxBlack.opacity = 255 * easeInOut((this._fxTick - this._fxOutAt) / (FX_OUT - 2));
    };

    Sprite_DTLoadFx.prototype.destroyBitmaps = function () {
        this._fxBitmaps.forEach(destroyBitmap);
        this._fxBitmaps = [];
        this._fxSnap = null;
    };

    //-------------------------------------------------------------------------
    // Sprite_DTLoadArrival — chegada no mapa depois de carregar
    //-------------------------------------------------------------------------

    function Sprite_DTLoadArrival() {
        this.initialize.apply(this, arguments);
    }

    Sprite_DTLoadArrival.prototype = Object.create(Sprite.prototype);
    Sprite_DTLoadArrival.prototype.constructor = Sprite_DTLoadArrival;

    Sprite_DTLoadArrival.prototype.initialize = function (fileId) {
        Sprite.prototype.initialize.call(this);
        this._fxBitmaps = [];
        this._fxTick = 0;
        this._fxW = Graphics.width;
        this._fxH = Graphics.height;
        this.build(fileId);
    };

    Sprite_DTLoadArrival.prototype.own = Sprite_DTLoadFx.prototype.own;

    // Comeca no preto em que a tela de save terminou; a grade fica alinhada
    // aos tiles (a camera ja esta onde o jogo foi salvo).
    Sprite_DTLoadArrival.prototype.build = function (fileId) {
        var w = this._fxW;
        var h = this._fxH;
        var tw = $gameMap.tileWidth();
        var th = $gameMap.tileHeight();
        var ox = -Math.round(((($gameMap.displayX() % 1) + 1) % 1) * tw);
        var oy = -Math.round(((($gameMap.displayY() % 1) + 1) % 1) * th);
        var x;
        var y;

        var cb = this.own(new Bitmap(w, h));
        cb.fillAll('rgb(4, 9, 20)');
        for (x = ox; x < w; x += tw) cb.fillRect(x, 0, 1, h, fxRgba(0.16));
        for (y = oy; y < h; y += th) cb.fillRect(0, y, w, 1, fxRgba(0.16));
        for (y = 0; y < h; y += 4) cb.fillRect(0, y, w, 1, fxRgba(0.03));
        this._fxCover = new Sprite(cb);

        var gb = this.own(new Bitmap(w, h));
        for (x = ox; x < w; x += tw) gb.fillRect(x, 0, 1, h, fxRgba(0.5));
        for (y = oy; y < h; y += th) gb.fillRect(0, y, w, 1, fxRgba(0.5));
        for (x = ox; x < w; x += tw) {
            for (y = oy; y < h; y += th) gb.fillRect(x - 1, y - 1, 3, 3, UI.ACCENT);
        }
        this._fxGrid = new Sprite(gb);
        this._fxGrid.visible = false;

        var bb = this.own(new Bitmap(w, 40));
        bb.gradientFillRect(0, 0, w, 34, fxRgba(0), fxRgba(0.3), true);
        bb.fillRect(0, 34, w, 2, UI.ACCENT);
        bb.gradientFillRect(0, 36, w, 4, fxRgba(0.5), fxRgba(0), true);
        this._fxBand = new Sprite(bb);
        this._fxBand.blendMode = Graphics.BLEND_ADD;

        this.addChild(this._fxCover);
        this.addChild(this._fxGrid);
        this.addChild(this._fxBand);
        this.createChip(fileId);
        this._fxBlack = solidSprite('#000000', w, h);
        this.own(this._fxBlack.bitmap);
        this.addChild(this._fxBlack);
    };

    Sprite_DTLoadArrival.prototype.createChip = function (fileId) {
        var text = _loadArrivalTag.replace('%1', pad2(fileId));
        if (!text) return;
        var measure = new Bitmap(1, 1);
        measure.fontSize = 14;
        var cw = Math.min(Math.ceil(measure.measureTextWidth(text)) + 46, this._fxW - 32);
        destroyBitmap(measure);
        var chh = 30;
        var b = this.own(new Bitmap(cw, chh));
        UI.fillRoundRect(b, 1, 1, cw - 2, chh - 2, 14, 'rgba(8, 16, 34, 0.94)', UI.ACCENT_SOFT, 1.5);
        b.fontSize = 14;
        b.textColor = UI.ACCENT;
        b.drawText(text, 30, 0, cw - 40, chh);
        var chip = new Sprite(b);
        chip.x = Math.round((this._fxW - cw) / 2);
        chip.opacity = 0;
        var dot = UI.createDotSprite(UI.ACCENT);
        this.own(dot.bitmap);
        dot.x = 17;
        dot.y = chh / 2;
        chip.addChild(dot);
        this._fxChip = chip;
        this._fxChipDot = dot;
        this.addChild(chip);
    };

    Sprite_DTLoadArrival.prototype.isFinished = function () {
        return this._fxTick >= ARRIVE_END;
    };

    Sprite_DTLoadArrival.prototype.update = function () {
        if (this.isFinished()) return;
        try {
            Sprite.prototype.update.call(this);
            this._fxTick++;
            this._fxBlack.opacity = 255 * (1 - ease(this._fxTick / ARRIVE_BLACK));
            this.updateSweep();
            this.updateChip();
        } catch (e) {
            console.error('DT_SaveMenu: chegada depois do load interrompida.', e);
            this.visible = false;
            this._fxTick = ARRIVE_END;
        }
    };

    // A linha desce pela tela: acima dela o mapa ja aparece, com a grade
    // brilhante se apagando; abaixo, a grade escura ainda cobre.
    Sprite_DTLoadArrival.prototype.updateSweep = function () {
        var t = this._fxTick - ARRIVE_SWEEP_AT;
        var w = this._fxW;
        var h = this._fxH;
        var bandY = Math.round(h * easeInOut(t / ARRIVE_SWEEP));
        var cover = this._fxCover;
        cover.visible = bandY < h;
        if (cover.visible) {
            cover.setFrame(0, bandY, w, h - bandY);
            cover.y = bandY;
        }
        var grid = this._fxGrid;
        grid.visible = bandY > 0;
        if (grid.visible) grid.setFrame(0, 0, w, bandY);
        grid.opacity = 200 * (1 - clamp01((t - 4) / (ARRIVE_SWEEP + 12)));
        this._fxBand.y = bandY - 36;
        this._fxBand.opacity = t <= ARRIVE_SWEEP ? 255 : 255 * (1 - (t - ARRIVE_SWEEP) / 8);
    };

    Sprite_DTLoadArrival.prototype.updateChip = function () {
        var chip = this._fxChip;
        if (!chip) return;
        var t = this._fxTick;
        var fadeIn = ease((t - 14) / 10);
        var fadeOut = 1 - clamp01((t - 60) / 16);
        chip.opacity = 255 * Math.min(fadeIn, fadeOut);
        chip.y = 14 - 10 * (1 - fadeIn);
        this._fxChipDot.opacity = 110 + (Math.sin(t / 4) + 1) / 2 * 145;
    };

    Sprite_DTLoadArrival.prototype.destroyBitmaps = function () {
        this._fxBitmaps.forEach(destroyBitmap);
        this._fxBitmaps = [];
    };

    //-------------------------------------------------------------------------
    // Scene_File — a animacao entra no lugar do fade do YEP_SaveCore
    // (onLoadSuccess: som, fadeOutAll, goto(Scene_Map)); a cena so troca
    // quando isBusy() volta a false.
    //-------------------------------------------------------------------------

    var _pendingArrival = null;

    var _Scene_File_onLoadSuccess = Scene_File.prototype.onLoadSuccess;
    Scene_File.prototype.onLoadSuccess = function () {
        if (_loadFxOn) this.startDTLoadFx();
        _Scene_File_onLoadSuccess.call(this);
        if (_loadArrivalOn) _pendingArrival = { id: this.savefileId() };
    };

    // Com a animacao, a tela apaga por ela; so o audio sai pelo fade.
    var _Scene_File_fadeOutAll = Scene_File.prototype.fadeOutAll;
    Scene_File.prototype.fadeOutAll = function () {
        if (!this._dtLoadFx) {
            _Scene_File_fadeOutAll.call(this);
            return;
        }
        var time = this._dtLoadFx.duration() / 60;
        AudioManager.fadeOutBgm(time);
        AudioManager.fadeOutBgs(time);
        AudioManager.fadeOutMe(time);
    };

    Scene_File.prototype.startDTLoadFx = function () {
        if (this._dtLoadFx || !this._listWindow || !this._listWindow.dtInfos) return;
        // Popups e varredura fora da foto da tela.
        var hidden = [this._actionWindow, this._confirmWindow, this._dtScanline].filter(Boolean);
        var layer = this._windowLayer;
        var snap = null;
        try {
            hidden.forEach(function (sprite) {
                sprite.visible = false;
            });
            snap = SceneManager.snap();
            var fx = new Sprite_DTLoadFx(snap, this.dtLoadCardRect(), this.dtLoadData());
            this._dtLoadFx = fx;
            this.addChild(fx);
            if (layer) layer.visible = false;
        } catch (e) {
            console.error('DT_SaveMenu: nao foi possivel iniciar a animacao de carregar.', e);
            this._dtLoadFx = null;
            destroyBitmap(snap);
            hidden.forEach(function (sprite) {
                sprite.visible = true;
            });
            if (layer) layer.visible = true;
        }
    };

    // Linha do arquivo escolhido na tela (como o drawItem desenha o chip).
    Scene_File.prototype.dtLoadCardRect = function () {
        var list = this._listWindow;
        var rect = list.itemRect(Math.max(0, list.index()));
        var top = list.y + list.padding;
        var h = rect.height - 6;
        var y = Math.max(top, Math.min(list.y + list.height - list.padding - h, top + rect.y + 3));
        return { x: Math.round(list.x + list.padding + rect.x + 2), y: Math.round(y), w: rect.width - 4, h: h };
    };

    // Ja carregado: o local vem do resumo do arquivo (o $dataMap ainda e o
    // do mapa anterior).
    Scene_File.prototype.dtLoadData = function () {
        var id = this.savefileId();
        var entry = fileEntry(this._listWindow.dtInfos(), id);
        var location = entry.summary ? entry.summary.location : '';
        if (!location) location = locationName($gameMap.mapId(), $gameMap.locationDisplayName);
        return {
            id: id,
            location: stripCodes(location),
            playtime: entry.info && entry.info.playtime ? String(entry.info.playtime) : $gameSystem.playtimeText()
        };
    };

    var _Scene_File_terminate = Scene_File.prototype.terminate;
    Scene_File.prototype.terminate = function () {
        _Scene_File_terminate.call(this);
        var fx = this._dtLoadFx;
        if (!fx) return;
        this._dtLoadFx = null;
        // Primeiro sai da arvore, depois os bitmaps sao destruidos.
        if (fx.parent) fx.parent.removeChild(fx);
        fx.destroyBitmaps();
    };

    //-------------------------------------------------------------------------
    // Scene_Map — chegada
    //-------------------------------------------------------------------------

    // A chegada faz o fade a partir do preto.
    var _Scene_Map_needsFadeIn = Scene_Map.prototype.needsFadeIn;
    Scene_Map.prototype.needsFadeIn = function () {
        if (_pendingArrival) return false;
        return _Scene_Map_needsFadeIn.call(this);
    };

    var _Scene_Map_start = Scene_Map.prototype.start;
    Scene_Map.prototype.start = function () {
        _Scene_Map_start.call(this);
        var pending = _pendingArrival;
        _pendingArrival = null;
        if (!pending) return;
        try {
            this._dtLoadArrival = new Sprite_DTLoadArrival(pending.id);
            this.addChild(this._dtLoadArrival);
            // Save de versao antiga recarrega o mapa por transferencia, que
            // abre o nome do mapa; o local ja apareceu no painel.
            if (this._mapNameWindow) this._mapNameWindow.close();
        } catch (e) {
            console.error('DT_SaveMenu: nao foi possivel iniciar a chegada depois do load.', e);
            this._dtLoadArrival = null;
        }
    };

    function disposeLoadArrival(scene) {
        var sprite = scene._dtLoadArrival;
        if (!sprite) return;
        scene._dtLoadArrival = null;
        if (sprite.parent) sprite.parent.removeChild(sprite);
        sprite.destroyBitmaps();
    }

    // Sai aqui, fora do updateChildren da cena (tirar um filho durante
    // aquele forEach pularia o update do proximo).
    var _Scene_Map_update = Scene_Map.prototype.update;
    Scene_Map.prototype.update = function () {
        _Scene_Map_update.call(this);
        if (this._dtLoadArrival && this._dtLoadArrival.isFinished()) disposeLoadArrival(this);
    };

    // Antes do snapForBackground do menu, para a chegada nao sair na foto.
    var _Scene_Map_terminate = Scene_Map.prototype.terminate;
    Scene_Map.prototype.terminate = function () {
        disposeLoadArrival(this);
        _Scene_Map_terminate.call(this);
    };

    // Para conferir pelo console: DTSaveMenu.liveRoster().
    window.DTSaveMenu = {
        buildRoster: buildRoster,
        liveRoster: function () {
            return buildRoster(liveSource());
        },
        liveSummary: liveSummary,
        // Equipe de um save lido (DT_Opening: quem ja apareceu na historia).
        contentsRoster: function (contents) {
            return buildRoster(contentsSource(contents));
        },
        LoadFx: Sprite_DTLoadFx,
        LoadArrival: Sprite_DTLoadArrival
    };
})();
