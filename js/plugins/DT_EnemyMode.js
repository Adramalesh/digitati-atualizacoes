//=============================================================================
// DT_EnemyMode.js
//=============================================================================
/*:
 * @plugindesc v1.0 Modo de batalha do inimigo pela nota do inimigo
 * (<DT Modo: stand>). Requer SRPG_core; abaixo do SRPG_Summon.
 * @author Walter
 *
 * @help
 * ============================================================================
 * Modo do inimigo
 * ============================================================================
 *
 * Nota do inimigo (Enemies):
 *   <DT Modo: stand>    Parado ate um oponente entrar no alcance dele (andar
 *                       + Ataque); dai em diante age como normal.
 *   <DT Modo: standy>   "Guarda": ataca quem ja esta ao alcance no turno, mas
 *                       nao anda atras de ninguem e nunca "acorda".
 *   <DT Modo: normal>   O mesmo que sem a tag.
 *
 * Vale para:
 *   - eventos do mapa com <type:enemy> que NAO tem <mode:...> proprio
 *     (o <mode> do evento continua mandando);
 *   - reforcos (this.addEnemy / GALV_EventSpawner);
 *   - invocacoes (SRPG_Summon), que antes sempre nasciam "normal".
 *
 * O <aiMove> do inimigo continua por cima: com <DT Modo: stand> ele so vale
 * depois que o inimigo acorda; com "standy" ele vale desde o 1o turno.
 *
 * Gerado pelo Criador de Inimigos (aba Acoes e IA > Movimento).
 */

(function () {
    'use strict';

    function enemyMode(battler) {
        var data = battler && battler.enemy ? battler.enemy() : null;
        var mode = data && data.meta ? data.meta['DT Modo'] : null;
        return typeof mode === 'string' && mode.trim() ? mode.trim() : null;
    }

    // Nasce com o modo da nota; o SRPG_core troca pelo <mode> do evento
    // depois (setSrpgEnemys), entao o evento continua mandando.
    var _Game_Enemy_setup = Game_Enemy.prototype.setup;
    Game_Enemy.prototype.setup = function (enemyId, x, y) {
        _Game_Enemy_setup.apply(this, arguments);
        var mode = enemyMode(this);
        if (mode && this.setBattleMode) this.setBattleMode(mode);
    };

    // SRPG_Summon poe 'normal' depois de criar o inimigo invocado.
    if (Game_Interpreter.prototype.addSummonEnemy) {
        var _addSummonEnemy = Game_Interpreter.prototype.addSummonEnemy;
        Game_Interpreter.prototype.addSummonEnemy = function (eventId) {
            var result = _addSummonEnemy.apply(this, arguments);
            var unit = $gameSystem.EventToUnit(eventId);
            if (unit && unit[0] === 'enemy' && unit[1]) {
                var mode = enemyMode(unit[1]);
                if (mode) unit[1].setBattleMode(mode);
            }
            return result;
        };
    }
})();
