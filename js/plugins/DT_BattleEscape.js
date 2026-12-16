//=============================================================================
// DT_BattleEscape.js
//=============================================================================
/*:
 * @plugindesc v1.0 Comando "Sair da Luta" no menu da batalha SRPG: volta ao
 * local de antes da luta, com tudo como estava. Requer DT_MainMenu acima.
 * @author DigiTati
 *
 * @param Command Name
 * @text Nome do comando
 * @default Sair da Luta
 *
 * @param Question
 * @text Pergunta
 * @default Sair da luta e voltar para onde você estava?
 *
 * @param Warning
 * @text Aviso
 * @desc Linha menor, abaixo da pergunta.
 * @default Tudo volta a como era antes dela: EXP, itens e bits.
 *
 * @param Yes Text
 * @text Opção de sair
 * @default Sair
 *
 * @param No Text
 * @text Opção de ficar
 * @default Continuar lutando
 *
 * @param Grace Frames
 * @text Trégua depois de sair
 * @desc Quadros, a partir do primeiro passo, em que os inimigos do mapa ficam
 * parados e não puxam outra luta (60 = 1 segundo).
 * @type number
 * @min 0
 * @default 180
 *
 * @param Grace Balloon
 * @text Balão da trégua
 * @desc Balão no inimigo da luta durante a trégua (0 = nenhum, 10 = Zzz).
 * @type number
 * @min 0
 * @default 10
 *
 * @help
 * O comando aparece no menu durante a batalha e no preparo, abaixo de
 * "Vitória / Derrota", e pede confirmação.
 *
 * O que acontece ao sair
 *   O jogo guarda uma cópia de tudo no instante em que começa o evento que
 *   leva à luta (antes de ele mexer em switches, grupo e variáveis). Sair
 *   devolve essa cópia: mapa, posição, grupo, HP/MP, itens, EXP, switches e
 *   o inimigo no mapa. Só o tempo de jogo continua contando.
 *
 *   Inimigo no mapa    O jogador volta ao lado dele, e os inimigos ficam
 *                      parados até o primeiro passo e por mais 3 segundos
 *                      (a trégua), para dar tempo de se afastar.
 *   Luta de história   Cena automática: volta ao último ponto em que o
 *                      jogador tinha o controle (ex.: antes da porta). Se não
 *                      houve nenhum, como em duas lutas seguidas, volta ao
 *                      começo da cena, que passa de novo.
 *
 * Proibir em uma luta
 *   <DT No Escape> na nota do mapa de batalha deixa o comando apagado.
 *
 * Salvar no preparo (ou na cena antes da luta) guarda a cópia junto no save. Num save antigo, feito no
 * meio de uma batalha, não há cópia e o comando fica apagado.
 *
 * Ícone e descrição do comando (símbolo dtEscape) ficam no DT_MainMenu.
 */

(function () {
    'use strict';

    if (!window.DTUI || !window.DTUI.skinWindow || !Game_System.prototype.startSRPG) {
        console.error('DT_BattleEscape: SRPG_core e DT_MainMenu precisam estar acima deste plugin.');
        return;
    }

    var UI = window.DTUI;
    var params = PluginManager.parameters('DT_BattleEscape');

    function paramText(name, fallback) {
        return params[name] === undefined ? fallback : String(params[name]);
    }

    function paramNumber(name, fallback) {
        var value = Number(params[name]);
        return params[name] === undefined || params[name] === '' || isNaN(value) ? fallback : value;
    }

    var COMMAND_NAME = paramText('Command Name', 'Sair da Luta');
    var QUESTION = paramText('Question', 'Sair da luta e voltar para onde você estava?');
    var WARNING = paramText('Warning', 'Tudo volta a como era antes dela: EXP, itens e bits.');
    var YES_TEXT = paramText('Yes Text', 'Sair');
    var NO_TEXT = paramText('No Text', 'Continuar lutando');
    var GRACE_FRAMES = paramNumber('Grace Frames', 180);
    var GRACE_BALLOON = paramNumber('Grace Balloon', 10);

    var SYMBOL = 'dtEscape';
    var CODE_COMMON_EVENT = 117;
    var CODE_TRANSFER = 201;
    var CODE_PLUGIN = 356;
    var TRIGGER_EVENT_TOUCH = 2;
    var TRIGGER_AUTORUN = 3;
    // Entre o fim de um evento e a cena automatica seguinte sobram um ou dois
    // quadros livres; so depois disto o jogador retomou mesmo o controle.
    var FREE_FRAMES = 10;

    // Copia: { json, eventId, trigger }
    var _pending = null;        // do ultimo evento que pode levar a uma luta
    var _battle = null;         // da batalha atual
    var _freeFrames = 0;
    var _takingSnapshot = false;
    var _autoBattleMap = null;  // { map: $dataMap, value: bool }
    var _graceFrames = 0;
    var _graceEventId = 0;
    var _graceCounting = false;

    //=========================================================================
    // Quais eventos podem levar a uma luta
    //=========================================================================

    function isBattleStart(command) {
        return command.code === CODE_PLUGIN && /^\s*SRPGBattle\s+Start\b/i.test(command.parameters[0]);
    }

    function startsBattle(list) {
        return !!list && list.some(isBattleStart);
    }

    function transfers(list, depth) {
        return !!list && list.some(function (command) {
            if (command.code === CODE_TRANSFER) return true;
            if (command.code !== CODE_COMMON_EVENT || depth <= 0) return false;
            var common = $dataCommonEvents[command.parameters[0]];
            return !!common && transfers(common.list, depth - 1);
        });
    }

    // Uma conversa sem transferencia pode ligar o switch da cena automatica
    // que comeca a luta (ex.: Sala de Treinamento).
    function mapHasAutoBattle() {
        if (!_autoBattleMap || _autoBattleMap.map !== $dataMap) {
            _autoBattleMap = {
                map: $dataMap,
                value: !!$dataMap && !!$dataMap.events && $dataMap.events.some(function (event) {
                    return !!event && event.pages.some(function (page) {
                        return page.trigger === TRIGGER_AUTORUN && startsBattle(page.list);
                    });
                })
            };
        }
        return _autoBattleMap.value;
    }

    function mayLeadToBattle(list) {
        return startsBattle(list) || mapHasAutoBattle() || transfers(list, 3);
    }

    //=========================================================================
    // Copia do jogo
    //=========================================================================

    function takeSnapshot(eventId, trigger) {
        var saveCount = $gameSystem._saveCount;
        _takingSnapshot = true;
        try {
            $gameSystem.onBeforeSave();
            return {
                json: JsonEx.stringify(DataManager.makeSaveContents()),
                eventId: eventId,
                trigger: trigger
            };
        } catch (e) {
            console.error('DT_BattleEscape: nao foi possivel guardar o estado do jogo.', e);
            return null;
        } finally {
            $gameSystem._saveCount = saveCount;
            _takingSnapshot = false;
        }
    }

    function beforeEvent(interpreter, list, eventId) {
        if (!$gameMap || interpreter !== $gameMap._interpreter) return;
        if ($gameSystem.isSRPGMode() || $gameParty.inBattle()) return;
        if (!mayLeadToBattle(list)) return;
        var event = eventId > 0 ? $gameMap.event(eventId) : null;
        var trigger = event ? event._trigger : TRIGGER_AUTORUN;
        // Cena automatica em cadeia: vale o ultimo ponto com o controle.
        if (trigger === TRIGGER_AUTORUN && _pending) return;
        // A copia nao pode levar a sobra do evento anterior.
        interpreter.clear();
        _pending = takeSnapshot(eventId || 0, trigger);
        _freeFrames = 0;
    }

    var _Game_Interpreter_setup = Game_Interpreter.prototype.setup;
    Game_Interpreter.prototype.setup = function (list, eventId) {
        beforeEvent(this, list, eventId);
        _Game_Interpreter_setup.apply(this, arguments);
    };

    var _Game_Player_update = Game_Player.prototype.update;
    Game_Player.prototype.update = function (sceneActive) {
        if (sceneActive && (_pending || _graceFrames > 0) && !$gameSystem.isSRPGMode() && this.canMove()) {
            if (_pending && ++_freeFrames > FREE_FRAMES) _pending = null;
            if (_graceFrames > 0) updateGrace();
        }
        _Game_Player_update.apply(this, arguments);
    };

    var _Game_System_startSRPG = Game_System.prototype.startSRPG;
    Game_System.prototype.startSRPG = function () {
        _battle = _pending;
        _pending = null;
        _Game_System_startSRPG.apply(this, arguments);
    };

    var _Game_System_endSRPG = Game_System.prototype.endSRPG;
    Game_System.prototype.endSRPG = function () {
        _battle = null;
        _pending = null;
        _Game_System_endSRPG.apply(this, arguments);
    };

    //=========================================================================
    // Save no preparo da batalha, ou aberto pela cena que leva a ela
    //=========================================================================

    var _DataManager_createGameObjects = DataManager.createGameObjects;
    DataManager.createGameObjects = function () {
        _battle = null;
        _pending = null;
        _graceFrames = 0;
        _DataManager_createGameObjects.apply(this, arguments);
    };

    var _DataManager_makeSaveContents = DataManager.makeSaveContents;
    DataManager.makeSaveContents = function () {
        var contents = _DataManager_makeSaveContents.apply(this, arguments);
        if (!_takingSnapshot) {
            var snapshot = $gameSystem.isSRPGMode() ? _battle : _pending;
            if (snapshot) contents.dtBattleEscape = snapshot;
        }
        return contents;
    };

    var _DataManager_extractSaveContents = DataManager.extractSaveContents;
    DataManager.extractSaveContents = function (contents) {
        _DataManager_extractSaveContents.apply(this, arguments);
        var snapshot = contents.dtBattleEscape || null;
        var inBattle = $gameSystem.isSRPGMode();
        _battle = inBattle ? snapshot : null;
        _pending = inBattle ? null : snapshot;
        _freeFrames = 0;
    };

    //=========================================================================
    // Volta
    //=========================================================================

    function canEscape() {
        return !!_battle && !($dataMap && $dataMap.meta && $dataMap.meta['DT No Escape']);
    }

    function restore(snapshot) {
        var contents = JsonEx.parse(snapshot.json);
        // Os plugins limpam aqui o que guardam fora do save (zonas, camera...).
        try {
            $gameSystem.endSRPG();
        } catch (e) {
            console.error('DT_BattleEscape: erro ao encerrar a batalha.', e);
        }
        DataManager.createGameObjects();
        DataManager.extractSaveContents(contents);
        $gameSystem._framesOnSave = Graphics.frameCount;
        if ($gameParty.refreshAchievementVariables) $gameParty.refreshAchievementVariables();

        // A copia foi feita com o evento ja acionado.
        $gameMap.events().forEach(function (event) {
            if (event._trigger !== TRIGGER_AUTORUN) event.clearStartingFlag();
            if (event._locked) event.unlock();
        });
        if ($gameSystem.versionId() !== $dataSystem.versionId) {
            $gamePlayer.reserveTransfer($gameMap.mapId(), $gamePlayer.x, $gamePlayer.y, $gamePlayer.direction(), 0);
            $gamePlayer.requestMapReload();
        }
        if (snapshot.trigger === TRIGGER_EVENT_TOUCH) {
            _graceFrames = GRACE_FRAMES;
            _graceCounting = false;
            _graceEventId = snapshot.eventId;
        }
    }

    // Cena preta entre o menu e o mapa: troca os dados do jogo sem nenhuma
    // janela ou sprite da batalha vivo.
    function Scene_DTBattleEscape() {
        this.initialize.apply(this, arguments);
    }

    Scene_DTBattleEscape.prototype = Object.create(Scene_Base.prototype);
    Scene_DTBattleEscape.prototype.constructor = Scene_DTBattleEscape;

    Scene_DTBattleEscape.prototype.start = function () {
        Scene_Base.prototype.start.call(this);
        this._restored = !!_battle;
        if (this._restored) restore(_battle);
        SceneManager.goto(Scene_Map);
    };

    Scene_DTBattleEscape.prototype.terminate = function () {
        Scene_Base.prototype.terminate.call(this);
        if (this._restored) $gameSystem.onAfterLoad();
    };

    window.Scene_DTBattleEscape = Scene_DTBattleEscape;

    var _Scene_Map_needsFadeIn = Scene_Map.prototype.needsFadeIn;
    Scene_Map.prototype.needsFadeIn = function () {
        return SceneManager.isPreviousScene(Scene_DTBattleEscape) || _Scene_Map_needsFadeIn.call(this);
    };

    //=========================================================================
    // Tregua: os inimigos do mapa esperam o jogador se afastar
    //=========================================================================

    function updateGrace() {
        // So conta depois do primeiro passo: parado, o jogador fica seguro.
        if ($gamePlayer.isMoving()) _graceCounting = true;
        if (_graceCounting) _graceFrames--;
        var event = $gameMap.event(_graceEventId);
        if (GRACE_BALLOON > 0 && event && _graceFrames > 60 && !event.isBalloonPlaying()) {
            event.requestBalloon(GRACE_BALLOON);
        }
    }

    function isTruced(event) {
        return _graceFrames > 0 && event._trigger === TRIGGER_EVENT_TOUCH &&
            event._pageIndex >= 0 && startsBattle(event.list());
    }

    var _Game_Event_start = Game_Event.prototype.start;
    Game_Event.prototype.start = function () {
        if (isTruced(this)) return;
        _Game_Event_start.apply(this, arguments);
    };

    var _Game_Event_updateSelfMovement = Game_Event.prototype.updateSelfMovement;
    Game_Event.prototype.updateSelfMovement = function () {
        if (isTruced(this)) return;
        _Game_Event_updateSelfMovement.apply(this, arguments);
    };

    //=========================================================================
    // Window_DTEscapeConfirm
    //=========================================================================

    var CONFIRM_W = 480;
    var CONFIRM_TEXT_H = 84;
    var CONFIRM_ROW_H = 44;
    var CONFIRM_BG = 'rgba(10, 16, 30, 0.97)';
    var DANGER_TEXT = '#ff9a9a';

    function Window_DTEscapeConfirm() {
        this.initialize.apply(this, arguments);
    }

    Window_DTEscapeConfirm.prototype = Object.create(Window_Command.prototype);
    Window_DTEscapeConfirm.prototype.constructor = Window_DTEscapeConfirm;

    Window_DTEscapeConfirm.prototype.initialize = function () {
        Window_Command.prototype.initialize.call(this, 0, 0);
        this.x = Math.floor((Graphics.boxWidth - this.width) / 2);
        this.y = Math.floor((Graphics.boxHeight - this.height) / 2);
        this.openness = 0;
        this.deactivate();
        UI.skinWindow(this, CONFIRM_BG, UI.ACCENT);
    };

    Window_DTEscapeConfirm.prototype.standardPadding = function () {
        return 14;
    };

    Window_DTEscapeConfirm.prototype.windowWidth = function () {
        return Math.min(CONFIRM_W, Graphics.boxWidth - 40);
    };

    Window_DTEscapeConfirm.prototype.windowHeight = function () {
        return CONFIRM_TEXT_H + CONFIRM_ROW_H + this.standardPadding() * 2;
    };

    Window_DTEscapeConfirm.prototype.lineHeight = function () {
        return CONFIRM_ROW_H;
    };

    Window_DTEscapeConfirm.prototype.maxCols = function () {
        return 2;
    };

    Window_DTEscapeConfirm.prototype.makeCommandList = function () {
        this.addCommand(YES_TEXT, 'confirm');
        this.addCommand(NO_TEXT, 'cancel');
    };

    Window_DTEscapeConfirm.prototype.itemRect = function (index) {
        var rect = Window_Selectable.prototype.itemRect.call(this, index);
        rect.y += CONFIRM_TEXT_H;
        return rect;
    };

    Window_DTEscapeConfirm.prototype.updateCursor = function () {
        this.setCursorRect(0, 0, 0, 0);
    };

    Window_DTEscapeConfirm.prototype.select = function (index) {
        var changed = index !== this.index();
        Window_Command.prototype.select.call(this, index);
        if (changed && this.contents && this._list) this.refresh();
    };

    Window_DTEscapeConfirm.prototype.refresh = function () {
        Window_Command.prototype.refresh.call(this);
        var c = this.contents;
        c.fontSize = 12;
        c.textColor = UI.ACCENT;
        c.drawText(COMMAND_NAME.toUpperCase(), 0, 2, c.width, 16, 'center');
        c.fontSize = 19;
        c.textColor = '#ffffff';
        c.drawText(QUESTION, 4, 22, c.width - 8, 28, 'center');
        c.fontSize = 14;
        c.textColor = UI.MUTED;
        c.drawText(WARNING, 4, 52, c.width - 8, 20, 'center');
        this.resetFontSettings();
    };

    Window_DTEscapeConfirm.prototype.drawItem = function (index) {
        var rect = this.itemRect(index);
        var c = this.contents;
        var selected = index === this.index();
        var danger = this.commandSymbol(index) === 'confirm';
        var fill = 'rgba(255, 255, 255, 0.05)';
        var stroke = 'rgba(255, 255, 255, 0.08)';
        if (selected) {
            fill = danger ? 'rgba(255, 122, 122, 0.22)' : 'rgba(79, 216, 255, 0.20)';
            stroke = danger ? UI.POWER : UI.ACCENT_SOFT;
        }
        UI.fillRoundRect(c, rect.x + 2, rect.y + 3, rect.width - 4, rect.height - 6, 10, fill, stroke, 1.5);
        c.fontSize = 18;
        c.textColor = selected ? '#ffffff' : (danger ? DANGER_TEXT : '#d8e4f0');
        c.drawText(this.commandName(index), rect.x + 6, rect.y + 3, rect.width - 12, rect.height - 6, 'center');
        this.resetFontSettings();
    };

    //=========================================================================
    // Comando no menu
    //=========================================================================

    var _Window_MenuCommand_makeCommandList = Window_MenuCommand.prototype.makeCommandList;
    Window_MenuCommand.prototype.makeCommandList = function () {
        _Window_MenuCommand_makeCommandList.apply(this, arguments);
        if (!$gameSystem.isSRPGMode() || this.findSymbol(SYMBOL) >= 0) return;
        var index = this.findSymbol('winLoseCondition');
        this._list.splice(index >= 0 ? index + 1 : this._list.length, 0,
            { name: COMMAND_NAME, symbol: SYMBOL, enabled: canEscape(), ext: null });
    };

    var _Scene_Menu_createCommandWindow = Scene_Menu.prototype.createCommandWindow;
    Scene_Menu.prototype.createCommandWindow = function () {
        _Scene_Menu_createCommandWindow.apply(this, arguments);
        this._commandWindow.setHandler(SYMBOL, this.commandDTEscape.bind(this));
    };

    Scene_Menu.prototype.commandDTEscape = function () {
        var win = this._dtEscapeWindow;
        if (!win) {
            win = this._dtEscapeWindow = new Window_DTEscapeConfirm();
            win.setHandler('confirm', this.onDTEscapeOk.bind(this));
            win.setHandler('cancel', this.onDTEscapeCancel.bind(this));
            this.addWindow(win);
        }
        win.selectSymbol('cancel');
        win.open();
        win.activate();
    };

    Scene_Menu.prototype.onDTEscapeOk = function () {
        this.fadeOutAll();
        SceneManager.goto(Scene_DTBattleEscape);
    };

    Scene_Menu.prototype.onDTEscapeCancel = function () {
        this._dtEscapeWindow.close();
        this._commandWindow.activate();
    };

    if (Scene_Menu.prototype.setDTHint) {
        var _Scene_Menu_setDTHint = Scene_Menu.prototype.setDTHint;
        Scene_Menu.prototype.setDTHint = function (text) {
            if (this._dtEscapeWindow && this._dtEscapeWindow.active) {
                text = 'Esquerda / Direita: escolher      Confirmar: selecionar      Cancelar: voltar';
            }
            _Scene_Menu_setDTHint.call(this, text);
        };
    }
})();
