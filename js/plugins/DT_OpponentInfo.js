//=============================================================================
// DT_OpponentInfo.js
//=============================================================================
/*:
 * @plugindesc v1.1 Oponente no mapa de batalha (SRPG) no Visual DigiTati:
 * HUD de resistencias, menu com "Estado" e janela de efeitos ativos.
 * @author Walter
 *
 * @param Main Elements
 * @text Elementos principais
 * @desc IDs dos elementos sempre visiveis na HUD (linha de cima),
 * separados por virgula.
 * @default 1, 2, 3
 *
 * @param HUD Debuffs
 * @text Debuffs na HUD
 * @desc IDs dos estados cuja chance de sofrer aparece na HUD (linha de
 * baixo), na ordem, separados por virgula.
 * @default 2, 3, 21, 51, 53, 160, 62, 63, 123, 266, 64, 118, 114, 141
 *
 * @param Range Command Name
 * @text Nome do comando Alcance
 * @desc Comando do menu do oponente que mostra o alcance de movimento
 * e de ataque.
 * @default Alcance
 *
 * @param Range Command Icon
 * @text Icone do comando Alcance
 * @type number
 * @min 0
 * @default 480
 *
 * @param Replaced Common Events
 * @text Eventos comuns substituidos
 * @desc Eventos comuns paralelos do menu de efeitos antigo, que ficam
 * desligados. Separados por virgula.
 * @default 44, 53
 *
 * @param Extra Descriptions
 * @text Descricoes extras
 * @type note
 * @desc Uma por linha, "idDoEstado: texto". So para estados sem
 * <stateDescription>. Troca os textos migrados do menu antigo.
 * @default ""
 *
 * @param Unit Variables
 * @text Variaveis da unidade
 * @desc variavel=expressao (a = unidade), separados por ";". Enquanto a
 * descricao e desenhada, \v[n] mostra o valor dessa unidade.
 * @default 49=Math.round(a.cnt * 100); 80=a.agi
 *
 * @help
 * ============================================================================
 * Oponente no mapa de batalha
 * ============================================================================
 *
 * Ao selecionar um oponente no mapa de batalha (fora da escolha de alvo):
 *
 *   HUD     Barra de baixo no mesmo visual da HUD dos agentes (DT_UnitHud),
 *           em vermelho, com tres linhas:
 *             - HP e MP (as mesmas barras da HUD dos agentes);
 *             - dano recebido dos elementos principais (Vacina, Data e
 *               Virus);
 *             - chance de sofrer cada debuff da lista. Se
 *               nao couberem todos, Esquerda / Direita trocam a pagina
 *               (os pontos embaixo mostram qual e).
 *           Verde = vantagem para voce (fraqueza do oponente); vermelho =
 *           o oponente resiste; IMUNE = nao sofre o estado.
 *   Menu    Opcoes "Estado" e "Alcance" (visual do menu da unidade).
 *   Estado  Lista dos efeitos ativos no oponente (icone, nome, turnos,
 *           contadores e descricao), no visual da aba Efeitos da tela de
 *           Estado.
 *   Alcance Esconde o menu e a HUD e mostra so o alcance: movimento (azul)
 *           e ataque (vermelho). OK, Esc ou clique voltam ao menu.
 *
 * O alcance de ataque soma todos os ataques que o oponente pode usar agora
 * (ataque normal, habilidades contra oponentes e habilidades que criam zona
 * do SRPG_FieldZones que faz mal aos agentes; so as que ele consegue pagar
 * e que nao estao seladas), saindo de todas as posicoes onde ele pode parar
 * (habilidades <notUseAfterMove> so da posicao atual). Vale o calculo do
 * SRPG: alcance minimo, linha de visao, alcances especiais e habilidades
 * que pegam todos os oponentes. Habilidades de area somam a area em volta
 * de cada casa que podem mirar, na direcao de cada posicao de onde mirariam.
 *
 * A janela de inspecao antiga do SRPG nao abre mais para oponentes, e o menu
 * de efeitos feito com eventos comuns (CE 44 / 53 e CEs 597-656) fica
 * desligado: tudo vem deste plugin.
 *
 * Descricoes dos efeitos: a tag <stateDescription:texto> do estado
 * (DreamX_StateDescriptions, a mesma da tela de Estado). Os estados que so
 * tinham texto no menu antigo receberam esse texto aqui; "Descricoes extras"
 * troca ou acrescenta. A tag no estado sempre tem prioridade.
 *
 * Deve ficar abaixo do DT_DTerminal, DT_MainMenu, DT_ActorMenus e
 * DT_UnitHud.
 */

(function () {
    'use strict';

    var UI = window.DTUI;
    var BaseHud = window.Window_SrpgActorCommandStatus;
    var StatusInfo = window.Window_DTStatusInfo;
    if (!UI || !UI.styleBattleCommandWindow || !UI.Window_DTBattleHeader || !StatusInfo ||
            !BaseHud || !BaseHud.DT_HUD) {
        console.error('DT_OpponentInfo: DT_DTerminal, DT_MainMenu, DT_ActorMenus e DT_UnitHud precisam estar acima deste plugin.');
        return;
    }

    var HUD = BaseHud.DT_HUD;
    var params = PluginManager.parameters('DT_OpponentInfo');

    function paramText(name, fallback) {
        var value = params[name];
        return value === undefined ? fallback : String(value);
    }

    function idList(text) {
        return String(text).split(/[\s,;]+/).map(Number).filter(function (id) {
            return id > 0;
        });
    }

    var _mainElements = idList(paramText('Main Elements', '1, 2, 3'));
    var _hudDebuffs = idList(paramText('HUD Debuffs', '2, 3, 21, 51, 53, 160, 62, 63, 123, 266, 64, 118, 114, 141'));
    var _replacedEvents = idList(paramText('Replaced Common Events', '44, 53'));
    var _rangeName = paramText('Range Command Name', 'Alcance') || 'Alcance';
    var _rangeIcon = Number(paramText('Range Command Icon', '480')) || 0;

    var GOOD = '#9dffb0';
    var BAD = '#ff9a9a';
    var HEAD_H = 52;
    var GAP = 8;
    var CHIP_GAP = 6;
    var DOT_STEP = 9;

    // Mesma regra do DT_ActorMenus (aba de efeitos da tela de Estado).
    function stripCodes(text) {
        return String(text || '').replace(/\\[A-Za-z]+\[[^\]]*\]/g, '').trim();
    }

    function fitFont(bitmap, text, maxWidth, size, min) {
        bitmap.fontSize = size;
        while (size > min && bitmap.measureTextWidth(text) > maxWidth) {
            size--;
            bitmap.fontSize = size;
        }
    }

    //=========================================================================
    // Descricoes dos efeitos. Textos do menu antigo (CEs 597-656) dos estados
    // que nao tinham <stateDescription>.
    //=========================================================================

    var MIGRATED_DESCRIPTIONS = {
        25: 'Contra-ataca ao ser atacado. O alcance do contra-ataque pode variar a depender do contra-atacante.',
        38: 'Evolui a habilidade Scissor Arms Mini para Scissor Arms Mini+. Aumenta a chance de causar paralisia para 30%.',
        40: 'Aumenta o ataque em 5%.',
        42: 'Ao receber um ataque, há 30% de chance de aplicar paralisia no atacante.',
        50: 'Reduz a taxa de acerto em 10%.',
        51: 'Bloqueia as habilidades ofensivas.',
        52: 'Diminui a defesa em 10%.',
        53: 'Reduz 5% do HP a cada turno. Acumula com Veneno.',
        59: 'Reduz o ataque em 10%. Acumula com outros status de redução de ataque.',
        66: 'Reduz a resistência a ataques do tipo Data em 5%.',
        67: 'Aumenta o ataque em 5% a cada Goblimon ou Shamamon derrotados.',
        71: 'Ao ser acertado por um golpe fatal, recupera 50% do HP.',
        72: 'Aumenta o ataque em 30% e reduz a defesa em 50%.',
        74: 'Resiste a ataques do tipo Data. Removido ao chegar em 50% do HP.',
        124: 'Tem \\v[49]% de contra-atacar ao ser atacado. O alcance do contra-ataque pode variar a depender do contra-atacante.',
        144: 'Reduz a precisão em 5%. Acumula com outros status de redução de precisão.',
        145: 'Não leva dano de ataques tipo vírus.',
        163: 'Ganha Body Build todo final de turno.',
        167: 'Agilidade: \\v[80].',
        237: 'O próximo ataque do Metal Mamemon e evoluções neste alvo irá causar 25% a mais de dano.',
        239: 'Aumenta a defesa em 100%.',
        254: 'Ganha contadores pelo número de aliados vivos no inicio do combate. Quando o HP chegar a 0, diminui um contador e algo acontece...',
        257: 'Cria uma aura que reduz o ataque e a resistência a ataques vacina em 25%.',
        273: 'Aumenta 20% da defesa vezes o contador atual de Mensageiro da Morte. Reduz o contador para cada Psychemon derrotado.',
        275: '50% de chance de aplicar um Paixão Perigosa ao receber um ataque. Cria um campo de corrupção com alcance 1 que aplica Veneno, Veneno Especial e Aba Anonima em um aliado que termina o turno no local. O campo permanece por 3 turnos.',
        280: 'Aumenta a taxa de evasão em 100% se a distância do atacante for de 3 ou mais.'
    };

    var _extraDescriptions = {};
    Object.keys(MIGRATED_DESCRIPTIONS).forEach(function (id) {
        _extraDescriptions[id] = MIGRATED_DESCRIPTIONS[id];
    });
    (function (raw) {
        var text = raw;
        try {
            text = JSON.parse(raw);
        } catch (e) {
            // valor escrito sem as aspas do editor
        }
        String(text || '').split(/\r?\n/).forEach(function (line) {
            var match = /^\s*(\d+)\s*[:=]\s*(.*\S)\s*$/.exec(line);
            if (match) _extraDescriptions[Number(match[1])] = match[2];
        });
    })(paramText('Extra Descriptions', ''));

    function applyExtraDescriptions() {
        Object.keys(_extraDescriptions).forEach(function (id) {
            var state = $dataStates[id];
            if (!state || !state.meta) return;
            var current = state.meta.stateDescription;
            if (typeof current === 'string' && current.trim()) return;
            state.meta.stateDescription = _extraDescriptions[id];
        });
    }

    var _DataManager_onLoad = DataManager.onLoad;
    DataManager.onLoad = function (object) {
        _DataManager_onLoad.call(this, object);
        if (object === $dataStates) applyExtraDescriptions();
    };

    // \v[n] nas descricoes mostra o valor da unidade da janela (ex.: chance de
    // contra-ataque), so enquanto o item e desenhado.
    var _unitVariables = (function (text) {
        var list = [];
        String(text).split(';').forEach(function (pair) {
            var cut = pair.indexOf('=');
            if (cut < 0) return;
            var id = Number(pair.slice(0, cut).trim());
            var expr = pair.slice(cut + 1).trim();
            if (!(id > 0) || !expr) return;
            try {
                list.push({ id: id, fn: new Function('a', 'return (' + expr + ');') });
            } catch (e) {
                console.error('DT_OpponentInfo: expressao invalida em "Variaveis da unidade": ' + expr, e);
            }
        });
        return list;
    })(paramText('Unit Variables', '49=Math.round(a.cnt * 100); 80=a.agi'));

    function withUnitVariables(battler, callback) {
        var data = $gameVariables._data;
        var saved = [];
        if (battler) {
            _unitVariables.forEach(function (variable) {
                var value;
                try {
                    value = variable.fn(battler);
                } catch (e) {
                    return;
                }
                saved.push([variable.id, data[variable.id]]);
                // Direto no _data: setValue pediria refresh do mapa.
                data[variable.id] = value;
            });
        }
        try {
            callback();
        } finally {
            for (var i = saved.length - 1; i >= 0; i--) {
                data[saved[i][0]] = saved[i][1];
            }
        }
    }

    // Vale tambem para a aba Efeitos da tela de Estado dos agentes.
    var _StatusInfo_drawItem = StatusInfo.prototype.drawItem;
    StatusInfo.prototype.drawItem = function (index) {
        var win = this;
        withUnitVariables(this._actor, function () {
            _StatusInfo_drawItem.call(win, index);
        });
    };

    // Efeitos listados: os mesmos da tela de Estado (sem <stateDescriptionHide>),
    // menos estados tecnicos sem icone e sem descricao.
    if (!Game_Enemy.prototype.statusMenuDescriptionStates) {
        Game_Enemy.prototype.statusMenuDescriptionStates = function () {
            return this.states().filter(function (state) {
                if (!state || state.meta.stateDescriptionHide) return false;
                var text = state.meta.stateDescription;
                return state.iconIndex > 0 || (typeof text === 'string' && text.trim());
            });
        };
    }

    //=========================================================================
    // Menu de efeitos antigo (eventos comuns) desligado.
    //=========================================================================

    var _Game_CommonEvent_isActive = Game_CommonEvent.prototype.isActive;
    Game_CommonEvent.prototype.isActive = function () {
        if (_replacedEvents.indexOf(this._commonEventId) >= 0) return false;
        return _Game_CommonEvent_isActive.call(this);
    };

    //=========================================================================
    // Resistencias
    //=========================================================================

    function stateChance(battler, stateId) {
        return battler.isStateResist(stateId) ? 0 : battler.stateRate(stateId);
    }

    function rateText(rate) {
        if (rate < 0) return 'ABSORVE';
        if (rate <= 0) return 'IMUNE';
        return Math.round(rate * 100) + '%';
    }

    // Do ponto de vista do jogador: fraqueza do oponente e boa.
    function rateColor(rate) {
        if (rate > 1.005) return GOOD;
        if (rate < 0.995) return BAD;
        return '#ffffff';
    }

    function elementItem(battler, elementId) {
        return {
            icon: UI.elementIcon ? UI.elementIcon(elementId) : 0,
            label: stripCodes($dataSystem.elements[elementId]),
            rate: battler.elementRate(elementId)
        };
    }

    function debuffItems(battler) {
        return _hudDebuffs.filter(function (stateId) {
            return $dataStates[stateId];
        }).map(function (stateId) {
            var state = $dataStates[stateId];
            return { icon: state.iconIndex, label: stripCodes(state.name), rate: stateChance(battler, stateId) };
        });
    }

    // Os chips sao medidos com o rotulo em 10 px (cabem mais por pagina) e
    // desenhados com ate 11 px quando sobra espaco.
    var LABEL_SIZE = 11;
    var LABEL_MEASURE = 10;
    var VALUE_SIZE = 14;

    function chipWidth(bitmap, item) {
        bitmap.fontSize = LABEL_MEASURE;
        var labelW = bitmap.measureTextWidth(item.label);
        bitmap.fontSize = VALUE_SIZE;
        var valueW = bitmap.measureTextWidth(rateText(item.rate));
        return 5 + (item.icon ? HUD.ICON + 5 : 2) + labelW + 8 + valueW + 7;
    }

    // Quantos chips cabem por pagina (mantendo a ordem).
    function paginate(bitmap, items, width) {
        var pages = [];
        var page = [];
        var used = 0;
        items.forEach(function (item) {
            var w = Math.min(width, chipWidth(bitmap, item));
            var need = page.length > 0 ? used + CHIP_GAP + w : w;
            if (page.length > 0 && need > width) {
                pages.push(page);
                page = [];
                need = w;
            }
            page.push({ item: item, w: w });
            used = need;
        });
        if (page.length > 0) pages.push(page);
        return pages;
    }

    function drawRateChip(bitmap, item, x, y, w, h) {
        UI.fillRoundRect(bitmap, x, y, w, h, 7, 'rgba(255, 255, 255, 0.05)', 'rgba(255, 255, 255, 0.10)', 1);
        var lx = x + 5;
        if (item.icon) {
            UI.drawIconScaled(bitmap, item.icon, lx, y + Math.floor((h - HUD.ICON) / 2), HUD.ICON);
            lx += HUD.ICON + 5;
        } else {
            lx += 2;
        }
        var value = rateText(item.rate);
        bitmap.fontSize = VALUE_SIZE;
        var valueW = bitmap.measureTextWidth(value);
        bitmap.textColor = rateColor(item.rate);
        bitmap.drawText(value, x + w - 7 - valueW, y, valueW, h, 'right');
        var labelW = x + w - 7 - valueW - 8 - lx;
        fitFont(bitmap, item.label, labelW, LABEL_SIZE, 9);
        bitmap.textColor = UI.MUTED;
        bitmap.drawText(item.label, lx, y, labelW, h);
    }

    // Setinha (triangulo) apontando para a esquerda (-1) ou direita (1).
    function drawArrow(bitmap, cx, cy, dir, color) {
        var ctx = bitmap._context;
        ctx.save();
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(cx + 2.5 * dir, cy);
        ctx.lineTo(cx - 2 * dir, cy - 3);
        ctx.lineTo(cx - 2 * dir, cy + 3);
        ctx.closePath();
        ctx.fill();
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

    //=========================================================================
    // Window_DTOpponentHud — HUD do oponente (moldura da HUD dos agentes,
    // corpo com as resistencias)
    //=========================================================================

    function Window_DTOpponentHud() {
        this.initialize.apply(this, arguments);
    }

    Window_DTOpponentHud.prototype = Object.create(BaseHud.prototype);
    Window_DTOpponentHud.prototype.constructor = Window_DTOpponentHud;

    Window_DTOpponentHud.prototype.initialize = function () {
        this._dtPage = 0;
        this._dtPageCount = 1;
        BaseHud.prototype.initialize.call(this, 0, 0);
        this.openness = 0;
    };

    Window_DTOpponentHud.prototype.dtTheme = function () {
        return HUD.THEMES.enemy;
    };

    // Tres linhas no corpo (HP/MP, elementos, debuffs): painel mais alto
    // que o dos agentes, com o rosto maior.
    var OPPONENT_PANEL_H = 104;

    Window_DTOpponentHud.prototype.dtPanelHeight = function () {
        return OPPONENT_PANEL_H;
    };

    Window_DTOpponentHud.prototype.dtFaceSize = function () {
        return OPPONENT_PANEL_H - 24;
    };

    Window_DTOpponentHud.prototype.setBattler = function (battler) {
        if (battler !== this._battler) this._dtPage = 0;
        BaseHud.prototype.setBattler.call(this, battler);
    };

    // Esquerda / Direita no menu do oponente. Devolve se mudou.
    Window_DTOpponentHud.prototype.changePage = function (delta) {
        if (!this._battler || this._dtPageCount <= 1) return false;
        this._dtPage = (this._dtPage + delta + this._dtPageCount) % this._dtPageCount;
        this._dtPulse = 6;
        this.refresh();
        return true;
    };

    // Linhas: HP | MP, elementos principais e debuffs (em paginas).
    Window_DTOpponentHud.prototype.dtDrawBody = function (battler, x, py, w) {
        var c = this.contents;
        var h = HUD.CHIP_H;
        var rowY = [py + 11, py + 11 + h + 4, py + 11 + (h + 4) * 2];

        // HP e MP lado a lado (mesmas barras da HUD dos agentes).
        var gaugeW = Math.floor((w - CHIP_GAP) / 2);
        var gaugeY = rowY[0] + Math.floor((h - HUD.GAUGE_H) / 2);
        UI.drawValueGauge(c, x, gaugeY, gaugeW, HUD.GAUGE_H, UI.hpGauge(battler));
        UI.drawValueGauge(c, x + w - gaugeW, gaugeY, gaugeW, HUD.GAUGE_H, UI.mpGauge(battler));

        // Elementos principais, sempre visiveis.
        var count = _mainElements.length;
        if (count > 0) {
            var chipW = Math.floor((w - CHIP_GAP * (count - 1)) / count);
            _mainElements.forEach(function (elementId, i) {
                drawRateChip(c, elementItem(battler, elementId), x + i * (chipW + CHIP_GAP), rowY[1], chipW, h);
            });
        }

        // Debuffs, em paginas (pontos embaixo da linha).
        var pages = paginate(c, debuffItems(battler), w);
        this._dtPageCount = Math.max(1, pages.length);
        if (this._dtPage >= this._dtPageCount) this._dtPage = 0;
        var page = pages[this._dtPage] || [];
        var rowW = w;
        var y = rowY[2];
        var used = 0;
        page.forEach(function (entry) {
            used += entry.w;
        });
        used += CHIP_GAP * Math.max(0, page.length - 1);
        // Sobra dividida entre os chips (sem esticar demais a ultima pagina).
        var extra = page.length > 0 ? Math.min(28, Math.floor((rowW - used) / page.length)) : 0;
        var cx = x;
        page.forEach(function (entry) {
            var cw = entry.w + Math.max(0, extra);
            drawRateChip(c, entry.item, cx, y, cw, h);
            cx += cw + CHIP_GAP;
        });
        if (pages.length > 1) {
            // Pontos da pagina, com setinhas: Esquerda / Direita trocam.
            var theme = this.dtTheme();
            var dx = x + Math.round((w - (pages.length - 1) * DOT_STEP) / 2);
            var dy = y + h + 5;
            for (var i = 0; i < pages.length; i++) {
                drawDot(c, dx + i * DOT_STEP, dy, i === this._dtPage ? 2.5 : 2,
                    i === this._dtPage ? theme.accent : 'rgba(255, 255, 255, 0.28)');
            }
            drawArrow(c, dx - 10, dy, -1, UI.MUTED);
            drawArrow(c, dx + (pages.length - 1) * DOT_STEP + 10, dy, 1, UI.MUTED);
        }
    };

    //=========================================================================
    // Window_DTOpponentCommand — menu do oponente ("Estado"), no visual do
    // menu de acoes da unidade
    //=========================================================================

    function statusIcon() {
        return UI.battleCommandIcon ? UI.battleCommandIcon({ symbol: 'status_custom' }, null) : 0;
    }

    function Window_DTOpponentCommand() {
        this.initialize.apply(this, arguments);
    }

    Window_DTOpponentCommand.prototype = Object.create(Window_Command.prototype);
    Window_DTOpponentCommand.prototype.constructor = Window_DTOpponentCommand;

    Window_DTOpponentCommand.prototype.initialize = function () {
        Window_Command.prototype.initialize.call(this, 0, 0);
        UI.styleBattleCommandWindow(this, Window_Command.prototype);
        this._pageHandler = null;
        this.refresh();
        this.openness = 0;
        this.deactivate();
    };

    Window_DTOpponentCommand.prototype.makeCommandList = function () {
        this.addCommand(TextManager.status, 'status');
        this._list[this._list.length - 1].icon = statusIcon();
        this.addCommand(_rangeName, 'range');
        this._list[this._list.length - 1].icon = _rangeIcon;
    };

    // Esquerda / Direita (so no toque, sem repetir) trocam a pagina de
    // debuffs da HUD.
    Window_DTOpponentCommand.prototype.setPageHandler = function (handler) {
        this._pageHandler = handler;
    };

    Window_DTOpponentCommand.prototype.cursorRight = function (wrap) {
        if (wrap && this._pageHandler && this._pageHandler(1)) SoundManager.playCursor();
    };

    Window_DTOpponentCommand.prototype.cursorLeft = function (wrap) {
        if (wrap && this._pageHandler && this._pageHandler(-1)) SoundManager.playCursor();
    };

    // Ao lado da unidade, como o menu de acoes (SRPG_core), sem cobrir a HUD.
    Window_DTOpponentCommand.prototype.setup = function (event, bottomLimit) {
        this.height = this.windowHeight();
        this.refresh();
        this.x = Math.max(event.screenX() - $gameMap.tileWidth() / 2 - this.width, 0);
        var eventY = Math.min(event.screenY(), Graphics.boxHeight - 160);
        this.y = Math.max(0, Math.min(eventY - this.height, bottomLimit - this.height));
        this.select(0);
        this.show();
        this.activate();
        this.open();
        this._dtWaitRelease = true;
    };

    // O OK que abriu o menu nao escolhe "Estado": no preparo o startMapEvent
    // roda antes do update das janelas no mesmo quadro e o menu ja abre
    // aberto. So vale depois de soltar o OK.
    Window_DTOpponentCommand.prototype.processHandling = function () {
        if (this._dtWaitRelease) {
            if (Input.isPressed('ok') || TouchInput.isPressed()) return;
            this._dtWaitRelease = false;
        }
        Window_Command.prototype.processHandling.call(this);
    };

    Window_DTOpponentCommand.prototype.processTouch = function () {
        if (this._dtWaitRelease) return;
        Window_Command.prototype.processTouch.call(this);
    };

    //=========================================================================
    // Window_DTOpponentEffects — efeitos ativos (aba Efeitos da tela de
    // Estado, com o oponente no lugar do personagem)
    //=========================================================================

    function Window_DTOpponentEffects() {
        this.initialize.apply(this, arguments);
    }

    Window_DTOpponentEffects.prototype = Object.create(StatusInfo.prototype);
    Window_DTOpponentEffects.prototype.constructor = Window_DTOpponentEffects;

    Window_DTOpponentEffects.prototype.initialize = function (x, y, width, height) {
        StatusInfo.prototype.initialize.call(this, x, y, width, height, null);
        this._symbol = 'passives';
        // Fundo opaco da batalha (o skin redesenha com o novo tamanho).
        this._dtSkinFill = UI.BATTLE_PANEL_BG || this._dtSkinFill;
        if (this._dtPanel) this._dtPanel._w = -1;
        this.hide();
        this.deactivate();
    };

    Window_DTOpponentEffects.prototype.setUnit = function (battler) {
        this._actor = battler;
        this.setTopRow(0);
        this.refresh();
        this.select(this.maxItems() > 0 ? 0 : -1);
    };

    //=========================================================================
    // Alcance do oponente: movimento + todos os ataques que ele pode usar,
    // de todas as posicoes onde pode parar
    //=========================================================================

    var ALL_AREA_SHAPES = ['allactor', 'allenemy', 'allfriend', 'allopponent'];
    var BLOCKING_TYPES = ['actor', 'enemy', 'playerEvent'];

    // Habilidade que cria uma zona do SRPG_FieldZones que faz mal aos agentes
    // (estado, dano ao entrar ou ao ficar). No SRPG_FieldZones, "Ally" = lado
    // dos agentes. Zonas "self" ficam no proprio oponente: nao contam.
    var _zoneParams = PluginManager.parameters('SRPG_FieldZones');
    var ZONE_STAY_DMG_DEFAULT = { overdrive: 5 };

    function zoneHarmsActors(skill) {
        var tag = skill.meta.srpgCreateZone;
        if (!tag) return false;
        var parts = String(tag).split(',').map(function (part) { return part.trim(); });
        if (parts.some(function (part) { return part.toLowerCase() === 'self'; })) return false;
        var type = parts[0];
        var states = String(_zoneParams[type + '_enterStateAlly'] || '').trim();
        var enterDmg = Number(_zoneParams[type + '_enterDmgAlly'] || 0);
        var stayDmg = Number(_zoneParams[type + '_stayDmgAlly'] || ZONE_STAY_DMG_DEFAULT[type] || 0);
        return states !== '' || enterDmg > 0 || stayDmg > 0;
    }

    // Ataques: escopo de oponente (1-6) ou zona que faz mal aos agentes. Os
    // que ele nao consegue usar agora (custo, habilidade ou tipo selado,
    // arma) ficam de fora.
    function threatSkills(battler) {
        var list = [];
        var attack = $dataSkills[battler.attackSkillId()];
        if (attack) list.push(attack);
        var skills = typeof battler.skills === 'function' ? battler.skills() : [];
        skills.forEach(function (skill) {
            if (skill && list.indexOf(skill) < 0) list.push(skill);
        });
        return list.filter(function (skill) {
            if (!(skill.scope >= 1 && skill.scope <= 6) && !zoneHarmsActors(skill)) return false;
            if (!battler.canPaySkillCost(skill)) return false;
            if (battler.isSkillSealed(skill.id) || battler.isSkillTypeSealed(skill.stypeId)) return false;
            if (battler.isActor() && !battler.isSkillWtypeOk(skill)) return false;
            return true;
        });
    }

    // Casas onde pode terminar o movimento (a propria e as livres), como no
    // srpgMakeMoveTable do SRPG_RangeControl.
    function standPositions(event, cells) {
        var seen = {};
        var list = [];
        cells.forEach(function (cell) {
            var x = cell[0];
            var y = cell[1];
            var key = x + ',' + y;
            if (seen[key]) return;
            seen[key] = true;
            var occupied = $gameMap.events().some(function (other) {
                return other !== event && !other.isErased() && other.pos(x, y) &&
                    BLOCKING_TYPES.indexOf(other.isType()) >= 0;
            });
            if (!occupied) list.push([x, y]);
        });
        return list;
    }

    function emptyGrid(value) {
        var grid = [];
        for (var i = 0; i < $dataMap.width; i++) {
            var col = [];
            for (var j = 0; j < $dataMap.height; j++) {
                col[j] = typeof value === 'function' ? value() : value;
            }
            grid[i] = col;
        }
        return grid;
    }

    // Tabelas de alcance zeradas, mantendo a de movimento.
    function resetRangeTables() {
        $gameTemp._RangeTable = emptyGrid(function () { return [-1, []]; });
        $gameTemp._RangeList = [];
        $gameTemp._RangeMoveTable = emptyGrid(function () { return []; });
    }

    function skillRange(battler, skill) {
        try {
            return battler.srpgSkillRange(skill);
        } catch (e) {
            return Number(skill.meta.srpgRange) || 1;
        }
    }

    // Casas que a habilidade pode mirar, com as posicoes de onde mira cada uma
    // (usa o makeRangeTable do SRPG: alcance minimo, linha de visao, alcances
    // especiais e "todos os oponentes").
    function skillTargets(event, battler, skill, positions) {
        resetRangeTables();
        var range = skillRange(battler, skill);
        positions.forEach(function (pos) {
            event.makeRangeTable(pos[0], pos[1], range, null, pos[0], pos[1], skill);
        });
        var targets = [];
        var table = $gameTemp._RangeMoveTable;
        for (var x = 0; x < table.length; x++) {
            for (var y = 0; y < table[x].length; y++) {
                var origins = table[x][y];
                if (origins.length > 0 || $gameTemp._RangeTable[x][y][0] >= 0) {
                    targets.push({ x: x, y: y, origins: origins });
                }
            }
        }
        return targets;
    }

    // Mesma conta do SRPG_AoE (Game_Character.dirTo).
    function directionBetween(fromX, fromY, toX, toY) {
        var dx = fromX - toX;
        var dy = fromY - toY;
        if (Math.abs(dx) > Math.abs(dy)) return dx > 0 ? 4 : 6;
        if (dy !== 0) return dy > 0 ? 8 : 2;
        return 5;
    }

    // Area da habilidade em volta da casa mirada, para cada direcao possivel.
    function markArea(mark, target, size, minSize, shape) {
        var dirs = {};
        if (target.origins.length === 0) dirs[5] = true;
        target.origins.forEach(function (origin) {
            dirs[directionBetween(origin.x, origin.y, target.x, target.y)] = true;
        });
        Object.keys(dirs).forEach(function (dir) {
            for (var dx = -size; dx <= size; dx++) {
                for (var dy = -size; dy <= size; dy++) {
                    if ($gameMap.inArea(dx, dy, size, minSize, shape, Number(dir))) {
                        mark(target.x + dx, target.y + dy);
                    }
                }
            }
        });
    }

    function makeOpponentRangeTable(event, battler) {
        $gameTemp.clearMoveTable();
        event.makeMoveTable(event.posX(), event.posY(), battler.srpgMove(), [0], battler.srpgThroughTag());
        var moveCells = $gameTemp.moveList().slice();
        var stands = standPositions(event, moveCells);
        var here = [[event.posX(), event.posY()]];

        var attack = {};
        function mark(x, y) {
            if ($gameMap.isValid(x, y)) attack[x + ',' + y] = [x, y];
        }

        threatSkills(battler).forEach(function (skill) {
            var positions = skill.meta.notUseAfterMove ? here : stands;
            var size = Number(skill.meta.srpgAreaRange) || 0;
            var minSize = Number(skill.meta.srpgAreaMinRange) || 0;
            // Igual ao Game_Action.areaType do SRPG_AoE.
            var shape = String(skill.meta.srpgAreaType || '').toLowerCase();
            var isArea = size > 0 && ALL_AREA_SHAPES.indexOf(shape) < 0;
            skillTargets(event, battler, skill, positions).forEach(function (target) {
                mark(target.x, target.y);
                if (isArea) markArea(mark, target, size, minSize, shape);
            });
        });

        // Movimento em azul; ataque (fora do movimento) em vermelho.
        resetRangeTables();
        var moveKeys = {};
        var moveList = [];
        moveCells.forEach(function (cell) {
            var key = cell[0] + ',' + cell[1];
            if (moveKeys[key]) return;
            moveKeys[key] = true;
            moveList.push([cell[0], cell[1], false]);
        });
        Object.keys(attack).forEach(function (key) {
            var cell = attack[key];
            $gameTemp._RangeTable[cell[0]][cell[1]] = [0, []];
            if (!moveKeys[key]) $gameTemp._RangeList.push([cell[0], cell[1], true]);
        });
        $gameTemp._MoveList = moveList;
        $gameTemp.pushRangeListToMoveList();
        $gameTemp.setResetMoveList(true);
    }

    //=========================================================================
    // Scene_Map
    //=========================================================================

    var _Scene_Map_createAllWindows = Scene_Map.prototype.createAllWindows;
    Scene_Map.prototype.createAllWindows = function () {
        _Scene_Map_createAllWindows.call(this);
        this.createDTOpponentWindows();
    };

    Scene_Map.prototype.createDTOpponentWindows = function () {
        this._dtOpponentOpen = false;
        this._dtOpponentHud = new Window_DTOpponentHud();
        this.addWindow(this._dtOpponentHud);
        this._dtOpponentCommand = new Window_DTOpponentCommand();
        this._dtOpponentCommand.setHandler('status', this.dtOpponentShowEffects.bind(this));
        this._dtOpponentCommand.setHandler('range', this.dtOpponentShowRange.bind(this));
        this._dtOpponentCommand.setHandler('cancel', this.dtOpponentCancel.bind(this));
        var hud = this._dtOpponentHud;
        this._dtOpponentCommand.setPageHandler(function (delta) {
            return hud.changePage(delta);
        });
        this.addWindow(this._dtOpponentCommand);
        this._dtOpponentHeader = new UI.Window_DTBattleHeader(0, 0, 200, 70, 'D-TERMINAL · EFEITOS ATIVOS', statusIcon(), '');
        this._dtOpponentHeader.hide();
        this.addWindow(this._dtOpponentHeader);
        this._dtOpponentEffects = new Window_DTOpponentEffects(0, 0, 200, 200);
        this._dtOpponentEffects.setHandler('ok', this.dtOpponentHideEffects.bind(this));
        this._dtOpponentEffects.setHandler('cancel', this.dtOpponentHideEffects.bind(this));
        this.addWindow(this._dtOpponentEffects);
    };

    // Chamado logo depois que o SRPG entra em 'status_window' com um oponente:
    // a janela de inspecao do SRPG nao abre; abrem a HUD e o menu.
    Scene_Map.prototype.dtOpponentOpen = function () {
        var flag = $gameSystem.srpgStatusWindowNeedRefresh();
        var battler = flag && flag[1] ? flag[1][1] : null;
        var event = $gameTemp.activeEvent();
        if (!battler || !event || !this._dtOpponentHud) return;
        $gameSystem.clearSrpgStatusWindowNeedRefresh();
        // O alcance so aparece pelo comando "Alcance".
        $gameTemp.clearMoveTable();
        $gameTemp.setResetMoveList(true);
        this._dtOpponentOpen = true;
        this._dtOpponentRange = false;
        this._dtOpponentHud.show();
        this._dtOpponentHud.setBattler(battler);
        this._dtOpponentCommand.setup(event, this._dtOpponentHud.y + 8);
    };

    Scene_Map.prototype.dtOpponentClose = function () {
        this._dtOpponentOpen = false;
        this._dtOpponentRange = false;
        this._dtOpponentHud.show();
        this._dtOpponentHud.clearBattler();
        this._dtOpponentCommand.deactivate();
        this._dtOpponentCommand.close();
        this._dtOpponentHeader.hide();
        this._dtOpponentEffects.deactivate();
        this._dtOpponentEffects.hide();
    };

    // Cancelar no menu: volta ao cursor livre (como fechar a janela de
    // inspecao do SRPG).
    Scene_Map.prototype.dtOpponentCancel = function () {
        this.dtOpponentClose();
        $gameTemp.clearActiveEvent();
        $gameSystem.setSubBattlePhase('normal');
        $gameTemp.clearMoveTable();
        if ($gameSystem.isBattlePhase() === 'battle_prepare' && $gameTemp.srpgMakePrepareTable) {
            $gameTemp.srpgMakePrepareTable();
        }
    };

    // Cabecalho em cima e lista de efeitos acima da HUD (mesmo espaco das
    // listas de habilidades e itens do DT_ActorMenus).
    Scene_Map.prototype.layoutDTOpponentEffects = function () {
        var top = 12;
        var bottom = this._dtOpponentHud.y - 4;
        var x = 16;
        var w = Graphics.boxWidth - 32;
        var header = this._dtOpponentHeader;
        header.move(x - 9, top - 9, w + 18, HEAD_H + 18);
        header.createContents();
        var bodyY = top + HEAD_H + GAP;
        var list = this._dtOpponentEffects;
        list.move(x - 3, bodyY - 3, w + 6, bottom - bodyY + 6);
        list.createContents();
        if (UI.attachCorners) UI.attachCorners(list);
    };

    Scene_Map.prototype.dtOpponentShowEffects = function () {
        var battler = this._dtOpponentHud._battler;
        if (!battler) {
            this._dtOpponentCommand.activate();
            return;
        }
        this.layoutDTOpponentEffects();
        this._dtOpponentHeader.setTitle(battler.name(), statusIcon());
        this._dtOpponentHeader.show();
        this._dtOpponentCommand.hide();
        this._dtOpponentEffects.setUnit(battler);
        this._dtOpponentEffects.show();
        this._dtOpponentEffects.activate();
    };

    Scene_Map.prototype.dtOpponentHideEffects = function () {
        this._dtOpponentEffects.deactivate();
        this._dtOpponentEffects.hide();
        this._dtOpponentHeader.hide();
        this._dtOpponentCommand.show();
        this._dtOpponentCommand.activate();
    };

    // "Alcance": esconde menu e HUD e mostra so o alcance do oponente.
    Scene_Map.prototype.dtOpponentShowRange = function () {
        var event = $gameTemp.activeEvent();
        var battler = this._dtOpponentHud._battler;
        if (!event || !battler) {
            this._dtOpponentCommand.activate();
            return;
        }
        makeOpponentRangeTable(event, battler);
        this._dtOpponentRange = true;
        this._dtOpponentRangeArmed = false;
        this._dtOpponentCommand.hide();
        this._dtOpponentHud.hide();
    };

    Scene_Map.prototype.dtOpponentHideRange = function () {
        this._dtOpponentRange = false;
        $gameTemp.clearMoveTable();
        $gameTemp.setResetMoveList(true);
        this._dtOpponentHud.show();
        this._dtOpponentCommand.show();
        this._dtOpponentCommand.activate();
    };

    // OK, Esc ou clique voltam ao menu (so depois de soltar o OK que abriu).
    Scene_Map.prototype.updateDTOpponentRange = function () {
        if (!this._dtOpponentRange) return;
        if (!this._dtOpponentRangeArmed) {
            if (!Input.isPressed('ok') && !TouchInput.isPressed()) this._dtOpponentRangeArmed = true;
            return;
        }
        if (Input.isTriggered('ok') || Input.isTriggered('cancel') ||
                TouchInput.isTriggered() || TouchInput.isCancelled()) {
            SoundManager.playCancel();
            this.dtOpponentHideRange();
        }
    };

    var _Scene_Map_update = Scene_Map.prototype.update;
    Scene_Map.prototype.update = function () {
        _Scene_Map_update.call(this);
        // Algo tirou o SRPG da inspecao (fim de turno, evento...): fecha.
        if (this._dtOpponentOpen &&
                (!$gameSystem.isSRPGMode() || $gameSystem.isSubBattlePhase() !== 'status_window')) {
            this.dtOpponentClose();
            return;
        }
        if (this._dtOpponentOpen) this.updateDTOpponentRange();
    };

    // Com o menu aberto, Esc/clique direito e do menu (o SRPG_StatusWindow
    // fecharia a inspecao por conta propria).
    var _Scene_Map_updateCallMenu = Scene_Map.prototype.updateCallMenu;
    Scene_Map.prototype.updateCallMenu = function () {
        if (this._dtOpponentOpen) {
            this.menuCalling = false;
            return;
        }
        _Scene_Map_updateCallMenu.call(this);
    };

    //=========================================================================
    // Game_Player
    //=========================================================================

    function isOpponentInspection() {
        if (!$gameSystem.isSRPGMode() || $gameSystem.isSubBattlePhase() !== 'status_window') return false;
        var event = $gameTemp.activeEvent();
        if (!event || event.isType() !== 'enemy') return false;
        var flag = $gameSystem.srpgStatusWindowNeedRefresh();
        return !!(flag && flag[0] && flag[1] && flag[1][1]);
    }

    var _Game_Player_startMapEvent = Game_Player.prototype.startMapEvent;
    Game_Player.prototype.startMapEvent = function (x, y, triggers, normal) {
        var wasInspecting = $gameSystem.isSRPGMode() && $gameSystem.isSubBattlePhase() === 'status_window';
        _Game_Player_startMapEvent.call(this, x, y, triggers, normal);
        if (wasInspecting || !isOpponentInspection()) return;
        var scene = SceneManager._scene;
        if (scene instanceof Scene_Map && scene.dtOpponentOpen) scene.dtOpponentOpen();
    };

    // OK no mapa passava a pagina da janela de inspecao; com o menu aberto,
    // o OK e do menu.
    var _Game_Player_triggerAction = Game_Player.prototype.triggerAction;
    Game_Player.prototype.triggerAction = function () {
        var scene = SceneManager._scene;
        if (scene instanceof Scene_Map && scene._dtOpponentOpen) return false;
        return _Game_Player_triggerAction.call(this);
    };

    // Para depurar o alcance pelo console.
    window.DTOpponentInfo = {
        threatSkills: threatSkills,
        standPositions: standPositions,
        makeRangeTable: makeOpponentRangeTable
    };

    window.Window_DTOpponentHud = Window_DTOpponentHud;
    window.Window_DTOpponentCommand = Window_DTOpponentCommand;
    window.Window_DTOpponentEffects = Window_DTOpponentEffects;
})();
