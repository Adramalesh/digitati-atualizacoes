//=============================================================================
// DT_ExpLevelScale.js
//=============================================================================

/*:
 * @plugindesc v1.0 Ajusta a EXP de derrota em SRPG pela diferenca de nivel
 * entre o inimigo e quem recebe a EXP.
 * @author Digimon Tactics
 *
 * @param Bonus Per Level
 * @text Bonus por Nivel
 * @desc Aumento do fator por nivel que o inimigo tem ACIMA do ator (0.10 = +10%).
 * @type number
 * @decimals 2
 * @min 0
 * @default 0.10
 *
 * @param Penalty Per Level
 * @text Penalidade por Nivel
 * @desc Reducao do fator por nivel que o inimigo tem ABAIXO do ator (0.15 = -15%).
 * @type number
 * @decimals 2
 * @min 0
 * @default 0.15
 *
 * @param Min Rate
 * @text Fator Minimo
 * @desc Menor fator possivel (0.10 = 10% da EXP do banco de dados).
 * @type number
 * @decimals 2
 * @min 0
 * @default 0.10
 *
 * @param Max Rate
 * @text Fator Maximo
 * @desc Maior fator possivel (2.00 = 200% da EXP do banco de dados).
 * @type number
 * @decimals 2
 * @min 0
 * @default 2.00
 *
 * @param Scale Agent Exp
 * @text Ajustar EXP dos Agentes
 * @desc Aplica o mesmo fator a EXP da janela de vitoria (SRPG_VictoryBattle).
 * @type boolean
 * @default true
 *
 * @help
 * Coloque ABAIXO de SRPG_ExpControl e de SRPG_VictoryBattle (e portanto
 * abaixo de SRPG_UnitCore e SRPG_AoEAnimation).
 *
 * A EXP de cada inimigo continua vindo do campo EXP do banco de dados, mas
 * no calculo de recompensa do SRPG ela e multiplicada por:
 *
 *   diff = nivelInimigo - nivelDoAtor
 *   diff >= 0 -> min(Max Rate, 1 + diff * Bonus Per Level)
 *   diff <  0 -> max(Min Rate, 1 + diff * Penalty Per Level)
 *
 * nivelInimigo vem de <srpgLevel:x> na nota do inimigo (a mesma tag que o
 * SRPG_core mostra na janela de status). nivelDoAtor e o nivel
 * do ator que agiu; se quem agiu foi um inimigo (morte no contra-ataque),
 * usa a media dos atores da batalha, que dividem a EXP.
 *
 * Fora do calculo de recompensa, enemy.exp() retorna o valor original.
 * Skills com <srpgExp> (SRPG_ExpControl) nao sao afetadas.
 *
 * Agentes (janela de vitoria):
 * A EXP da variavel de experiencia do SRPG_VictoryBattle (var 20) e ajustada
 * por agente, comparando o nivel dele com a MEDIA de nivel dos inimigos da
 * batalha (vivos e derrotados, incluindo reforcos). O bonus da var 212
 * continua sendo aplicado por cima. A variavel e restaurada logo depois.
 *
 * Nota do inimigo:
 *   <DT No Exp Scale>   ignora o fator (chefes, EXP fixa de evento) e nao
 *                       entra na media de nivel usada para os agentes.
 */

(function () {
    'use strict';

    var params = PluginManager.parameters('DT_ExpLevelScale');
    var BONUS_PER_LEVEL = Number(params['Bonus Per Level'] || 0.10);
    var PENALTY_PER_LEVEL = Number(params['Penalty Per Level'] || 0.15);
    var MIN_RATE = Number(params['Min Rate'] || 0.10);
    var MAX_RATE = Number(params['Max Rate'] || 2.00);
    var SCALE_AGENT_EXP = params['Scale Agent Exp'] !== 'false';
    var AGENT_LOCK_STATE = 94; // estado usado pelo SRPG_VictoryBattle

    function activeUnit() {
        var event = $gameTemp.activeEvent();
        if (!event) return null;
        var unit = $gameSystem.EventToUnit(event.eventId());
        return unit && unit[1] ? unit : null;
    }

    // Nivel de quem recebe a EXP (ou null se nao der pra determinar).
    function receiverLevel() {
        var unit = activeUnit();
        if (!unit) return null;
        if (unit[0] === 'actor') return unit[1].level;
        var members = $gameParty.battleMembers();
        if (!members || members.length === 0) return null;
        var total = members.reduce(function (sum, actor) {
            return sum + actor.level;
        }, 0);
        return total / members.length;
    }

    // Nivel do inimigo: _level (se o setup do SRPG_UnitCore rodou; hoje a
    // chamada esta comentada la) ou a tag <srpgLevel:x> da nota. null se nenhum.
    function enemyLevelOf(enemy) {
        if (typeof enemy._level === 'number' && enemy._level > 0) return enemy._level;
        var level = Number(enemy.enemy().meta.srpgLevel);
        return level > 0 ? level : null;
    }

    function levelRate(enemyLevel, actorLevel) {
        var diff = enemyLevel - actorLevel;
        if (diff >= 0) return Math.min(MAX_RATE, 1 + diff * BONUS_PER_LEVEL);
        return Math.max(MIN_RATE, 1 + diff * PENALTY_PER_LEVEL);
    }

    var _Game_Troop_expTotal = Game_Troop.prototype.expTotal;
    Game_Troop.prototype.expTotal = function () {
        if (!$gameSystem.isSRPGMode()) return _Game_Troop_expTotal.call(this);
        this._dtScaleExp = true;
        try {
            return _Game_Troop_expTotal.call(this);
        } finally {
            this._dtScaleExp = false;
        }
    };

    var _Game_Enemy_exp = Game_Enemy.prototype.exp;
    Game_Enemy.prototype.exp = function () {
        var exp = _Game_Enemy_exp.call(this);
        if (!$gameTroop._dtScaleExp || exp <= 0) return exp;
        if (this.enemy().meta['DT No Exp Scale']) return exp;
        var enemyLevel = enemyLevelOf(this);
        var actorLevel = receiverLevel();
        if (enemyLevel === null || actorLevel === null) return exp;
        return Math.round(exp * levelRate(enemyLevel, actorLevel));
    };

    //-------------------------------------------------------------------------
    // Agentes: EXP da janela de vitoria (SRPG_VictoryBattle)
    //-------------------------------------------------------------------------

    // Media de nivel dos inimigos da batalha (ou null se nao houver nenhum).
    function battleEnemyLevel() {
        var units = $gameSystem._EventToUnit || [];
        var total = 0;
        var count = 0;
        for (var i = 0; i < units.length; i++) {
            var unit = units[i];
            if (!unit || unit[0] !== 'enemy' || !unit[1] || !unit[1].enemy) continue;
            var enemy = unit[1];
            if (enemy.enemy().meta['DT No Exp Scale']) continue;
            var level = enemyLevelOf(enemy);
            if (level === null) continue;
            total += level;
            count++;
        }
        return count > 0 ? total / count : null;
    }

    if (SCALE_AGENT_EXP && typeof Window_VictoryExp !== 'undefined') {
        var _Window_VictoryExp_drawLevel = Window_VictoryExp.prototype.drawLevel;
        Window_VictoryExp.prototype.drawLevel = function (actor, rect) {
            if (actor.isStateAffected(AGENT_LOCK_STATE)) {
                return _Window_VictoryExp_drawLevel.call(this, actor, rect);
            }
            var varId = typeof vaExpGanha === 'number' && vaExpGanha > 0 ? vaExpGanha : 20;
            var base = $gameVariables.value(varId);
            var enemyLevel = battleEnemyLevel();
            if (base <= 0 || enemyLevel === null) {
                return _Window_VictoryExp_drawLevel.call(this, actor, rect);
            }
            $gameVariables.setValue(varId, Math.round(base * levelRate(enemyLevel, actor.level)));
            try {
                return _Window_VictoryExp_drawLevel.call(this, actor, rect);
            } finally {
                $gameVariables.setValue(varId, base);
            }
        };
    }
})();
