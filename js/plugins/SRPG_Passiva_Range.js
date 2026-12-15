//=============================================================================
// SRPG_Passiva_Range.js
//=============================================================================
/*:
 * @plugindesc v1.1 <SRPG_Passiva_Range> Pluguin para passivas de distância. Nessa versão, as duas passivas do Hanumon.
 * @author Adra
 *
 *
 * @param Id_dos_Digimons_Agilidade
 * @desc Insere a ID dos Digimons que se beneficiam do range dmg.
 * @default 0
 * 
 * @param Buff_Agilidade_do_Macaco
 * @desc Status ao ativar a Agilidade do Macaco.
 * @type state
 * @default 0
 * 
 * @param Distancia_Agilidade_do_Macaco
 * @desc Distância minima para ativar a Agilidade do Macaco. Lembrando que será desse valor para mais.
 * @default 3
 *
 * @param Id_dos_Digimons_Vigor
 * @desc Insere a ID dos Digimons que se beneficiam do range dmg.
 * @default 0
 * 
 * @param Buff_Vigor_do_Macaco
 * @desc Status ao ativar a Agilidade do Macaco.
 * @type state
 * @default 0
 * 
 * @param Distancia_Vigor_do_Macaco
 * @desc Distância minima para ativar a Agilidade do Macaco. Lembrando que será desse valor para menos.
 * @default 2
 *
 * @param Buff_Botas_ao_Vento
 * @desc Status ao ativar o Botas ao Vento.
 * @type state
 * @default 0
 * 
 * @param Distancia_Botas_ao_Vento
 * @desc Distância minima para ativar o Botas ao Vento. Lembrando que será desse valor para mais.
 * @default 3
 * 
 * @help  
 *
 * Este plugin é usado para as duas passivas do Sistema Update do Hanumon
 *
 * A Agilidade do Macaco funciona assim:
 * Aumenta a evasão em 10% se o inimigo ataca com 3 de alcance ou mais.
 * 
 * O Vigor do Macaco funciona assim:
 * Aumenta a defesa em 10% se o inimigo ataca com 2 de alcance ou menos.
 * 
 * Atualização:
 * 
 * Botas ao Vento: 15% de evasão se o alcance for 3 ou mais.
 * 
 * v1.1:
 * - As passivas são aplicadas quando o inimigo começa o ataque, já na casa
 *   final, e a distância é medida entre o atacante e cada alvo (inclusive nas
 *   habilidades em área). Antes a distância era medida a partir do cursor.
 * - Os três bônus saem no fim da ação. Antes o Botas ao Vento não saía.
 * - Botas ao Vento vale para qualquer personagem com o estado 135 (dado pelo
 *   equipamento), sem lista de IDs.
 *
 * Plugin Scriptcalls:
 *---------------------
 *
 * - "this.srpgPassiva_Range(true/false);
 *   Não faz mais nada. Existe só porque o evento comum "Sistema de dano em
 *   range" ainda faz essa chamada.
 */
 
(function() {

    var parameters = PluginManager.parameters('SRPG_Passiva_Range');

    function idList(text) {
        return String(text || '').split(',').map(Number).filter(function(id) {
            return id > 0;
        });
    }

    // passiva: estado que a unidade precisa ter
    // buff:    estado aplicado durante o ataque
    // atores:  IDs que podem usar a passiva (null = qualquer um com o estado)
    var PASSIVAS = [
        { // Agilidade do Macaco
            passiva: 88,
            buff: Number(parameters['Buff_Agilidade_do_Macaco'] || 0),
            atores: idList(parameters['Id_dos_Digimons_Agilidade']),
            min: Number(parameters['Distancia_Agilidade_do_Macaco'] || 3),
            max: Infinity
        },
        { // Vigor do Macaco
            passiva: 90,
            buff: Number(parameters['Buff_Vigor_do_Macaco'] || 0),
            atores: idList(parameters['Id_dos_Digimons_Vigor']),
            min: 1,
            max: Number(parameters['Distancia_Vigor_do_Macaco'] || 2)
        },
        { // Botas ao Vento
            passiva: 135,
            buff: Number(parameters['Buff_Botas_ao_Vento'] || 0),
            atores: null,
            min: Number(parameters['Distancia_Botas_ao_Vento'] || 3),
            max: Infinity
        }
    ].filter(function(p) {
        return p.buff > 0;
    });

    //-------------------------------------------------------------------------
    // Remover os bônus
    //-------------------------------------------------------------------------
    function removeBuff(battler, stateId) {
        // a v1.0 gravava o ID como texto, e ele pode estar assim no save
        [stateId, String(stateId)].forEach(function(id) {
            if (!battler.isStateAffected(id)) return;
            battler.removeState(id);
            // O MV não deixa reaplicar um estado que consta como removido no
            // último resultado: sem isto o bônus falharia no ataque seguinte.
            var removed = battler.result().removedStates;
            var index = removed.indexOf(id);
            if (index >= 0) removed.splice(index, 1);
        });
    }

    function clearBuffs() {
        $gameMap.events().forEach(function(event) {
            var unit = $gameSystem.EventToUnit(event.eventId());
            if (!unit || unit[0] !== 'actor' || !unit[1]) return;
            PASSIVAS.forEach(function(p) {
                removeBuff(unit[1], p.buff);
            });
        });
    }

    //-------------------------------------------------------------------------
    // Aplicar os bônus em quem está sendo atacado
    //-------------------------------------------------------------------------
    function applyBuffs(attackerEvent, targetEvent) {
        var unit = $gameSystem.EventToUnit(targetEvent.eventId());
        if (!unit || unit[0] !== 'actor' || !unit[1]) return;
        var battler = unit[1];
        var distance = $gameSystem.unitDistance(attackerEvent, targetEvent);
        PASSIVAS.forEach(function(p) {
            if (p.atores && p.atores.indexOf(battler.actorId()) < 0) return;
            if (distance < p.min || distance > p.max) return;
            if (battler.isStateAffected(p.passiva)) battler.addState(p.buff);
        });
    }

    var _Scene_Map_srpgBattleStart = Scene_Map.prototype.srpgBattleStart;
    Scene_Map.prototype.srpgBattleStart = function(userArray, targetArray) {
        clearBuffs();
        var attacker = $gameTemp.activeEvent();
        if (userArray[0] === 'enemy' && attacker) {
            var targets = [$gameTemp.targetEvent()];
            ($gameTemp.areaTargets() || []).forEach(function(entry) {
                targets.push(entry.event);
            });
            targets.forEach(function(event) {
                if (event) applyBuffs(attacker, event);
            });
        }
        _Scene_Map_srpgBattleStart.apply(this, arguments);
    };

    // Antes do original: ele pode emendar outro ataque, que aplica bônus novos.
    var _Scene_Map_srpgAfterAction = Scene_Map.prototype.srpgAfterAction;
    Scene_Map.prototype.srpgAfterAction = function() {
        clearBuffs();
        _Scene_Map_srpgAfterAction.apply(this, arguments);
    };

    // Chamado pelo evento comum "Sistema de dano em range"; ver o @help.
    Game_Interpreter.prototype.srpgPassiva_Range = function() {};

})();
