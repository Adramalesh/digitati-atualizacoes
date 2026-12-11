//=============================================================================
// DT_QuestMenu.js
//=============================================================================
/*:
 * @plugindesc v1.1 Diario de missoes (YEP_QuestJournal) no Visual DigiTati,
 * com aviso a cada mudanca. Requer DT_DTerminal e DT_MainMenu acima.
 * @author Walter
 *
 * @param Header Icon
 * @text Icone do cabecalho
 * @type number
 * @desc Vazio = o icone do comando "quest" no DT_MainMenu (Command Icons).
 * @default
 *
 * @param Difficulty Colors
 * @text Cores da dificuldade
 * @desc dificuldade=cor separados por ";" (o texto do campo Difficulty de
 * cada missao). Dificuldade sem cor = ciano.
 * @default Fácil=#9dffb0; Médio=#ffd77a; Difícil=#ffaa66; Muito Difícil=#ff7a7a; Extremamente Difícil=#ff5c9a
 *
 * @param Popup SE
 * @text Som do aviso
 * @type file
 * @dir audio/se/
 * @default Popup
 *
 * @param Popup Duration
 * @text Duracao do aviso
 * @type number
 * @min 30
 * @desc Frames que o aviso fica na tela (60 = 1 segundo).
 * @default 240
 *
 * @param Popup Titles
 * @text Titulos do aviso
 * @desc tipo=titulo separados por ";". Tipos: new, objective,
 * objectiveDone, objectiveFailed, reward, update, completed, failed, reopened.
 * @default new=Nova missão!; objective=Novo objetivo!; objectiveDone=Objetivo cumprido!; objectiveFailed=Objetivo fracassado!; reward=Recompensa recebida!; update=Missão atualizada!; completed=Missão completa!; failed=Missão fracassada!; reopened=Missão reaberta!
 *
 * @param Popup Disable Switch
 * @text Switch que desliga os avisos
 * @type switch
 * @desc Com esta switch ligada, mudancas nas missoes nao mostram aviso.
 * 0 = os avisos nunca sao desligados.
 * @default 0
 *
 * @help
 * ============================================================================
 * Diario de missoes
 * ============================================================================
 *
 * So muda o visual do Scene_Quest do YEP_QuestJournal: missoes, categorias,
 * tipos, objetivos, recompensas, textos e comandos de plugin continuam
 * vindo do YEP_QuestJournal.
 *
 *   Abas       Categorias do YEP (Disponiveis, Completas, Fracassadas,
 *              Acervo) com o icone e o nome dos parametros e a quantidade.
 *   Lista      Missoes agrupadas por tipo, na cor do tipo ("Type Order").
 *              Confirmar num tipo abre/fecha o grupo. No Acervo, as
 *              completas levam um check e as fracassadas um X.
 *   Detalhes   Tipo, situacao, nivel, quem pediu, local, descricao,
 *              objetivos e recompensas (cada um com a sua situacao) e o
 *              texto extra (Subtext). Sem missao selecionada, mostra o
 *              resumo da categoria por tipo.
 *
 * Na lista, Esquerda/Direita ou Q/W trocam de categoria. Quando o texto da
 * missao nao cabe no painel, Confirmar passa o controle aos detalhes
 * (Cima/Baixo rolam); a roda do mouse rola os detalhes a qualquer momento.
 * A ultima categoria aberta e lembrada ate o jogo ser fechado.
 *
 * ============================================================================
 * Avisos
 * ============================================================================
 *
 * Toda mudanca numa missao (pelos comandos de plugin "Quest ..." do
 * YEP_QuestJournal) mostra o mesmo aviso do e-mail e do Site Desapega, no
 * canto inferior direito. Nada precisa ser feito nos eventos.
 *
 *   Nova missao           Nome e o primeiro objetivo.
 *   Novo objetivo         Nome e o objetivo que apareceu.
 *   Objetivo cumprido     Nome e o objetivo (quando nenhum novo apareceu).
 *   Objetivo fracassado   Nome e o objetivo.
 *   Recompensa recebida   Nome e a recompensa.
 *   Missao completa       Nome e a recompensa recebida (se houver).
 *   Missao fracassada     Nome e o tipo.
 *   Missao atualizada     Outras mudancas (descricao, texto extra...).
 *
 * Varios comandos seguidos na mesma missao (ex.: Set Completed + Claim
 * Reward + Change Subtext) viram um aviso so, com a mudanca mais
 * importante. Comandos que nao mudam nada (ex.: eventos comuns paralelos
 * que repetem "Show Objective") nao mostram aviso. Remover uma missao do
 * diario nao mostra aviso.
 *
 * Deve ficar abaixo do YEP_QuestJournal, DT_DTerminal e DT_MainMenu.
 */

(function () {
    'use strict';

    var UI = window.DTUI;
    if (!UI || !UI.Window_DTMenuHeader) {
        console.error('DT_QuestMenu: DT_DTerminal e DT_MainMenu precisam estar acima deste plugin.');
        return;
    }
    if (typeof Scene_Quest === 'undefined' || typeof Window_QuestList === 'undefined') {
        console.error('DT_QuestMenu: requer o YEP_QuestJournal.');
        return;
    }

    var params = PluginManager.parameters('DT_QuestMenu');

    var DEFAULT_DIFFICULTY = 'Fácil=#9dffb0; Médio=#ffd77a; Difícil=#ffaa66; Muito Difícil=#ff7a7a; Extremamente Difícil=#ff5c9a';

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
    // principal.
    var _menuIcons = parsePairs(PluginManager.parameters('DT_MainMenu')['Command Icons'] || '');
    var _headerIcon = paramNumber('Header Icon', Number(_menuIcons.quest || 87));
    var _difficultyColors = parsePairs(paramText('Difficulty Colors', DEFAULT_DIFFICULTY));

    var DEFAULT_TITLES = 'new=Nova missão!; objective=Novo objetivo!; objectiveDone=Objetivo cumprido!; objectiveFailed=Objetivo fracassado!; reward=Recompensa recebida!; update=Missão atualizada!; completed=Missão completa!; failed=Missão fracassada!; reopened=Missão reaberta!';
    var _popupSe = paramText('Popup SE', 'Popup');
    var _popupDuration = Math.max(30, paramNumber('Popup Duration', 240));
    var _popupTitles = parsePairs(paramText('Popup Titles', DEFAULT_TITLES));
    var _defaultTitles = parsePairs(DEFAULT_TITLES);
    var _popupOffSwitch = paramNumber('Popup Disable Switch', 0);

    var HEADER_H = 84;      // mesmo cabecalho do menu principal
    var FOOTER_H = 30;
    var EDGE = 25;          // bordas dos paineis, alinhadas ao cabecalho
    var GAP = 8;
    var TAB_ROW_H = 40;
    var TABS_H = TAB_ROW_H + 16 - 6;
    var ROW_H = 44;
    var TYPE_INDENT = 10;
    var DETAIL_PAD = 12;
    var MARGIN = 6;         // texto dos detalhes, a partir do contents
    var TEXT_SIZE = 16;
    var INLINE_ICON = 22;
    var INTRO_FRAMES = 32;
    var OUTRO_FRAMES = 18;
    var GOOD = '#9dffb0';
    var BAD = '#ff9a9a';

    //=========================================================================
    // Layout — retangulos visiveis dos paineis. Janelas com skinWindow
    // desenham o painel 3 px para dentro.
    //=========================================================================

    function makeLayout() {
        var w = Graphics.boxWidth;
        var h = Graphics.boxHeight;
        var footerY = h - FOOTER_H - 8;
        var tabsY = 12 + HEADER_H - 9 + GAP;
        var bodyY = tabsY + TABS_H + GAP;
        var bodyH = footerY - 6 - bodyY;
        var innerW = w - EDGE * 2;
        // Lista mais estreita: os textos das missoes ficam nos detalhes.
        var listW = Math.floor((innerW - GAP) * 0.42);
        var detailX = EDGE + listW + GAP;
        return {
            tabs: { x: EDGE, y: tabsY, w: innerW, h: TABS_H },
            list: { x: EDGE, y: bodyY, w: listW, h: bodyH },
            detail: { x: detailX, y: bodyY, w: w - EDGE - detailX, h: bodyH },
            footer: { x: EDGE, y: footerY, w: innerW, h: FOOTER_H }
        };
    }

    function skinRect(p) {
        return { x: p.x - 3, y: p.y - 3, w: p.w + 6, h: p.h + 6 };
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

    function countText(n) {
        if (n === 0) return 'Nenhuma missão';
        return n === 1 ? '1 missão' : n + ' missões';
    }

    function stripCodes(text) {
        return String(text || '').replace(/\\[A-Za-z]+\[[^\]]*\]/g, '').replace(/\\[{}]/g, '').replace(/\s+/g, ' ').trim();
    }

    // "\i[880]Encomenda" -> 880.
    function iconOf(text) {
        var match = String(text || '').match(/\\I\[(\d+)\]/i);
        return match ? Number(match[1]) : 0;
    }

    // Icone ampliado sem suavizar (pixel art nitida).
    function drawIconCrisp(bitmap, iconIndex, x, y, size) {
        if (!iconIndex) return;
        var ctx = bitmap._context;
        var smooth = ctx.imageSmoothingEnabled;
        ctx.imageSmoothingEnabled = false;
        UI.drawIconScaled(bitmap, iconIndex, x, y, size);
        ctx.imageSmoothingEnabled = smooth;
    }

    // Reduz a fonte ate o texto caber (sem passar de min).
    function fitFont(bitmap, text, maxWidth, size, min) {
        bitmap.fontSize = size;
        while (size > min && bitmap.measureTextWidth(text) > maxWidth) {
            size--;
            bitmap.fontSize = size;
        }
    }

    // Quebra o texto em linhas que cabem em maxWidth (fonte atual do bitmap).
    function wrapLines(bitmap, text, maxWidth) {
        var lines = [];
        var current = '';
        String(text).split(/\s+/).forEach(function (word) {
            if (!word) return;
            var candidate = current ? current + ' ' + word : word;
            if (current && bitmap.measureTextWidth(candidate) > maxWidth) {
                lines.push(current);
                current = word;
            } else {
                current = candidate;
            }
        });
        if (current) lines.push(current);
        return lines;
    }

    // Contador pequeno; right = borda direita.
    function drawBadge(bitmap, text, right, y, strong) {
        bitmap.fontSize = 11;
        var w = Math.max(18, bitmap.measureTextWidth(text) + 10);
        // Texto escuro em 11 px some na fonte pixelada: sempre branco.
        UI.fillRoundRect(bitmap, right - w, y, w, 16, 8,
            strong ? 'rgba(79, 216, 255, 0.50)' : 'rgba(79, 216, 255, 0.22)', strong ? UI.ACCENT : null, 1);
        bitmap.textColor = '#ffffff';
        bitmap.drawText(text, right - w, y, w, 16, 'center');
    }

    // Seta do grupo: para a direita (fechado) ou para baixo (aberto).
    function drawCaret(bitmap, cx, cy, closed, color) {
        var ctx = bitmap._context;
        ctx.save();
        ctx.fillStyle = color;
        ctx.beginPath();
        if (closed) {
            ctx.moveTo(cx - 3, cy - 6);
            ctx.lineTo(cx + 5, cy);
            ctx.lineTo(cx - 3, cy + 6);
        } else {
            ctx.moveTo(cx - 6, cy - 3);
            ctx.lineTo(cx + 6, cy - 3);
            ctx.lineTo(cx, cy + 5);
        }
        ctx.closePath();
        ctx.fill();
        ctx.restore();
        bitmap._setDirty();
    }

    // Marcador de objetivo (circulo) ou recompensa (losango): vazado quando
    // pendente, cheio com check (cumprido) ou X (fracassado / negado).
    function drawMarker(bitmap, cx, cy, state, kind) {
        var color = kind === 'reward' ? UI.GOLD : UI.ACCENT;
        if (state === 'done') color = GOOD;
        if (state === 'failed') color = UI.POWER;
        var ctx = bitmap._context;
        ctx.save();
        ctx.lineWidth = 2;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        if (kind === 'reward') {
            ctx.moveTo(cx, cy - 8);
            ctx.lineTo(cx + 8, cy);
            ctx.lineTo(cx, cy + 8);
            ctx.lineTo(cx - 8, cy);
            ctx.closePath();
        } else {
            ctx.arc(cx, cy, 7, 0, Math.PI * 2);
        }
        if (state === 'open') {
            ctx.strokeStyle = color;
            ctx.stroke();
        } else {
            ctx.fillStyle = color;
            ctx.fill();
            ctx.strokeStyle = UI.DARK_TEXT;
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            if (state === 'done') {
                ctx.moveTo(cx - 3.5, cy);
                ctx.lineTo(cx - 1, cy + 3);
                ctx.lineTo(cx + 4, cy - 3);
            } else {
                ctx.moveTo(cx - 3, cy - 3);
                ctx.lineTo(cx + 3, cy + 3);
                ctx.moveTo(cx + 3, cy - 3);
                ctx.lineTo(cx - 3, cy + 3);
            }
            ctx.stroke();
        }
        ctx.restore();
        bitmap._setDirty();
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

    //=========================================================================
    // Dados das missoes (tudo lido do YEP_QuestJournal)
    //=========================================================================

    var CATEGORY_TEXT = {
        available: 'Available Text',
        completed: 'Completed Text',
        failed: 'Failed Text',
        all: 'All Text'
    };

    function categoryCount(ext) {
        switch (ext) {
        case 'available':
            return $gameSystem.totalQuestsAvailable();
        case 'completed':
            return $gameSystem.totalQuestsCompleted();
        case 'failed':
            return $gameSystem.totalQuestsFailed();
        case 'all':
            return $gameSystem.totalQuestsKnown();
        }
        return 0;
    }

    // "\i[192]Disponiveis (%1)" -> icone 192, nome "Disponiveis".
    function categoryInfo(command) {
        var settings = Yanfly.Param.QuestCategoryWindow;
        var cancel = command.symbol === 'cancel';
        var fmt = String((cancel ? settings['Cancel Text'] : settings[CATEGORY_TEXT[command.ext]]) || command.name || '');
        return {
            ext: command.ext,
            cancel: cancel,
            icon: iconOf(fmt),
            label: stripCodes(fmt.replace(/\(?\s*%1\s*\)?/g, '')),
            count: cancel ? -1 : categoryCount(command.ext)
        };
    }

    // Tipos na ordem do YEP ("\c[6]Missoes Principais"): nome e cor.
    var _types = null;

    function questTypes() {
        if (_types) return _types;
        var list = [];
        try {
            list = JSON.parse(Yanfly.Param.QuestListWindow['Type Order'] || '[]');
        } catch (e) {
            list = [];
        }
        _types = list.map(function (raw) {
            raw = String(raw);
            var color = raw.match(/\\C\[(\d+)\]/i);
            return {
                // ext da linha do tipo no Window_QuestList
                key: raw.replace(/\\C\[(\d+)\]/gi, '').trim(),
                // tipo gravado em $dataQuests
                type: raw.replace(/\\I\[(\d+)\]/gi, '').replace(/\\C\[(\d+)\]/gi, '').trim(),
                label: stripCodes(raw),
                color: color ? Number(color[1]) : -1
            };
        });
        return _types;
    }

    function typeInfo(type) {
        var list = questTypes();
        for (var i = 0; i < list.length; i++) {
            if (list[i].key === type || list[i].type === type) return list[i];
        }
        return { key: type, type: type, label: stripCodes(type), color: -1 };
    }

    function typeColor(win, info) {
        return info.color > 0 ? win.textColor(info.color) : UI.ACCENT;
    }

    function questStatus(questId) {
        $gameSystem.initQuestSettings();
        if ($gameSystem._questsCompleted.contains(questId)) return 'completed';
        if ($gameSystem._questsFailed.contains(questId)) return 'failed';
        return 'available';
    }

    var STATUS = {
        available: { label: 'EM ANDAMENTO', color: UI.ACCENT, fill: 'rgba(79, 216, 255, 0.14)' },
        completed: { label: 'COMPLETA', color: GOOD, fill: 'rgba(157, 255, 176, 0.14)' },
        failed: { label: 'FRACASSADA', color: BAD, fill: 'rgba(255, 122, 122, 0.16)' }
    };

    function difficultyColor(text) {
        var key = stripCodes(text).toLowerCase();
        var names = Object.keys(_difficultyColors);
        for (var i = 0; i < names.length; i++) {
            if (names[i].toLowerCase() === key) return _difficultyColors[names[i]];
        }
        return UI.ACCENT;
    }

    // Linhas das listas do YEP (descricao, objetivos...) estao em JSON.
    function parseLine(raw) {
        if (raw === undefined || raw === null) return '';
        try {
            return String(JSON.parse(raw));
        } catch (e) {
            return String(raw);
        }
    }

    // As quebras (\n e <br>) foram feitas para a janela antiga, mais larga.
    // Aqui o texto e redistribuido: so continua quebrando a linha depois de
    // fim de frase (". ! ? : )").
    function flowText(text) {
        text = String(text || '').replace(/\r/g, '');
        text = text.replace(/[ \t]*(?:<br>|\n)[ \t]*/gi, '<dtbr>').replace(/(?:<dtbr>)+/g, '<dtbr>');
        text = text.replace(/([.!?:)])<dtbr>/g, '$1<br>').replace(/<dtbr>/g, ' ');
        return text.replace(/[ \t]{2,}/g, ' ').trim();
    }

    //=========================================================================
    // Window_DTQuestCategories — abas com icone, nome e contador
    //=========================================================================

    function Window_DTQuestCategories() {
        this.initialize.apply(this, arguments);
    }

    Window_DTQuestCategories.prototype = Object.create(Window_QuestCategories.prototype);
    Window_DTQuestCategories.prototype.constructor = Window_DTQuestCategories;

    Window_DTQuestCategories.prototype.initialize = function (x, y, width) {
        this._dtWidth = width;
        Window_QuestCategories.prototype.initialize.call(this);
        this.move(x, y, width, this.windowHeight());
        UI.skinWindow(this);
        attachGlow(this);
    };

    Window_DTQuestCategories.prototype.windowWidth = function () {
        return this._dtWidth || Graphics.boxWidth - 32;
    };

    Window_DTQuestCategories.prototype.windowHeight = function () {
        return this.fittingHeight(1);
    };

    Window_DTQuestCategories.prototype.numVisibleRows = function () {
        return 1;
    };

    Window_DTQuestCategories.prototype.maxCols = function () {
        return Math.max(1, this.maxItems());
    };

    Window_DTQuestCategories.prototype.lineHeight = function () {
        return TAB_ROW_H;
    };

    Window_DTQuestCategories.prototype.standardPadding = function () {
        return 8;
    };

    Window_DTQuestCategories.prototype.spacing = function () {
        return 6;
    };

    Window_DTQuestCategories.prototype.textPadding = function () {
        return Window_Base.prototype.textPadding.call(this);
    };

    Window_DTQuestCategories.prototype.standardFontFace = function () {
        return Window_Base.prototype.standardFontFace.call(this);
    };

    Window_DTQuestCategories.prototype.standardFontSize = function () {
        return Window_Base.prototype.standardFontSize.call(this);
    };

    Window_DTQuestCategories.prototype.updateCursor = function () {
        this.setCursorRect(0, 0, 0, 0);
    };

    Window_DTQuestCategories.prototype.update = function () {
        Window_QuestCategories.prototype.update.call(this);
        updateGlow(this, 1, 2);
    };

    Window_DTQuestCategories.prototype.select = function (index) {
        var last = this.index();
        Window_QuestCategories.prototype.select.call(this, index);
        redrawSelection(this, last, index);
    };

    // A aba atual muda de estilo quando a lista assume o controle.
    Window_DTQuestCategories.prototype.activate = function () {
        Window_QuestCategories.prototype.activate.call(this);
        this.redrawCurrent();
    };

    Window_DTQuestCategories.prototype.deactivate = function () {
        Window_QuestCategories.prototype.deactivate.call(this);
        this.redrawCurrent();
    };

    Window_DTQuestCategories.prototype.redrawCurrent = function () {
        var index = this.index();
        if (this.contents && index >= 0 && index < this.maxItems()) this.redrawItem(index);
    };

    // Categoria vazia: nada para abrir.
    Window_DTQuestCategories.prototype.isCurrentItemEnabled = function () {
        var command = this._list[this.index()];
        if (command && command.symbol === 'category') return categoryCount(command.ext) > 0;
        return Window_QuestCategories.prototype.isCurrentItemEnabled.call(this);
    };

    Window_DTQuestCategories.prototype.drawItem = function (index) {
        var command = this._list[index];
        if (!command) return;
        var info = categoryInfo(command);
        var rect = this.itemRect(index);
        var c = this.contents;
        var current = index === this.index();
        var x = rect.x + 1;
        var y = rect.y + 2;
        var w = rect.width - 2;
        var h = rect.height - 4;
        var fill = 'rgba(255, 255, 255, 0.05)';
        if (current) fill = this.active ? 'rgba(79, 216, 255, 0.22)' : 'rgba(79, 216, 255, 0.12)';
        UI.fillRoundRect(c, x, y, w, h, 10, fill, current ? UI.ACCENT_SOFT : 'rgba(255, 255, 255, 0.08)', 1.5);
        // Aba aberta enquanto a lista esta ativa: tracinho embaixo.
        if (current && !this.active) UI.fillRoundRect(c, x + w / 2 - 16, y + h - 4, 32, 3, 1.5, UI.ACCENT, null);

        var badgeW = info.count > 0 ? 30 : 0;
        var iconW = info.icon ? 30 : 0;
        var labelMax = w - iconW - badgeW - 16;
        fitFont(c, info.label, labelMax, 15, 11);
        var lw = Math.min(labelMax, c.measureTextWidth(info.label));
        var sx = x + Math.max(8, Math.floor((w - badgeW - iconW - lw) / 2));
        var empty = info.count === 0;
        c.paintOpacity = empty && !current ? 110 : 255;
        if (info.icon) UI.drawIconScaled(c, info.icon, sx, y + (h - 24) / 2, 24);
        c.paintOpacity = 255;
        c.textColor = current ? '#ffffff' : (empty ? UI.MUTED : '#c9d6e3');
        c.drawText(info.label, sx + iconW, y, lw + 2, h);
        if (info.count > 0) drawBadge(c, String(info.count), x + w - 8, y + (h - 16) / 2, current);
        this.resetFontSettings();
    };

    //=========================================================================
    // Window_DTQuestList — grupos por tipo e missoes em "chips"
    //=========================================================================

    function Window_DTQuestList() {
        this.initialize.apply(this, arguments);
    }

    Window_DTQuestList.prototype = Object.create(Window_QuestList.prototype);
    Window_DTQuestList.prototype.constructor = Window_DTQuestList;

    // Sem janela de titulo: o titulo fica no painel de detalhes.
    Window_DTQuestList.prototype.initialize = function (categoryWindow, dataWindow, rect) {
        this._dtRect = rect;
        this._dtSwitchCategory = null;
        Window_QuestList.prototype.initialize.call(this, categoryWindow, dataWindow, null);
        this.move(rect.x, rect.y, rect.w, rect.h);
        UI.skinWindow(this);
        attachCorners(this);
        attachGlow(this);
    };

    Window_DTQuestList.prototype.windowWidth = function () {
        return this._dtRect.w;
    };

    Window_DTQuestList.prototype.windowHeight = function () {
        return this._dtRect.h;
    };

    Window_DTQuestList.prototype.standardPadding = function () {
        return 10;
    };

    Window_DTQuestList.prototype.lineHeight = function () {
        return ROW_H;
    };

    Window_DTQuestList.prototype.textPadding = function () {
        return Window_Base.prototype.textPadding.call(this);
    };

    Window_DTQuestList.prototype.standardFontFace = function () {
        return Window_Base.prototype.standardFontFace.call(this);
    };

    Window_DTQuestList.prototype.standardFontSize = function () {
        return Window_Base.prototype.standardFontSize.call(this);
    };

    // O RS_MessageAlign ignoraria o x pedido no drawTextEx.
    Window_DTQuestList.prototype.processAlign = function () {
    };

    Window_DTQuestList.prototype.updateCursor = function () {
        this.setCursorRect(0, 0, 0, 0);
    };

    Window_DTQuestList.prototype.update = function () {
        Window_QuestList.prototype.update.call(this);
        updateGlow(this, 2, 3);
    };

    Window_DTQuestList.prototype.select = function (index) {
        var last = this.index();
        Window_QuestList.prototype.select.call(this, index);
        redrawSelection(this, last, index);
    };

    Window_DTQuestList.prototype.setCategorySwitcher = function (fn) {
        this._dtSwitchCategory = fn;
    };

    // A lista tem uma coluna so: Esquerda/Direita trocam de categoria.
    Window_DTQuestList.prototype.processCursorMove = function () {
        if (this.isOpenAndActive() && this._dtSwitchCategory) {
            var dir = 0;
            if (Input.isRepeated('right')) dir = 1;
            else if (Input.isRepeated('left')) dir = -1;
            if (dir !== 0) {
                this._dtSwitchCategory(dir, true);
                return;
            }
        }
        Window_QuestList.prototype.processCursorMove.call(this);
    };

    // Confirmar numa missao so passa o controle aos detalhes quando o texto
    // precisa de rolagem.
    Window_DTQuestList.prototype.isCurrentItemEnabled = function () {
        if (this._mode === 'Quest' && this.currentSymbol() === 'quest' && this._dataWindow) {
            return this._dataWindow.maxScrollY() > 0;
        }
        return Window_QuestList.prototype.isCurrentItemEnabled.call(this);
    };

    Window_DTQuestList.prototype.selectFirstQuest = function () {
        for (var i = 0; i < this._list.length; i++) {
            if (this._list[i].symbol === 'quest') {
                this.select(i);
                return;
            }
        }
        this.select(0);
    };

    Window_DTQuestList.prototype.refresh = function () {
        Window_QuestList.prototype.refresh.call(this);
        var count = this.maxItems();
        if (count === 0) this.drawEmpty();
        if (this.index() >= count && this.index() > 0) this.select(Math.max(0, count - 1));
    };

    Window_DTQuestList.prototype.drawEmpty = function () {
        var c = this.contents;
        c.fontSize = 15;
        c.textColor = UI.MUTED;
        c.drawText('Nenhuma missão', 0, Math.floor(c.height / 2) - 26, c.width, 26, 'center');
        c.drawText('nesta categoria.', 0, Math.floor(c.height / 2), c.width, 26, 'center');
        this.resetFontSettings();
    };

    Window_DTQuestList.prototype.drawItem = function (index) {
        var command = this._list[index];
        if (!command) return;
        if (command.symbol === 'type') {
            this.drawTypeRow(index, command);
        } else if (command.symbol === 'quest') {
            this.drawQuestRow(index, command);
        } else {
            this.drawCommandRow(index, command);
        }
        this.resetFontSettings();
    };

    // Cabecalho do grupo: seta, nome na cor do tipo e quantidade.
    Window_DTQuestList.prototype.drawTypeRow = function (index, command) {
        var rect = this.itemRect(index);
        var c = this.contents;
        var selected = index === this.index();
        var info = typeInfo(command.ext);
        var color = typeColor(this, info);
        var x = rect.x + 2;
        var y = rect.y + 3;
        var w = rect.width - 4;
        var h = rect.height - 6;
        if (selected) UI.fillRoundRect(c, x, y, w, h, 10, 'rgba(79, 216, 255, 0.14)', UI.ACCENT_SOFT, 1.5);
        else c.fillRect(x + 8, y + h - 1, w - 16, 1, 'rgba(255, 255, 255, 0.10)');
        drawCaret(c, x + 14, y + h / 2, this._closedQuestTypes.contains(command.ext), color);
        var count = $gameSystem.getTypeQuests(this._currentCategory, command.ext).length;
        var right = x + w - 8;
        right -= UI.drawPill(c, String(count), right, y + (h - 20) / 2, 20,
            'rgba(255, 255, 255, 0.06)', 'rgba(255, 255, 255, 0.18)', UI.MUTED, 12, true) + 8;
        var tx = x + 28;
        var label = info.label.toUpperCase();
        fitFont(c, label, right - tx, 14, 11);
        c.textColor = color;
        c.drawText(label, tx, y, right - tx, h);
    };

    Window_DTQuestList.prototype.drawQuestRow = function (index, command) {
        var questId = command.ext;
        var quest = $dataQuests[questId];
        if (!quest) return;
        var rect = this.itemRect(index);
        var c = this.contents;
        var selected = index === this.index();
        var indent = this.showType() ? TYPE_INDENT : 0;
        var x = rect.x + 2 + indent;
        var y = rect.y + 3;
        var w = rect.width - 4 - indent;
        var h = rect.height - 6;
        UI.fillRoundRect(c, x, y, w, h, 10,
            selected ? 'rgba(79, 216, 255, 0.20)' : 'rgba(255, 255, 255, 0.05)',
            selected ? UI.ACCENT_SOFT : 'rgba(255, 255, 255, 0.08)', 1.5);
        // Faixa na cor do tipo.
        UI.fillRoundRect(c, x + 5, y + 8, 3, h - 16, 1.5, typeColor(this, typeInfo(quest.type)), null);

        var status = questStatus(questId);
        c.paintOpacity = status === 'failed' ? 130 : 255;
        var icon = iconOf(quest.name);
        if (icon) this.drawIcon(icon, x + 13, y + (h - Window_Base._iconHeight) / 2);
        c.paintOpacity = 255;

        // No Acervo: check (completa) ou X (fracassada), como nos objetivos.
        var right = x + w - 10;
        if (this._currentCategory === 'all' && status !== 'available') {
            drawMarker(c, right - 8, y + h / 2, status === 'completed' ? 'done' : 'failed', 'objective');
            right -= 24;
        }
        var tx = x + (icon ? 52 : 16);
        var avail = Math.max(40, right - tx);
        var name = stripCodes(quest.name);
        c.textColor = status === 'failed' ? UI.MUTED : (selected ? '#ffffff' : '#d8e4f0');
        // Nome longo: duas linhas menores em vez de texto achatado.
        fitFont(c, name, avail, 17, 14);
        if (c.measureTextWidth(name) <= avail) {
            c.drawText(name, tx, y, avail, h);
            return;
        }
        c.fontSize = 13;
        var lines = wrapLines(c, name, avail);
        if (lines.length === 2) {
            c.drawText(lines[0], tx, y + h / 2 - 17, avail, 17);
            c.drawText(lines[1], tx, y + h / 2, avail, 17);
        } else {
            c.drawText(name, tx, y, avail, h);
        }
    };

    // Comandos extras do YEP (modo "Extra": Abrir / Cancelar).
    Window_DTQuestList.prototype.drawCommandRow = function (index, command) {
        var rect = this.itemRect(index);
        var c = this.contents;
        var selected = index === this.index();
        UI.fillRoundRect(c, rect.x + 2, rect.y + 3, rect.width - 4, rect.height - 6, 10,
            selected ? 'rgba(79, 216, 255, 0.20)' : 'rgba(255, 255, 255, 0.05)',
            selected ? UI.ACCENT_SOFT : 'rgba(255, 255, 255, 0.08)', 1.5);
        this.changePaintOpacity(this.isCommandEnabled(index));
        this.drawTextEx(command.name, rect.x + 12, rect.y + (rect.height - 34) / 2);
        this.changePaintOpacity(true);
    };

    //=========================================================================
    // Window_DTQuestDetail — missao (no lugar do Window_QuestData e do
    // Window_QuestTitle) ou resumo da categoria. Rola quando nao cabe.
    //=========================================================================

    function Window_DTQuestDetail() {
        this.initialize.apply(this, arguments);
    }

    Window_DTQuestDetail.prototype = Object.create(Window_QuestData.prototype);
    Window_DTQuestDetail.prototype.constructor = Window_DTQuestDetail;

    Window_DTQuestDetail.prototype.initialize = function (rect) {
        this._dtRect = rect;
        this._dtContentsH = 0;
        this._dtCategoryWindow = null;
        this._dtListWindow = null;
        this._dtOverviewKey = null;
        this._dtScrollKey = null;
        this._dtTextY = 0;
        this._dtTextColor = null;
        this._dtFontSize = 0;
        Window_QuestData.prototype.initialize.call(this);
        this.move(rect.x, rect.y, rect.w, rect.h);
        UI.skinWindow(this);
        attachCorners(this);
        this.createScrollbar();
    };

    Window_DTQuestDetail.prototype.windowWidth = function () {
        return this._dtRect.w;
    };

    Window_DTQuestDetail.prototype.windowHeight = function () {
        return this._dtRect.h;
    };

    Window_DTQuestDetail.prototype.standardPadding = function () {
        return DETAIL_PAD;
    };

    Window_DTQuestDetail.prototype.lineHeight = function () {
        return Window_Base.prototype.lineHeight.call(this);
    };

    Window_DTQuestDetail.prototype.textPadding = function () {
        return Window_Base.prototype.textPadding.call(this);
    };

    Window_DTQuestDetail.prototype.standardFontFace = function () {
        return Window_Base.prototype.standardFontFace.call(this);
    };

    Window_DTQuestDetail.prototype.standardFontSize = function () {
        return this._dtFontSize || TEXT_SIZE;
    };

    Window_DTQuestDetail.prototype.normalColor = function () {
        return this._dtTextColor || Window_Base.prototype.normalColor.call(this);
    };

    Window_DTQuestDetail.prototype.processAlign = function () {
    };

    Window_DTQuestDetail.prototype.wordwrapWidth = function () {
        return this.contents.width - MARGIN;
    };

    Window_DTQuestDetail.prototype.dtInnerHeight = function () {
        return this.height - this.standardPadding() * 2;
    };

    // O contents cresce ate caber o texto todo; a janela mostra uma parte.
    Window_DTQuestDetail.prototype.contentsHeight = function () {
        return Math.max(this.dtInnerHeight(), this._dtContentsH || 0);
    };

    Window_DTQuestDetail.prototype.maxScrollY = function () {
        return this.contents ? Math.max(0, this.contents.height - this.dtInnerHeight()) : 0;
    };

    Window_DTQuestDetail.prototype.scrollOriginDown = function (speed) {
        this.origin.y = Math.min(this.maxScrollY(), this.origin.y + speed);
    };

    // Barra de rolagem propria no lugar das setas do windowskin.
    Window_DTQuestDetail.prototype.updateArrows = function () {
        this.upArrowVisible = false;
        this.downArrowVisible = false;
    };

    Window_DTQuestDetail.prototype.showArrows = function () {
        this.updateArrows();
    };

    Window_DTQuestDetail.prototype.setDTSources = function (categoryWindow, listWindow) {
        this._dtCategoryWindow = categoryWindow;
        this._dtListWindow = listWindow;
        this.refresh();
    };

    // Sem a espera do YEP ("Load Delay"): o painel acompanha o cursor.
    Window_DTQuestDetail.prototype.setQuestId = function (questId) {
        questId = questId || 0;
        if (this._questId === questId) return;
        this._questId = questId;
        this._countdown = 0;
        this.refresh();
    };

    Window_DTQuestDetail.prototype.update = function () {
        Window_QuestData.prototype.update.call(this);
        if (!this._questId && this.overviewKey() !== this._dtOverviewKey) this.refresh();
        // Borda acesa enquanto o painel tem o controle.
        var stroke = this.active ? UI.ACCENT : UI.ACCENT_SOFT;
        if (this._dtPanel && this._dtSkinStroke !== stroke) {
            this._dtSkinStroke = stroke;
            this._dtPanel._w = -1;
        }
        this.updateScrollbar(false);
    };

    Window_DTQuestDetail.prototype.overviewKey = function () {
        var cat = this._dtCategoryWindow;
        return (cat ? cat.index() : -1) + '|' + this.currentListType();
    };

    Window_DTQuestDetail.prototype.currentListType = function () {
        var list = this._dtListWindow;
        return list && list.currentSymbol() === 'type' ? list.currentExt() : '';
    };

    // Desenha uma vez; se o texto passou do contents (ou sobrou espaco),
    // ajusta a altura e desenha de novo.
    Window_DTQuestDetail.prototype.refresh = function () {
        if (!this.contents) return;
        var target = Math.max(this.dtInnerHeight(), Math.ceil(this.drawDetail()));
        if (target !== this.contents.height) {
            this._dtContentsH = target;
            this.createContents();
            this.drawDetail();
        }
        this.origin.y = 0;
        this._dtOverviewKey = this.overviewKey();
        this.updateScrollbar(true);
    };

    Window_DTQuestDetail.prototype.drawDetail = function () {
        this.contents.clear();
        var quest = this._questId > 0 ? $dataQuests[this._questId] : null;
        var bottom = quest ? this.drawQuest(quest) : this.drawOverview();
        this._dtTextColor = null;
        this._dtFontSize = 0;
        this.resetFontSettings();
        return bottom;
    };

    // Icones no meio do texto (\i[n]) menores, para caberem na linha.
    // _checkWordWrapMode: o YEP_MessageCore esta so medindo uma palavra.
    Window_DTQuestDetail.prototype.processDrawIcon = function (iconIndex, textState) {
        if (!this._checkWordWrapMode) {
            var h = textState.height || this.lineHeight();
            UI.drawIconScaled(this.contents, iconIndex, textState.x + 1, textState.y + Math.floor((h - INLINE_ICON) / 2), INLINE_ICON);
        }
        textState.x += INLINE_ICON + 4;
    };

    // Guarda onde o texto terminou (o drawTextEx so devolve a largura).
    Window_DTQuestDetail.prototype.processNewLine = function (textState) {
        Window_QuestData.prototype.processNewLine.call(this, textState);
        if (!this._checkWordWrapMode) this._dtTextY = Math.max(this._dtTextY, textState.y);
    };

    // Texto com codigos e quebra automatica; devolve o y logo abaixo dele.
    Window_DTQuestDetail.prototype.drawFlow = function (text, x, y) {
        this._dtTextY = y;
        this.drawTextEx('<WordWrap>' + text, x, y);
        return this._dtTextY + this.standardFontSize() + 8;
    };

    Window_DTQuestDetail.prototype.drawSectionTitle = function (text, y, right) {
        var c = this.contents;
        c.fontSize = 13;
        c.textColor = UI.ACCENT;
        c.drawText(text, MARGIN, y, c.width - MARGIN * 2, 18);
        if (right) {
            c.textColor = UI.MUTED;
            c.drawText(right, MARGIN, y, c.width - MARGIN * 2, 18, 'right');
        }
        return y + 22;
    };

    Window_DTQuestDetail.prototype.drawDivider = function (y) {
        this.contents.fillRect(MARGIN, y, this.contents.width - MARGIN * 2, 1, 'rgba(255, 255, 255, 0.14)');
        return y + 11;
    };

    // "De" / "Local": rotulo a esquerda, valor a direita do rotulo.
    Window_DTQuestDetail.prototype.drawInfoChip = function (label, value, y) {
        var text = stripCodes(value);
        if (!text) return y;
        var c = this.contents;
        var w = c.width - MARGIN * 2;
        UI.fillRoundRect(c, MARGIN, y, w, 28, 8, 'rgba(255, 255, 255, 0.06)', 'rgba(255, 255, 255, 0.14)', 1.5);
        c.fontSize = 13;
        c.textColor = UI.MUTED;
        c.drawText(label, MARGIN + 10, y, 60, 28);
        fitFont(c, text, w - 82, 15, 12);
        c.textColor = '#ffffff';
        c.drawText(text, MARGIN + 72, y, w - 82, 28);
        return y + 34;
    };

    Window_DTQuestDetail.prototype.drawQuest = function (quest) {
        var c = this.contents;
        var questId = this._questId;
        var L = MARGIN;
        var status = STATUS[questStatus(questId)];
        var type = typeInfo(quest.type);
        var y = 4;
        var box = 76;
        UI.fillRoundRect(c, L, y, box, box, 16, 'rgba(79, 216, 255, 0.10)', UI.ACCENT_SOFT, 2);
        drawIconCrisp(c, iconOf(quest.name) || _headerIcon, L + 6, y + 6, 64);

        var tx = L + box + 14;
        var tw = c.width - L - tx;
        var sw = UI.drawPill(c, status.label, c.width - L, y + 2, 20, status.fill, status.color, status.color, 11, true);
        c.fontSize = 13;
        c.textColor = typeColor(this, type);
        c.drawText(type.label.toUpperCase(), tx, y + 2, tw - sw - 8, 20);
        var name = stripCodes(quest.name);
        fitFont(c, name, tw, 22, 15);
        c.textColor = '#ffffff';
        c.drawText(name, tx, y + 24, tw, 30);
        if (stripCodes(quest.difficulty)) {
            var dc = difficultyColor(quest.difficulty);
            UI.drawPill(c, 'Nível: ' + stripCodes(quest.difficulty), tx, y + 56, 20, 'rgba(255, 255, 255, 0.06)', dc, dc, 12, false);
        }

        y += box + 10;
        y = this.drawInfoChip('De', quest.from, y);
        y = this.drawInfoChip('Local', quest.location, y);
        y = this.drawDivider(y + 2);

        var description = flowText(parseLine(quest.description[$gameSystem.getQuestDescriptionIndex(questId)]));
        if (description) {
            y = this.drawSectionTitle('DESCRIÇÃO', y);
            y = this.drawFlow(description, L, y) + 10;
        }
        y = this.drawObjectives(quest, y);
        y = this.drawRewards(quest, y);

        var subtext = flowText(parseLine(quest.subtext[$gameSystem.getQuestSubtextIndex(questId)]));
        if (subtext) {
            var top = y + 2;
            this._dtFontSize = 15;
            this._dtTextColor = UI.MUTED;
            var end = this.drawFlow(subtext, L + 14, top + 2);
            this._dtFontSize = 0;
            this._dtTextColor = null;
            UI.fillRoundRect(c, L + 2, top, 3, end - top, 1.5, UI.ACCENT_SOFT, null);
            y = end + 8;
        }
        return y + 4;
    };

    Window_DTQuestDetail.prototype.drawObjectives = function (quest, y) {
        var questId = this._questId;
        var ids = $gameSystem.getQuestObjectives(questId).filter(function (objId) {
            return !!parseLine(quest.objectives[objId]);
        });
        if (ids.length === 0) return y;
        var states = ids.map(function (objId) {
            var key = $gameSystem.getQuestObjectiveStatus(questId, objId);
            if (key === 'Completed Objective') return 'done';
            return key === 'Failed Objective' ? 'failed' : 'open';
        });
        var done = states.filter(function (state) {
            return state === 'done';
        }).length;
        y = this.drawSectionTitle('OBJETIVOS', y, done + '/' + ids.length);
        ids.forEach(function (objId, i) {
            y = this.drawEntry(parseLine(quest.objectives[objId]), states[i], 'objective', y);
        }, this);
        return y + 6;
    };

    Window_DTQuestDetail.prototype.drawRewards = function (quest, y) {
        var questId = this._questId;
        var ids = $gameSystem.getQuestRewards(questId).filter(function (rewardId) {
            return !!parseLine(quest.rewards[rewardId]);
        });
        if (ids.length === 0) return y;
        y = this.drawSectionTitle('RECOMPENSAS', y);
        ids.forEach(function (rewardId) {
            var state = 'open';
            if ($gameSystem.isQuestRewardClaimed(questId, rewardId)) state = 'done';
            else if ($gameSystem.isQuestRewardDenied(questId, rewardId)) state = 'failed';
            y = this.drawEntry(parseLine(quest.rewards[rewardId]), state, 'reward', y);
        }, this);
        return y + 6;
    };

    // Uma linha de objetivo/recompensa: marcador e texto com quebra.
    Window_DTQuestDetail.prototype.drawEntry = function (text, state, kind, y) {
        var lineH = this.standardFontSize() + 8;
        drawMarker(this.contents, MARGIN + 9, y + lineH / 2, state, kind);
        // Cumprido / fracassado: a cor da situacao vale mais que o \c[n].
        if (state !== 'open') text = text.replace(/\\C\[\d+\]/gi, '');
        if (state === 'done') this._dtTextColor = UI.MUTED;
        if (state === 'failed') this._dtTextColor = BAD;
        var bottom = this.drawFlow(flowText(text), MARGIN + 26, y);
        this._dtTextColor = null;
        return bottom + 4;
    };

    // Resumo da categoria: icone, nome, quantidade e missoes por tipo.
    Window_DTQuestDetail.prototype.drawOverview = function () {
        var height = this.dtInnerHeight();
        var cat = this._dtCategoryWindow;
        var index = cat ? cat.index() : -1;
        var command = cat && index >= 0 ? cat._list[index] : null;
        if (!command || command.symbol !== 'category') return height;
        var info = categoryInfo(command);
        var c = this.contents;
        var L = MARGIN;
        var w = c.width - L * 2;
        c.fontSize = 13;
        c.textColor = UI.ACCENT;
        c.drawText('CATEGORIA', L, 4, w, 18);
        c.textColor = UI.MUTED;
        c.drawText(pad2(index + 1) + ' / ' + pad2(cat.maxItems()), L, 4, w, 18, 'right');

        var box = 96;
        var bx = Math.floor((c.width - box) / 2);
        var by = 32;
        UI.fillRoundRect(c, bx, by, box, box, 22, 'rgba(79, 216, 255, 0.10)', UI.ACCENT_SOFT, 2);
        c.paintOpacity = info.count > 0 ? 255 : 140;
        drawIconCrisp(c, info.icon, bx + 16, by + 16, 64);
        c.paintOpacity = 255;
        fitFont(c, info.label, w, 26, 18);
        c.textColor = '#ffffff';
        c.drawText(info.label, L, by + box + 10, w, 34, 'center');
        c.fontSize = 16;
        c.textColor = UI.MUTED;
        c.drawText(countText(info.count), L, by + box + 44, w, 24, 'center');

        var list = this._dtListWindow;
        if (info.count === 0 || !list || !list.showType()) return height;
        var y = this.drawDivider(by + box + 80);
        var current = this.currentListType();
        y = this.drawSectionTitle('POR TIPO', y);
        questTypes().forEach(function (type) {
            var count = $gameSystem.getTypeQuests(info.ext, type.key).length;
            if (count === 0 || y + 28 > height) return;
            var on = type.key === current;
            UI.fillRoundRect(c, L, y, w, 28, 8, on ? 'rgba(79, 216, 255, 0.16)' : 'rgba(255, 255, 255, 0.06)',
                on ? UI.ACCENT_SOFT : 'rgba(255, 255, 255, 0.14)', 1.5);
            UI.fillRoundRect(c, L + 7, y + 7, 3, 14, 1.5, typeColor(this, type), null);
            fitFont(c, type.label, w - 70, 15, 12);
            c.textColor = '#ffffff';
            c.drawText(type.label, L + 18, y, w - 70, 28);
            c.fontSize = 16;
            c.textColor = UI.ACCENT;
            c.drawText(String(count), L + 18, y, w - 30, 28, 'right');
            y += 32;
        }, this);
        return height;
    };

    Window_DTQuestDetail.prototype.createScrollbar = function () {
        this._dtScrollbar = new Sprite(new Bitmap(4, Math.max(1, this.height - 40)));
        this._dtScrollbar.x = this.width - 10;
        this._dtScrollbar.y = 20;
        this.addChild(this._dtScrollbar);
        this.updateScrollbar(true);
    };

    Window_DTQuestDetail.prototype.updateScrollbar = function (force) {
        var bar = this._dtScrollbar;
        if (!bar) return;
        var max = this.maxScrollY();
        var key = this.origin.y + '|' + max + '|' + (this.active ? 1 : 0);
        if (!force && key === this._dtScrollKey) return;
        this._dtScrollKey = key;
        var b = bar.bitmap;
        b.clear();
        if (max <= 0) return;
        var trackH = b.height;
        var thumbH = Math.max(24, Math.round(trackH * this.dtInnerHeight() / this.contents.height));
        var thumbY = Math.round((trackH - thumbH) * Math.min(1, this.origin.y / max));
        UI.fillRoundRect(b, 0, 0, 4, trackH, 2, 'rgba(255, 255, 255, 0.10)', null);
        UI.fillRoundRect(b, 0, thumbY, 4, thumbH, 2, this.active ? UI.ACCENT : UI.ACCENT_SOFT, null);
    };

    //=========================================================================
    // Scene_Quest — fundo, cabecalho, abas, lista, detalhes, rodape e
    // animacoes (a logica continua a do YEP_QuestJournal)
    //=========================================================================

    var _Scene_Quest_create = Scene_Quest.prototype.create;
    Scene_Quest.prototype.create = function () {
        this._dtLayout = makeLayout();
        _Scene_Quest_create.call(this);
        this._dtFrame = 0;
        this._dtFade = 1;
        this._dtOutro = null;
        this._dtHeaderKey = null;
        this._dtHintText = null;
        this.createDTBackground();
        this.createDTHeader();
        this.createDTFooter();
        this.createDTScanline();
        this._dtBase = {
            tabsY: this._categoryWindow.y,
            listX: this._listWindow.x,
            detailX: this._dataWindow.x
        };
    };

    var _Scene_Quest_start = Scene_Quest.prototype.start;
    Scene_Quest.prototype.start = function () {
        _Scene_Quest_start.call(this);
        this._dtHeader.refresh();
    };

    Scene_Quest.prototype.createDataWindow = function () {
        this._dataWindow = new Window_DTQuestDetail(skinRect(this._dtLayout.detail));
        this._dataWindow.setHandler('cancel', this.onDataCancel.bind(this));
        this.addWindow(this._dataWindow);
    };

    // O titulo da missao fica no painel de detalhes.
    Scene_Quest.prototype.createTitleWindow = function () {
        this._titleWindow = null;
    };

    Scene_Quest.prototype.createCategoryWindow = function () {
        var r = skinRect(this._dtLayout.tabs);
        var win = new Window_DTQuestCategories(r.x, r.y, r.w);
        win.setHandler('cancel', this.onCategoryCancel.bind(this));
        win.setHandler('category', this.onCategoryOk.bind(this));
        var remembered = $gameTemp._dtQuestCategory;
        var last = remembered && categoryCount(remembered) > 0 ? win.findExt(remembered) : -1;
        if (last > 0) win.select(last);
        this._categoryWindow = win;
        this.addWindow(win);
    };

    Scene_Quest.prototype.createListWindow = function () {
        var win = new Window_DTQuestList(this._categoryWindow, this._dataWindow, skinRect(this._dtLayout.list));
        win.setHandler('cancel', this.onListCancel.bind(this));
        win.setHandler('type', this.onListTypeToggle.bind(this));
        win.setHandler('quest', this.onListQuest.bind(this));
        win.setHandler('readQuest', this.dataWindowActivate.bind(this));
        win.setHandler('pageup', this.dtSwitchCategory.bind(this, -1, false));
        win.setHandler('pagedown', this.dtSwitchCategory.bind(this, 1, false));
        win.setCategorySwitcher(this.dtSwitchCategory.bind(this));
        win.setCategoryType(this._categoryWindow.currentExt());
        this._listWindow = win;
        this.addWindow(win);
        this._dataWindow.setDTSources(this._categoryWindow, win);
    };

    // Ao entrar na lista, o cursor vai para a primeira missao (e nao para o
    // cabecalho do primeiro grupo).
    Scene_Quest.prototype.onCategoryOk = function () {
        var list = this._listWindow;
        list.activate();
        if (list.index() < 0) list.selectFirstQuest();
    };

    // De volta as abas, o painel mostra o resumo da categoria.
    Scene_Quest.prototype.onListCancel = function () {
        var list = this._listWindow;
        if (list._mode === 'Extra') {
            list.setMode('Quest');
            return;
        }
        list.deselect();
        this._categoryWindow.activate();
    };

    // Troca de categoria direto da lista (Esquerda/Direita, Q/W).
    Scene_Quest.prototype.dtSwitchCategory = function (dir, playSound) {
        var cat = this._categoryWindow;
        var list = this._listWindow;
        var n = cat.maxItems();
        var index = cat.index();
        for (var i = 0; i < n; i++) {
            index = (index + dir + n) % n;
            if (cat.commandSymbol(index) === 'category') break;
        }
        if (index === cat.index() || list._mode === 'Extra') {
            list.activate();
            return;
        }
        if (playSound) SoundManager.playCursor();
        // Desativada antes: o setCategoryType do YEP chama update() da lista,
        // que leria a mesma tecla de novo.
        list.deactivate();
        cat.select(index);
        list.setCategoryType(cat.currentExt());
        list.activate();
        list.selectFirstQuest();
    };

    Scene_Quest.prototype.createDTBackground = function () {
        this._dtDimmer = UI.createMenuBackdrop();
        this.addChildAt(this._dtDimmer, this.getChildIndex(this._windowLayer));
    };

    Scene_Quest.prototype.createDTHeader = function () {
        var scene = this;
        this._dtHeader = new UI.Window_DTMenuHeader(16, 12, Graphics.boxWidth - 32, HEADER_H, {
            icon: _headerIcon,
            tag: 'D-TERMINAL · DIÁRIO DE MISSÕES',
            title: stripCodes(Yanfly.Param.QuestCmdName) || 'Missões',
            subtitle: function () {
                return scene.dtHeaderSubtitle();
            },
            right: function () {
                return scene.dtHeaderRight();
            }
        });
        this.addChildAt(this._dtHeader, this.getChildIndex(this._windowLayer));
    };

    Scene_Quest.prototype.dtHeaderSubtitle = function () {
        var cat = this._categoryWindow;
        var command = cat && cat.index() >= 0 ? cat._list[cat.index()] : null;
        if (!command || command.symbol !== 'category') return '';
        var info = categoryInfo(command);
        return info.label + '  ·  ' + countText(info.count);
    };

    Scene_Quest.prototype.dtHeaderRight = function () {
        var known = $gameSystem.totalQuestsKnown();
        if (known === 0) return [];
        return [{ text: $gameSystem.totalQuestsCompleted() + ' de ' + known + ' completas' }];
    };

    Scene_Quest.prototype.updateDTHeader = function () {
        var key = this.dtHeaderSubtitle() + '|' + $gameSystem.totalQuestsCompleted() + '|' + $gameSystem.totalQuestsKnown();
        if (key === this._dtHeaderKey) return;
        this._dtHeaderKey = key;
        this._dtHeader.refresh();
    };

    // Barra fina no rodape com um ponto piscando e a dica de controles.
    Scene_Quest.prototype.createDTFooter = function () {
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

    Scene_Quest.prototype.setDTHint = function (text) {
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

    Scene_Quest.prototype.dtHintText = function () {
        var data = this._dataWindow;
        var list = this._listWindow;
        if (data.active) {
            return data.maxScrollY() > 0 ? 'Cima / Baixo: rolar      Cancelar: voltar' : 'Cancelar: voltar';
        }
        if (list.active) {
            if (list.currentSymbol() === 'type') {
                return 'Cima / Baixo: escolher      Esq. / Dir.: categoria      Confirmar: abrir/fechar      Cancelar: voltar';
            }
            if (list.currentSymbol() === 'quest' && data.maxScrollY() > 0) {
                return 'Cima / Baixo: missão      Esq. / Dir.: categoria      Confirmar: rolar      Cancelar: voltar';
            }
            return 'Cima / Baixo: missão      Esq. / Dir.: categoria      Cancelar: voltar';
        }
        if (!this._categoryWindow.isCurrentItemEnabled()) return 'Esq. / Dir.: categoria      Cancelar: sair';
        return 'Esq. / Dir.: categoria      Confirmar: ver as missões      Cancelar: sair';
    };

    // Linha de varredura descendo pela tela ao abrir (como no D-Terminal).
    Scene_Quest.prototype.createDTScanline = function () {
        var bmp = new Bitmap(Graphics.boxWidth, 24);
        bmp.gradientFillRect(0, 0, bmp.width, 12, 'rgba(79, 216, 255, 0)', 'rgba(79, 216, 255, 0.35)', true);
        bmp.gradientFillRect(0, 12, bmp.width, 12, 'rgba(79, 216, 255, 0.35)', 'rgba(79, 216, 255, 0)', true);
        this._dtScanline = new Sprite(bmp);
        this._dtScanline.opacity = 0;
        this.addChild(this._dtScanline);
    };

    var _Scene_Quest_update = Scene_Quest.prototype.update;
    Scene_Quest.prototype.update = function () {
        _Scene_Quest_update.call(this);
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
        var cat = this._categoryWindow;
        if (cat.currentSymbol() === 'category') $gameTemp._dtQuestCategory = cat.currentExt();
    };

    // Entrada: cabecalho em fade, abas descendo, lista pela esquerda e
    // detalhes pela direita, com a varredura descendo pela tela.
    Scene_Quest.prototype.updateDTIntro = function () {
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
        this._categoryWindow.y = base.tabsY - Math.round((1 - e1) * 20);
        this._categoryWindow.alpha = e1;
        this._listWindow.x = base.listX - Math.round((1 - e2) * 40);
        this._listWindow.alpha = e2;
        this._dataWindow.x = base.detailX + Math.round((1 - e3) * 40);
        this._dataWindow.alpha = e3;
        var line = this._dtScanline;
        var t = f / INTRO_FRAMES;
        line.y = -24 + t * (Graphics.boxHeight + 24);
        line.opacity = t < 1 ? 255 * (1 - t) : 0;
    };

    // Saida: o inverso da entrada. O SceneManager so troca de cena quando
    // isBusy() volta a false, entao a animacao roda antes de fechar.
    var _Scene_Quest_stop = Scene_Quest.prototype.stop;
    Scene_Quest.prototype.stop = function () {
        _Scene_Quest_stop.call(this);
        this.startDTOutro();
    };

    var _Scene_Quest_isBusy = Scene_Quest.prototype.isBusy;
    Scene_Quest.prototype.isBusy = function () {
        var outro = this._dtOutro !== null && this._dtOutro !== undefined && this._dtOutro < OUTRO_FRAMES;
        return outro || _Scene_Quest_isBusy.call(this);
    };

    Scene_Quest.prototype.startDTOutro = function () {
        if (!this._dtHeader || this._dtOutro !== null) return;
        this._dtOutro = 0;
        var from = { header: this._dtHeader.alpha, windows: [] };
        this._windowLayer.children.forEach(function (win) {
            if (win.deactivate) win.deactivate();
            from.windows.push({ win: win, x: win.x, y: win.y, alpha: win.alpha });
        });
        this._dtOutroFrom = from;
    };

    // Detalhes saem primeiro, depois lista e abas e por fim cabecalho,
    // rodape e fundo, com a varredura subindo pela tela.
    Scene_Quest.prototype.updateDTOutro = function () {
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
            } else if (win === scene._dataWindow) {
                win.x = e.x + Math.round((1 - kSide) * 40);
                win.alpha = e.alpha * kSide;
            } else if (win === scene._categoryWindow) {
                win.y = e.y - Math.round((1 - kList) * 20);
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
    // Avisos de missao — o mesmo popup do e-mail e da Desapega
    // (DTUI.pushToast). Cada funcao do YEP que altera uma missao guarda como
    // a missao estava antes; alguns frames depois, o estado e comparado e
    // a mudanca mais importante vira um aviso. Assim um bloco de comandos
    // vira um aviso so, e comandos que nao mudam nada nao avisam.
    //=========================================================================

    var POPUP_DELAY = 3;    // frames apos a 1a mudanca (o resto do bloco entra junto)
    var TOAST_TEXT_W = 214; // area de texto do Sprite_DTToast (DT_DTerminal)

    // Funcoes do YEP que mudam uma missao so; as "Range"/"All" passam por
    // elas.
    var QUEST_MUTATORS = [
        'questAdd', 'questRemove', 'questSetCompleted', 'questSetFailed', 'questSetAvailable',
        'questChangeDescriptionIndex', 'questChangeSubtextIndex',
        'questObjectivesShow', 'questObjectivesHide', 'questObjectivesNormal',
        'questObjectivesComplete', 'questObjectivesFail',
        'questRewardsShow', 'questRewardsHide', 'questRewardsNormal',
        'questRewardsClaim', 'questRewardsDeny'
    ];

    function idList(list) {
        return (list || []).map(Number).sort(function (a, b) {
            return a - b;
        });
    }

    function questSnapshot(questId) {
        var s = $gameSystem;
        s.initQuestSettings();
        return {
            known: s._questsKnown.contains(questId),
            status: questStatus(questId),
            description: s._questsDescription[questId] || 0,
            subtext: s._questsSubtext[questId] || 0,
            objectives: idList(s._questsObjectives[questId]),
            objDone: idList(s._questsObjectivesCompleted[questId]),
            objFailed: idList(s._questsObjectivesFailed[questId]),
            rewards: idList(s._questsRewards[questId]),
            claimed: idList(s._questsRewardsClaimed[questId]),
            denied: idList(s._questsRewardsDenied[questId])
        };
    }

    var SNAPSHOT_LISTS = ['objectives', 'objDone', 'objFailed', 'rewards', 'claimed', 'denied'];

    function snapshotChanged(a, b) {
        if (a.known !== b.known || a.status !== b.status) return true;
        if (a.description !== b.description || a.subtext !== b.subtext) return true;
        return SNAPSHOT_LISTS.some(function (key) {
            return a[key].join(',') !== b[key].join(',');
        });
    }

    // Ids que estao em after[key] e nao estavam em before[key].
    function newIds(before, after, key) {
        return after[key].filter(function (id) {
            return before[key].indexOf(id) < 0;
        });
    }

    // Texto simples para o aviso: variaveis, nomes e itens (\ii \iw \ia do
    // YEP_MessageCore) viram texto; os outros codigos saem.
    function plainText(text) {
        var lists = { I: $dataItems, W: $dataWeapons, A: $dataArmors, S: $dataSkills, T: $dataStates };
        text = String(text || '');
        for (var i = 0; i < 2; i++) {
            text = text.replace(/\\V\[(\d+)\]/gi, function (m, n) {
                return String($gameVariables.value(Number(n)));
            });
        }
        text = text.replace(/\\N\[(\d+)\]/gi, function (m, n) {
            var actor = $gameActors.actor(Number(n));
            return actor ? actor.name() : '';
        });
        text = text.replace(/\\P\[(\d+)\]/gi, function (m, n) {
            var actor = $gameParty.members()[Number(n) - 1];
            return actor ? actor.name() : '';
        });
        text = text.replace(/\\I([IWAST])\[(\d+)\]/gi, function (m, kind, n) {
            var list = lists[kind.toUpperCase()];
            var obj = list ? list[Number(n)] : null;
            return obj ? obj.name : '';
        });
        text = text.replace(/\\G/gi, TextManager.currencyUnit);
        return stripCodes(text.replace(/<br>/gi, ' ').replace(/\n/g, ' '));
    }

    // Corta com "..." o que nao cabe na linha do aviso (em vez de achatar).
    var _measure = null;

    function fitLine(text, fontSize) {
        if (!_measure) _measure = new Bitmap(1, 1);
        _measure.fontSize = fontSize;
        if (_measure.measureTextWidth(text) <= TOAST_TEXT_W) return text;
        var cut = text;
        while (cut.length > 1 && _measure.measureTextWidth(cut + '...') > TOAST_TEXT_W) cut = cut.slice(0, -1);
        return cut.trim() + '...';
    }

    function questLine(list, index) {
        return plainText(parseLine(list[index]));
    }

    function rewardLine(quest, ids) {
        var text = questLine(quest.rewards, ids[0]);
        return ids.length > 1 ? text + ' (+' + (ids.length - 1) + ')' : text;
    }

    // Tipo do aviso e a linha de detalhe; null = nada que valha um aviso.
    function questChange(quest, before, after) {
        var typeLabel = typeInfo(quest.type).label;
        var visible = function (id) {
            return after.objectives.indexOf(id) >= 0;
        };
        // Recompensas visiveis e com texto de verdade (nao o "???" provisorio).
        var claimed = newIds(before, after, 'claimed').filter(function (id) {
            return after.rewards.indexOf(id) >= 0 && !/^[?\s.]*$/.test(questLine(quest.rewards, id));
        });
        var status = after.status;
        if (status === 'completed' && (before.status !== 'completed' || !before.known)) {
            return { kind: 'completed', text: claimed.length ? 'Recompensa: ' + rewardLine(quest, claimed) : typeLabel };
        }
        if (status === 'failed' && (before.status !== 'failed' || !before.known)) {
            return { kind: 'failed', text: typeLabel };
        }
        if (!before.known) {
            var first = after.objectives.length ? questLine(quest.objectives, after.objectives[0]) : '';
            return { kind: 'new', text: first || typeLabel };
        }
        if (status === 'available' && before.status !== 'available') {
            return { kind: 'reopened', text: typeLabel };
        }
        if (!snapshotChanged(before, after)) return null;
        // Objetivo novo vale mais que o cumprido (que costuma vir junto).
        var shown = newIds(before, after, 'objectives').filter(function (id) {
            return after.objDone.indexOf(id) < 0 && after.objFailed.indexOf(id) < 0;
        });
        var done = newIds(before, after, 'objDone').filter(visible);
        var failed = newIds(before, after, 'objFailed').filter(visible);
        if (shown.length) return { kind: 'objective', text: questLine(quest.objectives, shown[0]) };
        if (done.length) return { kind: 'objectiveDone', text: questLine(quest.objectives, done[0]) };
        if (failed.length) return { kind: 'objectiveFailed', text: questLine(quest.objectives, failed[0]) };
        if (claimed.length) return { kind: 'reward', text: rewardLine(quest, claimed) };
        return { kind: 'update', text: typeLabel };
    }

    function questToastInfo(questId, before) {
        var quest = $dataQuests[questId];
        if (!quest) return null;
        var after = questSnapshot(questId);
        // Removida do diario: sem aviso.
        if (!after.known) return null;
        var change = questChange(quest, before, after);
        if (!change) return null;
        return {
            appIcon: _headerIcon,
            appName: stripCodes(Yanfly.Param.QuestCmdName) || 'Missões',
            icon: iconOf(quest.name) || _headerIcon,
            title: _popupTitles[change.kind] || _defaultTitles[change.kind],
            name: fitLine(stripCodes(quest.name), 15),
            text: fitLine(change.text, 13),
            se: _popupSe,
            duration: _popupDuration
        };
    }

    function popupsOff() {
        return _popupOffSwitch > 0 && $gameSwitches.value(_popupOffSwitch);
    }

    // Guarda o estado da missao antes da primeira mudanca do bloco.
    function trackQuest(system, questId) {
        if (system !== $gameSystem || !$gameTemp) return;
        var id = Number(questId);
        if (!id || !$dataQuests[id]) return;
        var pending = $gameTemp._dtQuestPending || ($gameTemp._dtQuestPending = []);
        for (var i = 0; i < pending.length; i++) {
            if (pending[i].id === id) return;
        }
        pending.push({ id: id, before: questSnapshot(id), frame: Graphics.frameCount });
    }

    QUEST_MUTATORS.forEach(function (name) {
        var original = Game_System.prototype[name];
        if (typeof original !== 'function') return;
        Game_System.prototype[name] = function (questId) {
            trackQuest(this, questId);
            return original.apply(this, arguments);
        };
    });

    function flushQuestToasts() {
        var pending = $gameTemp ? $gameTemp._dtQuestPending : null;
        if (!pending || pending.length === 0) return;
        var now = Graphics.frameCount;
        var keep = [];
        pending.forEach(function (entry) {
            if (now - entry.frame < POPUP_DELAY) {
                keep.push(entry);
                return;
            }
            if (popupsOff() || !UI.pushToast) return;
            var info = questToastInfo(entry.id, entry.before);
            if (info) UI.pushToast(info);
        });
        $gameTemp._dtQuestPending = keep;
    }

    var _Scene_Map_update = Scene_Map.prototype.update;
    Scene_Map.prototype.update = function () {
        _Scene_Map_update.call(this);
        flushQuestToasts();
    };

    var _Scene_Battle_update = Scene_Battle.prototype.update;
    Scene_Battle.prototype.update = function () {
        _Scene_Battle_update.call(this);
        flushQuestToasts();
    };

    window.Window_DTQuestCategories = Window_DTQuestCategories;
    window.Window_DTQuestList = Window_DTQuestList;
    window.Window_DTQuestDetail = Window_DTQuestDetail;
})();
