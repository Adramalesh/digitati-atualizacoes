//=============================================================================
// DT_PackGuard.js
//=============================================================================
/*:
 * @plugindesc v1.2 Protetor da Matilha: o protetor troca de lugar de verdade
 * com o aliado protegido antes do golpe inimigo, sem quebrar AoE.
 * @author Walter
 *
 * @param Guard Skills
 * @desc Habilidades que aplicam a protecao (separar por virgula). Ficam
 * bloqueadas enquanto o protetor tiver o estado de protetor.
 * @default 143
 *
 * @param Faint States
 * @desc Estados de desmaio (agentes humanos). Protegido com um deles conta
 * como caido. Separar por virgula.
 * @default 20
 *
 * @param Protector Variable
 * @desc Variavel com o ID do evento do protetor (a skill 143 grava nela).
 * @type variable
 * @default 264
 *
 * @param Protected State
 * @desc Estado do aliado protegido (Protegido da Matilha).
 * @type state
 * @default 131
 *
 * @param Protector State
 * @desc Estado do protetor (Protetor da Matilha).
 * @type state
 * @default 132
 *
 * @param Ignore Attacker State
 * @desc Atacante com este estado nao faz o protetor entrar na frente.
 * @type state
 * @default 151
 *
 * @param Required Switch
 * @desc So age com esta switch ligada (0 = sempre). Padrao: 1505
 * "Psychemon e evolucoes na luta".
 * @type switch
 * @default 1505
 *
 * @param High Ground States
 * @desc Estados "no alto" (Pulo do Macaco). Com eles, ninguem troca de lugar:
 * o dano so e redirecionado. Separar por virgula.
 * @default 11,125
 *
 * @param Guard Damage Cut
 * @desc Corte (%) no dano final que o protetor recebe SO quando leva o golpe
 * no lugar do protegido. Ataque direto nele nao tem corte.
 * @type number
 * @min 0
 * @max 100
 * @default 25
 *
 * @help
 * ============================================================================
 * Como funciona
 * ============================================================================
 *
 * Quando um inimigo usa uma habilidade com dano de HP e um aliado com o estado
 * Protegido da Matilha (131) esta entre os alvos:
 *
 *  - Se o protetor (evento da variavel 264, com o estado 132) NAO esta entre
 *    os alvos, os dois trocam de casa ANTES de a fila de golpes ser montada.
 *    O protetor vira o alvo no lugar do protegido. Area, alcance,
 *    contra-ataque e direcao ja usam as posicoes novas, por isso o AoE nao
 *    e mais cancelado.
 *    Na tela, os sprites ficam parados ate a animacao de ativacao (CE 57)
 *    terminar e entao trocam de casa de uma vez, sem pulo nem deslize.
 *  - Se o protetor ja esta entre os alvos, ninguem se move: o estado 131
 *    redireciona o dano do protegido para o protetor (variavel 392), como
 *    antes.
 *
 * No fim da acao, se os dois continuam nas casas trocadas, eles voltam:
 * a posicao logica volta na hora e os sprites voltam quando a animacao do
 * CE 58 terminar. Se um empurrao moveu alguem, ninguem volta.
 *
 * Se nenhum evento chamar DTPackGuard.waitAndCommit(this), os sprites
 * trocam sozinhos quando nao houver evento rodando nem animacao neles.
 *
 * Habilidade sem dano de HP (so estado/debuff) nao faz o protetor entrar na
 * frente.
 *
 * ============================================================================
 * Uma protecao por vez (v1.1)
 * ============================================================================
 *
 * A habilidade Protegido da Matilha (parametro Guard Skills, padrao 143) nao
 * pode ser usada enquanto o protetor tiver o estado 132. Ela volta quando o
 * 132 sai (fim da duracao ou removido) ou quando o protegido cai.
 *
 * Quando o aliado com o estado 131 cai, o protetor perde o estado 132 na hora
 * e o 131 sai do aliado. Conta como queda:
 *  - morte (estado 1);
 *  - desmaio do agente humano (estado 20, parametro Faint States), que nao
 *    mata: vale com HP 0 ou com o estado posto por evento/script.
 *
 * ============================================================================
 * Corte de dano ao proteger (v1.2)
 * ============================================================================
 *
 * O protetor recebe o parametro Guard Damage Cut (padrao 25%) a menos de dano
 * final SO no golpe que leva no lugar do protegido:
 *  - com troca de lugar: todo golpe que ele leva nessa acao (ele so entrou
 *    no lugar do protegido);
 *  - sem troca (redirect): o dano redirecionado pela variavel 392, aplicado
 *    no CE 58 por DTPackGuard.guardDamage(). O golpe que o AoE da nele mesmo
 *    continua cheio.
 * Ataque direto no protetor nao tem corte, mesmo com o estado 132.
 * Soma com os cortes do DT_DamageCut (<DT Damage Cut: N%>) e respeita o teto
 * dele (Cap). Precisa do DT_DamageCut ANTES deste plugin.
 *
 * ============================================================================
 * Chamadas de script (usadas nos eventos comuns 57 e 58)
 * ============================================================================
 *
 *   DTPackGuard.active()       true se o protetor agiu nesta acao
 *   DTPackGuard.swapped()      true se houve troca de lugar
 *   DTPackGuard.protectorId()  ID do evento do protetor
 *   DTPackGuard.protectedId()  ID do evento do aliado protegido
 *   DTPackGuard.protectorEvent() / protectorBattler()
 *   DTPackGuard.protectorAlive()  protetor em campo, vivo e com o estado 132
 *   DTPackGuard.waitAndCommit(this)  espera as animacoes dos dois acabarem e
 *                              troca os sprites de casa (em "Script")
 *   DTPackGuard.guardDamage(dmg)  dano redirecionado ja com o corte
 *
 * Colocar depois de todos os plugins SRPG (SRPG_AoE, SRPG_AoEAnimation).
 */

(function () {
    'use strict';

    var params = PluginManager.parameters('DT_PackGuard');
    var PROTECTOR_VAR = Number(params['Protector Variable'] || 264);
    var PROTECTED_STATE = Number(params['Protected State'] || 131);
    var PROTECTOR_STATE = Number(params['Protector State'] || 132);
    var IGNORE_STATE = Number(params['Ignore Attacker State'] || 151);
    var REQUIRED_SWITCH = params['Required Switch'] === undefined ? 1505 :
        Number(params['Required Switch'] || 0);
    var HIGH_STATES = String(params['High Ground States'] || '11,125')
        .split(',')
        .map(function (s) { return Number(s.trim()); })
        .filter(function (n) { return n > 0; });
    var GUARD_SKILLS = String(params['Guard Skills'] === undefined ? '143' : params['Guard Skills'])
        .split(',')
        .map(function (s) { return Number(s.trim()); })
        .filter(function (n) { return n > 0; });
    var FAINT_STATES = String(params['Faint States'] === undefined ? '20' : params['Faint States'])
        .split(',')
        .map(function (s) { return Number(s.trim()); })
        .filter(function (n) { return n > 0; });
    var GUARD_CUT = Math.max(0, Math.min(100, Number(params['Guard Damage Cut'] === undefined ?
        25 : params['Guard Damage Cut']) || 0)) / 100;
    var cutParams = PluginManager.parameters('DT_DamageCut');
    var CUT_CAP = Math.max(0, Math.min(100, Number(cutParams['Cap'] === undefined ?
        80 : cutParams['Cap']) || 0)) / 100;

    //=========================================================================
    // Ajudantes
    //=========================================================================
    function unitOf(event) {
        if (!event) return null;
        var unit = $gameSystem.EventToUnit(event.eventId());
        return unit && unit[1] ? unit : null;
    }

    function battlerOf(event) {
        var unit = unitOf(event);
        return unit ? unit[1] : null;
    }

    function isHigh(battler) {
        return HIGH_STATES.some(function (id) {
            return battler.isStateAffected(id);
        });
    }

    function guard() {
        return $gameTemp._dtPackGuard || null;
    }

    function isAoEContinuation() {
        return !!($gameTemp.shouldPayCost && $gameTemp.shouldPayCost() === false);
    }

    function protectorEvent() {
        var id = $gameVariables.value(PROTECTOR_VAR);
        if (id <= 0) return null;
        var event = $gameMap.event(id);
        if (!event || event.isErased()) return null;
        var battler = battlerOf(event);
        if (!battler || !battler.isActor() || !battler.isAlive()) return null;
        if (!battler.isStateAffected(PROTECTOR_STATE)) return null;
        return event;
    }

    function currentTargets() {
        var list = [];
        var main = $gameTemp.targetEvent();
        if (main) list.push(main);
        var area = $gameTemp.getAreaEvents ? $gameTemp.getAreaEvents() : [];
        area.forEach(function (event) {
            if (event && list.indexOf(event) < 0) list.push(event);
        });
        return list;
    }

    function findProtected(targets, protector) {
        for (var i = 0; i < targets.length; i++) {
            var event = targets[i];
            if (event === protector || event.isErased()) continue;
            var battler = battlerOf(event);
            if (battler && battler.isActor() && battler.isAlive() &&
                battler.isStateAffected(PROTECTED_STATE)) {
                return event;
            }
        }
        return null;
    }

    //=========================================================================
    // Posicao logica x visual
    //  A posicao logica (_x/_y) muda na hora, para a area/alcance do golpe ja
    //  usarem as casas novas. O sprite (_realX/_realY) fica parado na casa
    //  antiga ate a animacao terminar e entao troca de uma vez (sem deslizar).
    //=========================================================================
    var _heldEvents = [];

    function holdMove(event, x, y) {
        event._x = x;
        event._y = y;
        if (event.isErased()) {
            event._realX = x;
            event._realY = y;
            event._dtPackHold = false;
            return;
        }
        event._dtPackHold = true;
        if (_heldEvents.indexOf(event) < 0) _heldEvents.push(event);
    }

    function isHolding() {
        return _heldEvents.length > 0;
    }

    function heldAnimating() {
        return _heldEvents.some(function (event) {
            return event.isAnimationPlaying();
        });
    }

    function commitHold() {
        _heldEvents.forEach(function (event) {
            event._realX = event._x;
            event._realY = event._y;
            event._dtPackHold = false;
        });
        _heldEvents = [];
    }

    // enquanto segura, o personagem nao desliza ate a casa nova
    var _Game_CharacterBase_isMoving = Game_CharacterBase.prototype.isMoving;
    Game_CharacterBase.prototype.isMoving = function () {
        if (this._dtPackHold) return false;
        return _Game_CharacterBase_isMoving.call(this);
    };

    // reserva: sem evento rodando e sem animacao, troca o sprite sozinho
    // (mapas sem o CE 57/58 ou CE que nao chamou waitAndCommit)
    function mapBusy() {
        return $gameMap.isEventRunning() || $gameMap.isAnyEventStarting() ||
            $gameTemp.isCommonEventReserved();
    }

    var _Game_Map_update = Game_Map.prototype.update;
    Game_Map.prototype.update = function (sceneActive) {
        _Game_Map_update.apply(this, arguments);
        if (isHolding() && !mapBusy() && !heldAnimating()) commitHold();
    };

    // modo de espera do interpretador: espera as animacoes e troca o sprite
    var _Game_Interpreter_updateWaitMode = Game_Interpreter.prototype.updateWaitMode;
    Game_Interpreter.prototype.updateWaitMode = function () {
        if (this._waitMode === 'dtPackGuard') {
            if (isHolding() && heldAnimating()) return true;
            commitHold();
            this._waitMode = '';
            return false;
        }
        return _Game_Interpreter_updateWaitMode.call(this);
    };

    // mudou de mapa / saiu da batalha: nao deixar nada preso
    var _Game_Map_setup = Game_Map.prototype.setup;
    Game_Map.prototype.setup = function (mapId) {
        _heldEvents = [];
        return _Game_Map_setup.apply(this, arguments);
    };

    //=========================================================================
    // Antes do golpe: escolher modo e trocar de lugar
    //=========================================================================
    function prepareGuard(userArray, targetArray) {
        if (!$gameSystem.isSRPGMode()) return targetArray;
        if (REQUIRED_SWITCH > 0 && !$gameSwitches.value(REQUIRED_SWITCH)) return targetArray;
        if (!userArray || userArray[0] !== 'enemy') return targetArray;
        var user = userArray[1];
        if (!user || user.isStateAffected(IGNORE_STATE)) return targetArray;
        var action = user.action(0);
        if (!action || !action.item()) return targetArray;
        if (!action.isForOpponent() || !action.isHpEffect()) return targetArray;

        var protector = protectorEvent();
        if (!protector) return targetArray;

        var targets = currentTargets();
        var main = $gameTemp.targetEvent();
        var mainBattler = battlerOf(main);
        var protectedEv = null;
        if (mainBattler && main !== protector && mainBattler.isActor() &&
            mainBattler.isAlive() && mainBattler.isStateAffected(PROTECTED_STATE)) {
            protectedEv = main;
        } else {
            protectedEv = findProtected(targets, protector);
        }
        if (!protectedEv) return targetArray;

        var data = {
            mode: 'redirect',
            protectorId: protector.eventId(),
            protectedId: protectedEv.eventId(),
            px: protector.x, py: protector.y,
            qx: protectedEv.x, qy: protectedEv.y
        };
        $gameTemp._dtPackGuard = data;

        if (targets.indexOf(protector) >= 0) return targetArray;
        if (isHigh(battlerOf(protector)) || isHigh(battlerOf(protectedEv))) {
            return targetArray;
        }

        // troca real de posicao: logica agora, sprite quando a animacao acabar
        data.mode = 'swap';
        commitHold();
        holdMove(protector, data.qx, data.qy);
        holdMove(protectedEv, data.px, data.py);

        // o protetor assume o lugar do protegido na lista de alvos
        (($gameTemp.areaTargets && $gameTemp.areaTargets()) || []).forEach(function (entry) {
            if (entry && entry.event === protectedEv) entry.event = protector;
        });
        if (main === protectedEv) {
            $gameTemp.setTargetEvent(protector);
            targetArray = unitOf(protector);
        }
        var active = $gameTemp.activeEvent();
        if (active && $gameTemp.targetEvent()) {
            $gameTemp.setSrpgDistance($gameSystem.unitDistance(active, $gameTemp.targetEvent()));
        }
        return targetArray;
    }

    var _Scene_Map_srpgBattleStart = Scene_Map.prototype.srpgBattleStart;
    Scene_Map.prototype.srpgBattleStart = function (userArray, targetArray) {
        if (!isAoEContinuation()) {
            $gameTemp._dtPackGuard = null;
            try {
                targetArray = prepareGuard(userArray, targetArray);
            } catch (e) {
                console.error('DT_PackGuard: erro ao preparar a troca', e);
            }
        }
        return _Scene_Map_srpgBattleStart.call(this, userArray, targetArray);
    };

    //=========================================================================
    // O golpe so comeca depois que os sprites trocaram de casa
    //=========================================================================
    var _Scene_Map_waitingForSkill = Scene_Map.prototype.waitingForSkill;
    Scene_Map.prototype.waitingForSkill = function () {
        if (isHolding()) return true;
        return _Scene_Map_waitingForSkill.apply(this, arguments);
    };

    //=========================================================================
    // Depois da acao: voltar as casas
    //=========================================================================
    function restoreGuard() {
        var data = guard();
        if (!data || data.mode !== 'swap' || data.restored) return;
        data.restored = true;
        var protector = $gameMap.event(data.protectorId);
        var protectedEv = $gameMap.event(data.protectedId);
        if (!protector || !protectedEv) return;
        var stillSwapped = protector.x === data.qx && protector.y === data.qy &&
            protectedEv.x === data.px && protectedEv.y === data.py;
        if (!stillSwapped) return;
        commitHold();
        // a logica volta agora (o proximo inimigo ja ve as casas certas);
        // o sprite volta quando a animacao do CE 58 terminar. Se o protetor
        // caiu, nao ha animacao: troca de uma vez.
        holdMove(protector, data.px, data.py);
        holdMove(protectedEv, data.qx, data.qy);
        if (protector.isErased() || protectedEv.isErased()) commitHold();
    }

    var _Scene_Map_srpgAfterAction = Scene_Map.prototype.srpgAfterAction;
    Scene_Map.prototype.srpgAfterAction = function () {
        var areaLeft = $gameTemp.areaTargets ? $gameTemp.areaTargets().length : 0;
        if (guard() && areaLeft === 0) {
            try {
                restoreGuard();
            } catch (e) {
                console.error('DT_PackGuard: erro ao devolver as casas', e);
            }
        }
        return _Scene_Map_srpgAfterAction.apply(this, arguments);
    };

    //=========================================================================
    // Corte de dano ao proteger (v1.2): so no golpe levado no lugar do
    // protegido, nunca so por ter o estado 132.
    //=========================================================================
    function guardingBySwap(battler) {
        if (GUARD_CUT <= 0 || !$gameSystem || !$gameSystem.isSRPGMode()) return false;
        var data = guard();
        if (!data || data.mode !== 'swap' || data.restored) return false;
        return battlerOf($gameMap.event(data.protectorId)) === battler;
    }

    function cutDamage(value, rate) {
        if (!(value > 0) || rate <= 0) return value;
        if (rate >= 1) return 0;
        return Math.max(1, Math.round(value * (1 - rate)));
    }

    // com troca: o protetor so entrou no lugar do protegido, entao todo golpe
    // que ele leva nesta acao e de protecao (DT_DamageCut aplica a taxa)
    var _Game_BattlerBase_dtDamageCutRate = Game_BattlerBase.prototype.dtDamageCutRate;
    if (_Game_BattlerBase_dtDamageCutRate) {
        Game_BattlerBase.prototype.dtDamageCutRate = function () {
            var rate = _Game_BattlerBase_dtDamageCutRate.apply(this, arguments);
            try {
                if (guardingBySwap(this)) rate = Math.min(CUT_CAP, rate + GUARD_CUT);
            } catch (e) {
                console.error('DT_PackGuard: erro no corte de dano', e);
            }
            return rate;
        };
    } else {
        console.warn('DT_PackGuard: DT_DamageCut nao encontrado (precisa vir antes); ' +
            'o corte ao proteger com troca de lugar fica desligado.');
    }

    // sem troca (redirect): dano da variavel 392, aplicado no CE 58
    function guardDamage(dmg, battler) {
        dmg = Number(dmg) || 0;
        if (!(dmg > 0) || !battler) return dmg;
        // taxa propria do protetor (Digicores etc.), sem o corte da troca
        var base = _Game_BattlerBase_dtDamageCutRate ?
            _Game_BattlerBase_dtDamageCutRate.call(battler) : 0;
        return cutDamage(dmg, Math.min(CUT_CAP, base + GUARD_CUT));
    }

    //=========================================================================
    // Uma protecao por vez: a habilidade fica bloqueada enquanto o protetor
    // tiver o estado 132; a queda do protegido tira o 132 do protetor.
    //=========================================================================
    function protectorBattlerAnyState() {
        var id = $gameVariables.value(PROTECTOR_VAR);
        if (id <= 0 || !$gameMap.event(id)) return null;
        return battlerOf($gameMap.event(id));
    }

    function guardLocked(battler) {
        if (battler.isStateAffected(PROTECTOR_STATE)) return true;
        if (!$gameSystem.isSRPGMode()) return false;
        // so existe um protetor por vez (variavel 264)
        var protector = protectorBattlerAnyState();
        return !!(protector && protector.isAlive() &&
            protector.isStateAffected(PROTECTOR_STATE));
    }

    var _Game_BattlerBase_meetsSkillConditions = Game_BattlerBase.prototype.meetsSkillConditions;
    Game_BattlerBase.prototype.meetsSkillConditions = function (skill) {
        if (skill && GUARD_SKILLS.indexOf(skill.id) >= 0) {
            try {
                if (guardLocked(this)) return false;
            } catch (e) {
                console.error('DT_PackGuard: erro ao checar o bloqueio', e);
            }
        }
        return _Game_BattlerBase_meetsSkillConditions.apply(this, arguments);
    };

    var _releasing = false;
    function releaseProtector(fallen) {
        if (_releasing) return;
        _releasing = true;
        try {
            if (fallen.isStateAffected(PROTECTED_STATE)) fallen.removeState(PROTECTED_STATE);
            var protector = protectorBattlerAnyState();
            if (protector && protector !== fallen &&
                protector.isStateAffected(PROTECTOR_STATE)) {
                protector.removeState(PROTECTOR_STATE);
            }
        } catch (e) {
            console.error('DT_PackGuard: erro ao liberar o protetor', e);
        } finally {
            _releasing = false;
        }
    }

    // morte: die() limpa os estados, entao o 131 e lido antes
    var _Game_BattlerBase_die = Game_BattlerBase.prototype.die;
    Game_BattlerBase.prototype.die = function () {
        var wasProtected = this.isStateAffected(PROTECTED_STATE);
        _Game_BattlerBase_die.apply(this, arguments);
        if (wasProtected && $gameSystem && $gameSystem.isSRPGMode()) {
            releaseProtector(this);
        }
    };

    // desmaio do agente humano (estado 20, nao mata) tambem conta como queda:
    // HP 0 ou o estado de desmaio posto por qualquer fonte (addState chama
    // refresh logo depois de por o estado)
    function isFainted(battler) {
        if (battler.hp <= 0) return true;
        return FAINT_STATES.some(function (id) {
            return battler.isStateAffected(id);
        });
    }

    var _Game_Battler_refresh = Game_Battler.prototype.refresh;
    Game_Battler.prototype.refresh = function () {
        _Game_Battler_refresh.apply(this, arguments);
        if (!_releasing && $gameSystem && $gameSystem.isSRPGMode() &&
            this.isStateAffected(PROTECTED_STATE) && isFainted(this)) {
            releaseProtector(this);
        }
    };

    // limpa ao sair do modo SRPG
    var _Game_System_endSRPG = Game_System.prototype.endSRPG;
    Game_System.prototype.endSRPG = function () {
        commitHold();
        $gameTemp._dtPackGuard = null;
        return _Game_System_endSRPG.apply(this, arguments);
    };

    //=========================================================================
    // API para os eventos comuns
    //=========================================================================
    window.DTPackGuard = {
        active: function () { return !!guard(); },
        swapped: function () {
            var data = guard();
            return !!(data && data.mode === 'swap');
        },
        protectorId: function () {
            var data = guard();
            return data ? data.protectorId : $gameVariables.value(PROTECTOR_VAR);
        },
        protectedId: function () {
            var data = guard();
            return data ? data.protectedId : 0;
        },
        protectorEvent: function () {
            return $gameMap.event(this.protectorId()) || null;
        },
        protectorBattler: function () {
            return battlerOf(this.protectorEvent());
        },
        // no evento comum: espera as animacoes do protetor/protegido acabarem
        // e troca os sprites de casa de uma vez. Uso: DTPackGuard.waitAndCommit(this);
        waitAndCommit: function (interpreter) {
            if (!isHolding()) return;
            if (interpreter && interpreter.setWaitMode) {
                interpreter.setWaitMode('dtPackGuard');
            } else {
                commitHold();
            }
        },
        holding: function () { return isHolding(); },
        // dano redirecionado (variavel 392) ja com o corte de protecao
        guardDamage: function (dmg) {
            return guardDamage(dmg, this.protectorBattler());
        },
        // protetor em campo, vivo e ainda com o estado de protetor
        protectorAlive: function () {
            var event = this.protectorEvent();
            var battler = battlerOf(event);
            return !!(event && !event.isErased() && battler && battler.isActor() &&
                battler.isAlive() && battler.isStateAffected(PROTECTOR_STATE));
        }
    };
})();
