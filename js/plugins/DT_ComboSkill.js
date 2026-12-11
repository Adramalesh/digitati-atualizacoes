//=============================================================================
// DT_ComboSkill.js
//=============================================================================
/*:
 * @plugindesc v1.0 Técnicas em dupla (ou grupo) no mapa SRPG: parceiros fixos que precisam estar perto de quem usa.
 * @author Digimon Tactics
 *
 * @param Distância padrão
 * @type number
 * @min 1
 * @default 1
 * @desc Casas entre quem usa e cada parceiro quando a habilidade não tem <CS_Range>.
 *
 * @help
 * Versão SRPG das técnicas em grupo do NRP_CombinationSkill (que é feito
 * para a batalha comum e NÃO deve ser ligado junto). Usa as mesmas tags e
 * funções, então os exemplos da documentação do NRP servem com poucas trocas.
 *
 * ---------------------------------------------------------------------------
 * Na nota da habilidade
 * ---------------------------------------------------------------------------
 * <CS_Actors:1,2>
 *   Atores que participam, na ordem de $cs(1), $cs(2)...
 *   Quem usa precisa estar na lista. Aceita \v[n].
 *
 * <CS_Range:2>
 *   Distância máxima (casas, contando passos em linha reta) de cada
 *   parceiro até quem usa. Sem a tag, vale o parâmetro "Distância padrão".
 *
 * A habilidade só fica disponível no SRPG quando todos os parceiros estão
 * no mapa, vivos, sem estado que os impeça de agir e dentro da distância.
 * Fora do SRPG, basta estarem no grupo e vivos.
 *
 * O parceiro NÃO gasta turno nem MP: só quem usa paga o custo.
 *
 * ---------------------------------------------------------------------------
 * Nas fórmulas (dano, <D-Motion>, <D-Animation>)
 * ---------------------------------------------------------------------------
 * $cs(n)  -> participante n (Game_Actor). $cs() = todos.
 * $cse(n) -> evento do participante n no mapa. Use em "performer":
 *            performer = $cse(2)     performer = $cse()   (todos)
 * $css(n) -> sprite do participante n (coordenadas na tela):
 *            sx = $css(2).x          sy = $css(2).y - $css(2).height / 2
 * $actor(id) -> ator pelo ID.
 *
 * No mapa, "performer = $cs(n)" (como na documentação do NRP) não acha o
 * Digimon: troque por $cse(n).
 *
 * Carregar depois do SRPG_core e do NRP_DynamicMotion.
 */

(function () {
    'use strict';

    var params = PluginManager.parameters('DT_ComboSkill');
    var DEFAULT_RANGE = Math.max(1, Number(params['Distância padrão'] || 1));

    //=========================================================================
    // Leitura das tags
    //=========================================================================
    function textOf(value) {
        return String(value).replace(/\\v\[(\d+)\]/gi, function (all, id) {
            return String($gameVariables ? $gameVariables.value(Number(id)) : 0);
        });
    }

    // IDs dos atores da tecnica (na ordem da tag) ou null.
    function comboIds(item) {
        if (!item || !item.meta || item.meta.CS_Actors === undefined) return null;
        var ids = textOf(item.meta.CS_Actors).split(',').map(function (s) { return Number(s.trim()); }).filter(function (n) { return n > 0; });
        return ids.length ? ids : null;
    }

    function comboRange(item) {
        var v = item && item.meta ? item.meta.CS_Range : undefined;
        if (v === undefined || v === true) return DEFAULT_RANGE;
        var n = Number(textOf(v));
        return isFinite(n) && n >= 0 ? n : DEFAULT_RANGE;
    }

    function srpgMode() {
        return !!($gameSystem && $gameSystem.isSRPGMode && $gameSystem.isSRPGMode());
    }

    function eventOf(actor) {
        if (!actor || !actor.event) return null;
        var ev = actor.event();
        if (!ev || (ev.isErased && ev.isErased())) return null;
        return ev;
    }

    //=========================================================================
    // Quem pode usar
    //=========================================================================
    // Motivo de nao poder usar ('' = pode).
    function blockReason(user, item) {
        var ids = comboIds(item);
        if (!ids) return '';
        if (!user || !user.isActor || !user.isActor() || ids.indexOf(user.actorId()) < 0) return 'quem usa não está em <CS_Actors>';
        var partners = ids.filter(function (id) { return id !== user.actorId(); });
        if (!srpgMode()) {
            for (var p = 0; p < partners.length; p++) {
                var member = $gameActors.actor(partners[p]);
                if (!member || !$gameParty.members().includes(member) || !member.isAlive()) return 'parceiro fora do grupo';
            }
            return '';
        }
        var userEvent = eventOf(user);
        if (!userEvent) return 'quem usa não está no mapa';
        var range = comboRange(item);
        for (var i = 0; i < partners.length; i++) {
            var actor = $gameActors.actor(partners[i]);
            var ev = eventOf(actor);
            if (!actor || !ev) return 'parceiro fora do mapa';
            if (!actor.isAlive() || !actor.canMove()) return 'parceiro sem poder agir';
            var dist = Math.abs(ev.posX() - userEvent.posX()) + Math.abs(ev.posY() - userEvent.posY());
            if (dist > range) return 'parceiro longe';
        }
        return '';
    }

    var _canUse = Game_BattlerBase.prototype.canUse;
    Game_BattlerBase.prototype.canUse = function (item) {
        if (!_canUse.apply(this, arguments)) return false;
        if (!comboIds(item)) return true;
        return blockReason(this, item) === '';
    };

    //=========================================================================
    // Tecnica em andamento (para $cs)
    //=========================================================================
    var current = null;     // { ids, user }

    var _useItem = Game_Battler.prototype.useItem;
    Game_Battler.prototype.useItem = function (item) {
        var ids = comboIds(item);
        if (ids) current = { ids: ids, user: this };
        _useItem.apply(this, arguments);
    };

    // Tecnica de quem age agora no SRPG (antes do useItem a sequencia do
    // NRP ja pode estar lendo $cs).
    function activeIds() {
        try {
            var ev = $gameTemp.activeEvent && $gameTemp.activeEvent();
            var unit = ev ? $gameSystem.EventToUnit(ev.eventId()) : null;
            var battler = unit ? unit[1] : null;
            var action = battler && battler.currentAction ? battler.currentAction() : null;
            var ids = action ? comboIds(action.item()) : null;
            if (ids) return ids;
        } catch (e) {
            /* fora do SRPG */
        }
        return current ? current.ids : [];
    }

    function members() {
        return activeIds().map(function (id) { return $gameActors.actor(id); }).filter(function (a) { return !!a; });
    }

    function spriteOf(ev) {
        var scene = SceneManager._scene;
        var set = scene && scene._spriteset;
        if (!ev || !set || !set._characterSprites) return null;
        for (var i = 0; i < set._characterSprites.length; i++) {
            if (set._characterSprites[i]._character === ev) return set._characterSprites[i];
        }
        return null;
    }

    // Quem usa a tecnica agora (reserva quando um participante falta: o NRP
    // trava a sequencia com performer vazio).
    function userBattler() {
        try {
            var ev = $gameTemp.activeEvent && $gameTemp.activeEvent();
            var unit = ev ? $gameSystem.EventToUnit(ev.eventId()) : null;
            if (unit && unit[1]) return unit[1];
        } catch (e) {
            /* fora do SRPG */
        }
        return current ? current.user : null;
    }

    function pick(list, n, fallback) {
        if (n === undefined) return list.length ? list : (fallback ? [fallback] : []);
        return list[n - 1] || fallback || undefined;
    }

    window.$cs = function (n) {
        return pick(members(), n, userBattler());
    };
    window.$cse = function (n) {
        return pick(members().map(eventOf).filter(function (e) { return !!e; }), n, eventOf(userBattler()));
    };
    window.$css = function (n) {
        return pick(members().map(function (a) { return spriteOf(eventOf(a)); }).filter(function (s) { return !!s; }), n, spriteOf(eventOf(userBattler())));
    };
    if (typeof window.$actor !== 'function') {
        window.$actor = function (id) {
            return $gameActors.actor(id);
        };
    }

    //=========================================================================
    // Pose sem folha (SRPG_MapviewBattler)
    //=========================================================================
    // A pose troca o arquivo do personagem (Nome + sufixo, ex.: _ataque). Se
    // a folha nao existe (ex.: agentes humanos sem "_ataque"), o jogo parava
    // com "Loading Error". As tecnicas poem pose nos parceiros, entao aqui a
    // pose e pulada quando o arquivo falta. Vale para qualquer personagem.
    var _imageCache = {};
    function characterImageExists(name) {
        if (_imageCache[name] !== undefined) return _imageCache[name];
        var ok = true;
        try {
            var engine = window.DTSK_ENGINE;    // palco do Criador (sem require)
            var fs = null;
            var path = null;
            var base = '';
            if (engine && engine.node && engine.projectDir) {
                fs = engine.node.fs;
                path = engine.node.path;
                base = engine.projectDir;
            } else if (typeof require === 'function' && Utils.isNwjs()) {
                fs = require('fs');
                path = require('path');
                base = path.dirname(process.mainModule.filename);
            }
            if (fs && path) {
                var file = path.join(base, 'img', 'characters', name);
                ok = fs.existsSync(file + '.png') || fs.existsSync(file + '.rpgmvp');
            }
        } catch (e) {
            ok = true;
        }
        _imageCache[name] = ok;
        return ok;
    }

    if (Game_CharacterBase.prototype.playCustomMotion) {
        var _playCustomMotion = Game_CharacterBase.prototype.playCustomMotion;
        Game_CharacterBase.prototype.playCustomMotion = function (motionData) {
            if (motionData && motionData.suffix) {
                var old = this._motion;
                this._motion = null;
                var base = this.characterName();
                this._motion = old;
                if (base && !characterImageExists(base + motionData.suffix)) return;
            }
            _playCustomMotion.apply(this, arguments);
        };
    }

    // Para a previa do Criador (sem useItem) e outros plugins.
    window.DTCombo = {
        version: 1.0,
        ids: comboIds,
        range: comboRange,
        blockReason: blockReason,
        setCurrent: function (user, item) {
            var ids = comboIds(item);
            current = ids ? { ids: ids, user: user } : null;
        }
    };
})();
