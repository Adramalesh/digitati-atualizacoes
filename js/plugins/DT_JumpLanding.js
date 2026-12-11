//=============================================================================
// DT_JumpLanding.js
//=============================================================================
/*:
 * @plugindesc v1.2 Pulo do Macaco: chegada livre, estado só em quem pulou e pulo sem pergunta.
 * @author DigiTati
 *
 * @help
 * Os pontos de pulo são eventos <act:Subir> e <act:Descer>. O CE 45 só impede
 * pular em cima de outra unidade quando as duas pontas têm regiões do mesmo
 * par (50/51, 52/53, 54/55, 56/57). Este plugin confere a própria casa de
 * chegada, lida do comando de pulo do evento, e vale para todos os pontos:
 * com a casa ocupada, o comando não aparece no menu da unidade.
 *
 * "Ocupada" é o que $gameMap.positionIsOpen diz: unidade viva ou objeto com
 * imagem. O pulo pode estar em um script (jump(x, y)) ou em uma rota de
 * movimento. Nenhum mapa precisa mudar, e o CE 45 continua funcionando.
 *
 * Os eventos dão e tiram os estados 11 e 125 de todos os atores da lista. Este
 * plugin deixa o comando valer só para o ator que está pulando: quem ficou no
 * chão não recebe o estado, e quem segue no alto não o perde.
 *
 * A pergunta "Subir?" ou "Descer?" dos eventos não aparece: o comando já é a
 * confirmação, então o evento segue direto pelo ramo "Sim". Os mapas continuam
 * com a pergunta gravada, e pontos novos podem mantê-la.
 *
 * Coloque abaixo de SRPG_AdvancedInteraction e SRPG_PositionEffects.
 */

(function () {
    'use strict';

    var POINT_NAMES = { Subir: true, Descer: true };
    var JUMP_STATES = { 11: true, 125: true };
    var SCRIPT_JUMP = /\.jump\(\s*([+-]?\d+)\s*,\s*([+-]?\d+)\s*\)/;
    var SCRIPT_CODES = { 355: true, 655: true };
    var SET_MOVE_ROUTE = 205;
    var ROUTE_JUMP = Game_Character.ROUTE_JUMP;
    var TEXT_LINE = 401;
    var SHOW_CHOICES = 102;
    var YES_CHOICE = 'Sim';

    function routeJump(command) {
        var route = command.parameters[1];
        var steps = route && route.list ? route.list : [];
        for (var i = 0; i < steps.length; i++) {
            if (steps[i].code === ROUTE_JUMP) return { x: steps[i].parameters[0], y: steps[i].parameters[1] };
        }
        return null;
    }

    function pageJump(list) {
        for (var i = 0; i < list.length; i++) {
            var command = list[i];
            if (SCRIPT_CODES[command.code]) {
                var match = SCRIPT_JUMP.exec(String(command.parameters[0]));
                if (match) return { x: Number(match[1]), y: Number(match[2]) };
            } else if (command.code === SET_MOVE_ROUTE) {
                var jump = routeJump(command);
                if (jump) return jump;
            }
        }
        return null;
    }

    window.DTJumpLanding = { jumpOf: pageJump };

    var _canInteract = Game_Event.prototype.canInteract;
    Game_Event.prototype.canInteract = function (type, name) {
        var result = _canInteract.call(this, type, name);
        if (!result || !POINT_NAMES[this.getInteractionName()]) return result;
        var jump = pageJump(this.list());
        if (!jump) return result;
        return $gameMap.positionIsOpen(this.x + jump.x, this.y + jump.y);
    };

    function jumperActorId() {
        var event = $gameTemp.activeEvent();
        var unit = event ? $gameSystem.EventToUnit(event.eventId()) : null;
        return unit && unit[0] === 'actor' ? unit[1].actorId() : 0;
    }

    // Comando 313: [0 = ator fixo, ator, 0 dá / 1 tira, estado].
    function isOtherActor(interpreter) {
        var params = interpreter._params;
        if (!$gameSystem.isSRPGMode() || params[0] !== 0 || !JUMP_STATES[params[3]]) return false;
        var point = $gameMap.event(interpreter.eventId());
        if (!point || !POINT_NAMES[point.getInteractionName()]) return false;
        var jumper = jumperActorId();
        return jumper > 0 && params[1] !== jumper;
    }

    function runningPoint(interpreter) {
        if (!$gameSystem.isSRPGMode() || !interpreter.isOnCurrentMap()) return null;
        var point = $gameMap.event(interpreter.eventId());
        if (!point || !POINT_NAMES[point.getInteractionName()] || !point.page()) return null;
        return interpreter._list === point.list() ? point : null;
    }

    function choicesIndexAfterText(interpreter) {
        var list = interpreter._list;
        var index = interpreter._index + 1;
        while (list[index] && list[index].code === TEXT_LINE) index++;
        return list[index] && list[index].code === SHOW_CHOICES ? index : -1;
    }

    // O 101 do motor abre o texto e as escolhas juntos. Pular para o 102 e
    // deixar o ramo marcado faz o 402 seguinte tratar como se o jogador
    // tivesse escolhido "Sim".
    var _command101 = Game_Interpreter.prototype.command101;
    Game_Interpreter.prototype.command101 = function () {
        var index = runningPoint(this) ? choicesIndexAfterText(this) : -1;
        var yes = index >= 0 ? this._list[index].parameters[0].indexOf(YES_CHOICE) : -1;
        if (yes < 0) return _command101.call(this);
        this._index = index;
        this._branch[this._indent] = yes;
        return true;
    };

    var _command313 = Game_Interpreter.prototype.command313;
    Game_Interpreter.prototype.command313 = function () {
        if (isOtherActor(this)) return true;
        return _command313.call(this);
    };
})();
