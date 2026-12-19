//=============================================================================
// DT_CardEffects.js
//=============================================================================
/*:
 * @plugindesc v1.4 Varios efeitos numa habilidade de carta do TMCard, dano
 * nas cartas de tras, alvo do dano direto e condicoes novas. Requer TMCard.
 * @author Walter
 *
 * @param Card Levels
 * @text Niveis das cartas
 * @desc Do menor para o maior, separados por ";". Primeira palavra = nome
 * (<cardLevel:X>); as outras = classes do <srpgClass:X/...> do inimigo.
 * @default Rookie Child; Champion Adult; Perfect; Ultimate Mega
 *
 * @help
 * ============================================================================
 * Varios efeitos por habilidade
 * ============================================================================
 *
 * O TMCard le um efeito so por habilidade. Com este plugin o <cardEffect>
 * aceita varios, separados por espaco, igual as condicoes do <cardRules>:
 *
 *   <cardEffect:2 7,-5>     dano dobrado e o usuario perde 5 de HP
 *
 * Os efeitos rodam em ordem na mesma ativacao: uma animacao, uma linha
 * "ativou" e uma mensagem por efeito. A ativacao gasta um uso so.
 *
 * Momento: com varios efeitos a habilidade so ativa quando TODOS podem
 * ativar (2, por exemplo, so no calculo do seu ataque; 6 so no inicio do
 * turno do oponente). O DT_CardMaker avisa quando nunca da.
 *
 * ============================================================================
 * Dano nas cartas de tras (efeitos novos)
 * ============================================================================
 *
 * O TMCard so guarda o HP da carta ativa. Este plugin guarda o dano das
 * cartas de tras do oponente; a carta entra no campo ja com esse dano (se
 * zerar o HP, e derrotada na hora e a seguinte entra).
 *
 *   80,X   X de dano na proxima carta do oponente.
 *   81     Atropelar: neste ataque, o dano que passar do HP da carta ativa
 *          do oponente vai para a proxima carta dele. So no seu ataque.
 *   82,X   X de dano em todas as cartas do oponente: a ativa recebe na hora,
 *          as de tras guardam.
 *
 * Alvo do dano direto: nos efeitos de dano direto, "@N" no fim manda o dano
 * para a carta da posicao N do oponente (1 = ativa, 2 = a proxima, 3 = a
 * seguinte):
 *
 *   <cardEffect:17,2@2>     2 de dano direto na proxima carta
 *   <cardEffect:39@3>       dano igual ao seu ATK na carta da posicao 3
 *
 * O valor e calculado como sempre (com a carta ativa) e so o dano muda de
 * carta. Sem carta naquela posicao, o dano se perde. Efeitos que aceitam:
 * 10, 17, 18, 34, 36, 39, 45, 49, 50, 51, 52, 55, 58, 62, 64, 65 e 71 (nos
 * que tambem afetam voce ou o ATK do oponente, so o dano muda de alvo).
 *
 * O DT_CardGame mostra o dano guardado sobre as cartas de tras.
 *
 * ============================================================================
 * Condicoes novas (<cardRules>)
 * ============================================================================
 *
 *   90,X   Nivel da carta do oponente. X = 0 Rookie, 1 Champion, 2 Perfect,
 *          3 Ultimate (ordem do parametro "Niveis das cartas"); -1 nivel
 *          diferente do seu, -2 igual ao seu, -3 maior que o seu, -4 menor.
 *   91     O oponente tem carta item no deck.
 *   92     O oponente nao tem carta item no deck.
 *   93,X   A cada X turnos da carta em campo: vale nos turnos X, 2X, 3X...
 *          dela. Conta o mesmo turno do 46/47 (o efeito 59 adianta) e
 *          recomeca quando a carta cai. Ao contrario do 42/43/44 do TMCard,
 *          nao vale antes do 1o turno da carta.
 *
 *   <cardRules:90,-3>       so ativa contra carta de nivel maior que a sua
 *   <cardRules:47,2 91>     a partir do turno 3, se o oponente tiver item
 *   <cardRules:93,2>        a cada 2 turnos da carta (turnos 2, 4, 6...)
 *
 * O nivel da carta vem da tag <cardLevel:X> do item da carta (o
 * DT_CardMaker grava) ou, sem ela, do <srpgClass:X/...> do inimigo com o
 * mesmo nome. Carta sem nivel nunca passa no 90 (nem como oponente, nem como
 * sua carta nas comparacoes). Sem este plugin o TMCard ignora 90-93 (a
 * habilidade ativaria sempre).
 *
 * Correcao das condicoes 56 e 57 (deck do oponente todo de um tipo ou de um
 * atributo): o TMCard percorria o deck do oponente com o tamanho do deck de
 * quem usa a habilidade e travava o duelo se o oponente tivesse menos cartas.
 * Agora conta as cartas do proprio oponente.
 *
 * Habilidade com um efeito so do TMCard (sem @ nem efeito novo) continua
 * exatamente como no TMCard.
 *
 * Como funciona: o objeto do duelo fica dentro do TMCard. Na primeira vez
 * que um duelo e preparado, este plugin pega o objeto (setter temporario em
 * Object.prototype, como o DT_CardGame faz) e troca alguns metodos do
 * prototipo do duelo e do deck. Os efeitos do TMCard sao executados pelo
 * proprio codigo dele, com as mesmas mensagens.
 *
 * Deve ficar abaixo do TMCard.
 */

(function () {
    'use strict';

    if (!window.TMPlugin || !window.TMPlugin.Card) {
        console.error('DT_CardEffects: o TMCard precisa estar acima deste plugin.');
        return;
    }
    window.Imported = window.Imported || {};
    window.Imported.DT_CardEffects = '1.4';

    // Campo que so o Game_CardBattle do TMCard atribui (no setDecks).
    var KEY = '_typeBonus';
    var NEW_EFFECTS = [80, 81, 82];
    var TRAMPLE = 81;
    // Efeitos de dano direto que aceitam "@posicao".
    var REDIRECTABLE = [10, 17, 18, 34, 36, 39, 45, 49, 50, 51, 52, 55, 58, 62, 64, 65, 71];
    // Condicoes novas: nivel do oponente, oponente com / sem carta item, a
    // cada X turnos da carta.
    var RULE_LEVEL = 90;
    var RULE_ITEM = 91;
    var RULE_NO_ITEM = 92;
    var RULE_EVERY = 93;
    var NEW_RULES = [RULE_LEVEL, RULE_ITEM, RULE_NO_ITEM, RULE_EVERY];
    // Condicoes do TMCard refeitas aqui: deck do oponente todo de um tipo / de
    // um atributo (o laco dele usa o tamanho do deck errado).
    var RULE_FOE_TYPE = 56;
    var RULE_FOE_ELEMENT = 57;
    var OWN_RULES = NEW_RULES.concat([RULE_FOE_TYPE, RULE_FOE_ELEMENT]);
    var _patched = false;
    var _battle = null;

    var params = PluginManager.parameters('DT_CardEffects');

    // "Rookie Child; Champion Adult" -> [{ name: 'Rookie', keys: ['rookie', 'child'] }, ...]
    function parseLevels(text) {
        return String(text).split(';').map(function (group) {
            var words = group.trim().split(/\s+/).filter(Boolean);
            return { name: words[0] || '', keys: words.map(function (w) { return w.toLowerCase(); }) };
        }).filter(function (level) { return level.name; });
    }

    var LEVELS = parseLevels(params['Card Levels'] || 'Rookie Child; Champion Adult; Perfect; Ultimate Mega');

    //=========================================================================
    // Leitura do <cardEffect>
    //=========================================================================

    // "17,2@2" -> { text: '17,2', code: 17, param: 2, pos: 2 }
    function parseToken(text) {
        var at = text.indexOf('@');
        var body = at >= 0 ? text.slice(0, at) : text;
        var pos = at >= 0 ? Math.max(1, Math.floor(Number(text.slice(at + 1))) || 1) : 1;
        var parts = body.split(',');
        return { text: body, code: Number(parts[0]), param: parts.length > 1 ? Number(parts[1]) : NaN, pos: pos };
    }

    function tokensOf(skill) {
        var raw = skill && skill.meta ? skill.meta.cardEffect : null;
        if (typeof raw !== 'string') return [];
        return raw.trim().split(/\s+/).filter(Boolean).map(parseToken);
    }

    // Habilidade que o TMCard sozinho ja resolve.
    function isPlain(list) {
        return list.length <= 1 && !list.some(function (t) {
            return t.pos > 1 || NEW_EFFECTS.indexOf(t.code) >= 0;
        });
    }

    //=========================================================================
    // Dano guardado nas cartas de tras (por indice da carta no deck)
    //=========================================================================

    // Indice da carta na posicao pos (1 = ativa); -1 se nao houver.
    function cardIndexAt(deck, pos) {
        var index = deck.lose + pos - 1;
        return index < deck.size() ? index : -1;
    }

    function addStoredDamage(deck, index, amount) {
        if (!deck._dtBench) deck._dtBench = {};
        deck._dtBench[index] = (deck._dtBench[index] || 0) + amount;
    }

    function storedSnapshot(deck) {
        var out = {};
        var bench = deck && deck._dtBench;
        if (!bench) return out;
        Object.keys(bench).forEach(function (key) {
            if (bench[key] > 0) out[key] = bench[key];
        });
        return out;
    }

    // Os numeros das mensagens andam junto com o texto (hpDraw do TMCard).
    function snapshot(battle, message) {
        var p = battle._playerDeck;
        var e = battle._enemyDeck;
        message.playerHp = p.hp;
        message.playerAtk = p.atk.clamp(1, battle.maxAtk);
        message.enemyHp = e.hp;
        message.enemyAtk = e.atk.clamp(1, battle.maxAtk);
        message.dtBenchP = storedSnapshot(p);
        message.dtBenchE = storedSnapshot(e);
    }

    //=========================================================================
    // Efeitos novos e dano com alvo. Retorna a mensagem do efeito, ou
    // undefined para manter a do TMCard.
    //=========================================================================

    function cardName(deck, index) {
        var card = deck.card(index);
        return card ? card.name() : '';
    }

    function customEffect(battle, token, target, hpBefore) {
        var code = token.code;
        var amount = Math.max(0, Math.floor(token.param) || 0);
        var index;
        if (code === 80) {
            index = cardIndexAt(target, 2);
            if (index < 0) return target.userName() + ' não tem próxima carta';
            addStoredDamage(target, index, amount);
            return cardName(target, index) + ' vai entrar com \\c[10]' + amount + ' \\c[0]de dano';
        }
        if (code === TRAMPLE) {
            battle._dtTrample = true;
            return 'Atropelar! O dano que sobrar passa para a próxima carta';
        }
        if (code === 82) {
            target.gainHp(-amount);
            for (index = target.lose + 1; index < target.size(); index++) addStoredDamage(target, index, amount);
            return 'Todas as cartas de ' + target.userName() + ' recebem \\c[10]' + amount + ' \\c[0]de dano';
        }
        if (token.pos > 1 && REDIRECTABLE.indexOf(code) >= 0) {
            var dealt = hpBefore - target.hp;
            if (dealt <= 0) return undefined;
            target.gainHp(dealt);
            index = cardIndexAt(target, token.pos);
            if (index < 0) return 'Não há carta na posição ' + token.pos + ' de ' + target.userName() + ': o dano se perdeu';
            addStoredDamage(target, index, dealt);
            return cardName(target, index) + ' (posição ' + token.pos + ') vai entrar com \\c[10]' + dealt + ' \\c[0]de dano';
        }
        return undefined;
    }

    function lastTextIndex(messages) {
        for (var i = messages.length - 1; i >= 0; i--) {
            if (messages[i].type === 0) return i;
        }
        return -1;
    }

    //=========================================================================
    // Nivel da carta: <cardLevel:X> do item ou <srpgClass:X/...> do inimigo
    // com o mesmo nome. -1 = sem nivel.
    //=========================================================================

    function levelIndexOf(text) {
        var key = String(text || '').trim().toLowerCase();
        if (!key) return -1;
        for (var i = 0; i < LEVELS.length; i++) {
            if (LEVELS[i].keys.indexOf(key) >= 0) return i;
        }
        return -1;
    }

    function normName(text) {
        return String(text || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    }

    var _enemyLevels = null;

    function enemyLevel(name) {
        if (!_enemyLevels) {
            _enemyLevels = {};
            ($dataEnemies || []).forEach(function (enemy) {
                if (!enemy) return;
                var key = normName(enemy.name);
                var m = /<srpgClass:\s*([^>/]*)/i.exec(enemy.note || '');
                if (key && m && !(key in _enemyLevels)) _enemyLevels[key] = levelIndexOf(m[1]);
            });
        }
        var level = _enemyLevels[normName(name)];
        return level === undefined ? -1 : level;
    }

    function itemLevel(item) {
        if (!item) return -1;
        var tag = item.meta ? item.meta.cardLevel : null;
        if (typeof tag === 'string' && tag.trim()) return levelIndexOf(tag);
        return enemyLevel(item.name);
    }

    function deckLevel(deck) {
        var card = deck ? deck.card() : null;
        return card ? itemLevel($dataItems[card.id()]) : -1;
    }

    //=========================================================================
    // Condicoes novas (90-93) e refeitas (56 e 57)
    //=========================================================================

    function deckEvery(deck, test) {
        for (var i = 0; i < deck.size(); i++) {
            if (!test(deck.card(i))) return false;
        }
        return true;
    }

    function meetsRule(code, param, user, target) {
        if (code === RULE_LEVEL) {
            var theirs = deckLevel(target);
            if (theirs < 0) return false;
            if (param >= 0) return theirs === param;
            var mine = deckLevel(user);
            if (mine < 0) return false;
            if (param === -1) return theirs !== mine;
            if (param === -2) return theirs === mine;
            if (param === -3) return theirs > mine;
            if (param === -4) return theirs < mine;
            return false;
        }
        if (code === RULE_ITEM) return !!(target && target._itemCardId);
        if (code === RULE_NO_ITEM) return !(target && target._itemCardId);
        if (code === RULE_EVERY) return param >= 1 && user.cardturn > 0 && user.cardturn % param === 0;
        if (code === RULE_FOE_TYPE) return deckEvery(target, function (card) { return card.type() === param; });
        if (code === RULE_FOE_ELEMENT) return deckEvery(target, function (card) { return card.element() === param; });
        return true;
    }

    // Separa as condicoes deste plugin das do TMCard; null se nao houver.
    function splitRules(skill) {
        var raw = skill && skill.meta ? skill.meta.cardRules : null;
        if (typeof raw !== 'string') return null;
        var custom = [];
        var rest = [];
        raw.trim().split(/\s+/).filter(Boolean).forEach(function (text) {
            var parts = text.split(',').map(Number);
            if (OWN_RULES.indexOf(parts[0]) >= 0) custom.push({ code: parts[0], param: parts[1] });
            else rest.push(text);
        });
        return custom.length ? { custom: custom, rest: rest.join(' ') } : null;
    }

    //=========================================================================
    // Troca dos metodos do duelo (Game_CardBattle) e do deck (Game_Deck)
    //=========================================================================

    function patchBattle(proto) {
        var baseUseSkill = proto.useSkill;
        var baseConditions = proto.meetsConditions;
        var baseEffectConditions = proto.meetsEffectConditions;
        var baseAddMessage = proto.addMessage;
        var baseGetMessage = proto.getMessage;
        var baseAttackPhase = proto.updateAttackPhase;
        var basePreparationPhase = proto.updatePreparationPhase;

        // O TMCard confere as condicoes dele (sem as novas, que ele ignoraria)
        // e depois valem as novas.
        proto.meetsConditions = function (skill, user, index, target, active) {
            var split = splitRules(skill);
            if (!split) return baseConditions.apply(this, arguments);
            var meta = skill.meta;
            var original = meta.cardRules;
            var ok;
            meta.cardRules = split.rest;
            try {
                ok = baseConditions.apply(this, arguments);
            } finally {
                meta.cardRules = original;
            }
            return ok && split.custom.every(function (rule) {
                return meetsRule(rule.code, rule.param, user, target);
            });
        };

        // Com varios efeitos, todos precisam poder ativar agora.
        proto.meetsEffectConditions = function (skill, active) {
            var list = tokensOf(skill);
            if (isPlain(list)) return baseEffectConditions.call(this, skill, active);
            for (var i = 0; i < list.length; i++) {
                if (list[i].code === TRAMPLE) {
                    if (!active || this._phase !== 1) return false;
                } else if (!baseEffectConditions.call(this, { meta: { cardEffect: list[i].text } }, active)) {
                    return false;
                }
            }
            return true;
        };

        proto.addMessage = function (type, value) {
            baseAddMessage.call(this, type, value);
            var message = this._messages[this._messages.length - 1];
            if (message && this._playerDeck) {
                message.dtBenchP = storedSnapshot(this._playerDeck);
                message.dtBenchE = storedSnapshot(this._enemyDeck);
            }
        };

        // Dano guardado "de exibicao", junto com a mensagem que esta saindo.
        proto.getMessage = function () {
            var message = this._messages[0];
            if (message && message.dtBenchP) {
                this._playerDeck._dtBenchDraw = message.dtBenchP;
                this._enemyDeck._dtBenchDraw = message.dtBenchE;
            }
            return baseGetMessage.call(this);
        };

        // Roda o useSkill do TMCard uma vez por efeito, guardando as
        // mensagens: da primeira ficam todas (animacao, "ativou", efeito),
        // das outras so a do efeito.
        proto.useSkill = function (user, index, target, active) {
            var skill = user.skill(index);
            var list = tokensOf(skill);
            if (isPlain(list)) {
                baseUseSkill.call(this, user, index, target, active);
                return;
            }
            if (!this.meetsConditions(skill, user, index, target, active)) return;
            var self = this;
            var meta = skill.meta;
            var original = meta.cardEffect;
            var skills = user._skills;
            // Copiar/roubar passiva (20/21) troca a habilidade do slot: cada
            // efeito roda com esta habilidade e a troca vale no fim.
            var slotValue = skills ? skills[index] : skill.id;
            var realMessages = this._messages;
            this.meetsConditions = function () {
                return true;
            };
            try {
                list.forEach(function (token, i) {
                    var captured = [];
                    var hpBefore = target.hp;
                    meta.cardEffect = token.text;
                    if (skills) skills[index] = skill.id;
                    self._messages = captured;
                    if (i > 0) user.useSkill = function () {};
                    try {
                        baseUseSkill.call(self, user, index, target, active);
                    } finally {
                        self._messages = realMessages;
                        if (i > 0) delete user.useSkill;
                    }
                    if (skills && skills[index] !== skill.id) slotValue = skills[index];
                    var text = customEffect(self, token, target, hpBefore);
                    var last = lastTextIndex(captured);
                    captured.forEach(function (message) { snapshot(self, message); });
                    if (text !== undefined && last >= 0) captured[last].value = text;
                    var keep = i === 0 ? captured : (last >= 0 ? [captured[last]] : []);
                    keep.forEach(function (message) {
                        if (message.type === 0 && (message.value === null || message.value === undefined)) return;
                        realMessages.push(message);
                    });
                });
            } finally {
                meta.cardEffect = original;
                this._messages = realMessages;
                delete this.meetsConditions;
                if (skills) skills[index] = slotValue;
            }
        };

        proto.updatePreparationPhase = function () {
            this._dtTrample = false;
            basePreparationPhase.call(this);
        };

        // Atropelar: o que passou do HP vai para a proxima carta.
        proto.updateAttackPhase = function () {
            var target = this.targetDeck();
            var trample = this._dtTrample;
            var hpBefore = target.hp;
            var damage = this._damage;
            this._dtTrample = false;
            baseAttackPhase.call(this);
            if (!trample) return;
            var excess = damage - hpBefore;
            var index = cardIndexAt(target, 2);
            if (excess <= 0 || index < 0) return;
            addStoredDamage(target, index, excess);
            this.addMessage(0, 'Atropelar! ' + cardName(target, index) + ' vai entrar com \\c[10]' + excess + ' \\c[0]de dano');
        };
    }

    function patchDeck(proto) {
        var baseSetNextCard = proto.setNextCard;
        var baseKnockout = proto.knockout;
        var baseSetDrawNumber = proto.setDrawNumber;

        // Se a ultima carta entra e cai pelo dano guardado, o deck fica sem
        // carta ativa e o TMCard tentaria tremer uma carta que nao existe.
        proto.setDrawNumber = function (hpDraw, atkDraw) {
            if (!this.card()) {
                this._hpDraw = hpDraw;
                this._atkDraw = atkDraw;
                return;
            }
            baseSetDrawNumber.call(this, hpDraw, atkDraw);
        };

        // A carta entra com o dano guardado.
        proto.setNextCard = function () {
            baseSetNextCard.call(this);
            var bench = this._dtBench;
            var stored = bench ? bench[this._lose] || 0 : 0;
            if (stored <= 0) return;
            delete bench[this._lose];
            this._hp = Math.max(this._hp - stored, 0);
            if (_battle) _battle.addMessage(0, this.card().name() + ' entrou com \\c[10]' + stored + ' \\c[0]de dano acumulado');
        };

        // Carta que entrou sem HP cai na hora e a seguinte entra.
        proto.knockout = function () {
            baseKnockout.call(this);
            while (this._lose < this.size() && this._hp === 0) {
                if (_battle) _battle.addMessage(0, this.card().name() + ' não resistiu ao dano acumulado');
                baseKnockout.call(this);
            }
        };
    }

    function isCardBattle(obj) {
        return !!obj && typeof obj.setDecks === 'function' && typeof obj.useSkill === 'function' &&
            typeof obj.meetsConditions === 'function' && typeof obj.meetsEffectConditions === 'function' &&
            !!obj._playerDeck && typeof obj._playerDeck.setNextCard === 'function';
    }

    // O $gameCardBattle do TMCard so aparece no setDecks, chamado pelo
    // prepare da cena do duelo (SceneManager.prepareNextScene).
    var _SceneManager_prepareNextScene = SceneManager.prepareNextScene;
    SceneManager.prepareNextScene = function () {
        if (_patched || Object.getOwnPropertyDescriptor(Object.prototype, KEY)) {
            return _SceneManager_prepareNextScene.apply(this, arguments);
        }
        Object.defineProperty(Object.prototype, KEY, {
            configurable: true,
            enumerable: false,
            get: function () {
                return undefined;
            },
            set: function (value) {
                if (isCardBattle(this)) {
                    delete Object.prototype[KEY];
                    _patched = true;
                    _battle = this;
                    patchBattle(Object.getPrototypeOf(this));
                    patchDeck(Object.getPrototypeOf(this._playerDeck));
                }
                Object.defineProperty(this, KEY, { value: value, writable: true, configurable: true, enumerable: true });
            }
        });
        try {
            return _SceneManager_prepareNextScene.apply(this, arguments);
        } finally {
            if (Object.getOwnPropertyDescriptor(Object.prototype, KEY)) delete Object.prototype[KEY];
        }
    };

    window.DTCardEffects = {
        parse: parseToken,
        redirectable: REDIRECTABLE.slice(),
        newEffects: NEW_EFFECTS.slice(),
        newRules: NEW_RULES.slice(),
        // Nomes dos niveis, do menor para o maior (indice = valor do 90,X).
        levels: function () {
            return LEVELS.map(function (level) { return level.name; });
        },
        // Nivel (indice) da carta do item; -1 sem nivel.
        cardLevel: function (itemId) {
            return itemLevel($dataItems[itemId]);
        },
        meetsRule: meetsRule,
        isActive: function () {
            return _patched;
        }
    };
})();
