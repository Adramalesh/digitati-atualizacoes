//=============================================================================
// DT_DamageCut.js
//=============================================================================
/*:
 * @plugindesc v1.0 Corte do dano final recebido em % (HP e MP), por
 * estados, equipamentos, atores, classes e inimigos.
 * @author Walter
 *
 * @param Cap
 * @text Teto do corte (%)
 * @desc Maior corte total possivel, somando todas as fontes. 100 permite
 * zerar o dano.
 * @type number
 * @min 0
 * @max 100
 * @default 80
 *
 * @help
 * ============================================================================
 * Corte de dano final
 * ============================================================================
 *
 * Nota (estado, arma, armadura, ator, classe ou inimigo):
 *
 *   <DT Damage Cut: 30%>     corta 30% do dano recebido
 *   <DT Damage Cut: 30>      o mesmo (o % e opcional)
 *
 * Vale para dano de HP e de MP de habilidades, itens e ataques. Cura nao e
 * afetada.
 *
 * Varias fontes SOMAM: estado de 30% + Digicore de 20% = 50% de corte. O
 * total nunca passa do parametro "Teto do corte" (padrao 80%). Um valor
 * negativo (ex.: <DT Damage Cut: -20%>) diminui o corte das outras fontes,
 * mas o total nunca fica abaixo de 0.
 *
 * O corte e a ultima conta antes do dano entrar: vem depois de elemento,
 * critico, defesa, variacao, <Custom React Effect> e dos bonus de vinculo
 * (SRPG_BondSystem). O roubo de vida (YEP_LifeSteal) usa o dano ja cortado.
 * O dano final nunca cai abaixo de 1, salvo com 100% de corte.
 *
 * Nao vale para dano de fim de turno (veneno, regeneracao negativa,
 * SRPG_TurnEndEffects) nem para dano feito por evento.
 *
 * A previsao de combate (DT_BattlePrediction) mostra o valor cortado e a
 * observacao "corte -30%".
 *
 * Ordem no plugins.js: DEPOIS de YEP_LifeSteal e ANTES de SRPG_BondSystem.
 *
 * Script:
 *   battler.dtDamageCutRate()   taxa total de 0 a 1 (ex.: 0.3)
 */

(function () {
    'use strict';

    var params = PluginManager.parameters('DT_DamageCut');
    var _cap = Math.max(0, Math.min(100, Number(params['Cap'] === undefined ? 80 : params['Cap']) || 0)) / 100;

    var TAG = /<DT[ _]Damage[ _]Cut\s*:\s*([+-]?\d+(?:\.\d+)?)\s*%?\s*>/gi;

    // Soma das notas do objeto (lida uma vez so e guardada no proprio objeto).
    function objectCut(obj) {
        if (!obj) return 0;
        if (obj._dtDamageCut === undefined) {
            var total = 0;
            var note = String(obj.note || '');
            var match;
            TAG.lastIndex = 0;
            while ((match = TAG.exec(note))) total += Number(match[1]) || 0;
            obj._dtDamageCut = total / 100;
        }
        return obj._dtDamageCut;
    }

    // Taxa total de corte (0 a Cap).
    Game_BattlerBase.prototype.dtDamageCutRate = function () {
        var objects = this.traitObjects();
        var total = 0;
        for (var i = 0; i < objects.length; i++) total += objectCut(objects[i]);
        return Math.max(0, Math.min(_cap, total));
    };

    // Dano depois do corte (cura passa igual).
    Game_Action.prototype.dtDamageCutValue = function (target, value) {
        if (!(value > 0) || !target || typeof target.dtDamageCutRate !== 'function') return value;
        var rate = target.dtDamageCutRate();
        if (rate <= 0) return value;
        if (rate >= 1) return 0;
        return Math.max(1, Math.round(value * (1 - rate)));
    };

    var _Game_Action_executeHpDamage = Game_Action.prototype.executeHpDamage;
    Game_Action.prototype.executeHpDamage = function (target, value) {
        _Game_Action_executeHpDamage.call(this, target, this.dtDamageCutValue(target, value));
    };

    var _Game_Action_executeMpDamage = Game_Action.prototype.executeMpDamage;
    Game_Action.prototype.executeMpDamage = function (target, value) {
        _Game_Action_executeMpDamage.call(this, target, this.dtDamageCutValue(target, value));
    };
})();
