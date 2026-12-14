//=============================================================================
// DT_BattlePrediction.js
//=============================================================================
/*:
 * @plugindesc v1.2 Previsao de combate no mapa de batalha (SRPG) no Visual
 * DigiTati: alvo, acao e contra-ataque. Requer DT_UnitHud acima.
 * @author Walter
 *
 * @param Hidden HUD Condition
 * @text Elementos do HUDMaker a ocultar
 * @desc Elementos do SRD_HUDMaker cuja condicao contem este trecho (a
 * previsao antiga) ficam ocultos. Vazio = nao oculta nada.
 * @default $gameSwitches.value(3013)
 *
 * @param Replaced Common Events
 * @text Eventos comuns substituidos
 * @desc Eventos comuns paralelos da previsao antiga, que ficam
 * desligados. Separados por virgula.
 * @default 77
 *
 * @param Advantage Text
 * @text Texto de vantagem
 * @desc Escrito em verde, pulsando, acima da habilidade.
 * @default VANTAGEM
 *
 * @param Disadvantage Text
 * @text Texto de desvantagem
 * @desc Escrito em vermelho, pulsando, acima da habilidade.
 * @default DESVANTAGEM
 *
 * @param Agi Attack Text
 * @text Nome do ataque extra
 * @desc Nome da linha do ataque extra por agilidade quando ele nao vem de
 * um estado (de um estado, usa o nome do estado: Lamina do Anjo).
 * @default Ataque extra
 *
 * @param Agi Attack Hidden HUD
 * @text HUD antiga do ataque extra
 * @desc Elementos do SRD_HUDMaker cuja condicao contem um destes trechos
 * (separados por ";") ficam ocultos: a HUD antiga da Lamina do Anjo.
 * @default $gameSwitches.value(2999)
 *
 * @param Agi Attack Common Events
 * @text Eventos comuns do ataque extra
 * @desc Eventos comuns paralelos da HUD antiga da Lamina do Anjo, que
 * ficam desligados. Separados por virgula.
 * @default 40
 *
 * @help
 * ============================================================================
 * Previsao de combate (mapa de batalha)
 * ============================================================================
 *
 * Substitui a previsao antiga (imagens "Oponente", "Aliado" e "comando2" do
 * SRD_HUDMaker com textos por cima), nas mesmas posicoes:
 *
 *   Esquerda  O alvo: rosto, nome, nivel, HP e MP. Contra um oponente,
 *             embaixo vem o contra-ataque: habilidade, chance de
 *             contra-atacar, acerto, critico e dano (ou "Sem
 *             contra-ataque").
 *   Direita   Quem age: rosto, nome, nivel, HP e MP; embaixo a habilidade
 *             (com o custo), acerto, critico e dano / cura.
 *   Centro    Lutar / Cancelar.
 *
 * Diferencas para a previsao antiga:
 *   - Habilidades que aplicam estados mostram a chance de cada estado pegar
 *     no alvo (ja contando a chance de acertar), ou IMUNE.
 *   - Cura de HP e de MP aparecem separadas (antes eram somadas). Dano de
 *     MP aparece como "Dano MP".
 *   - No lugar dos "+" / "-" de vantagem elementar, acima da habilidade fica
 *     escrito VANTAGEM (verde) ou DESVANTAGEM (vermelho), pulsando. Vale a
 *     taxa de elemento que entra no dano (ataque normal usa os elementos de
 *     ataque da unidade). Elemento que nao causa dano: IMUNE; que cura o
 *     alvo: ABSORVE.
 *   - O contra-ataque segue a regra da batalha: sem habilidade de
 *     contra-ataque, a unidade contra-ataca com o ataque normal; unidade
 *     impedida de agir ou habilidade <srpgUncounterable> nao tem
 *     contra-ataque.
 *
 * O dano / cura fica em destaque (numero grande, dourado para dano, verde
 * para cura, roxo para MP), com acerto e critico ao lado.
 *
 * Os numeros de dano partem do calculo do SRPG_core (reaproveitado, sem
 * rodar as formulas de novo) e somam os bonus de vinculo que a batalha
 * aplica depois (SRPG_BondSystem: Senji DPS, Veneno Lento, dano contra
 * Vacina/Data/Virus, Pacto de Sangue, Reserva Interior etc.). Quando o
 * vinculo muda o valor, o destaque mostra "vinculo +X%".
 *
 * Estados que tambem tiram MP numa porcentagem do dano de HP (YEP
 * BuffsStatesCore: <Custom Respond Effect> no alvo ou <Custom Establish
 * Effect> em quem age, com a conta "b.result().hpDamage * 0.25") entram no
 * "Dano MP", com o nome do estado e a porcentagem no destaque. Ex.: estado
 * 234 (Defray888). A previsao le o numero da conta "hpDamage * N".
 *
 * Cura de HP em quem tem um estado sem cura do DT_HealBlock (Only One
 * Thing) aparece como "Cura 0", com o nome do estado no destaque.
 *
 * Ataque extra por agilidade (SRPG_AgiAttackControl, ex.: Lamina do Anjo
 * da Darcmon e evolucoes): quem age e pode ganhar o ataque extra ganha uma
 * linha embaixo da acao, com "+1 ATAQUE" (verde) ou "INATIVA" (vermelho) e
 * as condicoes: AGI de quem age x AGI do alvo e o tipo do alvo (Virus),
 * cada uma em verde (cumprida) ou vermelho. A conta e a mesma da batalha
 * (getAgiAttackTime). Substitui a HUD antiga da Lamina do Anjo (elementos
 * do SRD_HUDMaker com a switch 2999 e o evento comum 40, desligados).
 *
 * O calculo da chance de estado segue o YEP_BattleEngineCore: chance do
 * efeito x taxa de estado do alvo x sorte (habilidades de acerto garantido
 * ignoram a taxa de estado), com o bonus de debuff dos vinculos
 * (bondDebuffChanceRate), vezes a chance de acertar.
 *
 * Os elementos do SRD_HUDMaker da previsao antiga (condicao com o trecho do
 * parametro) ficam ocultos enquanto este plugin estiver ligado, e o evento
 * comum 77 (que ligava a switch 3025 para eles) fica desligado. Desligar o
 * plugin traz a previsao antiga de volta, sem mexer no MapHUD.json.
 *
 * Deve ficar abaixo do SRPG_core, SRPG_UX_Cursor, SRD_HUDMaker, DT_DTerminal,
 * DT_MainMenu, DT_ActorMenus e DT_UnitHud.
 */

(function () {
    'use strict';

    var UI = window.DTUI;
    var BaseHud = window.Window_SrpgActorCommandStatus;
    if (!UI || !UI.drawValueGauge || !UI.drawCorners || !BaseHud || !BaseHud.DT_HUD) {
        console.error('DT_BattlePrediction: DT_DTerminal, DT_MainMenu e DT_UnitHud precisam estar acima deste plugin.');
        return;
    }
    if (typeof Window_SrpgPrediction === 'undefined' || typeof Window_SrpgBattle === 'undefined') {
        console.error('DT_BattlePrediction: SRPG_core precisa estar acima deste plugin.');
        return;
    }

    var HUD = BaseHud.DT_HUD;
    var params = PluginManager.parameters('DT_BattlePrediction');
    var coreParams = PluginManager.parameters('SRPG_core');

    function paramText(name, fallback) {
        var value = params[name];
        return value === undefined ? fallback : String(value);
    }

    function eventList(text) {
        return text.split(/[\s,;]+/).map(Number).filter(function (id) {
            return id > 0;
        });
    }

    // Previsao antiga + HUD antiga da Lamina do Anjo.
    var _hiddenConditions = [paramText('Hidden HUD Condition', '$gameSwitches.value(3013)')]
        .concat(paramText('Agi Attack Hidden HUD', '$gameSwitches.value(2999)').split(';'))
        .map(function (text) { return text.trim(); })
        .filter(function (text) { return text; });
    var _replacedEvents = eventList(paramText('Replaced Common Events', '77'))
        .concat(eventList(paramText('Agi Attack Common Events', '40')));
    var _agiAttackText = paramText('Agi Attack Text', 'Ataque extra') || 'Ataque extra';
    var _advantageText = paramText('Advantage Text', 'VANTAGEM') || 'VANTAGEM';
    var _disadvantageText = paramText('Disadvantage Text', 'DESVANTAGEM') || 'DESVANTAGEM';
    var _damageText = String(coreParams.textSrpgDamage || 'Dano');
    var _healText = String(coreParams.textSrpgHealing || 'Cura');

    var GOOD = '#9dffb0';
    var BAD = '#ff9a9a';
    var MP_TINT = '#c49bff';
    // Sem o fundo escurecido dos menus: painel opaco como a HUD da unidade.
    var PANEL_BG = 'rgba(8, 16, 34, 0.94)';
    var CHIP_FILL = 'rgba(255, 255, 255, 0.05)';
    var CHIP_STROKE = 'rgba(255, 255, 255, 0.10)';
    var HERO_STYLES = {
        damage: { fill: 'rgba(255, 196, 64, 0.13)', stroke: '#ffc440', label: '#ffd77a', value: '#ffffff' },
        heal: { fill: 'rgba(157, 255, 176, 0.13)', stroke: GOOD, label: GOOD, value: '#d9ffe1' },
        mp: { fill: 'rgba(196, 155, 255, 0.15)', stroke: MP_TINT, label: '#d9c2ff', value: '#efe5ff' }
    };

    var PANEL_W = 296;
    var SIDE_MARGIN = 8;
    var BOTTOM_MARGIN = 8;
    var PAD = 12;
    var FACE = 46;
    var GAUGE_Y = 34;
    var GAUGE_H = 16;
    var IDENT_H = 60;       // painel so com rosto, nome e barras
    var DIVIDER_Y = 62;
    var ROW_Y = 70;         // linha da habilidade
    var ROW_H = 26;
    var CHIPS_Y = 102;
    var CHIP_H = 24;
    var CHIP_GAP = 4;
    var BOTTOM = 10;
    var ICON = 22;
    var HERO_H = 44;        // dano / cura em destaque
    var HERO_FONT = 28;
    var SIDE_W = 104;       // acerto / critico ao lado do destaque
    var NARROW_HERO = 120;  // destaque mais estreito que isso: observacao no lugar do rotulo
    var PASSIVE_H = 42;     // linha do ataque extra (nome + condicoes)
    var INTRO_FRAMES = 10;
    var PULSE_FRAMES = 10;
    var SLIDE = 14;
    var TAG_H = 18;
    var TAG_GLOW = 6;
    var TAG_PERIOD = 54;    // frames por pulso

    var CMD_W = 192;
    var CMD_PAD = 8;
    var CMD_ROW = 40;

    var HP_TYPES = [1, 3, 5];
    var MP_TYPES = [2, 4, 6];
    var DAMAGE_TYPES = [1, 2, 5, 6];

    function clamp01(value) {
        return Math.max(0, Math.min(1, Number(value) || 0));
    }

    function percent(rate) {
        return Math.round(rate * 100) + '%';
    }

    function stripCodes(text) {
        return String(text || '').replace(/\\[A-Za-z]+\[[^\]]*\]/g, '').trim();
    }

    // Reduz a fonte ate o texto caber (sem passar de min).
    function fitFont(bitmap, text, maxWidth, size, min) {
        bitmap.fontSize = size;
        while (size > min && bitmap.measureTextWidth(text) > maxWidth) {
            size--;
            bitmap.fontSize = size;
        }
    }

    function ease(t) {
        t = Math.max(0, Math.min(1, t));
        return 1 - Math.pow(1 - t, 3);
    }

    // Mesma regra da HUD da unidade (DT_UnitHud).
    function unitLevel(battler) {
        if (battler.isActor()) return battler.level;
        if (battler._level) return battler._level; // SRPG_UnitCore
        return Number(battler.enemy().meta.srpgLevel || 0);
    }

    //=========================================================================
    // Previsao — numeros
    //=========================================================================

    // Resultados do srpgPredictionDamage calculados pelo SRPG_core no refresh
    // da janela de previsao. Algumas formulas tem efeito colateral (ex.:
    // habilidade 33 aplica estado no usuario), entao nao sao rodadas de novo.
    var _recorded = null;
    var _Game_Action_srpgPredictionDamage = Game_Action.prototype.srpgPredictionDamage;
    Game_Action.prototype.srpgPredictionDamage = function (target) {
        var value = _Game_Action_srpgPredictionDamage.call(this, target);
        if (_recorded) _recorded.push({ subject: this.subject(), item: this.item(), target: target, value: value });
        return value;
    };

    function predictedTotal(action, target) {
        var subject = action.subject();
        var item = action.item();
        var list = _recorded || [];
        for (var i = list.length - 1; i >= 0; i--) {
            var entry = list[i];
            if (entry.subject === subject && entry.item === item && entry.target === target) return entry.value;
        }
        return action.srpgPredictionDamage(target);
    }

    // Bonus dos vinculos que a batalha aplica no executeHpDamage (Senji DPS,
    // Veneno Lento, Pacto de Sangue, Reserva Interior...): mesma conta do
    // SRPG_BondSystem, sem efeito colateral.
    function bondHpValue(action, target, value) {
        if (!value || typeof action.bondHpDamageValue !== 'function') return value;
        return action.bondHpDamageValue(target, value, false);
    }

    // O SRPG_core soma tudo num numero so: formula - cura de HP - cura de MP.
    // Aqui HP e MP ficam separados (positivo = dano, negativo = cura).
    // Estado do alvo que impede a cura de HP (DT_HealBlock: Only One Thing).
    function healBlockState(action, target) {
        return typeof action.healBlockState === 'function' ? action.healBlockState(target) : null;
    }

    function splitAmounts(action, target, total) {
        var item = action.item();
        var type = item.damage.type;
        var blockState = healBlockState(action, target);
        var recoverHp = 0;      // o que o SRPG_core descontou
        var appliedHp = 0;      // o que de fato cura
        var recoverMp = 0;
        var others = 0;
        var hasHp = HP_TYPES.indexOf(type) >= 0;
        var hasMp = MP_TYPES.indexOf(type) >= 0;
        var hpIsHeal = type === 3;
        var mpIsHeal = type === 4;
        item.effects.forEach(function (effect) {
            var value = action.srpgPredictionItemEffect(target, effect);
            if (effect.code === Game_Action.EFFECT_RECOVER_HP) {
                recoverHp += value;
                if (!(value > 0 && blockState)) appliedHp += value;
                if (value > 0) hpIsHeal = true;
                hasHp = true;
            } else if (effect.code === Game_Action.EFFECT_RECOVER_MP) {
                recoverMp += value;
                if (value > 0) mpIsHeal = true;
                hasMp = true;
            } else {
                others += value;
            }
        });
        var blocked = !!blockState && hpIsHeal;
        // Os efeitos sao inteiros: somar de volta da a formula arredondada.
        var formula = total + recoverHp + recoverMp + others;
        // So a parte da formula passa pelo executeHpDamage (os efeitos de
        // recuperar HP vao direto no gainHp).
        var formulaHp = HP_TYPES.indexOf(type) >= 0 ? formula : 0;
        var bondHp = bondHpValue(action, target, formulaHp);
        if (bondHp < 0 && blockState) bondHp = 0;
        var bonus = formulaHp && bondHp ? bondHp / formulaHp - 1 : 0;
        // Corte de dano do alvo (DT_DamageCut): ultima conta, depois do vinculo.
        var finalHp = damageCutValue(action, target, bondHp);
        var formulaMp = MP_TYPES.indexOf(type) >= 0 ? formula : 0;
        var finalMp = damageCutValue(action, target, formulaMp);
        var cut = damageCutRate(target);
        // Estados que tambem tiram MP (% do dano de HP): rodam logo depois do
        // dano da formula, antes dos efeitos de recuperar HP/MP.
        var burnHp = HP_TYPES.indexOf(type) >= 0 ? finalHp : 0;
        if (burnHp > 0 && action.isDrain()) burnHp = Math.min(target.hp, burnHp);
        var burnSources = burnHp > 0 ? hpToMpSources(action, target) : [];
        var burn = hpToMpLoss(burnSources, target, burnHp);
        if (burn > 0) hasMp = true;
        return {
            hp: finalHp - appliedHp,
            mp: finalMp - recoverMp + burn,
            hpIsHeal: hpIsHeal,
            mpIsHeal: mpIsHeal,
            hpNote: hpNote(blocked ? blockState : null, bonus, finalHp !== bondHp ? cut : 0),
            mpNote: mpNote(finalMp !== formulaMp ? cut : 0, burn > 0 ? burnSources : null),
            hasHp: hasHp,
            hasMp: hasMp
        };
    }

    // Estados do YEP_BuffsStatesCore que tambem tiram MP numa porcentagem do
    // dano de HP: <Custom Respond Effect> no alvo e <Custom Establish Effect>
    // em quem age. A previsao le a conta "hpDamage * N" do codigo da nota.
    var HP_TO_MP_RE = /hpDamage\s*\*\s*(\d*\.?\d+)/;

    function hpToMpSources(action, target) {
        var list = [];
        function scan(battler, key) {
            if (!battler || typeof battler.states !== 'function') return;
            battler.states().forEach(function (state) {
                var code = state && state.customEffectEval && state.customEffectEval[key];
                var match = code ? HP_TO_MP_RE.exec(code) : null;
                var rate = match ? Number(match[1]) : 0;
                if (rate > 0) list.push({ state: state, rate: rate });
            });
        }
        scan(target, 'respondState');
        scan(action.subject(), 'establishState');
        return list;
    }

    // Cada estado arredonda para baixo sozinho; o total nao passa do MP atual.
    function hpToMpLoss(sources, target, hpDamage) {
        if (!(hpDamage > 0)) return 0;
        var total = 0;
        sources.forEach(function (source) { total += Math.floor(hpDamage * source.rate); });
        return Math.min(target.mp, total);
    }

    // Observacao do destaque de MP: corte de dano e/ou os estados que tiram MP.
    function mpNote(cut, sources) {
        var note = hpNote(null, 0, cut);
        if (!sources || !sources.length) return note;
        var parts = note ? [note.text] : [];
        sources.forEach(function (source) {
            parts.push(stripCodes(source.state.name) + ' ' + Math.round(source.rate * 100) + '% do HP');
        });
        return { text: parts.join(' · '), color: note ? note.color : UI.ACCENT };
    }

    function damageCutValue(action, target, value) {
        if (!value || typeof action.dtDamageCutValue !== 'function') return value;
        return action.dtDamageCutValue(target, value);
    }

    function damageCutRate(target) {
        return typeof target.dtDamageCutRate === 'function' ? target.dtDamageCutRate() : 0;
    }

    // Observacao no canto do destaque: cura bloqueada, bonus de vinculo e/ou
    // corte de dano do alvo.
    function hpNote(blockState, bonus, cut) {
        if (blockState) return { text: stripCodes(blockState.name), color: BAD };
        var parts = [];
        var color = null;
        if (bonus) {
            var sign = bonus > 0 ? '+' : '−';
            parts.push('vínculo ' + sign + Math.round(Math.abs(bonus) * 100) + '%');
            color = bonus > 0 ? UI.GOLD : BAD;
        }
        if (cut) {
            parts.push('corte −' + Math.round(cut * 100) + '%');
            color = color || UI.ACCENT;
        }
        if (!parts.length) return null;
        return { text: parts.join(' · '), color: color };
    }

    // Valor em destaque: dano / cura de HP e de MP. Cura zerada (ex.: Only
    // One Thing) continua "Cura 0".
    function amountEntry(value, mp, note, isHeal) {
        var heal = value < 0 || (value === 0 && isHeal);
        var label = heal ? _healText : _damageText;
        var kind = heal ? 'heal' : 'damage';
        if (mp) {
            label += ' MP';
            kind = 'mp';
        }
        return { kind: kind, label: label, value: String(Math.abs(value)), note: note || null };
    }

    // Bonus de debuff dos vinculos (SRPG_BondSystem, bondDebuffChanceMult).
    function debuffMultiplier(action) {
        var subject = action.subject();
        if (!subject || typeof subject.tagValue !== 'function' || !action.isForOpponent()) return 1;
        var rate = subject.tagValue('bondDebuffChanceRate');
        return rate ? 1 + rate / 100 : 1;
    }

    // Chance de cada estado pegar: conta do YEP_BattleEngineCore
    // (itemEffectAddNormalState / AddAttackState) vezes a chance de acertar.
    function stateEntries(action, target, hitRate) {
        var item = action.item();
        var subject = action.subject();
        var entries = [];
        var byId = {};
        function add(stateId, chance) {
            var state = $dataStates[stateId];
            if (!state) return;
            var immune = target.isStateResist(stateId) || chance <= 0;
            var rate = immune ? 0 : clamp01(chance) * hitRate;
            var entry = byId[stateId];
            if (entry) {
                // O mesmo estado em dois efeitos: basta um pegar.
                entry.rate = 1 - (1 - entry.rate) * (1 - rate);
                entry.immune = entry.immune && immune;
                return;
            }
            entry = { icon: state.iconIndex, label: stripCodes(state.name), rate: rate, immune: immune };
            byId[stateId] = entry;
            entries.push(entry);
        }
        item.effects.forEach(function (effect) {
            if (effect.code !== Game_Action.EFFECT_ADD_STATE) return;
            if (effect.dataId === 0) {
                subject.attackStates().forEach(function (stateId) {
                    add(stateId, effect.value1 * target.stateRate(stateId) *
                        subject.attackStatesRate(stateId) * action.lukEffectRate(target));
                });
                return;
            }
            var chance = effect.value1 * debuffMultiplier(action);
            if (!action.isCertainHit()) chance *= target.stateRate(effect.dataId) * action.lukEffectRate(target);
            add(effect.dataId, chance);
        });
        return entries;
    }

    // Mesma taxa de elemento que entra no dano previsto.
    function advantageOf(action, target) {
        if (DAMAGE_TYPES.indexOf(action.item().damage.type) < 0) return null;
        var rate = action.calcElementRate(target);
        if (rate < 0) return { text: 'ABSORVE', color: BAD };
        if (rate === 0) return { text: 'IMUNE', color: BAD };
        if (rate > 1.0001) return { text: _advantageText, color: GOOD };
        if (rate < 0.9999) return { text: _disadvantageText, color: BAD };
        return null;
    }

    function describeAction(action, target) {
        var item = action.item();
        var hit = clamp01(action.itemHit(target) * (1 - action.itemEva(target)));
        var split = splitAmounts(action, target, predictedTotal(action, target));
        var stats = [{ label: 'Acerto', value: percent(hit) }];
        if (item.damage.critical && DAMAGE_TYPES.indexOf(item.damage.type) >= 0) {
            stats.push({ label: 'Crítico', value: percent(clamp01(action.itemCri(target))) });
        }
        var amounts = [];
        if (split.hasHp) amounts.push(amountEntry(split.hp, false, split.hpNote, split.hpIsHeal));
        if (split.hasMp) amounts.push(amountEntry(split.mp, true, split.mpNote, split.mpIsHeal));
        return {
            name: stripCodes(item.name),
            icon: item.iconIndex,
            stats: stats,
            amounts: amounts,
            states: stateEntries(action, target, hit),
            advantage: advantageOf(action, target)
        };
    }

    function costPill(user, item) {
        if (!DataManager.isSkill(item)) return null;
        var mp = user.skillMpCost(item);
        var tp = user.skillTpCost(item);
        var text = '';
        if (mp > 0) {
            text = TextManager.mpA + ' ' + mp;
        } else if (tp > 0) {
            text = TextManager.tpA + ' ' + tp;
        }
        if (!text) return null;
        var ok = user.canPaySkillCost(item);
        return {
            text: text,
            fill: ok ? 'rgba(122, 77, 255, 0.22)' : 'rgba(255, 122, 122, 0.18)',
            stroke: ok ? MP_TINT : BAD,
            color: ok ? '#ebe0ff' : BAD
        };
    }

    // Mesma regra da batalha (srpgMapCounter do SRPG_core): o alvo precisa
    // poder agir, a habilidade nao pode ser <srpgUncounterable>, o atacante
    // precisa estar no alcance do contra-ataque (srpgCntInRange) e a chance
    // vem do cnt (SRPG_StatBasedCounter). Sem <srpgCounterSkill>, o
    // contra-ataque e o ataque normal.
    function counterOf(user, target, item) {
        var userEvent = $gameTemp.activeEvent();
        var targetEvent = $gameTemp.targetEvent();
        if (!userEvent || !targetEvent) return null;
        if (!target.canMove() || item.meta.srpgUncounterable) return null;
        var rate = clamp01(target.dirCnt ? target.dirCnt() : target.cnt);
        if (rate <= 0) return null;
        if (!$gameSystem.srpgCntInRange(userEvent.eventId(), targetEvent.eventId())) return null;
        var skillId = target.counterSkillId ? target.counterSkillId() : 0;
        if (!(skillId > 0)) skillId = target.attackSkillId();
        var skill = $dataSkills[skillId];
        if (!skill || !target.canPaySkillCost(skill) || target.isSkillSealed(skillId)) return null;
        var action = new Game_Action(target);
        action.setSkill(skillId);
        action.setSubject(target);
        var info = describeAction(action, user);
        info.rate = rate;
        return info;
    }

    // De onde vem o <agiAttack> (mesma ordem do checkAgi do
    // SRPG_AgiAttackControl: estados > equipamentos > ator/inimigo > classe).
    function agiAttackSource(battler) {
        var items = battler.states();
        items = battler.isActor()
            ? items.concat(battler.equips(), [battler.actor(), battler.currentClass()])
            : items.concat([battler.enemy()]);
        for (var i = 0; i < items.length; i++) {
            if (items[i] && items[i].meta.agiAttack !== undefined) return items[i];
        }
        return null;
    }

    // Condicao do alvo (<agiAttackTargetCondition>) escrita pelo estado de
    // tipo que ela pede (Lamina do Anjo: b.isStateAffected(85) = Virus).
    function agiTargetCheck(battler, ok) {
        var states = battler.states();
        for (var i = 0; i < states.length; i++) {
            var condition = states[i].meta.agiAttackTargetCondition;
            if (condition === undefined) continue;
            var match = /isStateAffected\((\d+)\)/.exec(String(condition));
            var state = match ? $dataStates[Number(match[1])] : null;
            if (!state) return { text: ok ? 'condição do alvo' : 'alvo fora da condição', ok: ok };
            var name = stripCodes(state.name);
            return { text: ok ? 'alvo ' + name : 'alvo não é ' + name, ok: ok };
        }
        return null;
    }

    function agiText(user, target) {
        var sign = '=';
        if (user.agi > target.agi) {
            sign = '>';
        } else if (user.agi < target.agi) {
            sign = '<';
        }
        return 'AGI ' + user.agi + ' ' + sign + ' ' + target.agi;
    }

    // Ataque extra por agilidade (SRPG_AgiAttackControl): a mesma conta da
    // batalha (getAgiAttackTime, com a acao atual de quem age) e as
    // condicoes que faltam. Sem <agiAttack> ou acao que nao e contra
    // oponente: sem linha.
    function agiAttackInfo(user, action, target) {
        if (typeof user.getAgiAttackTime !== 'function' || !user.canAgiAttack()) return null;
        if (!action.canAgiAttack()) return null;
        var times = user.getAgiAttackTime(target);
        var agiOk = user.agi > target.agi;
        var targetOk = user.checkAgiAttackTargetCondition(target);
        var receives = target.canAgiReception();
        var checks = [{ text: agiText(user, target), ok: agiOk }];
        var targetCheck = agiTargetCheck(user, targetOk);
        if (targetCheck) checks.push(targetCheck);
        if (!receives) checks.push({ text: 'alvo imune', ok: false });
        if (times <= 0 && agiOk && targetOk && receives) checks.push({ text: 'AGI insuficiente', ok: false });
        var source = agiAttackSource(user);
        var fromState = !!source && user.states().indexOf(source) >= 0;
        return {
            icon: fromState ? source.iconIndex : 0,
            name: fromState ? stripCodes(source.name) : _agiAttackText,
            times: Math.max(0, times),
            checks: checks
        };
    }

    function buildModel(actionArray, targetArray) {
        var user = actionArray[1];
        var target = targetArray[1];
        var action = user.currentAction();
        if (!action || !action.item()) return null;
        var item = action.item();
        var model = {
            user: user,
            target: target,
            self: user === target,
            opponents: actionArray[0] !== targetArray[0],
            action: describeAction(action, target),
            cost: costPill(user, item),
            counter: null
        };
        if (model.opponents && !model.self) {
            model.counter = counterOf(user, target, item);
            var agi = agiAttackInfo(user, action, target);
            if (agi) model.action.passives = [agi];
        }
        return model;
    }

    // A janela de previsao do SRPG_core continua existindo (invisivel): ela
    // monta o grupo da batalha, calcula o dano e guarda as variaveis 141-154.
    // Depois do refresh dela sai o modelo dos paineis.
    var _Window_SrpgPrediction_refresh = Window_SrpgPrediction.prototype.refresh;
    Window_SrpgPrediction.prototype.refresh = function () {
        _recorded = [];
        var model = null;
        try {
            _Window_SrpgPrediction_refresh.call(this);
            if (this._actionArray[1] && this._targetArray[1]) {
                try {
                    model = buildModel(this._actionArray, this._targetArray);
                } catch (e) {
                    console.error('DT_BattlePrediction: erro ao montar a previsao.', e);
                    model = null;
                }
            }
        } finally {
            _recorded = null;
        }
        this._dtModel = model;
    };

    //=========================================================================
    // Window_DTPredictionPanel — painel do alvo (esquerda) ou de quem age
    // (direita)
    //=========================================================================

    function drawChip(bitmap, chip, x, y, w, h) {
        UI.fillRoundRect(bitmap, x, y, w, h, 7, CHIP_FILL, CHIP_STROKE, 1);
        var lx = x + 7;
        if (chip.icon) {
            UI.drawIconScaled(bitmap, chip.icon, x + 4, y + 2, h - 4);
            lx = x + h + 3;
        }
        bitmap.fontSize = 15;
        var valueW = bitmap.measureTextWidth(chip.value);
        bitmap.textColor = chip.color || '#ffffff';
        bitmap.drawText(chip.value, x + w - 7 - valueW, y, valueW, h, 'right');
        var labelW = x + w - 7 - valueW - 5 - lx;
        fitFont(bitmap, chip.label, labelW, 12, 9);
        bitmap.textColor = UI.MUTED;
        bitmap.drawText(chip.label, lx, y, labelW, h);
    }

    // Dano / cura em destaque: rotulo pequeno em cima, numero grande embaixo
    // (e o bonus de vinculo no canto, quando houver).
    function drawHero(bitmap, amount, x, y, w, h) {
        var style = HERO_STYLES[amount.kind];
        UI.fillRoundRect(bitmap, x, y, w, h, 9, style.fill, style.stroke, 1.5);
        var labelW = w - 16;
        if (amount.note && w < NARROW_HERO) {
            // Destaque estreito (ex.: cura de HP e de MP lado a lado): a
            // observacao ocupa a linha do rotulo; a cor da borda ja diz o tipo.
            fitFont(bitmap, amount.note.text, labelW, 11, 8);
            bitmap.textColor = amount.note.color;
            bitmap.drawText(amount.note.text, x + 8, y + 2, labelW, 16);
        } else {
            if (amount.note) {
                fitFont(bitmap, amount.note.text, Math.floor(labelW * 0.62), 11, 8);
                var noteW = Math.min(bitmap.measureTextWidth(amount.note.text), Math.floor(labelW * 0.62));
                bitmap.textColor = amount.note.color;
                bitmap.drawText(amount.note.text, x + w - 8 - noteW, y + 2, noteW, 16, 'right');
                labelW -= noteW + 4;
            }
            fitFont(bitmap, amount.label.toUpperCase(), labelW, 11, 8);
            bitmap.textColor = style.label;
            bitmap.drawText(amount.label.toUpperCase(), x + 8, y + 2, labelW, 16);
        }
        var outlineColor = bitmap.outlineColor;
        var outlineWidth = bitmap.outlineWidth;
        bitmap.outlineColor = 'rgba(0, 0, 0, 0.85)';
        bitmap.outlineWidth = 4;
        fitFont(bitmap, amount.value, w - 16, HERO_FONT, 16);
        bitmap.textColor = style.value;
        bitmap.drawText(amount.value, x + 8, y + h - HERO_FONT - 4, w - 16, HERO_FONT + 2, 'right');
        bitmap.outlineColor = outlineColor;
        bitmap.outlineWidth = outlineWidth;
    }

    // Ataque extra: nome + "+1 ATAQUE" / "INATIVA" em cima; embaixo as
    // condicoes, cada uma em verde (cumprida) ou vermelho.
    function drawPassive(bitmap, passive, x, y, w, h) {
        var active = passive.times > 0;
        var color = active ? GOOD : BAD;
        UI.fillRoundRect(bitmap, x, y, w, h, 9,
            active ? 'rgba(157, 255, 176, 0.10)' : CHIP_FILL,
            active ? GOOD : CHIP_STROKE, active ? 1.5 : 1);
        var lx = x + 8;
        if (passive.icon) {
            UI.drawIconScaled(bitmap, passive.icon, x + 6, y + 4, ICON - 2);
            lx = x + 6 + ICON + 4;
        }
        var status = 'INATIVA';
        if (active) status = '+' + passive.times + (passive.times > 1 ? ' ATAQUES' : ' ATAQUE');
        var pillW = UI.drawPill(bitmap, status, x + w - 6, y + 4, 18,
            active ? 'rgba(157, 255, 176, 0.16)' : 'rgba(255, 122, 122, 0.14)', color, color, 11, true);
        var nameW = x + w - 6 - pillW - 6 - lx;
        fitFont(bitmap, passive.name, nameW, 15, 10);
        bitmap.textColor = '#ffffff';
        bitmap.drawText(passive.name, lx, y + 2, nameW, 22);

        var separator = ' · ';
        var lineW = x + w - 8 - lx;
        fitFont(bitmap, passive.checks.map(function (check) { return check.text; }).join(separator), lineW, 12, 9);
        var cx = lx;
        passive.checks.forEach(function (check, i) {
            if (i > 0) {
                bitmap.textColor = UI.MUTED;
                bitmap.drawText(separator, cx, y + 22, lineW, 16);
                cx += bitmap.measureTextWidth(separator);
            }
            bitmap.textColor = check.ok ? GOOD : BAD;
            bitmap.drawText(check.text, cx, y + 22, Math.max(0, x + w - 8 - cx), 16);
            cx += bitmap.measureTextWidth(check.text);
        });
    }

    function stateChip(entry) {
        return {
            icon: entry.icon,
            label: entry.label,
            value: entry.immune ? 'IMUNE' : percent(entry.rate),
            color: entry.immune ? BAD : '#ffffff'
        };
    }

    // Linhas de chips com a mesma largura (no maximo perRow por linha).
    function gridRows(chips, perRow, width) {
        var rows = [];
        if (chips.length === 0) return rows;
        var each = Math.ceil(chips.length / Math.ceil(chips.length / perRow));
        for (var i = 0; i < chips.length; i += each) {
            var slice = chips.slice(i, i + each);
            var cw = Math.floor((width - CHIP_GAP * (slice.length - 1)) / slice.length);
            rows.push(slice.map(function (chip, k) {
                return { chip: chip, x: k * (cw + CHIP_GAP), w: cw };
            }));
        }
        return rows;
    }

    // Posicoes (relativas ao inicio da area de chips) de tudo abaixo da
    // habilidade. Com dano / cura: o valor em destaque a esquerda e acerto /
    // critico empilhados a direita; estados (nome maior) em ate 2 por linha.
    // Sem dano / cura (so estados): acerto e estados em linhas de chips.
    function layoutSection(section, width) {
        var cells = [];
        if (section.muted) return { cells: cells, height: 0 };
        var stats = section.stats || [];
        var amounts = section.amounts || [];
        var states = (section.states || []).map(stateChip);
        var rows;
        var y = 0;
        if (amounts.length > 0) {
            var sideW = stats.length > 0 ? SIDE_W : 0;
            var heroArea = width - (sideW ? sideW + CHIP_GAP : 0);
            var heroW = Math.floor((heroArea - CHIP_GAP * (amounts.length - 1)) / amounts.length);
            amounts.forEach(function (amount, i) {
                cells.push({ hero: amount, x: i * (heroW + CHIP_GAP), y: 0, w: heroW, h: HERO_H });
            });
            var sideH = stats.length > 0 ? Math.floor((HERO_H - CHIP_GAP * (stats.length - 1)) / stats.length) : 0;
            stats.forEach(function (chip, i) {
                cells.push({ chip: chip, x: width - sideW, y: i * (sideH + CHIP_GAP), w: sideW, h: sideH });
            });
            y = HERO_H + CHIP_GAP;
            rows = gridRows(states, 2, width);
        } else if (stats.length + states.length <= 2) {
            rows = gridRows(stats.concat(states), 2, width);
        } else {
            rows = gridRows(stats, 3, width).concat(gridRows(states, 2, width));
        }
        rows.forEach(function (row) {
            row.forEach(function (cell) {
                cells.push({ chip: cell.chip, x: cell.x, y: y, w: cell.w, h: CHIP_H });
            });
            y += CHIP_H + CHIP_GAP;
        });
        (section.passives || []).forEach(function (passive) {
            cells.push({ passive: passive, x: 0, y: y, w: width, h: PASSIVE_H });
            y += PASSIVE_H + CHIP_GAP;
        });
        return { cells: cells, height: Math.max(0, y - CHIP_GAP) };
    }

    function Window_DTPredictionPanel() {
        this.initialize.apply(this, arguments);
    }

    Window_DTPredictionPanel.prototype = Object.create(Window_Base.prototype);
    Window_DTPredictionPanel.prototype.constructor = Window_DTPredictionPanel;

    // Rosto (e espera da imagem carregar) igual ao da HUD da unidade.
    Window_DTPredictionPanel.prototype.dtDrawPortrait = BaseHud.prototype.dtDrawPortrait;
    Window_DTPredictionPanel.prototype.dtWatchImage = BaseHud.prototype.dtWatchImage;

    Window_DTPredictionPanel.prototype.initialize = function (side) {
        this._side = side;
        this._model = null;
        this._battler = null;
        this._section = null;
        this._layout = null;
        this._dtIntro = 0;
        this._dtPulse = 0;
        this._dtWasOpen = false;
        this._dtWaitingImage = null;
        this._dtTagBase = null;
        this._dtTagKey = '';
        Window_Base.prototype.initialize.call(this, 0, 0, PANEL_W, IDENT_H);
        this.opacity = 0;
        this.openness = 0;
        this._dtTag = new Sprite();
        this._dtTag.anchor.x = 0.5;
        this._dtTag.anchor.y = 0.5;
        this._dtTag.visible = false;
        this.addChild(this._dtTag);
    };

    Window_DTPredictionPanel.prototype.standardPadding = function () {
        return 0;
    };

    // Abre na hora: a entrada fica por conta do fade + deslize do conteudo.
    Window_DTPredictionPanel.prototype.updateOpen = function () {
        if (this._opening) {
            this.openness = 255;
            if (this.isOpen()) this._opening = false;
        }
    };

    Window_DTPredictionPanel.prototype.update = function () {
        Window_Base.prototype.update.call(this);
        this.updateDTIntro();
        this.updateDTTag();
    };

    Window_DTPredictionPanel.prototype.updateDTIntro = function () {
        var open = this.isOpen();
        if (open && !this._dtWasOpen) this._dtIntro = INTRO_FRAMES;
        this._dtWasOpen = open;
        var rate = 1;
        if (this._dtIntro > 0) {
            this._dtIntro--;
            rate = ease(1 - this._dtIntro / INTRO_FRAMES);
        }
        var opacity = 255 * rate;
        if (this._dtPulse > 0) {
            this._dtPulse--;
            opacity = Math.min(opacity, 255 - this._dtPulse * 8);
        }
        this.contentsOpacity = opacity;
        if (this._windowContentsSprite) {
            this._windowContentsSprite.y = this.padding + Math.round(SLIDE * (1 - rate));
        }
    };

    // Selo de vantagem pulsando (brilho e tamanho), sem redesenhar o painel.
    Window_DTPredictionPanel.prototype.updateDTTag = function () {
        var tag = this._dtTag;
        var base = this._dtTagBase;
        tag.visible = !!(base && tag.bitmap && this.isOpen());
        if (!tag.visible) return;
        var wave = 0.5 + 0.5 * Math.sin(Graphics.frameCount * Math.PI * 2 / TAG_PERIOD);
        var scale = 1 + 0.07 * wave;
        tag.scale.x = scale;
        tag.scale.y = scale;
        tag.opacity = Math.round((130 + 125 * wave) * this.contentsOpacity / 255);
        tag.x = base.x;
        tag.y = base.y + (this._windowContentsSprite ? this._windowContentsSprite.y - this.padding : 0);
    };

    // Chamado todo frame pela cena: modelo novo redesenha; null fecha.
    Window_DTPredictionPanel.prototype.dtSync = function (model) {
        if (model !== this._model) {
            var swapped = !!(model && this._model && this.isOpen());
            this._model = model;
            if (model) {
                this.dtLayout();
                if (swapped) this._dtPulse = PULSE_FRAMES;
            }
        }
        if (model) {
            if (!this.isOpen() && !this._opening) this.open();
        } else if (this.openness > 0 && !this._closing) {
            this.close();
        }
    };

    // Esquerda: alvo + contra-ataque (so contra oponente). Direita: quem age
    // + a acao.
    Window_DTPredictionPanel.prototype.dtSection = function (model) {
        if (this._side === 'action') {
            var action = Object.create(model.action);
            action.pill = model.cost;
            return action;
        }
        if (!model.opponents) return null;
        if (!model.counter) return { muted: true, name: 'Sem contra-ataque' };
        var counter = Object.create(model.counter);
        counter.pill = {
            text: 'Contra ' + percent(model.counter.rate),
            fill: this.dtTheme().pill,
            stroke: this.dtTheme().accent,
            color: '#ffffff'
        };
        return counter;
    };

    Window_DTPredictionPanel.prototype.dtLayout = function () {
        var model = this._model;
        this._battler = this._side === 'target' ? model.target : model.user;
        this._section = this.dtSection(model);
        this._layout = this._section ? layoutSection(this._section, PANEL_W - PAD * 2) : null;
        var h = this.dtHeight();
        var x = this._side === 'target' ? SIDE_MARGIN : Graphics.boxWidth - SIDE_MARGIN - PANEL_W;
        this.move(x, Graphics.boxHeight - BOTTOM_MARGIN - h, PANEL_W, h);
        this.createContents();
        this.refresh();
    };

    Window_DTPredictionPanel.prototype.dtHeight = function () {
        if (!this._section) return IDENT_H;
        if (this._layout.height === 0) return ROW_Y + ROW_H + BOTTOM;
        return CHIPS_Y + this._layout.height + BOTTOM;
    };

    // Aliado na cor do personagem, inimigo em vermelho (como a HUD da
    // unidade).
    Window_DTPredictionPanel.prototype.dtTheme = function () {
        var battler = this._battler || (this._model && this._model.user);
        if (HUD.themeFor) return HUD.themeFor(battler);
        return battler && battler.isEnemy() ? HUD.THEMES.enemy : HUD.THEMES.actor;
    };

    Window_DTPredictionPanel.prototype.dtColorSubject = function () {
        var battler = this._battler || (this._model && this._model.user);
        return battler && battler.isActor() ? battler : null;
    };

    Window_DTPredictionPanel.prototype.refresh = function () {
        UI.withTheme(UI.windowTheme(this), this.dtRefreshPanel, this);
    };

    Window_DTPredictionPanel.prototype.dtRefreshPanel = function () {
        var c = this.contents;
        c.clear();
        this._dtTagBase = null;
        if (!this._model || !this._battler) return;
        var theme = this.dtTheme();
        UI.fillRoundRect(c, 1, 1, c.width - 2, c.height - 2, 14, PANEL_BG, theme.soft, 2);
        UI.drawCorners(c, 5, 5, c.width - 10, c.height - 10, 12, theme.accent);
        this.dtDrawIdentity(theme);
        if (this._section) {
            this.dtDrawSection(theme, this._section);
            this.dtRefreshTag(this._section.advantage);
        }
        this.resetFontSettings();
    };

    // Rosto | nome + nivel / HP e MP lado a lado.
    Window_DTPredictionPanel.prototype.dtDrawIdentity = function (theme) {
        var b = this._battler;
        var c = this.contents;
        var fx = PAD;
        var fy = 7;
        UI.fillRoundRect(c, fx - 2, fy - 2, FACE + 4, FACE + 4, 10, theme.tint, theme.soft, 2);
        this.dtDrawPortrait(b, fx, fy, FACE);

        var x = fx + FACE + 12;
        var right = c.width - PAD;
        var pillW = 0;
        var level = unitLevel(b);
        if (level) {
            pillW = UI.drawPill(c, 'Nv. ' + level, right, 9, 20, theme.pill, theme.accent, '#ffffff', 12, true);
        }
        var nameW = right - x - (pillW ? pillW + 6 : 0);
        fitFont(c, b.name(), nameW, 18, 12);
        c.textColor = '#ffffff';
        c.drawText(b.name(), x, 4, nameW, 26);

        var gaugeW = Math.floor((right - x - 6) / 2);
        UI.drawValueGauge(c, x, GAUGE_Y, gaugeW, GAUGE_H, UI.hpGauge(b));
        UI.drawValueGauge(c, x + gaugeW + 6, GAUGE_Y, right - x - gaugeW - 6, GAUGE_H, UI.mpGauge(b));
    };

    // Divisoria, habilidade (+ custo ou chance de contra-ataque) e chips.
    Window_DTPredictionPanel.prototype.dtDrawSection = function (theme, section) {
        var c = this.contents;
        c.fillRect(PAD, DIVIDER_Y, c.width - PAD * 2, 1, theme.soft);
        var x = PAD;
        var right = c.width - PAD;
        if (section.pill) {
            var pill = section.pill;
            right -= UI.drawPill(c, pill.text, right, ROW_Y + 3, 20, pill.fill, pill.stroke, pill.color, 12, true) + 8;
        }
        if (section.muted) {
            c.fontSize = 15;
            c.textColor = UI.MUTED;
            c.drawText(section.name, x, ROW_Y, right - x, ROW_H);
        } else {
            if (section.icon) {
                UI.drawIconScaled(c, section.icon, x, ROW_Y + 2, ICON);
                x += ICON + 8;
            }
            fitFont(c, section.name, right - x, 18, 12);
            c.textColor = '#ffffff';
            c.drawText(section.name, x, ROW_Y, right - x, ROW_H);
        }
        this._layout.cells.forEach(function (cell) {
            if (cell.hero) {
                drawHero(c, cell.hero, PAD + cell.x, CHIPS_Y + cell.y, cell.w, cell.h);
            } else if (cell.passive) {
                drawPassive(c, cell.passive, PAD + cell.x, CHIPS_Y + cell.y, cell.w, cell.h);
            } else {
                drawChip(c, cell.chip, PAD + cell.x, CHIPS_Y + cell.y, cell.w, cell.h);
            }
        });
    };

    // Selo VANTAGEM / DESVANTAGEM na divisoria, logo acima da habilidade.
    Window_DTPredictionPanel.prototype.dtRefreshTag = function (advantage) {
        var tag = this._dtTag;
        if (!advantage) {
            tag.bitmap = null;
            this._dtTagKey = '';
            return;
        }
        var key = advantage.text + '|' + advantage.color;
        if (this._dtTagKey !== key) {
            this._dtTagKey = key;
            var measure = this.contents;
            measure.fontSize = 13;
            var pillW = Math.ceil(measure.measureTextWidth(advantage.text)) + 22;
            var bitmap = new Bitmap(pillW + TAG_GLOW * 2, TAG_H + TAG_GLOW * 2);
            var ctx = bitmap._context;
            ctx.save();
            ctx.shadowColor = advantage.color;
            ctx.shadowBlur = TAG_GLOW;
            UI.fillRoundRect(bitmap, TAG_GLOW, TAG_GLOW, pillW, TAG_H, TAG_H / 2, PANEL_BG, advantage.color, 1.5);
            ctx.restore();
            bitmap.fontSize = 13;
            bitmap.outlineColor = 'rgba(0, 0, 0, 0.7)';
            bitmap.outlineWidth = 3;
            bitmap.textColor = advantage.color;
            bitmap.drawText(advantage.text, TAG_GLOW, TAG_GLOW, pillW, TAG_H, 'center');
            tag.bitmap = bitmap;
        }
        this._dtTagBase = { x: PAD - TAG_GLOW + tag.bitmap.width / 2, y: DIVIDER_Y };
    };

    //=========================================================================
    // Window_SrpgBattle — Lutar / Cancelar no lugar do hexagono "comando2"
    //=========================================================================

    var Command = Window_SrpgBattle.prototype;

    Command.windowWidth = function () {
        return CMD_W;
    };

    Command.standardPadding = function () {
        return CMD_PAD;
    };

    Command.lineHeight = function () {
        return CMD_ROW;
    };

    Command.spacing = function () {
        return 8;
    };

    Command.updateCursor = function () {
        this.setCursorRect(0, 0, 0, 0);
    };

    Command.select = function (index) {
        var last = this.index();
        Window_HorzCommand.prototype.select.call(this, index);
        if (last === index || !this._list) return;
        if (last >= 0 && last < this.maxItems()) this.redrawItem(last);
        if (index >= 0 && index < this.maxItems()) this.redrawItem(index);
    };

    // Lutar / Cancelar na cor de quem age.
    Command.dtColorSubject = function () {
        var event = $gameTemp.activeEvent ? $gameTemp.activeEvent() : null;
        var unit = event ? $gameSystem.EventToUnit(event.eventId()) : null;
        return unit && unit[0] === 'actor' ? unit[1] : null;
    };

    Command.drawItem = function (index) {
        UI.withTheme(UI.windowTheme(this), function () {
            this.dtDrawCommand(index);
        }, this);
    };

    Command.dtDrawCommand = function (index) {
        var rect = this.itemRect(index);
        var c = this.contents;
        var selected = index === this.index();
        var enabled = this.isCommandEnabled(index);
        var x = rect.x + 1;
        var y = rect.y + 2;
        var w = rect.width - 2;
        var h = rect.height - 4;
        UI.fillRoundRect(c, x, y, w, h, 9,
            selected ? UI.accent(0.22) : CHIP_FILL,
            selected ? UI.ACCENT : 'rgba(255, 255, 255, 0.12)', selected ? 2 : 1);
        var name = stripCodes(this.commandName(index));
        fitFont(c, name, w - 12, 18, 12);
        if (!enabled) {
            c.textColor = UI.MUTED;
        } else {
            c.textColor = selected ? '#ffffff' : '#d8e4f0';
        }
        c.paintOpacity = enabled ? 255 : 150;
        c.drawText(name, x + 6, y, w - 12, h, 'center');
        c.paintOpacity = 255;
        this.resetFontSettings();
    };

    //=========================================================================
    // Scene_Map
    //=========================================================================

    var _Scene_Map_createSrpgPredictionWindow = Scene_Map.prototype.createSrpgPredictionWindow;
    Scene_Map.prototype.createSrpgPredictionWindow = function () {
        _Scene_Map_createSrpgPredictionWindow.call(this);
        this._dtPredictionPanels = [
            new Window_DTPredictionPanel('target'),
            new Window_DTPredictionPanel('action')
        ];
        this._dtPredictionPanels.forEach(function (panel) {
            this.addWindow(panel);
        }, this);
    };

    var _Scene_Map_createSrpgBattleWindow = Scene_Map.prototype.createSrpgBattleWindow;
    Scene_Map.prototype.createSrpgBattleWindow = function () {
        _Scene_Map_createSrpgBattleWindow.call(this);
        var win = this._mapSrpgBattleWindow;
        if (!win) return;
        win.move((Graphics.boxWidth - win.width) / 2, Graphics.boxHeight - BOTTOM_MARGIN - win.height, win.width, win.height);
        UI.skinWindow(win, UI.BATTLE_PANEL_BG || PANEL_BG);
        if (!UI.attachCorners) return;
        UI.attachCorners(win);
        // A janela fica fechada (openness 0) mas visivel entre um uso e
        // outro: as cantoneiras so aparecem com ela aberta.
        var skinnedUpdate = win.update;
        win.update = function () {
            skinnedUpdate.call(this);
            this._dtCorners.visible = this.isOpen();
        };
        win._dtCorners.visible = false;
    };

    var _Scene_Map_update = Scene_Map.prototype.update;
    Scene_Map.prototype.update = function () {
        _Scene_Map_update.call(this);
        this.updateDTPrediction();
    };

    // Paineis abertos enquanto a previsao do SRPG_core estiver aberta.
    Scene_Map.prototype.updateDTPrediction = function () {
        var panels = this._dtPredictionPanels;
        if (!panels) return;
        var source = this._mapSrpgPredictionWindow;
        var model = source && source._dtModel;
        var show = !!model && $gameSystem.isSRPGMode() &&
            $gameSystem.isSubBattlePhase() === 'battle_window' &&
            (source.isOpen() || source.isOpening());
        panels[0].dtSync(show && !model.self ? model : null);
        panels[1].dtSync(show ? model : null);
    };

    //=========================================================================
    // Previsao antiga desligada: elementos do SRD_HUDMaker (condicao com o
    // trecho do parametro) e o evento comum que ligava a switch 3025.
    //=========================================================================

    var _Game_CommonEvent_isActive = Game_CommonEvent.prototype.isActive;
    Game_CommonEvent.prototype.isActive = function () {
        if (_replacedEvents.indexOf(this._commonEventId) >= 0) return false;
        return _Game_CommonEvent_isActive.call(this);
    };

    // As classes de sprite ficam dentro da IIFE do HUDMaker; o acesso e por
    // HUDManager.types (como no DT_UnitHud).
    if (_hiddenConditions.length > 0 && typeof HUDManager !== 'undefined' && HUDManager.types) {
        Object.keys(HUDManager.types).forEach(function (name) {
            var type = HUDManager.types[name];
            if (!type || !type.class || !type.class.prototype.updateActivity) return;
            var proto = type.class.prototype;
            var _updateActivity = proto.updateActivity;
            proto.updateActivity = function () {
                _updateActivity.call(this);
                var condition = String(this._condition || '');
                if (this._dtPredictionCondition !== condition) {
                    this._dtPredictionCondition = condition;
                    this._dtPredictionHidden = _hiddenConditions.some(function (text) {
                        return condition.indexOf(text) >= 0;
                    });
                }
                if (this._dtPredictionHidden) {
                    this._isActive = false;
                    this.visible = !!($gameTemp && $gameTemp.isManipulatingHud);
                }
            };
        });
    }

    window.Window_DTPredictionPanel = Window_DTPredictionPanel;
})();
