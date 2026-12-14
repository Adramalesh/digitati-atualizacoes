//=============================================================================
// DT_DualSeed.js
//=============================================================================
/*:
 * @plugindesc v1.0 Toda habilidade rola duas sementes por alvo (acerto,
 * esquiva, critico, variacao e chances de estado) e fica com a melhor.
 * @author Walter
 *
 * @param Mode
 * @text Quem fica com a melhor
 * @type select
 * @option Todos (quem usa a habilidade)
 * @value all
 * @option So os aliados (oponentes rolam normal)
 * @value allies
 * @option Jogador sempre ganha (oponentes ficam com a pior)
 * @value player
 * @desc De quem e o "melhor". Todos = sempre o melhor para quem usa a
 * habilidade, aliado ou oponente.
 * @default all
 *
 * @param Include Items
 * @text Itens tambem
 * @type boolean
 * @on Sim
 * @off Nao
 * @desc Aplica as duas sementes tambem aos itens (nao so habilidades).
 * @default false
 *
 * @param Switch
 * @text Switch que liga
 * @type switch
 * @desc Com um switch escolhido, so vale com ele ligado. 0 = sempre.
 * @default 0
 *
 * @param Debug Log
 * @text Mostrar no console
 * @type boolean
 * @on Sim
 * @off Nao
 * @desc Escreve no console (F8) as duas sementes, as notas e a escolhida.
 * @default false
 *
 * @help
 * ============================================================================
 * O que faz
 * ============================================================================
 *
 * Cada vez que uma habilidade atinge um alvo, o resultado e simulado com
 * duas sementes diferentes. Cada semente decide, nesta ordem:
 *
 *   1. Acerto (errou ou nao)
 *   2. Esquiva (o alvo esquivou ou nao)
 *   3. Critico (so em habilidade com dano)
 *   4. Variacao do dano/cura
 *   5. Cada chance dos efeitos: Adicionar estado (inclusive estados de
 *      ataque), Remover estado e Debuff
 *
 * As duas simulacoes recebem uma nota e a melhor vira o resultado real:
 *
 *   acertou ................. +1000 (errar ou ser esquivado = 0)
 *   critico ................. +300
 *   cada efeito que pegou ... +100
 *   variacao ................ +0 a +10 (dano/cura maior desempata)
 *
 * O resultado inteiro de uma semente e usado (nao se mistura o acerto de
 * uma com o critico da outra). Golpes repetidos e contra-ataques rolam
 * de novo a cada golpe. Cada alvo de um ataque em area tem as suas duas.
 *
 * ============================================================================
 * Cutin de critico (DT_ActionCutinFix)
 * ============================================================================
 *
 * O cutin sorteia o critico ANTES da acao. Com este plugin esse sorteio
 * ja e o das duas sementes, entao o cutin aparece exatamente quando o
 * resultado escolhido for critico.
 *
 * ============================================================================
 * Nota da habilidade/item
 * ============================================================================
 *
 *   <No Dual Seed>     essa habilidade rola uma vez so, como antes.
 *
 * ============================================================================
 * Observacoes
 * ============================================================================
 *
 * - A chance de estado usada na NOTA e a do RPG Maker (chance do efeito x
 *   taxa do alvo x sorte). Bonus de maestria/vinculo entram no resultado
 *   real, mas nao na nota.
 * - A previsao de combate continua mostrando a chance de uma rolagem so.
 * - Coloque por ultimo na lista de plugins.
 */

(function () {
    'use strict';

    var params = PluginManager.parameters('DT_DualSeed');
    var MODE = String(params['Mode'] || 'all');
    var INCLUDE_ITEMS = String(params['Include Items']) === 'true';
    var SWITCH_ID = Number(params['Switch'] || 0);
    var DEBUG = String(params['Debug Log']) === 'true';

    var DTDS = window.DTDS = window.DTDS || {};
    DTDS.version = 1.0;
    DTDS.lastPick = null;

    //=========================================================================
    // Semente -> sequencia de numeros em [0, 1) (mulberry32)
    //=========================================================================
    function makeRng(seed) {
        var a = seed >>> 0;
        return function () {
            a = (a + 0x6D2B79F5) >>> 0;
            var t = a;
            t = Math.imul(t ^ (t >>> 15), t | 1);
            t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
            return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
    }

    function newSeed() {
        return Math.floor(Math.random() * 4294967296) >>> 0;
    }

    //=========================================================================
    // Quando vale
    //=========================================================================
    function sideOf(battler) {
        return battler && battler.isActor && battler.isActor() ? 'ally' : 'enemy';
    }

    // 1 = fica com a melhor, -1 = fica com a pior, 0 = rola normal.
    function directionFor(action) {
        if (SWITCH_ID > 0 && !$gameSwitches.value(SWITCH_ID)) return 0;
        var item = action.item();
        if (!item) return 0;
        if (DataManager.isSkill(item)) {
            // ok
        } else if (!(INCLUDE_ITEMS && DataManager.isItem(item))) {
            return 0;
        }
        if (item.meta && item.meta['No Dual Seed']) return 0;
        var side = sideOf(action.subject());
        if (MODE === 'allies') return side === 'ally' ? 1 : 0;
        if (MODE === 'player') return side === 'ally' ? 1 : -1;
        return 1;
    }

    //=========================================================================
    // Simulacao de uma semente
    //=========================================================================
    function effectChance(action, target, effect, stateId) {
        var subject = action.subject();
        switch (effect.code) {
        case Game_Action.EFFECT_ADD_STATE:
            if (effect.dataId === 0) {
                return effect.value1 * target.stateRate(stateId) *
                    subject.attackStatesRate(stateId) * action.lukEffectRate(target);
            }
            if (action.isCertainHit()) return effect.value1;
            return effect.value1 * target.stateRate(effect.dataId) * action.lukEffectRate(target);
        case Game_Action.EFFECT_REMOVE_STATE:
            return target.isStateAffected(effect.dataId) ? effect.value1 : 0;
        case Game_Action.EFFECT_ADD_DEBUFF:
            return target.debuffRate(effect.dataId) * action.lukEffectRate(target);
        }
        return 0;
    }

    // Quantos numeros cada efeito usa (0 = efeito sem sorteio).
    function effectStates(action, effect) {
        if (effect.code === Game_Action.EFFECT_ADD_STATE) {
            return effect.dataId === 0 ? action.subject().attackStates() : [effect.dataId];
        }
        if (effect.code === Game_Action.EFFECT_REMOVE_STATE ||
                effect.code === Game_Action.EFFECT_ADD_DEBUFF) {
            return [effect.dataId];
        }
        return [];
    }

    // Taxas calculadas uma vez so (as formulas nao dependem da semente).
    function makeRates(action, target) {
        var item = action.item();
        var hasDamage = !!(item.damage && item.damage.type > 0);
        return {
            hit: action.itemHit(target),
            eva: action.itemEva(target),
            cri: hasDamage ? action.itemCri(target) : 0,
            hasDamage: hasDamage,
            hasVariance: hasDamage && item.damage.variance > 0,
            effects: item.effects.map(function (effect) {
                return effectStates(action, effect).map(function (stateId) {
                    return effectChance(action, target, effect, stateId);
                });
            })
        };
    }

    function simulate(seed, rates) {
        var rng = makeRng(seed);
        var roll = { seed: seed, used: false };
        // Sempre a mesma quantidade de numeros por semente.
        var rHit = rng();
        var rEva = rng();
        var rCri = rng();
        roll.missed = rHit >= rates.hit;
        roll.evaded = !roll.missed && rEva < rates.eva;
        var hit = !roll.missed && !roll.evaded;
        roll.critical = hit && rates.hasDamage && rCri < rates.cri;
        roll.vu = [rng(), rng()];
        roll.fx = rates.effects.map(function (chances) {
            return chances.map(function () { return rng(); });
        });
        var score = 0;
        var landed = 0;
        if (hit) {
            score += 1000;
            if (roll.critical) score += 300;
            rates.effects.forEach(function (chances, i) {
                chances.forEach(function (chance, j) {
                    if (roll.fx[i][j] < chance) landed++;
                });
            });
            score += landed * 100;
            if (rates.hasVariance) score += (roll.vu[0] + roll.vu[1]) * 5;
        }
        roll.landed = landed;
        roll.score = score;
        return roll;
    }

    function dualRoll(action, target, direction) {
        var rates = makeRates(action, target);
        var a = simulate(newSeed(), rates);
        var b = simulate(newSeed(), rates);
        var pick = direction < 0 ? (b.score < a.score ? b : a) : (b.score > a.score ? b : a);
        pick.target = target;
        pick.dual = true;
        DTDS.lastPick = { a: a, b: b, pick: pick };
        if (DEBUG) {
            var item = action.item();
            console.log('[DT_DualSeed] ' + (item ? item.name : '?') + ' -> ' + target.name() +
                ' | A ' + a.seed + ' = ' + Math.round(a.score) +
                ' | B ' + b.seed + ' = ' + Math.round(b.score) +
                ' | fica ' + (pick === a ? 'A' : 'B') +
                (pick.missed ? ' (errou)' : pick.evaded ? ' (esquivou)' :
                    pick.critical ? ' (critico)' : ' (acertou)') +
                (pick.landed ? ' +' + pick.landed + ' efeito(s)' : ''));
        }
        return pick;
    }

    function rollFor(action, target) {
        var direction = directionFor(action);
        if (!direction || !target || !action.testApply(target)) return null;
        return dualRoll(action, target, direction);
    }

    DTDS.rollFor = rollFor;

    //=========================================================================
    // Cutin de critico: o sorteio previo ja e o das duas sementes
    //=========================================================================
    var DTAC = window.DTAC;
    if (DTAC && typeof DTAC.rollAction === 'function') {
        var _DTAC_rollAction = DTAC.rollAction;
        DTAC.rollAction = function (action, targets) {
            if (action._dtCutinRolls) return action._dtCutinRolls;
            if (!directionFor(action)) return _DTAC_rollAction.call(this, action, targets);
            var rolls = [];
            var item = action.item();
            if (item && item.damage && item.damage.type > 0) {
                targets.forEach(function (target) {
                    if (!target || rolls.some(function (r) { return r.target === target; })) return;
                    var roll = rollFor(action, target);
                    if (roll) rolls.push(roll);
                });
            }
            action._dtCutinRolls = rolls;
            DTAC.lastRolls = rolls;
            return rolls;
        };
    }

    // Sorteio do cutin que o DT_ActionCutinFix vai usar neste apply.
    function peekCutinRoll(action, target) {
        var rolls = action._dtCutinRolls;
        if (!rolls) return null;
        for (var i = 0; i < rolls.length; i++) {
            if (rolls[i].target === target && !rolls[i].used) return rolls[i];
        }
        return null;
    }

    //=========================================================================
    // Apply: escolhe as sementes e forca o resultado escolhido
    //=========================================================================
    var _Game_Action_apply = Game_Action.prototype.apply;
    Game_Action.prototype.apply = function (target) {
        var roll = peekCutinRoll(this, target);
        if (roll && !roll.dual) roll = null; // sorteio antigo, sem as sementes
        var current = this._dtDualRoll;
        if (!roll && current && current.target === target) roll = current;
        if (!roll) roll = rollFor(this, target);
        if (!roll) return _Game_Action_apply.call(this, target);
        var previous = this._dtDualRoll;
        this._dtDualRoll = roll;
        try {
            return _Game_Action_apply.call(this, target);
        } finally {
            this._dtDualRoll = previous;
        }
    };

    function forced(action, target) {
        var roll = action._dtDualRoll;
        return roll && roll.target === target ? roll : null;
    }

    // Math.random() fica em [0, 1): taxa 1 sempre passa, 0 nunca.
    var _Game_Action_itemHit = Game_Action.prototype.itemHit;
    Game_Action.prototype.itemHit = function (target) {
        var roll = forced(this, target);
        if (roll) return roll.missed ? 0 : 1;
        return _Game_Action_itemHit.call(this, target);
    };

    var _Game_Action_itemEva = Game_Action.prototype.itemEva;
    Game_Action.prototype.itemEva = function (target) {
        var roll = forced(this, target);
        if (roll) return roll.evaded ? 1 : 0;
        return _Game_Action_itemEva.call(this, target);
    };

    var _Game_Action_itemCri = Game_Action.prototype.itemCri;
    Game_Action.prototype.itemCri = function (target) {
        var roll = forced(this, target);
        if (roll) return roll.critical ? 1 : 0;
        return _Game_Action_itemCri.call(this, target);
    };

    // Variacao: os dois numeros da semente escolhida (mesma conta do MV).
    var _Game_Action_applyVariance = Game_Action.prototype.applyVariance;
    Game_Action.prototype.applyVariance = function (damage, variance) {
        var roll = this._dtDualRoll;
        if (!roll || !roll.vu) return _Game_Action_applyVariance.call(this, damage, variance);
        var amp = Math.floor(Math.max(Math.abs(damage) * variance / 100, 0));
        var v = Math.floor(roll.vu[0] * (amp + 1)) + Math.floor(roll.vu[1] * (amp + 1)) - amp;
        return damage >= 0 ? damage + v : damage - v;
    };

    //=========================================================================
    // Chances dos efeitos: o Math.random() do sorteio devolve o numero da
    // semente. Dentro de addState/removeState/addDebuff volta ao normal
    // (turnos do estado continuam aleatorios).
    //=========================================================================
    var _realRandom = Math.random;
    var _script = null;
    var _suspend = 0;

    function scriptedRandom() {
        if (_script && !_suspend && _script.length) return _script.shift();
        return _realRandom.call(Math);
    }

    function withEffectRolls(action, target, effect, fn) {
        var roll = forced(action, target);
        var index = roll && roll.fx ? action.item().effects.indexOf(effect) : -1;
        if (index < 0 || !roll.fx[index] || !roll.fx[index].length) return fn();
        var prevScript = _script;
        var prevRandom = Math.random;
        var prevSuspend = _suspend;
        _script = roll.fx[index].slice();
        _suspend = 0;
        Math.random = scriptedRandom;
        try {
            return fn();
        } finally {
            Math.random = prevRandom;
            _script = prevScript;
            _suspend = prevSuspend;
        }
    }

    function wrapEffect(name) {
        var original = Game_Action.prototype[name];
        Game_Action.prototype[name] = function (target, effect) {
            var self = this;
            return withEffectRolls(this, target, effect, function () {
                return original.call(self, target, effect);
            });
        };
    }

    ['itemEffectAddAttackState', 'itemEffectAddNormalState',
        'itemEffectRemoveState', 'itemEffectAddDebuff'].forEach(wrapEffect);

    function wrapSuspend(proto, name) {
        var original = proto[name];
        proto[name] = function () {
            _suspend++;
            try {
                return original.apply(this, arguments);
            } finally {
                _suspend--;
            }
        };
    }

    wrapSuspend(Game_Battler.prototype, 'addState');
    wrapSuspend(Game_Battler.prototype, 'removeState');
    wrapSuspend(Game_Battler.prototype, 'addDebuff');
})();
