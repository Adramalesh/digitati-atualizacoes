//=============================================================================
// DT_HitFormula.js
//=============================================================================
/*:
 * @plugindesc v1.0 Acerto final = acerto x (1 - evasao) num unico sorteio.
 * A evasao perfura: precisao acima de 100% reduz a evasao. Carregue por ULTIMO.
 * @author DigiTati
 *
 * @help
 * ============================================================================
 * DT_HitFormula
 * ============================================================================
 *
 * O motor do MV resolve o acerto com DOIS sorteios independentes:
 *   errou   = Math.random() >= itemHit(alvo)
 *   desviou = !errou && Math.random() < itemEva(alvo)
 * O golpe so acerta se NAO errou E NAO desviou, ou seja, o resultado efetivo
 * e  min(1, itemHit) * (1 - itemEva). Por causa do "min(1, itemHit)", precisao
 * acima de 100% era desperdicada (nao perfurava a evasao).
 *
 * Este plugin junta tudo num unico valor de acerto:
 *   itemHit = acerto * (1 - evasao)   (pode passar de 1 -> acerto garantido)
 *   itemEva = 0                       (segundo sorteio fica neutro)
 * Assim o resultado passa a ser exatamente  acerto * (1 - evasao), valendo
 * tambem acima de 100% de precisao.
 *
 * "acerto" = o itemHit que vem da cadeia (QuasiParamsPlus: successRate * hit,
 * mais bonus de maestria do DT_SkillInfo, mais rolls forcados de DT_DualSeed /
 * DT_ActionCutinFix). "evasao" = o itemEva que vem da cadeia, que precisa ser
 * a EVASAO PURA. Para isso, a "Evade Formula" do YEP_HitAccuracy deve estar
 * como "targetEvadeRate" (e nao a formula padrao que mistura acerto e evasao).
 *
 * Rolls forcados (semente dupla / cutins) sao preservados:
 *   acerto forcado   -> itemHit=1, itemEva=0 -> 1 * (1-0) = 1  (acerta)
 *   erro forcado     -> itemHit=0            -> 0 * (...)  = 0  (erra)
 *   desvio forcado   -> itemHit=1, itemEva=1 -> 1 * (1-1) = 0  (erra/desvia)
 *
 * ORDEM: carregue este plugin DEPOIS de YEP_HitAccuracy, QuasiParamsPlus,
 * SRPG_BondSystem, DT_SkillInfo, DT_ActionCutinFix e DT_DualSeed.
 * ============================================================================
 */

(function () {
    'use strict';

    var _DT_itemHit = Game_Action.prototype.itemHit;
    var _DT_itemEva = Game_Action.prototype.itemEva;

    Game_Action.prototype.itemHit = function (target) {
        // Bond: Mira Certeira — acerto garantido a 5+ de distancia. Consulta o
        // SRPG_BondSystem (carregado antes) e perfura evasao/precisao.
        if (this.bondMiraGuaranteedHit && this.bondMiraGuaranteedHit(target)) return 1;
        var hit = _DT_itemHit.call(this, target);
        var eva = _DT_itemEva.call(this, target);
        if (!(eva > 0)) eva = 0;      // trata NaN/negativo como 0
        else if (eva > 1) eva = 1;    // evasao nao passa de 100%
        var result = hit * (1 - eva);
        return result > 0 ? result : 0;
    };

    Game_Action.prototype.itemEva = function (target) {
        // A evasao ja foi dobrada dentro do itemHit (que chama a cadeia de
        // itemEva), entao o segundo sorteio do motor fica neutro.
        return 0;
    };

})();
