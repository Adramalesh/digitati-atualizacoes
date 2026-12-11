//=============================================================================
// DT_RequestBank.js
//=============================================================================
/*:
 * @plugindesc v1.0 Banco de Requisicoes no Visual DigiTati: lista, detalhes e
 * Aceitar. Requisicoes configuradas aqui. Requer DT_DTerminal e DT_MainMenu.
 * @author Walter
 *
 * @param Requests
 * @text Requisicoes
 * @desc Na ordem em que aparecem na lista.
 * No evento: DTRequests Open
 * @type struct<Request>[]
 * @default []
 *
 * @param Ranks
 * @text Ranks do agente
 * @desc Do mais baixo para o mais alto. Vale o ultimo cuja switch esta
 * ligada (switch 0 = sempre). A cor tambem pinta o rank das missoes.
 * @type struct<Rank>[]
 * @default ["{\"rank\":\"D\",\"switch\":\"0\",\"color\":\"#9dffb0\"}","{\"rank\":\"C\",\"switch\":\"917\",\"color\":\"#4fd8ff\"}"]
 *
 * @param Rank Label
 * @text Rotulo do rank
 * @desc Texto do selo de rank no cabecalho.
 * @default Rank do Senji
 *
 * @param Header Icon
 * @text Icone do cabecalho
 * @type number
 * @desc Tambem e o icone das requisicoes sem icone proprio nem missao.
 * @default 244
 *
 * @param Header Tag
 * @text Etiqueta do cabecalho
 * @default REDE DE AGENTES · REQUISIÇÕES
 *
 * @param Title
 * @text Titulo
 * @default Banco de Requisições
 *
 * @param Accept SE
 * @text SE ao aceitar
 * @type file
 * @dir audio/se
 * @default Decision2
 *
 * @help
 * ============================================================================
 * Banco de Requisicoes no Visual DigiTati
 * ============================================================================
 *
 * Substitui a logica que ficava no Evento Comum 28 (escolhas, ChoiceHelp,
 * disable_choice, variaveis 400/401/402/411). A tela mostra:
 *
 *   Cabecalho   Selo com o rank do agente (parametro "Ranks do agente").
 *   Lista       Requisicoes visiveis, com o rank e a situacao de cada uma.
 *   Detalhes    Rank da missao, situacao, prazo e descricao.
 *
 * Confirmar numa requisicao aberta pergunta "Aceitar / Voltar". Aceitar liga
 * a switch de aceita e adiciona a missao no diario (o DT_QuestMenu mostra o
 * aviso "Nova missao!" quando a tela fecha).
 *
 * ----------------------------------------------------------------------------
 * Situacao de cada requisicao (nesta ordem)
 * ----------------------------------------------------------------------------
 *   Completa   switch de completa ligada (sem switch: missao completa no
 *              diario)
 *   Falhou     condicao de falha verdadeira (sem condicao: missao
 *              fracassada no diario)
 *   Aceita     switch de aceita ligada
 *   Aberta     o resto. So as abertas podem ser aceitas.
 *
 * ----------------------------------------------------------------------------
 * Comando de plugin
 * ----------------------------------------------------------------------------
 *   DTRequests Open
 *
 * Abre o Banco. O evento continua depois que o jogador sai da tela.
 *
 * ----------------------------------------------------------------------------
 * Script
 * ----------------------------------------------------------------------------
 *   DTRequestBank.open()           abre a tela (mesmo que o comando)
 *   DTRequestBank.status('id')     'open', 'accepted', 'completed' ou 'failed'
 *   DTRequestBank.rank()           rank atual do agente ("D", "C"...)
 *
 * Deve ficar abaixo do YEP_QuestJournal, DT_DTerminal e DT_MainMenu.
 */

/*~struct~Request:
 * @param id
 * @text Identificador
 * @desc Nome interno, sem espacos. Tem que ser unico.
 * @default
 *
 * @param name
 * @text Nome
 * @desc Vazio = titulo da missao no diario.
 * @default
 *
 * @param icon
 * @text Icone
 * @type number
 * @desc 0 = icone do titulo da missao no diario.
 * @default 0
 *
 * @param rank
 * @text Rank da missao
 * @default D
 *
 * @param description
 * @text Descricao
 * @desc Aceita codigos de texto (\c[n], \i[n]...). Quebras de linha
 * continuam na tela.
 * @type note
 * @default ""
 *
 * @param deadline
 * @text Prazo
 * @desc Ex.: Fim do Capitulo 2. Vazio = sem prazo.
 * @default
 *
 * @param show
 * @text Condicao para aparecer
 * @desc Codigo JavaScript. Vazio = sempre aparece.
 * @default
 *
 * @param acceptedSwitch
 * @text Switch de aceita
 * @type switch
 * @desc Ligada ao aceitar. 0 = o plugin guarda no save.
 * @default 0
 *
 * @param completedSwitch
 * @text Switch de completa
 * @type switch
 * @desc 0 = usa a situacao da missao no diario.
 * @default 0
 *
 * @param failed
 * @text Condicao de falha
 * @desc Codigo JavaScript (ex.: prazo vencido). Vazio = usa a situacao
 * da missao no diario.
 * @default
 *
 * @param quest
 * @text Missao (diario)
 * @type number
 * @desc ID da missao do YEP_QuestJournal adicionada ao aceitar. 0 = nenhuma.
 * @default 0
 */

/*~struct~Rank:
 * @param rank
 * @text Rank
 * @default D
 *
 * @param switch
 * @text Switch
 * @type switch
 * @desc Ligada = o agente tem este rank. 0 = sempre.
 * @default 0
 *
 * @param color
 * @text Cor
 * @desc Cor em hexadecimal (#rrggbb).
 * @default #4fd8ff
 */

(function () {
    'use strict';

    var UI = window.DTUI;
    if (!UI || !UI.Window_DTMenuHeader || !UI.createMenuBackdrop) {
        console.error('DT_RequestBank: DT_DTerminal e DT_MainMenu precisam estar acima deste plugin.');
        return;
    }

    var params = PluginManager.parameters('DT_RequestBank');

    function paramText(name, fallback) {
        var value = params[name];
        return value === undefined ? fallback : String(value);
    }

    function paramNumber(name, fallback) {
        var value = params[name];
        return value === undefined || value === '' ? fallback : Number(value);
    }

    function parseJson(text, fallback) {
        try {
            return JSON.parse(text);
        } catch (e) {
            return fallback;
        }
    }

    // Campo "note" vem como texto JSON ("\"...\"").
    function parseNote(value) {
        var text = parseJson(value, value);
        return typeof text === 'string' ? text : String(value || '');
    }

    var HEADER_H = 84;      // mesmo cabecalho do menu principal
    var FOOTER_H = 30;
    var EDGE = 25;
    var GAP = 8;
    var ROW_H = 64;
    var DETAIL_PAD = 12;
    var MARGIN = 6;
    var TEXT_SIZE = 16;
    var MIN_TEXT_SIZE = 13;
    var INLINE_ICON = 22;
    var BADGE_W = 124;
    var CONFIRM_W = 200;
    var CONFIRM_ROW_H = 42;
    var FLASH_FRAMES = 36;
    var INTRO_FRAMES = 32;
    var OUTRO_FRAMES = 18;
    var GOOD = '#9dffb0';
    var BAD = '#ff9a9a';
    var CHIP_FILL = 'rgba(255, 255, 255, 0.05)';
    var CHIP_STROKE = 'rgba(255, 255, 255, 0.08)';
    var CHIP_FILL_ON = 'rgba(79, 216, 255, 0.20)';

    var STATUS = {
        open: { label: 'Aberta', color: UI.ACCENT },
        accepted: { label: 'Aceita', color: UI.GOLD },
        completed: { label: 'Completa', color: GOOD },
        failed: { label: 'Falhou', color: BAD }
    };

    var _headerIcon = paramNumber('Header Icon', 244);
    var _headerTag = paramText('Header Tag', 'REDE DE AGENTES · REQUISIÇÕES');
    var _title = paramText('Title', 'Banco de Requisições');
    var _rankLabel = paramText('Rank Label', 'Rank do Senji');
    var _acceptSe = paramText('Accept SE', 'Decision2');
    var _ranks = parseRanks(params.Ranks);
    var _requests = parseRequests(params.Requests);

    //=========================================================================
    // Requisicoes e ranks (parametros)
    //=========================================================================

    function parseRequests(text) {
        var list = [];
        var seen = {};
        (parseJson(text || '[]', []) || []).forEach(function (raw, index) {
            var data = parseJson(raw, null);
            if (!data) return;
            var id = String(data.id || '').trim() || 'req' + (index + 1);
            if (seen[id]) {
                console.warn('DT_RequestBank: identificador repetido "' + id + '" (so a primeira vale).');
                return;
            }
            seen[id] = true;
            list.push({
                id: id,
                name: String(data.name || '').trim(),
                icon: Number(data.icon) || 0,
                rank: String(data.rank || '').trim(),
                // Quebras digitadas no parametro valem como <br>.
                description: parseNote(data.description).replace(/\r/g, '').replace(/\n/g, '<br>'),
                deadline: String(data.deadline || '').trim(),
                show: String(data.show || '').trim(),
                acceptedSwitch: Number(data.acceptedSwitch) || 0,
                completedSwitch: Number(data.completedSwitch) || 0,
                failed: String(data.failed || '').trim(),
                quest: Number(data.quest) || 0
            });
        });
        return list;
    }

    function parseRanks(text) {
        return (parseJson(text || '[]', []) || []).map(function (raw) {
            var data = parseJson(raw, null);
            if (!data || !String(data.rank || '').trim()) return null;
            return {
                rank: String(data.rank).trim(),
                switchId: Number(data.switch) || 0,
                color: String(data.color || '').trim() || UI.ACCENT
            };
        }).filter(function (rank) {
            return !!rank;
        });
    }

    // Erro numa condicao conta como false e avisa uma vez. As condicoes sao
    // lidas a cada frame (cabecalho e detalhes): compiladas uma vez so.
    var _conditionErrors = {};
    var _compiled = {};

    function evalCondition(code, where) {
        try {
            if (!_compiled[code]) _compiled[code] = new Function('return (' + code + ');');
            return !!_compiled[code]();
        } catch (e) {
            if (!_conditionErrors[where]) {
                _conditionErrors[where] = true;
                console.error('DT_RequestBank: erro na condicao (' + where + '): ' + code, e);
            }
            return false;
        }
    }

    function findRequest(id) {
        for (var i = 0; i < _requests.length; i++) {
            if (_requests[i].id === id) return _requests[i];
        }
        return null;
    }

    function isVisible(r) {
        return !r.show || evalCondition(r.show, r.id + ' / aparecer');
    }

    function visibleRequests() {
        return _requests.filter(isVisible);
    }

    // Aceitas sem switch ficam no save.
    function store() {
        if (!$gameSystem._dtRequestBank) $gameSystem._dtRequestBank = { accepted: {} };
        return $gameSystem._dtRequestBank;
    }

    function quest(r) {
        return r.quest > 0 && typeof $dataQuests !== 'undefined' && $dataQuests ? $dataQuests[r.quest] || null : null;
    }

    function questState(r) {
        if (!r.quest || !$gameSystem.initQuestSettings) return '';
        $gameSystem.initQuestSettings();
        if ($gameSystem._questsCompleted.contains(r.quest)) return 'completed';
        if ($gameSystem._questsFailed.contains(r.quest)) return 'failed';
        return '';
    }

    function isAccepted(r) {
        return r.acceptedSwitch > 0 ? $gameSwitches.value(r.acceptedSwitch) : !!store().accepted[r.id];
    }

    function requestStatus(r) {
        var journal = questState(r);
        if (r.completedSwitch > 0 ? $gameSwitches.value(r.completedSwitch) : journal === 'completed') return 'completed';
        if (r.failed ? evalCondition(r.failed, r.id + ' / falha') : journal === 'failed') return 'failed';
        return isAccepted(r) ? 'accepted' : 'open';
    }

    function acceptRequest(r) {
        if (!r || requestStatus(r) !== 'open') return false;
        if (r.acceptedSwitch > 0) $gameSwitches.setValue(r.acceptedSwitch, true);
        store().accepted[r.id] = true;
        if (r.quest > 0 && quest(r) && $gameSystem.questAdd) $gameSystem.questAdd(r.quest);
        return true;
    }

    function agentRank() {
        var current = null;
        _ranks.forEach(function (rank) {
            if (rank.switchId <= 0 || $gameSwitches.value(rank.switchId)) current = rank;
        });
        return current;
    }

    function rankColor(text) {
        var key = String(text || '').toLowerCase();
        for (var i = 0; i < _ranks.length; i++) {
            if (_ranks[i].rank.toLowerCase() === key) return _ranks[i].color;
        }
        return UI.ACCENT;
    }

    function stripCodes(text) {
        return String(text || '').replace(/\\[A-Za-z]+\[[^\]]*\]/g, '').replace(/\\[{}]/g, '').replace(/\s+/g, ' ').trim();
    }

    // "\i[244]Reconhecimento" -> 244.
    function iconOf(text) {
        var match = String(text || '').match(/\\I\[(\d+)\]/i);
        return match ? Number(match[1]) : 0;
    }

    function requestName(r) {
        var q = quest(r);
        return r.name || (q ? stripCodes(q.name) : '') || r.id;
    }

    function requestIcon(r) {
        var q = quest(r);
        return r.icon || (q ? iconOf(q.name) : 0) || _headerIcon;
    }

    function countText(n, one, many) {
        return n === 1 ? '1 ' + one : n + ' ' + many;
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

    function hexToRgba(hex, alpha) {
        var m = /^#?([0-9a-f]{6})$/i.exec(String(hex).trim());
        if (!m) return hex;
        var n = parseInt(m[1], 16);
        return 'rgba(' + Math.floor(n / 65536) + ', ' + (Math.floor(n / 256) % 256) + ', ' + (n % 256) + ', ' + alpha + ')';
    }

    function fitFont(bitmap, text, maxWidth, size, min) {
        bitmap.fontSize = size;
        while (size > min && bitmap.measureTextWidth(text) > maxWidth) {
            size--;
            bitmap.fontSize = size;
        }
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

    function drawStylePill(bitmap, text, x, y, h, color, fontSize, alignRight) {
        return UI.drawPill(bitmap, text, x, y, h, hexToRgba(color, 0.16), color, color, fontSize, alignRight);
    }

    function drawCross(bitmap, cx, cy, size, color) {
        var ctx = bitmap._context;
        ctx.save();
        ctx.strokeStyle = color;
        ctx.lineWidth = 2.5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(cx - size, cy - size);
        ctx.lineTo(cx + size, cy + size);
        ctx.moveTo(cx + size, cy - size);
        ctx.lineTo(cx - size, cy + size);
        ctx.stroke();
        ctx.restore();
        bitmap._setDirty();
    }

    function playSe(name) {
        if (name) AudioManager.playSe({ name: name, volume: 90, pitch: 100, pan: 0 });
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
    // Window_DTRequestHeader — cabecalho com o selo do rank do agente
    //=========================================================================

    function Window_DTRequestHeader() {
        this.initialize.apply(this, arguments);
    }

    Window_DTRequestHeader.prototype = Object.create(UI.Window_DTMenuHeader.prototype);
    Window_DTRequestHeader.prototype.constructor = Window_DTRequestHeader;

    Window_DTRequestHeader.prototype.refresh = function () {
        UI.Window_DTMenuHeader.prototype.refresh.call(this);
        this.drawRankBadge();
    };

    // Mesmo formato do selo de turno do menu de batalha.
    Window_DTRequestHeader.prototype.drawRankBadge = function () {
        var c = this.contents;
        var rank = agentRank();
        var color = rank ? rank.color : UI.MUTED;
        var bw = BADGE_W;
        var bh = c.height - 12;
        var bx = c.width - 8 - bw;
        var by = 6;
        UI.fillRoundRect(c, bx, by, bw, bh, 12, hexToRgba(color, 0.12), color, 2);
        var label = _rankLabel.toUpperCase();
        fitFont(c, label, bw - 12, 12, 9);
        c.textColor = color;
        c.drawText(label, bx, by + 3, bw, 16, 'center');
        c.fontSize = 32;
        c.textColor = '#ffffff';
        c.drawText(rank ? rank.rank : '-', bx, by + 18, bw, bh - 20, 'center');
        this.resetFontSettings();
    };

    //=========================================================================
    // Window_DTRequestList — requisicoes em "chips"
    //=========================================================================

    function Window_DTRequestList() {
        this.initialize.apply(this, arguments);
    }

    Window_DTRequestList.prototype = Object.create(Window_Selectable.prototype);
    Window_DTRequestList.prototype.constructor = Window_DTRequestList;

    Window_DTRequestList.prototype.initialize = function (x, y, width, height) {
        this._data = [];
        this._flashIndex = -1;
        this._flashTick = 0;
        Window_Selectable.prototype.initialize.call(this, x, y, width, height);
        UI.skinWindow(this);
        attachCorners(this);
        attachGlow(this);
        this._dtFlash = new Sprite();
        this._dtFlash.opacity = 0;
        this.addChild(this._dtFlash);
        this.refresh();
    };

    Window_DTRequestList.prototype.standardPadding = function () {
        return 10;
    };

    Window_DTRequestList.prototype.itemHeight = function () {
        return ROW_H;
    };

    Window_DTRequestList.prototype.maxItems = function () {
        return this._data ? this._data.length : 0;
    };

    Window_DTRequestList.prototype.item = function () {
        return this._data[this.index()] || null;
    };

    Window_DTRequestList.prototype.indexOf = function (id) {
        for (var i = 0; i < this._data.length; i++) {
            if (this._data[i].id === id) return i;
        }
        return -1;
    };

    // Primeiro a ultima vista; senao, a primeira aberta.
    Window_DTRequestList.prototype.selectInitial = function (lastId) {
        var index = lastId ? this.indexOf(lastId) : -1;
        if (index < 0) {
            for (var i = 0; i < this._data.length; i++) {
                if (requestStatus(this._data[i]) === 'open') {
                    index = i;
                    break;
                }
            }
        }
        this.select(this.maxItems() > 0 ? Math.max(0, index) : -1);
    };

    Window_DTRequestList.prototype.isCurrentItemEnabled = function () {
        var r = this.item();
        return !!r && requestStatus(r) === 'open';
    };

    Window_DTRequestList.prototype.updateCursor = function () {
        this.setCursorRect(0, 0, 0, 0);
    };

    Window_DTRequestList.prototype.select = function (index) {
        var last = this.index();
        Window_Selectable.prototype.select.call(this, index);
        redrawSelection(this, last, index);
    };

    Window_DTRequestList.prototype.update = function () {
        Window_Selectable.prototype.update.call(this);
        updateGlow(this, 2, 3);
        this.updateFlash();
    };

    // A selecao segue a mesma requisicao se a lista mudar.
    Window_DTRequestList.prototype.refresh = function () {
        var id = this.item() ? this.item().id : null;
        this._data = visibleRequests();
        var index = id ? this.indexOf(id) : -1;
        if (index >= 0) this._index = index;
        else if (this._index >= this.maxItems()) this._index = this.maxItems() - 1;
        this.createContents();
        this.drawAllItems();
        if (this.maxItems() === 0) this.drawEmpty();
    };

    Window_DTRequestList.prototype.drawEmpty = function () {
        var c = this.contents;
        c.fontSize = 15;
        c.textColor = UI.MUTED;
        c.drawText('Nenhuma requisição', 0, Math.floor(c.height / 2) - 26, c.width, 26, 'center');
        c.drawText('disponível no momento.', 0, Math.floor(c.height / 2), c.width, 26, 'center');
        this.resetFontSettings();
    };

    Window_DTRequestList.prototype.drawItem = function (index) {
        var r = this._data[index];
        if (!r) return;
        var rect = this.itemRect(index);
        var c = this.contents;
        var selected = index === this.index();
        var status = requestStatus(r);
        var info = STATUS[status];
        var done = status === 'completed' || status === 'failed';
        var x = rect.x + 2;
        var y = rect.y + 3;
        var w = rect.width - 4;
        var h = rect.height - 6;
        UI.fillRoundRect(c, x, y, w, h, 10,
            selected ? CHIP_FILL_ON : CHIP_FILL, selected ? UI.ACCENT_SOFT : CHIP_STROKE, 1.5);
        // Faixa na cor da situacao.
        UI.fillRoundRect(c, x + 5, y + 8, 3, h - 16, 1.5, info.color, null);

        c.paintOpacity = done ? 130 : 255;
        drawIconCrisp(c, requestIcon(r), x + 14, y + (h - 32) / 2, 32);
        c.paintOpacity = 255;

        // Nome com a largura toda; rank e situacao na linha de baixo.
        var tx = x + 56;
        var avail = Math.max(40, x + w - 10 - tx);
        var name = requestName(r);
        fitFont(c, name, avail, 17, 13);
        c.textColor = done ? UI.MUTED : (selected ? '#ffffff' : '#d8e4f0');
        c.drawText(name, tx, y + 5, avail, 26);
        var px = tx;
        if (r.rank) px += drawStylePill(c, 'Rank ' + r.rank, px, y + h - 26, 18, rankColor(r.rank), 11, false) + 6;
        drawStylePill(c, info.label.toUpperCase(), px, y + h - 26, 18, info.color, 11, false);
        this.resetFontSettings();
    };

    // Brilho dourado na linha que acabou de ser aceita.
    Window_DTRequestList.prototype.flashItem = function (index) {
        if (index < 0 || index >= this.maxItems()) return;
        var rect = this.itemRect(index);
        var bitmap = new Bitmap(rect.width, rect.height);
        UI.fillRoundRect(bitmap, 2, 3, rect.width - 4, rect.height - 6, 10, hexToRgba(UI.GOLD, 0.35), UI.GOLD, 2.5);
        this._dtFlash.bitmap = bitmap;
        this._flashIndex = index;
        this._flashTick = FLASH_FRAMES;
    };

    Window_DTRequestList.prototype.updateFlash = function () {
        var flash = this._dtFlash;
        if (!flash) return;
        if (this._flashTick <= 0 || this._flashIndex < 0) {
            flash.opacity = 0;
            return;
        }
        this._flashTick--;
        var rect = this.itemRect(this._flashIndex);
        flash.x = this.padding + rect.x;
        flash.y = this.padding + rect.y;
        flash.opacity = 255 * ease(this._flashTick / FLASH_FRAMES);
    };

    //=========================================================================
    // Window_DTRequestDetail — rank, situacao, prazo e descricao
    //=========================================================================

    function Window_DTRequestDetail() {
        this.initialize.apply(this, arguments);
    }

    Window_DTRequestDetail.prototype = Object.create(Window_Base.prototype);
    Window_DTRequestDetail.prototype.constructor = Window_DTRequestDetail;

    Window_DTRequestDetail.prototype.initialize = function (x, y, width, height) {
        this._request = null;
        this._index = -1;
        this._total = 0;
        this._key = null;
        this._dtTextY = 0;
        this._dtFontSize = 0;
        Window_Base.prototype.initialize.call(this, x, y, width, height);
        UI.skinWindow(this);
        attachCorners(this);
    };

    Window_DTRequestDetail.prototype.standardPadding = function () {
        return DETAIL_PAD;
    };

    Window_DTRequestDetail.prototype.standardFontSize = function () {
        return this._dtFontSize || TEXT_SIZE;
    };

    // O RS_MessageAlign ignoraria o x pedido no drawTextEx.
    Window_DTRequestDetail.prototype.processAlign = function () {
    };

    Window_DTRequestDetail.prototype.wordwrapWidth = function () {
        return this.contents.width - MARGIN;
    };

    Window_DTRequestDetail.prototype.setRequest = function (r, index, total) {
        this._request = r;
        this._index = index;
        this._total = total;
        var key = r ? r.id + '|' + requestStatus(r) + '|' + index + '/' + total : '-';
        if (key === this._key) return;
        this._key = key;
        this.refresh();
    };

    // Descricao que nao cabe: fonte menor (os textos sao curtos).
    Window_DTRequestDetail.prototype.refresh = function () {
        if (!this.contents) return;
        var size = TEXT_SIZE;
        this._dtFontSize = size;
        var bottom = this.drawDetail();
        while (bottom > this.contents.height && size > MIN_TEXT_SIZE) {
            size--;
            this._dtFontSize = size;
            bottom = this.drawDetail();
        }
        this._dtFontSize = 0;
        this.resetFontSettings();
    };

    Window_DTRequestDetail.prototype.drawDetail = function () {
        this.contents.clear();
        this.resetFontSettings();
        return this._request ? this.drawRequest(this._request) : this.drawEmpty();
    };

    // Lista vazia (o aviso fica na lista): so o icone apagado.
    Window_DTRequestDetail.prototype.drawEmpty = function () {
        var c = this.contents;
        var box = 96;
        var bx = Math.floor((c.width - box) / 2);
        var by = Math.floor((c.height - box) / 2);
        UI.fillRoundRect(c, bx, by, box, box, 22, 'rgba(79, 216, 255, 0.10)', UI.ACCENT_SOFT, 2);
        c.paintOpacity = 140;
        drawIconCrisp(c, _headerIcon, bx + 16, by + 16, 64);
        c.paintOpacity = 255;
        return c.height;
    };

    Window_DTRequestDetail.prototype.drawRequest = function (r) {
        var c = this.contents;
        var L = MARGIN;
        var w = c.width - L * 2;
        var y = 4;
        var box = 64;
        UI.fillRoundRect(c, L, y, box, box, 14, 'rgba(79, 216, 255, 0.10)', UI.ACCENT_SOFT, 2);
        drawIconCrisp(c, requestIcon(r), L + 8, y + 8, 48);

        var tx = L + box + 14;
        var tw = c.width - L - tx;
        c.fontSize = 13;
        c.textColor = UI.ACCENT;
        c.drawText('REQUISIÇÃO', tx, y + 4, tw, 18);
        if (this._total > 1) {
            c.textColor = UI.MUTED;
            c.drawText(pad2(this._index + 1) + ' / ' + pad2(this._total), tx, y + 4, tw, 18, 'right');
        }
        var name = requestName(r);
        fitFont(c, name, tw, 24, 15);
        c.textColor = '#ffffff';
        c.drawText(name, tx, y + 26, tw, 34);

        y += box + 12;
        y = this.drawStats(r, y, w);
        y = this.drawDivider(y + 4);
        if (stripCodes(r.description)) {
            y = this.drawSectionTitle('DESCRIÇÃO', y);
            y = this.drawFlow(r.description, L, y);
        }
        return y;
    };

    // Rank da missao, situacao e prazo lado a lado. O rank e uma letra so:
    // a caixa do prazo (texto mais longo) fica com a sobra.
    Window_DTRequestDetail.prototype.drawStats = function (r, y, w) {
        var c = this.contents;
        var status = requestStatus(r);
        var info = STATUS[status];
        var active = status === 'open' || status === 'accepted';
        var boxes = [
            { label: 'RANK DA MISSÃO', value: r.rank || '-', color: r.rank ? rankColor(r.rank) : UI.MUTED, big: true, share: 0.27 },
            { label: 'SITUAÇÃO', value: info.label, color: info.color, tint: true, share: 0.31 },
            { label: 'PRAZO', value: r.deadline || 'Sem prazo', color: r.deadline && active ? BAD : UI.MUTED, share: 0.42 }
        ];
        var h = 54;
        var gap = 8;
        var inner = w - gap * (boxes.length - 1);
        var bx = MARGIN;
        boxes.forEach(function (b, i) {
            var width = i === boxes.length - 1 ? MARGIN + w - bx : Math.floor(inner * b.share);
            UI.fillRoundRect(c, bx, y, width, h, 10,
                b.tint ? hexToRgba(b.color, 0.12) : 'rgba(255, 255, 255, 0.06)',
                b.tint ? hexToRgba(b.color, 0.6) : 'rgba(255, 255, 255, 0.14)', 1.5);
            c.fontSize = 11;
            c.textColor = UI.MUTED;
            c.drawText(b.label, bx, y + 5, width, 16, 'center');
            fitFont(c, b.value, width - 14, b.big ? 24 : 17, 11);
            c.textColor = b.color;
            c.drawText(b.value, bx + 7, y + 21, width - 14, 30, 'center');
            bx += width + gap;
        });
        this.resetFontSettings();
        return y + h + 8;
    };

    Window_DTRequestDetail.prototype.drawSectionTitle = function (text, y) {
        var c = this.contents;
        c.fontSize = 13;
        c.textColor = UI.ACCENT;
        c.drawText(text, MARGIN, y, c.width - MARGIN * 2, 18);
        this.resetFontSettings();
        return y + 22;
    };

    Window_DTRequestDetail.prototype.drawDivider = function (y) {
        this.contents.fillRect(MARGIN, y, this.contents.width - MARGIN * 2, 1, 'rgba(255, 255, 255, 0.14)');
        return y + 11;
    };

    // Icones no meio do texto (\i[n]) menores, para caberem na linha.
    // _checkWordWrapMode: o YEP_MessageCore esta so medindo uma palavra.
    Window_DTRequestDetail.prototype.processDrawIcon = function (iconIndex, textState) {
        if (!this._checkWordWrapMode) {
            var h = textState.height || this.lineHeight();
            UI.drawIconScaled(this.contents, iconIndex, textState.x + 1, textState.y + Math.floor((h - INLINE_ICON) / 2), INLINE_ICON);
        }
        textState.x += INLINE_ICON + 4;
    };

    // Guarda onde o texto terminou (o drawTextEx so devolve a largura).
    Window_DTRequestDetail.prototype.processNewLine = function (textState) {
        Window_Base.prototype.processNewLine.call(this, textState);
        if (!this._checkWordWrapMode) this._dtTextY = Math.max(this._dtTextY, textState.y);
    };

    // Texto com codigos e quebra automatica; devolve o y logo abaixo dele.
    Window_DTRequestDetail.prototype.drawFlow = function (text, x, y) {
        this._dtTextY = y;
        this.drawTextEx('<WordWrap>' + text, x, y);
        return this._dtTextY + this.standardFontSize() + 8;
    };

    //=========================================================================
    // Window_DTRequestConfirm — popup "Aceitar / Voltar" ao lado da linha
    //=========================================================================

    function Window_DTRequestConfirm() {
        this.initialize.apply(this, arguments);
    }

    Window_DTRequestConfirm.prototype = Object.create(Window_Command.prototype);
    Window_DTRequestConfirm.prototype.constructor = Window_DTRequestConfirm;

    Window_DTRequestConfirm.prototype.initialize = function () {
        this._request = null;
        Window_Command.prototype.initialize.call(this, 0, 0);
        UI.skinWindow(this, UI.PANEL_BG, UI.ACCENT);
        attachGlow(this);
        this.openness = 0;
        this.deactivate();
    };

    Window_DTRequestConfirm.prototype.windowWidth = function () {
        return CONFIRM_W;
    };

    Window_DTRequestConfirm.prototype.standardPadding = function () {
        return 10;
    };

    Window_DTRequestConfirm.prototype.lineHeight = function () {
        return CONFIRM_ROW_H;
    };

    Window_DTRequestConfirm.prototype.makeCommandList = function () {
        this.addCommand('Aceitar', 'accept');
        this.addCommand('Voltar', 'cancel');
    };

    Window_DTRequestConfirm.prototype.setRequest = function (r) {
        this._request = r;
        this.refresh();
        this.select(0);
    };

    Window_DTRequestConfirm.prototype.updateCursor = function () {
        this.setCursorRect(0, 0, 0, 0);
    };

    Window_DTRequestConfirm.prototype.update = function () {
        Window_Command.prototype.update.call(this);
        updateGlow(this, 2, 3);
    };

    Window_DTRequestConfirm.prototype.select = function (index) {
        var last = this.index();
        Window_Command.prototype.select.call(this, index);
        redrawSelection(this, last, index);
    };

    // A cena toca o SE de aceitar no lugar do OK.
    Window_DTRequestConfirm.prototype.playOkSound = function () {
        if (this.currentSymbol() !== 'accept' || !_acceptSe) Window_Command.prototype.playOkSound.call(this);
    };

    Window_DTRequestConfirm.prototype.drawItem = function (index) {
        var rect = this.itemRect(index);
        var c = this.contents;
        var selected = index === this.index();
        var x = rect.x + 2;
        var y = rect.y + 3;
        var w = rect.width - 4;
        var h = rect.height - 6;
        var cy = y + h / 2;
        UI.fillRoundRect(c, x, y, w, h, 10,
            selected ? CHIP_FILL_ON : CHIP_FILL, selected ? UI.ACCENT_SOFT : CHIP_STROKE, 1.5);
        if (this.commandSymbol(index) === 'accept') {
            UI.drawIconScaled(c, this._request ? requestIcon(this._request) : _headerIcon, x + 8, cy - 13, 26);
        } else {
            drawCross(c, x + 21, cy, 6, UI.MUTED);
        }
        c.fontSize = 18;
        c.textColor = selected ? '#ffffff' : '#d8e4f0';
        c.drawText(this.commandName(index), x + 42, y, w - 52, h);
        this.resetFontSettings();
    };

    //=========================================================================
    // Moldura das telas DT: fundo, cabecalho, rodape com dica, varredura e
    // animacoes de entrada/saida (como no DT_CardGacha)
    //=========================================================================

    function makeLayout() {
        var w = Graphics.boxWidth;
        var h = Graphics.boxHeight;
        var footerY = h - FOOTER_H - 8;
        var bodyY = 12 + HEADER_H - 9 + GAP;
        var bodyH = footerY - 6 - bodyY;
        var innerW = w - EDGE * 2;
        var listW = Math.floor((innerW - GAP) * 0.42);
        var detailX = EDGE + listW + GAP;
        return {
            list: { x: EDGE, y: bodyY, w: listW, h: bodyH },
            detail: { x: detailX, y: bodyY, w: w - EDGE - detailX, h: bodyH },
            footer: { x: EDGE, y: footerY, w: innerW, h: FOOTER_H }
        };
    }

    // Janelas com skinWindow desenham o painel 3 px para dentro.
    function skinRect(p) {
        return { x: p.x - 3, y: p.y - 3, w: p.w + 6, h: p.h + 6 };
    }

    function createChrome(scene, info) {
        scene._dtFrame = 0;
        scene._dtFade = 0;
        scene._dtOutro = null;
        scene._dtHintText = null;
        scene._dtHeaderKey = null;
        var index = scene.getChildIndex(scene._windowLayer);
        scene._dtDimmer = UI.createMenuBackdrop();
        scene.addChildAt(scene._dtDimmer, index++);
        scene._dtHeader = new Window_DTRequestHeader(16, 12, Graphics.boxWidth - 32, HEADER_H, info);
        scene._dtHeader.alpha = 0;
        scene.addChildAt(scene._dtHeader, index++);
        var f = scene._dtLayout.footer;
        scene._dtFooter = new Sprite(new Bitmap(f.w, f.h));
        scene._dtFooter.x = f.x;
        scene._dtFooter.y = f.y;
        scene._dtFooter.opacity = 0;
        scene.addChildAt(scene._dtFooter, index++);
        scene._dtFooterDot = UI.createDotSprite(UI.ACCENT);
        scene._dtFooterDot.x = f.x + 18;
        scene._dtFooterDot.y = f.y + f.h / 2;
        scene._dtFooterDot.opacity = 0;
        scene.addChildAt(scene._dtFooterDot, index++);
        var bmp = new Bitmap(Graphics.boxWidth, 24);
        bmp.gradientFillRect(0, 0, bmp.width, 12, 'rgba(79, 216, 255, 0)', 'rgba(79, 216, 255, 0.35)', true);
        bmp.gradientFillRect(0, 12, bmp.width, 12, 'rgba(79, 216, 255, 0.35)', 'rgba(79, 216, 255, 0)', true);
        scene._dtScanline = new Sprite(bmp);
        scene._dtScanline.opacity = 0;
        scene.addChild(scene._dtScanline);
    }

    // Janela que entra deslizando (dx) e sai para o mesmo lado.
    function addSlide(scene, win, dx, delay) {
        scene._dtSlides = scene._dtSlides || [];
        win._dtOutroDir = dx < 0 ? -1 : 1;
        win.alpha = 0;
        scene._dtSlides.push({ win: win, x: win.x, dx: dx, delay: delay });
    }

    function setHint(scene, text) {
        if (scene._dtHintText === text) return;
        scene._dtHintText = text;
        var bmp = scene._dtFooter.bitmap;
        bmp.clear();
        UI.fillRoundRect(bmp, 1, 1, bmp.width - 2, bmp.height - 2, bmp.height / 2 - 1, 'rgba(8, 16, 34, 0.80)', UI.ACCENT_SOFT, 1.5);
        bmp.fontSize = 13;
        bmp.textColor = UI.ACCENT;
        bmp.drawText('D-TERMINAL OS', 34, 0, 160, bmp.height);
        bmp.fontSize = 14;
        bmp.textColor = UI.MUTED;
        bmp.drawText(text, 150, 0, bmp.width - 170, bmp.height, 'center');
    }

    function updateChrome(scene, hint) {
        if (!scene._dtHeader) return;
        scene._dtFrame++;
        if (scene._dtOutro !== null) {
            updateOutro(scene);
        } else {
            updateIntro(scene);
        }
        var key = scene.dtHeaderKey ? scene.dtHeaderKey() : '';
        if (key !== scene._dtHeaderKey) {
            scene._dtHeaderKey = key;
            scene._dtHeader.refresh();
        }
        setHint(scene, hint);
        scene._dtFooterDot.opacity = (110 + (Math.sin(Graphics.frameCount / 10) + 1) / 2 * 145) * scene._dtFade;
    }

    function updateIntro(scene) {
        var f = scene._dtFrame;
        if (f > INTRO_FRAMES + 20) return;
        var e0 = ease(f / 14);
        scene._dtHeader.alpha = e0;
        scene._dtFooter.opacity = 255 * e0;
        scene._dtFade = e0;
        (scene._dtSlides || []).forEach(function (s) {
            var e = ease((f - s.delay) / 18);
            s.win.x = s.x + Math.round((1 - e) * s.dx);
            s.win.alpha = e;
        });
        var line = scene._dtScanline;
        var t = f / INTRO_FRAMES;
        line.y = -24 + t * (Graphics.boxHeight + 24);
        line.opacity = t < 1 ? 255 * (1 - t) : 0;
    }

    // Saida: o inverso da entrada. O SceneManager so troca de cena quando
    // isBusy() volta a false.
    function startOutro(scene) {
        if (!scene._dtHeader || scene._dtOutro !== null) return;
        scene._dtOutro = 0;
        var from = { header: scene._dtHeader.alpha, windows: [] };
        scene._windowLayer.children.forEach(function (win) {
            if (win.deactivate) win.deactivate();
            from.windows.push({ win: win, x: win.x, alpha: win.alpha, dir: win._dtOutroDir || 0 });
        });
        scene._dtOutroFrom = from;
    }

    function updateOutro(scene) {
        var f = Math.min(++scene._dtOutro, OUTRO_FRAMES);
        var from = scene._dtOutroFrom;
        var kSide = 1 - ease(f / 11);
        var kAll = 1 - ease((f - 6) / (OUTRO_FRAMES - 6));
        from.windows.forEach(function (e) {
            e.win.x = e.x + Math.round((1 - kSide) * 40 * e.dir);
            e.win.alpha = e.alpha * kSide;
        });
        scene._dtHeader.alpha = from.header * kAll;
        scene._dtFade = kAll;
        scene._dtFooter.opacity = 255 * kAll;
        scene._dtDimmer.opacity = 255 * kAll;
        var line = scene._dtScanline;
        var t = f / OUTRO_FRAMES;
        line.y = Graphics.boxHeight - t * (Graphics.boxHeight + 24);
        line.opacity = t < 1 ? 255 * (1 - t) : 0;
    }

    function chromeBusy(scene) {
        return scene._dtOutro !== null && scene._dtOutro !== undefined && scene._dtOutro < OUTRO_FRAMES;
    }

    //=========================================================================
    // Scene_DTRequestBank
    //=========================================================================

    function Scene_DTRequestBank() {
        this.initialize.apply(this, arguments);
    }

    Scene_DTRequestBank.prototype = Object.create(Scene_MenuBase.prototype);
    Scene_DTRequestBank.prototype.constructor = Scene_DTRequestBank;

    Scene_DTRequestBank.prototype.create = function () {
        Scene_MenuBase.prototype.create.call(this);
        ImageManager.reserveSystem('IconSet');
        this._dtLayout = makeLayout();
        this.createDTWindows();
        var scene = this;
        createChrome(this, {
            icon: _headerIcon,
            tag: _headerTag,
            title: _title,
            reserveRight: BADGE_W + 8,
            subtitle: function () {
                return scene.dtHeaderSubtitle();
            },
            right: function () {
                return [];
            }
        });
    };

    Scene_DTRequestBank.prototype.createDTWindows = function () {
        var L = this._dtLayout;

        var lr = skinRect(L.list);
        this._listWindow = new Window_DTRequestList(lr.x, lr.y, lr.w, lr.h);
        this._listWindow.setHandler('ok', this.onListOk.bind(this));
        this._listWindow.setHandler('cancel', this.popScene.bind(this));
        this._listWindow.selectInitial($gameTemp._dtRequestBankLast);
        this.addWindow(this._listWindow);
        addSlide(this, this._listWindow, -40, 6);

        var dr = skinRect(L.detail);
        this._detailWindow = new Window_DTRequestDetail(dr.x, dr.y, dr.w, dr.h);
        this.addWindow(this._detailWindow);
        addSlide(this, this._detailWindow, 40, 9);

        this._confirmWindow = new Window_DTRequestConfirm();
        this._confirmWindow.setHandler('accept', this.onAccept.bind(this));
        this._confirmWindow.setHandler('cancel', this.onConfirmCancel.bind(this));
        this.addWindow(this._confirmWindow);
    };

    // Icones e cores do windowskin so estao prontos aqui.
    Scene_DTRequestBank.prototype.start = function () {
        Scene_MenuBase.prototype.start.call(this);
        this._listWindow.refresh();
        this._listWindow.activate();
        this._detailWindow._key = null;
        this.syncDetail();
        this._dtHeader.refresh();
    };

    Scene_DTRequestBank.prototype.dtHeaderSubtitle = function () {
        var list = visibleRequests();
        var open = list.filter(function (r) {
            return requestStatus(r) === 'open';
        }).length;
        if (list.length === 0) return 'Nenhuma requisição no momento';
        return countText(list.length, 'requisição', 'requisições') + '  ·  ' +
            (open === 0 ? 'nenhuma aberta' : countText(open, 'aberta', 'abertas'));
    };

    Scene_DTRequestBank.prototype.dtHeaderKey = function () {
        var rank = agentRank();
        return this.dtHeaderSubtitle() + '|' + (rank ? rank.rank : '');
    };

    Scene_DTRequestBank.prototype.syncDetail = function () {
        var list = this._listWindow;
        this._detailWindow.setRequest(list.item(), list.index(), list.maxItems());
    };

    // Popup logo abaixo (ou acima) da linha escolhida.
    Scene_DTRequestBank.prototype.onListOk = function () {
        var list = this._listWindow;
        var win = this._confirmWindow;
        var panel = this._dtLayout.list;
        var rect = list.itemRect(Math.max(0, list.index()));
        var rowTop = list.y + list.padding + rect.y;
        var y = rowTop + rect.height - 2;
        if (y + win.height > panel.y + panel.h + 3) y = rowTop - win.height + 2;
        win.x = list.x + list.width - win.width - 12;
        win.y = Math.max(panel.y - 3, y);
        win.setRequest(list.item());
        win.open();
        win.activate();
    };

    Scene_DTRequestBank.prototype.onAccept = function () {
        var list = this._listWindow;
        var r = list.item();
        this.closeConfirm();
        if (acceptRequest(r)) {
            playSe(_acceptSe);
            list.refresh();
            list.flashItem(list.index());
        }
        this.syncDetail();
    };

    Scene_DTRequestBank.prototype.onConfirmCancel = function () {
        this.closeConfirm();
    };

    Scene_DTRequestBank.prototype.closeConfirm = function () {
        this._confirmWindow.deactivate();
        this._confirmWindow.close();
        this._listWindow.activate();
    };

    Scene_DTRequestBank.prototype.update = function () {
        Scene_MenuBase.prototype.update.call(this);
        this.syncDetail();
        updateChrome(this, this.dtHint());
    };

    Scene_DTRequestBank.prototype.dtHint = function () {
        if (this._confirmWindow.active) return 'Confirmar: escolher      Cancelar: voltar';
        var list = this._listWindow;
        var parts = [];
        if (list.maxItems() > 1) parts.push('Cima / Baixo: escolher');
        if (list.isCurrentItemEnabled()) parts.push('Confirmar: aceitar');
        parts.push('Cancelar: sair');
        return parts.join('      ');
    };

    Scene_DTRequestBank.prototype.stop = function () {
        Scene_MenuBase.prototype.stop.call(this);
        var r = this._listWindow.item();
        $gameTemp._dtRequestBankLast = r ? r.id : null;
        startOutro(this);
    };

    Scene_DTRequestBank.prototype.isBusy = function () {
        return chromeBusy(this) || Scene_MenuBase.prototype.isBusy.call(this);
    };

    //=========================================================================
    // Comando de plugin e API
    //=========================================================================

    function openBank() {
        SceneManager.push(Scene_DTRequestBank);
        return true;
    }

    var _Game_Interpreter_pluginCommand = Game_Interpreter.prototype.pluginCommand;
    Game_Interpreter.prototype.pluginCommand = function (command, args) {
        _Game_Interpreter_pluginCommand.call(this, command, args);
        if (String(command).toLowerCase() !== 'dtrequests') return;
        if (String(args[0] || '').toLowerCase() === 'open') openBank();
    };

    window.Scene_DTRequestBank = Scene_DTRequestBank;
    window.DTRequestBank = {
        open: openBank,
        requests: visibleRequests,
        status: function (id) {
            var r = findRequest(id);
            return r ? requestStatus(r) : '';
        },
        accept: function (id) {
            return acceptRequest(findRequest(id));
        },
        rank: function () {
            var rank = agentRank();
            return rank ? rank.rank : '';
        }
    };
})();
