//=============================================================================
// DT_BattleLog.js
//=============================================================================
/*:
 * @plugindesc v1.2 Log de batalha SRPG no Visual DigiTati, acessivel pelo
 * menu principal durante o combate. Limpo ao fim de cada combate.
 * @author Digimon Tactics
 *
 * @param Command Name
 * @desc Nome do comando no menu principal durante a batalha.
 * @default Log de Batalha
 *
 * @param Title
 * @desc Titulo exibido no cabecalho da tela do log.
 * @default Log de Batalha
 *
 * @param Header Icon
 * @text Icone do cabecalho
 * @type number
 * @desc Vazio = o icone do comando "dtBattleLog" no DT_MainMenu
 * (Command Icons).
 * @default
 *
 * @param Max Entries
 * @desc Quantidade maxima de entradas guardadas (as mais antigas saem).
 * @type number
 * @default 200
 *
 * @help
 * ============================================================================
 * Funcionamento
 * ============================================================================
 * Registra automaticamente durante batalhas SRPG ($gameSystem.isSRPGMode()):
 *  - Inicio de cada turno / fase (aliada e inimiga)
 *  - Cada uso de skill/item: usuario, skill e, para cada alvo, dano, cura,
 *    MP, critico, erro/esquiva, estados e buffs aplicados/removidos, derrota
 *  - Contra-ataques (map battle)
 *  - Dano/cura continuos de fim de turno (veneno, regeneracao...)
 *
 * O log e limpo no inicio (startSRPG) e no fim (endSRPG) de cada batalha.
 *
 * O comando "Log de Batalha" aparece no menu principal so durante a batalha,
 * logo abaixo de "Fim do Turno". A tela usa o Visual DigiTati (requer o
 * DT_DTerminal e o DT_MainMenu ativos; podem ficar abaixo deste plugin):
 *  - Cada turno abre com uma faixa "TURNO 03 · Fase Aliada", que fica presa
 *    no topo do painel enquanto o turno rola.
 *  - Cada uso de skill vira um cartao: usuario > skill e uma linha por alvo
 *    com selos de resultado. Alvos de uma mesma area ficam no mesmo cartao.
 *  - Aliados em ciano, inimigos em vermelho.
 *
 * Controles:
 *  - Cima/Baixo, roda do mouse ou arrastar: rola
 *  - Q/W (PageUp/PageDown): rola uma pagina
 *  - Esquerda/Direita: turno anterior / seguinte
 *  - Cancelar: volta ao menu
 *
 * ============================================================================
 * Notetags
 * ============================================================================
 * Skill/Item:  <Hide In Battle Log>   nao registra essa skill/item
 * State:       <Hide In Battle Log>   nao mostra esse estado no log
 *
 * ============================================================================
 * Plugin Commands
 * ============================================================================
 * DTBattleLog add texto     adiciona uma linha (aceita \C[n], \I[n], \V[n])
 * DTBattleLog clear         limpa o log
 * DTBattleLog open          abre a tela do log
 *
 * Script: DTBattleLog.add("texto");
 */

var DTBattleLog = DTBattleLog || {};

(function () {
    'use strict';

    var params = PluginManager.parameters('DT_BattleLog');
    var P = {
        commandName: String(params['Command Name'] || 'Log de Batalha'),
        title: String(params['Title'] || 'Log de Batalha'),
        headerIcon: params['Header Icon'] === undefined ? '' : String(params['Header Icon']),
        maxEntries: Number(params['Max Entries'] || 200)
    };

    var srpgParams = PluginManager.parameters('SRPG_core');
    var turnVarId = Number(srpgParams['turnVarID'] || 3);

    //=========================================================================
    // API
    // Entradas (salvas em $gameSystem._dtBattleLog, so dados simples):
    //   { k: 'turn', turn, side }
    //   { k: 'act', side, user, item, icon, counter, hits: [{ name, side, parts }] }
    //   { k: 'regen', side, name, v, ko }
    //   { k: 'text', text }      (DTBattleLog.add; strings da v1.1 tambem)
    //=========================================================================
    DTBattleLog._currentMapSkill = null;
    DTBattleLog._lastGroup = null;
    DTBattleLog._markCounters = false;

    DTBattleLog.isActive = function () {
        return !!($gameSystem && $gameSystem.isSRPGMode && $gameSystem.isSRPGMode());
    };

    DTBattleLog.entries = function () {
        if (!$gameSystem._dtBattleLog) $gameSystem._dtBattleLog = [];
        return $gameSystem._dtBattleLog;
    };

    DTBattleLog.push = function (entry) {
        var list = this.entries();
        list.push(entry);
        while (list.length > P.maxEntries) list.shift();
    };

    DTBattleLog.add = function (text) {
        this.push({ k: 'text', text: String(text) });
    };

    DTBattleLog.clear = function () {
        if ($gameSystem) $gameSystem._dtBattleLog = [];
        this._lastGroup = null;
    };

    DTBattleLog.open = function () {
        if (!window.DTUI || !window.DTUI.Window_DTMenuHeader) {
            console.error('DT_BattleLog: a tela precisa do DT_DTerminal e do DT_MainMenu ativos.');
            return;
        }
        SceneManager.push(Scene_DTBattleLog);
    };

    //=========================================================================
    // Registro
    //=========================================================================
    function sideOf(battler) {
        return battler.isActor() ? 'ally' : 'enemy';
    }

    function isHidden(obj) {
        return !obj || !obj.name || !!(obj.meta && obj.meta['Hide In Battle Log']);
    }

    function itemKey(item) {
        return (DataManager.isSkill(item) ? 's' : 'i') + item.id;
    }

    function pushState(parts, id, on, deathId) {
        var state = $dataStates[id];
        if (id === deathId || isHidden(state)) return;
        parts.push({ t: 'state', on: on, icon: state.iconIndex, name: state.name });
    }

    function resultParts(target) {
        var result = target.result();
        if (!result.used) return [{ t: 'none' }];
        if (!result.isHit()) return [{ t: result.evaded ? 'evade' : 'miss' }];
        var deathId = target.deathStateId();
        var parts = [];
        if (result.hpAffected) {
            parts.push(result.hpDamage >= 0 ? { t: 'dmg', v: result.hpDamage } : { t: 'heal', v: -result.hpDamage });
        }
        if (result.critical) parts.push({ t: 'crit' });
        if (result.mpDamage > 0) {
            parts.push({ t: 'mpDmg', v: result.mpDamage });
        } else if (result.mpDamage < 0) {
            parts.push({ t: 'mpHeal', v: -result.mpDamage });
        }
        result.addedStates.forEach(function (id) {
            pushState(parts, id, true, deathId);
        });
        result.removedStates.forEach(function (id) {
            pushState(parts, id, false, deathId);
        });
        result.addedBuffs.forEach(function (id) {
            parts.push({ t: 'buff', p: id, up: true });
        });
        result.addedDebuffs.forEach(function (id) {
            parts.push({ t: 'buff', p: id, up: false });
        });
        if (result.addedStates.indexOf(deathId) >= 0) parts.push({ t: 'ko' });
        if (parts.length === 0) parts.push({ t: 'none' });
        return parts;
    }

    // Um cartao por uso de skill. Repeticoes usam a mesma Game_Action; numa
    // area, o SRPG_AoEAnimation usa outra Game_Action a partir do 2o alvo,
    // entao vale tambem "mesmo usuario e skill, alvo ainda nao atingido".
    DTBattleLog.groupFor = function (action, subject, key, counter, target) {
        var group = this._lastGroup;
        var list = this.entries();
        if (!group || list[list.length - 1] !== group.entry) return null;
        if (group.action === action) return group;
        if (group.subject === subject && group.key === key && group.counter === counter &&
            group.targets.indexOf(target) < 0) return group;
        return null;
    };

    DTBattleLog.logAction = function (action, target) {
        var item = action.item();
        var subject = action.subject();
        if (!item || !subject || !target || isHidden(item)) return;
        var data = this._currentMapSkill;
        var counter = !!(data && (data.counter || data.dtCounter) && data.action === action);
        var key = itemKey(item);
        var group = this.groupFor(action, subject, key, counter, target);
        if (!group) {
            group = {
                subject: subject,
                key: key,
                counter: counter,
                targets: [],
                entry: {
                    k: 'act',
                    side: sideOf(subject),
                    user: subject.name(),
                    item: item.name,
                    icon: item.iconIndex,
                    counter: counter,
                    hits: []
                }
            };
            this.push(group.entry);
            this._lastGroup = group;
        }
        group.action = action;
        group.targets.push(target);
        group.entry.hits.push({ name: target.name(), side: sideOf(target), parts: resultParts(target) });
    };

    DTBattleLog.logTurn = function (side) {
        this.push({ k: 'turn', turn: $gameVariables.value(turnVarId), side: side });
    };

    //=========================================================================
    // Hooks de batalha
    //=========================================================================
    var _Game_System_startSRPG = Game_System.prototype.startSRPG;
    Game_System.prototype.startSRPG = function () {
        DTBattleLog.clear();
        _Game_System_startSRPG.apply(this, arguments);
    };

    var _Game_System_endSRPG = Game_System.prototype.endSRPG;
    Game_System.prototype.endSRPG = function () {
        _Game_System_endSRPG.apply(this, arguments);
        DTBattleLog.clear();
    };

    var _Game_System_srpgStartActorTurn = Game_System.prototype.srpgStartActorTurn;
    Game_System.prototype.srpgStartActorTurn = function () {
        _Game_System_srpgStartActorTurn.apply(this, arguments);
        if (DTBattleLog.isActive()) DTBattleLog.logTurn('ally');
    };

    var _Game_System_srpgStartEnemyTurn = Game_System.prototype.srpgStartEnemyTurn;
    Game_System.prototype.srpgStartEnemyTurn = function () {
        _Game_System_srpgStartEnemyTurn.apply(this, arguments);
        if (DTBattleLog.isActive()) DTBattleLog.logTurn('enemy');
    };

    var _Game_Action_apply = Game_Action.prototype.apply;
    Game_Action.prototype.apply = function (target) {
        _Game_Action_apply.apply(this, arguments);
        if (!DTBattleLog.isActive()) return;
        try {
            DTBattleLog.logAction(this, target);
        } catch (e) {
            console.error('DT_BattleLog:', e);
        }
    };

    var _Game_Battler_regenerateHp = Game_Battler.prototype.regenerateHp;
    Game_Battler.prototype.regenerateHp = function () {
        var before = this.hp;
        var wasAlive = this.isAlive();
        _Game_Battler_regenerateHp.apply(this, arguments);
        if (!DTBattleLog.isActive()) return;
        var diff = this.hp - before;
        if (diff === 0) return;
        DTBattleLog.push({
            k: 'regen',
            side: sideOf(this),
            name: this.name(),
            v: diff,
            ko: wasAlive && this.isDead()
        });
    };

    // Guarda o item da fila de map battle em execucao, para detectar contra-ataques.
    if (Scene_Map.prototype.srpgInvokeMapSkill) {
        var _Scene_Map_srpgInvokeMapSkill = Scene_Map.prototype.srpgInvokeMapSkill;
        Scene_Map.prototype.srpgInvokeMapSkill = function (data) {
            DTBattleLog._currentMapSkill = data;
            try {
                return _Scene_Map_srpgInvokeMapSkill.apply(this, arguments);
            } finally {
                DTBattleLog._currentMapSkill = null;
            }
        };
    }

    // O SRPG_AoEAnimation monta os contra-ataques sem a marca "counter" do
    // core (que tambem impede o contra-ataque de um contra-ataque). A marca
    // dtCounter serve so ao log.
    if (Scene_Map.prototype.addTargetCounterAttack && Scene_Map.prototype.srpgAddMapSkill) {
        var _Scene_Map_addTargetCounterAttack = Scene_Map.prototype.addTargetCounterAttack;
        Scene_Map.prototype.addTargetCounterAttack = function () {
            DTBattleLog._markCounters = true;
            try {
                return _Scene_Map_addTargetCounterAttack.apply(this, arguments);
            } finally {
                DTBattleLog._markCounters = false;
            }
        };

        var _Scene_Map_srpgAddMapSkill = Scene_Map.prototype.srpgAddMapSkill;
        Scene_Map.prototype.srpgAddMapSkill = function (action, user, target, addToFront) {
            _Scene_Map_srpgAddMapSkill.apply(this, arguments);
            var list = this._srpgSkillList;
            if (!DTBattleLog._markCounters || !list || list.length === 0) return;
            var data = addToFront ? list[0] : list[list.length - 1];
            if (data && data.action === action) data.dtCounter = true;
        };
    }

    //=========================================================================
    // Plugin Commands
    //=========================================================================
    var _Game_Interpreter_pluginCommand = Game_Interpreter.prototype.pluginCommand;
    Game_Interpreter.prototype.pluginCommand = function (command, args) {
        _Game_Interpreter_pluginCommand.apply(this, arguments);
        if (command !== 'DTBattleLog') return;
        switch ((args[0] || '').toLowerCase()) {
            case 'add':   DTBattleLog.add(args.slice(1).join(' ')); break;
            case 'clear': DTBattleLog.clear(); break;
            case 'open':  DTBattleLog.open(); break;
        }
    };

    //=========================================================================
    // Menu principal (YEP_MainMenuManager substitui makeCommandList/createCommandWindow,
    // entao os hooks ficam por fora dele)
    //=========================================================================
    DTBattleLog.isMenuCommandVisible = function () {
        if (!this.isActive()) return false;
        return !($gameSystem.isBattlePhase && $gameSystem.isBattlePhase() === 'battle_prepare');
    };

    var _Window_MenuCommand_makeCommandList = Window_MenuCommand.prototype.makeCommandList;
    Window_MenuCommand.prototype.makeCommandList = function () {
        _Window_MenuCommand_makeCommandList.apply(this, arguments);
        if (!DTBattleLog.isMenuCommandVisible()) return;
        var command = { name: P.commandName, symbol: 'dtBattleLog', enabled: true, ext: null };
        var index = this.findSymbol('turnEnd');
        this._list.splice(index >= 0 ? index + 1 : 0, 0, command);
    };

    var _Scene_Menu_createCommandWindow = Scene_Menu.prototype.createCommandWindow;
    Scene_Menu.prototype.createCommandWindow = function () {
        _Scene_Menu_createCommandWindow.apply(this, arguments);
        this._commandWindow.setHandler('dtBattleLog', this.commandDTBattleLog.bind(this));
    };

    Scene_Menu.prototype.commandDTBattleLog = function () {
        DTBattleLog.open();
    };

    //=========================================================================
    // Visual DigiTati. window.DTUI vem do DT_DTerminal / DT_MainMenu, que
    // carregam depois deste plugin: tudo que usa DTUI roda so com a tela
    // aberta (UI e preenchido no create da cena).
    //=========================================================================
    var UI = null;

    var HEADER_H = 84;      // mesmo cabecalho do menu principal
    var FOOTER_H = 30;
    var EDGE = 25;          // bordas dos paineis, alinhadas ao cabecalho
    var GAP = 8;
    var PANEL_PAD = 12;
    var SIDE = 6;           // margem lateral dos cartoes no contents
    var CARD_GAP = 6;
    var TURN_H = 38;
    var HEAD_H = 32;        // linha "usuario > skill"
    var ROW_H = 28;         // linha de alvo / selos
    var CHIP_H = 22;
    var CHIP_GAP = 6;
    var CHIP_FONT = 14;
    var NAME_W = 190;
    var TARGET_W = 170;
    var TEXT_SIZE = 16;
    var TEXT_LINE = 26;
    var TEXT_ICON = 20;
    var LINE_STEP = 40;     // Cima/Baixo
    var HOLD_SPEED = 12;    // segurando Cima/Baixo (px por quadro)
    var WHEEL_MAX = 120;
    var INTRO_FRAMES = 32;
    var OUTRO_FRAMES = 18;
    var GOOD = '#9dffb0';
    var LINK = 'rgba(255, 255, 255, 0.16)';
    var CARD_FILL = 'rgba(255, 255, 255, 0.045)';
    var CARD_STROKE = 'rgba(255, 255, 255, 0.08)';
    var MUTED_FILL = 'rgba(255, 255, 255, 0.05)';
    var MUTED_STROKE = 'rgba(255, 255, 255, 0.16)';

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

    // Icone do cabecalho = icone do comando que abriu a tela no menu principal.
    function headerIcon() {
        if (P.headerIcon !== '') return Number(P.headerIcon);
        var icons = parsePairs(PluginManager.parameters('DT_MainMenu')['Command Icons'] || '');
        return Number(icons.dtBattleLog || 187);
    }

    function makeLayout() {
        var w = Graphics.boxWidth;
        var h = Graphics.boxHeight;
        var footerY = h - FOOTER_H - 8;
        var bodyY = 12 + HEADER_H - 9 + GAP;
        return {
            body: { x: EDGE, y: bodyY, w: w - EDGE * 2, h: footerY - 6 - bodyY },
            footer: { x: EDGE, y: footerY, w: w - EDGE * 2, h: FOOTER_H }
        };
    }

    // Janelas com skinWindow desenham o painel 3 px para dentro.
    function skinRect(p) {
        return { x: p.x - 3, y: p.y - 3, w: p.w + 6, h: p.h + 6 };
    }

    function ease(t) {
        t = Math.max(0, Math.min(1, t));
        return 1 - Math.pow(1 - t, 3);
    }

    function pad2(n) {
        n = Number(n) || 0;
        return (n < 10 ? '0' : '') + n;
    }

    function stripCodes(text) {
        return String(text || '').replace(/\\[A-Za-z]+\[[^\]]*\]/g, '').replace(/\\[{}]/g, '').trim();
    }

    function sideColor(side) {
        return side === 'enemy' ? UI.POWER : UI.ACCENT;
    }

    function sideSoft(side) {
        return side === 'enemy' ? 'rgba(255, 122, 122, 0.35)' : UI.ACCENT_SOFT;
    }

    // Reduz a fonte ate o texto caber (sem passar de min).
    function fitFont(bitmap, text, maxWidth, size, min) {
        bitmap.fontSize = size;
        while (size > min && bitmap.measureTextWidth(text) > maxWidth) {
            size--;
            bitmap.fontSize = size;
        }
    }

    // Seta desenhada (a fonte do jogo nao tem os caracteres de seta).
    function drawTriangle(bitmap, cx, cy, dir, color) {
        var ctx = bitmap._context;
        ctx.save();
        ctx.fillStyle = color;
        ctx.beginPath();
        if (dir === 'up') {
            ctx.moveTo(cx - 5, cy + 3);
            ctx.lineTo(cx + 5, cy + 3);
            ctx.lineTo(cx, cy - 4);
        } else if (dir === 'down') {
            ctx.moveTo(cx - 5, cy - 3);
            ctx.lineTo(cx + 5, cy - 3);
            ctx.lineTo(cx, cy + 4);
        } else {
            ctx.moveTo(cx - 3, cy - 5);
            ctx.lineTo(cx + 4, cy);
            ctx.lineTo(cx - 3, cy + 5);
        }
        ctx.closePath();
        ctx.fill();
        ctx.restore();
        bitmap._setDirty();
    }

    function normalize(raw) {
        if (raw && typeof raw === 'object' && raw.k) return raw;
        return { k: 'text', text: String(raw) };
    }

    function countText(n) {
        if (n === 0) return 'Nenhuma ação registrada';
        return n === 1 ? '1 ação registrada' : n + ' ações registradas';
    }

    //=========================================================================
    // Selos de resultado
    //=========================================================================
    function mutedChip(text) {
        return { text: text, fill: MUTED_FILL, stroke: MUTED_STROKE, color: UI.MUTED };
    }

    function chipSpec(part) {
        var n = UI.formatNumber(part.v || 0);
        switch (part.t) {
        case 'dmg':
            return { text: (part.v > 0 ? '-' : '') + n + ' ' + TextManager.hpA,
                fill: 'rgba(255, 122, 122, 0.16)', stroke: 'rgba(255, 122, 122, 0.55)', color: '#ffc4c4' };
        case 'heal':
            return { text: '+' + n + ' ' + TextManager.hpA,
                fill: 'rgba(157, 255, 176, 0.12)', stroke: 'rgba(157, 255, 176, 0.50)', color: GOOD };
        case 'mpDmg':
            return { text: '-' + n + ' ' + TextManager.mpA,
                fill: 'rgba(196, 155, 255, 0.14)', stroke: 'rgba(196, 155, 255, 0.50)', color: '#ebe0ff' };
        case 'mpHeal':
            return { text: '+' + n + ' ' + TextManager.mpA,
                fill: 'rgba(196, 155, 255, 0.14)', stroke: 'rgba(196, 155, 255, 0.50)', color: '#c49bff' };
        case 'crit':
            return { text: 'CRÍTICO', fill: 'rgba(255, 196, 64, 0.18)', stroke: UI.GOLD, color: UI.GOLD_TEXT };
        case 'miss':
            return mutedChip('ERROU');
        case 'evade':
            return mutedChip('ESQUIVOU');
        case 'state':
            if (part.on) {
                return { text: part.name, icon: part.icon,
                    fill: 'rgba(79, 216, 255, 0.10)', stroke: UI.ACCENT_SOFT, color: '#ffffff' };
            }
            // Estado removido: apagado e riscado.
            return { text: part.name, icon: part.icon, strike: true, dim: true,
                fill: 'rgba(255, 255, 255, 0.04)', stroke: 'rgba(255, 255, 255, 0.14)', color: UI.MUTED };
        case 'buff':
            return { text: TextManager.param(part.p), arrow: part.up ? 'up' : 'down',
                arrowColor: part.up ? GOOD : UI.POWER,
                fill: part.up ? 'rgba(157, 255, 176, 0.08)' : 'rgba(255, 122, 122, 0.10)',
                stroke: part.up ? 'rgba(157, 255, 176, 0.40)' : 'rgba(255, 122, 122, 0.45)', color: '#ffffff' };
        case 'ko':
            return { text: 'DERROTADO', fill: 'rgba(255, 90, 90, 0.85)', stroke: null, color: '#ffffff' };
        case 'label':
            return mutedChip(part.text);
        default:
            return mutedChip('SEM EFEITO');
        }
    }

    function chipWidth(bitmap, spec) {
        bitmap.fontSize = CHIP_FONT;
        var w = bitmap.measureTextWidth(spec.text) + 18;
        if (spec.icon) w += 20;
        if (spec.arrow) w += 14;
        return Math.ceil(w);
    }

    function drawChip(bitmap, spec, x, y, w) {
        UI.fillRoundRect(bitmap, x, y, w, CHIP_H, CHIP_H / 2, spec.fill, spec.stroke, 1.5);
        var tx = x + 9;
        if (spec.icon) {
            if (spec.dim) bitmap.paintOpacity = 130;
            UI.drawIconScaled(bitmap, spec.icon, tx - 3, y + 2, 18);
            bitmap.paintOpacity = 255;
            tx += 20;
        }
        bitmap.fontSize = CHIP_FONT;
        bitmap.textColor = spec.color;
        var tw = Math.min(bitmap.measureTextWidth(spec.text), x + w - 9 - tx - (spec.arrow ? 14 : 0));
        bitmap.drawText(spec.text, tx, y, tw + 2, CHIP_H);
        if (spec.strike) bitmap.fillRect(tx, y + CHIP_H / 2, tw, 2, spec.color);
        if (spec.arrow) drawTriangle(bitmap, tx + tw + 9, y + CHIP_H / 2, spec.arrow, spec.arrowColor);
    }

    function regenParts(entry) {
        var parts = [entry.v < 0 ? { t: 'label', text: 'Dano contínuo' } : { t: 'label', text: 'Regeneração' }];
        parts.push(entry.v < 0 ? { t: 'dmg', v: -entry.v } : { t: 'heal', v: entry.v });
        if (entry.ko) parts.push({ t: 'ko' });
        return parts;
    }

    // Cantoneiras como sprite filho da janela (acompanham a janela).
    function attachCorners(win) {
        var sprite = new Sprite(new Bitmap(Math.max(1, win.width), Math.max(1, win.height)));
        UI.drawCorners(sprite.bitmap, 4, 4, win.width - 8, win.height - 8, 12, UI.ACCENT);
        win.addChild(sprite);
    }

    //=========================================================================
    // Window_DTBattleLog — painel com rolagem por pixel. So os cartoes
    // visiveis sao desenhados (o contents tem o tamanho do painel).
    //=========================================================================
    function Window_DTBattleLog() {
        this.initialize.apply(this, arguments);
    }

    Window_DTBattleLog.prototype = Object.create(Window_Base.prototype);
    Window_DTBattleLog.prototype.constructor = Window_DTBattleLog;

    Window_DTBattleLog.prototype.initialize = function (x, y, width, height) {
        this._items = [];
        this._totalH = 0;
        this._scrollY = 0;
        this._targetY = 0;
        this._drawnY = null;
        this._dragY = null;
        this._dragFrom = 0;
        this._scrollKey = null;
        Window_Base.prototype.initialize.call(this, x, y, width, height);
        this.active = true;
        UI.skinWindow(this);
        attachCorners(this);
        this.createScrollbar();
        this.buildLayout();
        this._targetY = this._scrollY = this.maxScroll();
        this.redraw();
    };

    Window_DTBattleLog.prototype.standardPadding = function () {
        return PANEL_PAD;
    };

    Window_DTBattleLog.prototype.standardFontSize = function () {
        return TEXT_SIZE;
    };

    // RS_MessageAlign: o painel posiciona o proprio texto.
    Window_DTBattleLog.prototype.processAlign = function () {
    };

    Window_DTBattleLog.prototype.processDrawIcon = function (iconIndex, textState) {
        UI.drawIconScaled(this.contents, iconIndex, textState.x + 1, textState.y + 3, TEXT_ICON);
        textState.x += TEXT_ICON + 4;
    };

    Window_DTBattleLog.prototype.viewHeight = function () {
        return this.contents.height;
    };

    Window_DTBattleLog.prototype.maxScroll = function () {
        return Math.max(0, this._totalH - this.viewHeight());
    };

    Window_DTBattleLog.prototype.nameX = function () {
        return SIDE + 16;
    };

    Window_DTBattleLog.prototype.chipsX = function () {
        return this.nameX() + 20 + TARGET_W + 14;
    };

    Window_DTBattleLog.prototype.chipsRight = function () {
        return this.contents.width - SIDE - 10;
    };

    //-------------------------------------------------------------------------
    // Layout (altura de cada entrada e posicao dos selos)
    //-------------------------------------------------------------------------
    Window_DTBattleLog.prototype.buildLayout = function () {
        var y = 0;
        this._items = [];
        DTBattleLog.entries().forEach(function (raw) {
            var entry = normalize(raw);
            var item = { entry: entry, y: y, h: 0 };
            if (entry.k === 'turn') {
                item.h = TURN_H;
            } else if (entry.k === 'act') {
                item.hits = entry.hits.map(function (hit) {
                    return this.flowChips(hit.parts);
                }, this);
                item.h = HEAD_H + 6 + item.hits.reduce(function (sum, flow) {
                    return sum + flow.rows * ROW_H;
                }, 0);
            } else if (entry.k === 'regen') {
                item.flow = this.flowChips(regenParts(entry));
                item.h = item.flow.rows * ROW_H + 10;
            } else {
                item.lines = this.wrapText(entry.text);
                item.h = item.lines.length * TEXT_LINE + 10;
            }
            this._items.push(item);
            y += item.h + CARD_GAP;
        }, this);
        this._totalH = this._items.length > 0 ? y : 0;
    };

    // Selos lado a lado a partir da coluna de resultados, quebrando a linha
    // quando nao cabem.
    Window_DTBattleLog.prototype.flowChips = function (parts) {
        var c = this.contents;
        var x0 = this.chipsX();
        var right = this.chipsRight();
        var x = x0;
        var row = 0;
        var chips = parts.map(function (part) {
            var spec = chipSpec(part);
            var w = Math.min(chipWidth(c, spec), right - x0);
            if (x > x0 && x + w > right) {
                row++;
                x = x0;
            }
            var chip = { spec: spec, x: x, row: row, w: w };
            x += w + CHIP_GAP;
            return chip;
        });
        return { chips: chips, rows: row + 1 };
    };

    Window_DTBattleLog.prototype.measure = function (text) {
        var icons = (text.match(/\\I\[\d+\]/gi) || []).length;
        var plain = text.replace(/\\[CI]\[\d+\]/gi, '');
        return this.textWidth(plain) + icons * (TEXT_ICON + 4);
    };

    // Linhas avulsas (DTBattleLog.add): quebra por palavra, mantendo a cor
    // ativa na linha seguinte.
    Window_DTBattleLog.prototype.wrapText = function (text) {
        this.resetFontSettings();
        var maxWidth = this.contents.width - SIDE * 2 - 32;
        var words = String(text).split(' ');
        var lines = [];
        var spaceW = this.textWidth(' ');
        var line = '';
        var lineW = 0;
        var lastColor = '0';
        words.forEach(function (word) {
            var w = this.measure(word);
            if (line && lineW + spaceW + w > maxWidth) {
                lines.push(line);
                line = '\\C[' + lastColor + ']' + word;
                lineW = w;
            } else {
                line += (line ? ' ' : '') + word;
                lineW += (lineW ? spaceW : 0) + w;
            }
            var colors = word.match(/\\C\[(\d+)\]/gi);
            if (colors) lastColor = colors[colors.length - 1].replace(/\D/g, '');
        }, this);
        if (line || lines.length === 0) lines.push(line);
        return lines;
    };

    //-------------------------------------------------------------------------
    // Desenho
    //-------------------------------------------------------------------------
    Window_DTBattleLog.prototype.redraw = function () {
        var c = this.contents;
        var sy = Math.round(this._scrollY);
        this._drawnY = sy;
        c.clear();
        if (this._items.length === 0) {
            this.drawEmpty();
            return;
        }
        var viewH = this.viewHeight();
        this._items.forEach(function (item) {
            if (item.y + item.h < sy || item.y > sy + viewH) return;
            this.drawEntry(item, item.y - sy);
        }, this);
        this.drawStickyTurn(sy);
    };

    Window_DTBattleLog.prototype.drawEmpty = function () {
        var c = this.contents;
        c.fontSize = 18;
        c.textColor = UI.MUTED;
        c.drawText('Nenhuma ação registrada ainda.', 0, c.height / 2 - 16, c.width, 32, 'center');
        this.resetFontSettings();
    };

    Window_DTBattleLog.prototype.drawEntry = function (item, top) {
        switch (item.entry.k) {
        case 'turn':
            this.drawTurn(item.entry, top);
            break;
        case 'act':
            this.drawAct(item, top);
            break;
        case 'regen':
            this.drawRegen(item, top);
            break;
        default:
            this.drawTextCard(item, top);
        }
    };

    // Faixa "TURNO 03  Fase Aliada" com a linha da cor da fase.
    Window_DTBattleLog.prototype.drawTurn = function (entry, top) {
        var c = this.contents;
        var enemy = entry.side === 'enemy';
        var color = sideColor(entry.side);
        var soft = sideSoft(entry.side);
        var cy = top + TURN_H / 2;
        var label = 'TURNO ' + pad2(entry.turn);
        c.fontSize = 13;
        var pw = Math.ceil(c.measureTextWidth(label)) + 24;
        var px = SIDE + 14;
        c.fillRect(SIDE, cy - 1, px - SIDE - 6, 2, soft);
        UI.fillRoundRect(c, px, cy - 12, pw, 24, 12, enemy ? 'rgba(255, 122, 122, 0.16)' : 'rgba(79, 216, 255, 0.14)', color, 1.5);
        c.textColor = '#ffffff';
        c.drawText(label, px, cy - 12, pw, 24, 'center');
        var phase = enemy ? 'Fase Inimiga' : 'Fase Aliada';
        c.fontSize = 16;
        c.textColor = color;
        var tx = px + pw + 12;
        var tw = Math.ceil(c.measureTextWidth(phase));
        c.drawText(phase, tx, cy - 14, tw + 4, 28);
        var lx = tx + tw + 14;
        var lw = c.width - SIDE - lx;
        if (lw > 0) c.gradientFillRect(lx, cy - 1, lw, 2, soft, enemy ? 'rgba(255, 122, 122, 0)' : 'rgba(79, 216, 255, 0)');
        this.resetFontSettings();
    };

    // A faixa do turno em leitura fica presa no topo do painel, empurrada
    // pela faixa do turno seguinte.
    Window_DTBattleLog.prototype.drawStickyTurn = function (sy) {
        if (sy <= 0) return;
        var current = null;
        var next = null;
        for (var i = 0; i < this._items.length; i++) {
            var item = this._items[i];
            if (item.entry.k !== 'turn') continue;
            if (item.y < sy) {
                current = item;
            } else {
                next = item;
                break;
            }
        }
        if (!current) return;
        var top = 0;
        if (next && next.y - sy < TURN_H) top = next.y - sy - TURN_H;
        var c = this.contents;
        var bottom = Math.max(0, top + TURN_H);
        c.clearRect(0, 0, c.width, bottom);
        // Cartoes que passam por baixo da faixa somem aos poucos (sem apagar
        // a faixa seguinte, quando ela ja esta encostando).
        var fadeH = next ? Math.min(16, next.y - sy - bottom) : 16;
        if (fadeH > 0) {
            var ctx = c._context;
            var fade = ctx.createLinearGradient(0, bottom, 0, bottom + 16);
            fade.addColorStop(0, 'rgba(0, 0, 0, 1)');
            fade.addColorStop(1, 'rgba(0, 0, 0, 0)');
            ctx.save();
            ctx.globalCompositeOperation = 'destination-out';
            ctx.fillStyle = fade;
            ctx.fillRect(0, bottom, c.width, fadeH);
            ctx.restore();
            c._setDirty();
        }
        this.drawTurn(current.entry, top);
    };

    Window_DTBattleLog.prototype.drawCard = function (top, h, side) {
        var c = this.contents;
        UI.fillRoundRect(c, SIDE, top, c.width - SIDE * 2, h, 10, CARD_FILL, CARD_STROKE, 1);
        if (side) UI.fillRoundRect(c, SIDE + 5, top + 7, 3, h - 14, 1.5, sideColor(side), null);
    };

    Window_DTBattleLog.prototype.drawChips = function (flow, rowTop) {
        var c = this.contents;
        var dy = Math.floor((ROW_H - CHIP_H) / 2);
        flow.chips.forEach(function (chip) {
            drawChip(c, chip.spec, chip.x, rowTop + chip.row * ROW_H + dy, chip.w);
        });
    };

    // Cartao de uma skill: "usuario > skill" e uma linha por alvo.
    Window_DTBattleLog.prototype.drawAct = function (item, top) {
        var c = this.contents;
        var e = item.entry;
        var nx = this.nameX();
        var right = c.width - SIDE - 10;
        this.drawCard(top, item.h, e.side);

        var counterW = 0;
        if (e.counter) {
            counterW = UI.drawPill(c, 'CONTRA-ATAQUE', right, top + 6, 20,
                'rgba(255, 196, 64, 0.16)', UI.GOLD, UI.GOLD_TEXT, 12, true) + 10;
        }
        var user = stripCodes(e.user);
        fitFont(c, user, NAME_W, 17, 13);
        var uw = Math.min(NAME_W, Math.ceil(c.measureTextWidth(user)));
        c.textColor = sideColor(e.side);
        c.drawText(user, nx, top + 2, NAME_W, HEAD_H - 4);
        var sx = nx + uw + 12;
        drawTriangle(c, sx, top + HEAD_H / 2, 'right', UI.MUTED);
        sx += 12;
        if (e.icon) {
            UI.drawIconScaled(c, e.icon, sx, top + 5, 22);
            sx += 28;
        }
        var skill = stripCodes(e.item);
        var sw = Math.max(40, right - counterW - sx);
        fitFont(c, skill, sw, 17, 13);
        c.textColor = '#ffffff';
        c.drawText(skill, sx, top + 2, sw, HEAD_H - 4);

        var lx = nx + 4;
        var hy = top + HEAD_H;
        var lastMid = hy;
        e.hits.forEach(function (hit, i) {
            var flow = item.hits[i];
            var mid = hy + ROW_H / 2;
            c.fillRect(lx, mid - 1, 10, 2, LINK);
            var name = stripCodes(hit.name);
            fitFont(c, name, TARGET_W, 15, 12);
            c.textColor = sideColor(hit.side);
            c.drawText(name, nx + 20, hy, TARGET_W, ROW_H);
            this.drawChips(flow, hy);
            lastMid = mid;
            hy += flow.rows * ROW_H;
        }, this);
        var lineTop = top + HEAD_H - 6;
        c.fillRect(lx, lineTop, 2, lastMid + 1 - lineTop, LINK);
        this.resetFontSettings();
    };

    // Dano / cura de fim de turno: nome e selos numa linha so.
    Window_DTBattleLog.prototype.drawRegen = function (item, top) {
        var c = this.contents;
        var e = item.entry;
        var nx = this.nameX();
        this.drawCard(top, item.h, e.side);
        var name = stripCodes(e.name);
        var nw = this.chipsX() - nx - 14;
        fitFont(c, name, nw, 17, 13);
        c.textColor = sideColor(e.side);
        c.drawText(name, nx, top + 5, nw, ROW_H);
        this.drawChips(item.flow, top + 5);
        this.resetFontSettings();
    };

    Window_DTBattleLog.prototype.drawTextCard = function (item, top) {
        this.drawCard(top, item.h, null);
        item.lines.forEach(function (line, i) {
            this.drawTextEx(line, SIDE + 16, top + 5 + i * TEXT_LINE);
        }, this);
    };

    //-------------------------------------------------------------------------
    // Rolagem
    //-------------------------------------------------------------------------
    Window_DTBattleLog.prototype.update = function () {
        Window_Base.prototype.update.call(this);
        if (this.active) this.processScroll();
        var diff = this._targetY - this._scrollY;
        this._scrollY = Math.abs(diff) < 0.5 ? this._targetY : this._scrollY + diff * 0.3;
        if (Math.round(this._scrollY) !== this._drawnY) this.redraw();
        this.updateScrollbar();
    };

    Window_DTBattleLog.prototype.scrollTo = function (y, sound) {
        var target = Math.max(0, Math.min(this.maxScroll(), Math.round(y)));
        if (target === this._targetY) return;
        this._targetY = target;
        if (sound) SoundManager.playCursor();
    };

    Window_DTBattleLog.prototype.processScroll = function () {
        var page = Math.max(LINE_STEP, this.viewHeight() - TURN_H - 20);
        if (Input.isTriggered('down')) {
            this.scrollTo(this._targetY + LINE_STEP, true);
        } else if (Input.isLongPressed('down')) {
            this.scrollTo(this._targetY + HOLD_SPEED);
        }
        if (Input.isTriggered('up')) {
            this.scrollTo(this._targetY - LINE_STEP, true);
        } else if (Input.isLongPressed('up')) {
            this.scrollTo(this._targetY - HOLD_SPEED);
        }
        if (Input.isRepeated('pagedown')) this.scrollTo(this._targetY + page, true);
        if (Input.isRepeated('pageup')) this.scrollTo(this._targetY - page, true);
        if (Input.isRepeated('right')) this.jumpTurn(1);
        if (Input.isRepeated('left')) this.jumpTurn(-1);
        if (TouchInput.wheelY) {
            this.scrollTo(this._targetY + Math.max(-WHEEL_MAX, Math.min(WHEEL_MAX, TouchInput.wheelY)));
        }
        this.processDrag();
    };

    // Esquerda/Direita: comeco do turno anterior / seguinte.
    Window_DTBattleLog.prototype.jumpTurn = function (dir) {
        var sy = this._targetY;
        var turns = this._items.filter(function (item) {
            return item.entry.k === 'turn';
        });
        var target = null;
        var i;
        if (dir > 0) {
            for (i = 0; i < turns.length; i++) {
                if (turns[i].y > sy + 1) {
                    target = turns[i].y;
                    break;
                }
            }
            if (target === null) target = this.maxScroll();
        } else {
            for (i = turns.length - 1; i >= 0; i--) {
                if (turns[i].y < sy - 1) {
                    target = turns[i].y;
                    break;
                }
            }
            if (target === null) target = 0;
        }
        this.scrollTo(target, true);
    };

    Window_DTBattleLog.prototype.isTouchInside = function () {
        var x = TouchInput.x;
        var y = TouchInput.y;
        for (var node = this; node; node = node.parent) {
            x -= node.x;
            y -= node.y;
        }
        return x >= 0 && y >= 0 && x < this.width && y < this.height;
    };

    // Arrastar com o mouse / toque rola o painel.
    Window_DTBattleLog.prototype.processDrag = function () {
        if (TouchInput.isTriggered() && this.isTouchInside()) {
            this._dragY = TouchInput.y;
            this._dragFrom = this._scrollY;
        }
        if (this._dragY === null) return;
        if (!TouchInput.isPressed()) {
            this._dragY = null;
            return;
        }
        var y = Math.max(0, Math.min(this.maxScroll(), this._dragFrom - (TouchInput.y - this._dragY)));
        this._targetY = this._scrollY = y;
    };

    Window_DTBattleLog.prototype.createScrollbar = function () {
        this._dtScrollbar = new Sprite(new Bitmap(4, Math.max(1, this.height - 40)));
        this._dtScrollbar.x = this.width - 10;
        this._dtScrollbar.y = 20;
        this.addChild(this._dtScrollbar);
    };

    Window_DTBattleLog.prototype.updateScrollbar = function () {
        var bar = this._dtScrollbar;
        var max = this.maxScroll();
        var key = Math.round(this._scrollY) + '|' + max;
        if (key === this._scrollKey) return;
        this._scrollKey = key;
        var b = bar.bitmap;
        b.clear();
        if (max <= 0) return;
        var trackH = b.height;
        var thumbH = Math.max(24, Math.round(trackH * this.viewHeight() / this._totalH));
        var thumbY = Math.round((trackH - thumbH) * Math.min(1, this._scrollY / max));
        UI.fillRoundRect(b, 0, 0, 4, trackH, 2, 'rgba(255, 255, 255, 0.10)', null);
        UI.fillRoundRect(b, 0, thumbY, 4, thumbH, 2, UI.ACCENT, null);
    };

    DTBattleLog.Window = Window_DTBattleLog;

    //=========================================================================
    // Scene_DTBattleLog — fundo, cabecalho, painel do log, rodape e animacoes
    // (mesma linguagem das telas do menu principal)
    //=========================================================================
    function Scene_DTBattleLog() {
        this.initialize.apply(this, arguments);
    }

    Scene_DTBattleLog.prototype = Object.create(Scene_MenuBase.prototype);
    Scene_DTBattleLog.prototype.constructor = Scene_DTBattleLog;

    Scene_DTBattleLog.prototype.create = function () {
        Scene_MenuBase.prototype.create.call(this);
        UI = window.DTUI;
        this._dtLayout = makeLayout();
        this._dtFrame = 0;
        this._dtFade = 0;
        this._dtOutro = null;
        this._dtHintText = null;
        this.createDTBackground();
        this.createDTHeader();
        this.createLogWindow();
        this.createDTFooter();
        this.createDTScanline();
        this.updateDTIntro();
    };

    Scene_DTBattleLog.prototype.createDTBackground = function () {
        this._dtDimmer = UI.createMenuBackdrop();
        this.addChildAt(this._dtDimmer, this.getChildIndex(this._windowLayer));
    };

    Scene_DTBattleLog.prototype.createDTHeader = function () {
        var scene = this;
        this._dtHeader = new UI.Window_DTMenuHeader(16, 12, Graphics.boxWidth - 32, HEADER_H, {
            icon: headerIcon(),
            tag: 'D-TERMINAL · LOG DE BATALHA',
            title: P.title,
            subtitle: function () {
                return scene.dtHeaderSubtitle();
            }
        });
        this.addChildAt(this._dtHeader, this.getChildIndex(this._windowLayer));
    };

    Scene_DTBattleLog.prototype.dtHeaderSubtitle = function () {
        var actions = DTBattleLog.entries().filter(function (raw) {
            return raw && raw.k === 'act';
        }).length;
        var turn = $gameVariables.value(turnVarId);
        return (turn > 0 ? 'Turno ' + turn + '  ·  ' : '') + countText(actions);
    };

    Scene_DTBattleLog.prototype.createLogWindow = function () {
        var r = skinRect(this._dtLayout.body);
        this._logWindow = new Window_DTBattleLog(r.x, r.y, r.w, r.h);
        this._dtBaseY = this._logWindow.y;
        this.addWindow(this._logWindow);
    };

    // Barra fina no rodape com um ponto piscando e a dica de controles.
    Scene_DTBattleLog.prototype.createDTFooter = function () {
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

    Scene_DTBattleLog.prototype.setDTHint = function (text) {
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

    Scene_DTBattleLog.prototype.dtHintText = function () {
        if (this._logWindow.maxScroll() <= 0) return 'Cancelar: voltar';
        return 'Cima / Baixo: rolar      Q / W: página      Esq. / Dir.: turno      Cancelar: voltar';
    };

    // Linha de varredura descendo pela tela ao abrir (como no D-Terminal).
    Scene_DTBattleLog.prototype.createDTScanline = function () {
        var bmp = new Bitmap(Graphics.boxWidth, 24);
        bmp.gradientFillRect(0, 0, bmp.width, 12, 'rgba(79, 216, 255, 0)', 'rgba(79, 216, 255, 0.35)', true);
        bmp.gradientFillRect(0, 12, bmp.width, 12, 'rgba(79, 216, 255, 0.35)', 'rgba(79, 216, 255, 0)', true);
        this._dtScanline = new Sprite(bmp);
        this._dtScanline.opacity = 0;
        this.addChild(this._dtScanline);
    };

    Scene_DTBattleLog.prototype.update = function () {
        Scene_MenuBase.prototype.update.call(this);
        this._dtFrame++;
        if (this._dtOutro !== null) {
            this.updateDTOutro();
        } else {
            this.updateDTIntro();
        }
        this.setDTHint(this.dtHintText());
        this._dtFooterDot.opacity = (110 + (Math.sin(Graphics.frameCount / 10) + 1) / 2 * 145) * this._dtFade;
        if (this.isActive() && this._dtOutro === null && (Input.isTriggered('cancel') || TouchInput.isCancelled())) {
            SoundManager.playCancel();
            this.popScene();
        }
    };

    // Entrada: cabecalho em fade e painel subindo, com a varredura descendo.
    Scene_DTBattleLog.prototype.updateDTIntro = function () {
        var f = this._dtFrame;
        if (f > INTRO_FRAMES + 12) return;
        var e0 = ease(f / 14);
        var e1 = ease((f - 4) / 18);
        this._dtHeader.alpha = e0;
        this._dtFooter.opacity = 255 * e0;
        this._dtFade = e0;
        this._logWindow.y = this._dtBaseY + Math.round((1 - e1) * 24);
        this._logWindow.alpha = e1;
        var line = this._dtScanline;
        var t = f / INTRO_FRAMES;
        line.y = -24 + t * (Graphics.boxHeight + 24);
        line.opacity = t < 1 ? 255 * (1 - t) : 0;
    };

    // Saida: o inverso da entrada. O SceneManager so troca de cena quando
    // isBusy() volta a false, entao a animacao roda antes de fechar.
    Scene_DTBattleLog.prototype.stop = function () {
        Scene_MenuBase.prototype.stop.call(this);
        this.startDTOutro();
    };

    Scene_DTBattleLog.prototype.isBusy = function () {
        var outro = this._dtOutro !== null && this._dtOutro !== undefined && this._dtOutro < OUTRO_FRAMES;
        return outro || Scene_MenuBase.prototype.isBusy.call(this);
    };

    Scene_DTBattleLog.prototype.startDTOutro = function () {
        if (!this._dtHeader || this._dtOutro !== null) return;
        this._dtOutro = 0;
        this._logWindow.deactivate();
        this._dtOutroFrom = {
            header: this._dtHeader.alpha,
            alpha: this._logWindow.alpha,
            y: this._logWindow.y
        };
    };

    Scene_DTBattleLog.prototype.updateDTOutro = function () {
        var f = Math.min(++this._dtOutro, OUTRO_FRAMES);
        var from = this._dtOutroFrom;
        var kPanel = 1 - ease(f / 10);
        var kAll = 1 - ease((f - 6) / (OUTRO_FRAMES - 6));
        this._logWindow.y = from.y + Math.round((1 - kPanel) * 24);
        this._logWindow.alpha = from.alpha * kPanel;
        this._dtHeader.alpha = from.header * kAll;
        this._dtFade = kAll;
        this._dtFooter.opacity = 255 * kAll;
        this._dtDimmer.opacity = 255 * kAll;
        var line = this._dtScanline;
        var t = f / OUTRO_FRAMES;
        line.y = Graphics.boxHeight - t * (Graphics.boxHeight + 24);
        line.opacity = t < 1 ? 255 * (1 - t) : 0;
    };

    DTBattleLog.Scene = Scene_DTBattleLog;
    window.Scene_DTBattleLog = Scene_DTBattleLog;
})();
