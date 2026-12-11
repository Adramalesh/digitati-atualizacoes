//=============================================================================
// DT_EventAggro.js
//=============================================================================
/*:
 * @plugindesc v1.0 Aggro dos inimigos nos mapas normais: persegue na hora,
 * desiste longe, volta à origem e continua vagando. Requer YEP_EventChasePlayer.
 * @author DigiTati
 *
 * @param Leash
 * @text Margem de desistência
 * @desc Casas além do alcance de aggro até o inimigo desistir de perseguir.
 * @type number
 * @min 0
 * @default 2
 *
 * @param Return Wait
 * @text Espera antes de voltar
 * @desc Quadros que o inimigo fica parado depois de desistir (60 = 1 segundo).
 * @type number
 * @min 0
 * @default 60
 *
 * @param Return Limit
 * @text Limite da volta
 * @desc Quadros tentando voltar à origem. Depois disso ele vaga de onde estiver.
 * @type number
 * @min 60
 * @default 600
 *
 * @param Ignored Maps
 * @text Mapas ignorados
 * @desc IDs de mapas, separados por vírgula, onde a perseguição fica como no YEP.
 * @default
 *
 * @help
 * Não precisa mudar nada nos eventos. Vale para toda página com gatilho
 * "Toque de evento" cuja rota tenha o script this._chaseRange.
 *
 * Como os inimigos passam a se comportar:
 *   - Quem vê o jogador sai andando na hora. A área de perseguição é o mesmo
 *     quadrado do "RANGE DE AGRRO" da página do evento.
 *   - O switch 28 continua global, mas só persegue quem está na área. Os
 *     outros inimigos continuam vagando em vez de congelar.
 *   - O inimigo desiste quando o jogador se afasta além do alcance + a
 *     margem, espera um pouco, volta ao ponto onde nasceu e continua vagando.
 *   - Se o jogador voltar à área, o aggro recomeça, com balão e som.
 *
 * Correção ao carregar o mapa (só na memória, os arquivos não mudam):
 *   A página pós-batalha de vários inimigos compara a variável 25 com ela
 *   mesma, e às vezes a 24 com a 29, o que dava aggro à distância. O plugin
 *   acerta essas comparações, inclusive nos mapas ignorados.
 *
 * Coloque abaixo de YEP_EventChasePlayer e YEP_StopMapMovement.
 */

(function () {
    'use strict';

    if (!window.Imported || !window.Imported.YEP_EventChasePlayer) {
        console.error('DT_EventAggro: YEP_EventChasePlayer precisa estar acima deste plugin.');
        return;
    }

    var params = PluginManager.parameters('DT_EventAggro');

    function paramNumber(name, fallback) {
        var value = Number(params[name]);
        return params[name] === undefined || params[name] === '' || isNaN(value) ? fallback : value;
    }

    var LEASH = paramNumber('Leash', 2);
    var RETURN_WAIT = paramNumber('Return Wait', 60);
    var RETURN_LIMIT = paramNumber('Return Limit', 600);
    var IGNORED_MAPS = String(params['Ignored Maps'] || '').split(',')
        .map(function (id) { return Number(id); })
        .filter(function (id) { return id > 0; });

    var ROUTE_SCRIPT = Game_Character.ROUTE_SCRIPT;
    var VAR_PLAYER_X = 24;
    var VAR_PLAYER_Y = 25;
    var VAR_ENEMY_X = 28;
    var VAR_ENEMY_Y = 29;
    var CONDITION_VARIABLE = 1;
    var COMPARE_WITH_VARIABLE = 1;
    var GREATER_OR_EQUAL = 1;
    var WANDER = 1;
    var RETURN_FAIL_LIMIT = 3;
    var RETURN_STAGGER = 20;
    var ALERT_SOUND_GAP = 15;

    function isChaseScript(command) {
        return command.code === ROUTE_SCRIPT && /this\._chaseRange\s*=/.test(command.parameters[0]);
    }

    function isAggroPage(page) {
        return page.trigger === 2 && page.moveRoute.list.some(isChaseScript);
    }

    //-------------------------------------------------------------------------
    // Detector da página pós-batalha
    //-------------------------------------------------------------------------

    function fixDetector(command) {
        var p = command.parameters;
        if (command.code !== 111 || p[0] !== CONDITION_VARIABLE) return;
        if (p[2] !== COMPARE_WITH_VARIABLE || p[4] !== GREATER_OR_EQUAL) return;
        if (p[1] === VAR_PLAYER_X) p[3] = VAR_ENEMY_X;
        if (p[1] === VAR_PLAYER_Y) p[3] = VAR_ENEMY_Y;
    }

    function fixDetectors(map) {
        map.events.forEach(function (event) {
            if (!event || !event.pages.some(isAggroPage)) return;
            event.pages.forEach(function (page) {
                page.list.forEach(fixDetector);
            });
        });
    }

    var _DataManager_onLoad = DataManager.onLoad;
    DataManager.onLoad = function (object) {
        _DataManager_onLoad.call(this, object);
        if (object === $dataMap) fixDetectors(object);
    };

    //-------------------------------------------------------------------------
    // Preparação da página de perseguição
    //-------------------------------------------------------------------------

    Game_Event.prototype.dtSetupAggro = function () {
        var page = this._pageIndex >= 0 ? this.page() : null;
        this._dtAggro = !!page && isAggroPage(page) && IGNORED_MAPS.indexOf(this._mapId) < 0;
        if (!this._dtAggro) return;

        page.moveRoute.list.forEach(function (command) {
            if (command.code === ROUTE_SCRIPT) this.processMoveCommand(command);
        }, this);

        this._moveType = WANDER;
        this._returnAfter = true;
        this._returnWait = RETURN_WAIT;
        this._startLocationX = this.event().x;
        this._startLocationY = this.event().y;
        this._dtReturnFails = 0;
        this._stopCount = Math.max(this._stopCount, 1);
    };

    var _Game_Event_setupPage = Game_Event.prototype.setupPage;
    Game_Event.prototype.setupPage = function () {
        _Game_Event_setupPage.call(this);
        this.dtSetupAggro();
    };

    // Save feito com a página já ativa: setupPage não roda de novo.
    var _Game_Event_updateSelfMovement = Game_Event.prototype.updateSelfMovement;
    Game_Event.prototype.updateSelfMovement = function () {
        if (this._dtAggro === undefined) this.dtSetupAggro();
        _Game_Event_updateSelfMovement.call(this);
    };

    //-------------------------------------------------------------------------
    // Início e fim da perseguição
    //-------------------------------------------------------------------------

    Game_Event.prototype.dtPlayerDistance = function () {
        var dx = Math.abs(this.deltaXFrom($gamePlayer.x));
        var dy = Math.abs(this.deltaYFrom($gamePlayer.y));
        return Math.max(dx, dy);
    };

    var _Game_Event_chaseConditions = Game_Event.prototype.chaseConditions;
    Game_Event.prototype.chaseConditions = function (dis) {
        if (!this._dtAggro) return _Game_Event_chaseConditions.call(this, dis);
        var limit = this._chaseRange + (this._chasePlayer ? LEASH : 0);
        if (this.dtPlayerDistance() <= limit) {
            this._alertLock = this._sightLock;
            return true;
        }
        return this._alertLock > 0;
    };

    // O YEP só libera o alerta depois de 120 quadros, e o próximo aggro de uma
    // perseguição curta ficaria sem balão e sem som.
    var _Game_Event_endEventChase = Game_Event.prototype.endEventChase;
    Game_Event.prototype.endEventChase = function () {
        _Game_Event_endEventChase.call(this);
        if (this._dtAggro) this._alertPlayer = false;
    };

    //-------------------------------------------------------------------------
    // Volta à origem
    //-------------------------------------------------------------------------

    Game_Event.prototype.dtFinishReturn = function () {
        this._returnPhase = false;
        this._returnFrames = 0;
        this._dtReturnFails = 0;
    };

    var _Game_Event_updateMoveReturnAfter = Game_Event.prototype.updateMoveReturnAfter;
    Game_Event.prototype.updateMoveReturnAfter = function () {
        if (!this._dtAggro) {
            _Game_Event_updateMoveReturnAfter.call(this);
            return;
        }
        if (this._returnFrames > 0) return;

        var arrived = this.x === this._startLocationX && this.y === this._startLocationY;
        if (arrived || this._returnFrames <= -RETURN_LIMIT) {
            this.dtFinishReturn();
            return;
        }

        var direction = this.findDirectionTo(this._startLocationX, this._startLocationY);
        if (direction <= 0) {
            this.dtFinishReturn();
            return;
        }
        this.moveStraight(direction);
        if (this.isMovementSucceeded()) {
            this._dtReturnFails = 0;
        } else if (++this._dtReturnFails >= RETURN_FAIL_LIMIT) {
            this.dtFinishReturn();
        } else {
            this._staggerCount = RETURN_STAGGER;
        }
    };

    //-------------------------------------------------------------------------
    // Som do alerta: a página de detecção já toca o mesmo efeito
    //-------------------------------------------------------------------------

    var alertSoundName = String(PluginManager.parameters('YEP_EventChasePlayer')['Alert Sound'] || '');
    var lastAlertSoundFrame = -ALERT_SOUND_GAP;

    var _Game_Interpreter_command250 = Game_Interpreter.prototype.command250;
    Game_Interpreter.prototype.command250 = function () {
        if (this._params[0].name === alertSoundName) lastAlertSoundFrame = Graphics.frameCount;
        return _Game_Interpreter_command250.call(this);
    };

    var _Game_Event_playAlertSound = Game_Event.prototype.playAlertSound;
    Game_Event.prototype.playAlertSound = function () {
        if (this._dtAggro) {
            var repeated = Graphics.frameCount - lastAlertSoundFrame < ALERT_SOUND_GAP;
            if (repeated) return;
            lastAlertSoundFrame = Graphics.frameCount;
        }
        _Game_Event_playAlertSound.call(this);
    };
})();
