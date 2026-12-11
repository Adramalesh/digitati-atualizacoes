//=============================================================================
// DT_CardFusion.js
//=============================================================================
/*:
 * @plugindesc v1.0 Fusao de cartas (TMCard) no Visual DigiTati: duas cartas
 * do inventario viram uma, por receita fixa. Limite de copias por carta e
 * deck sem carta repetida.
 * @author Walter
 *
 * @param Copy Limit
 * @text Limite de copias
 * @type number
 * @min 0
 * @desc Copias de cada carta que o jogador pode ter (inventario + decks).
 * 0 = sem limite.
 * @default 2
 *
 * @param Limit Toast
 * @text Aviso de limite
 * @type boolean
 * @on Avisar
 * @off Sem aviso
 * @desc Aviso no canto da tela quando uma carta nao entra por causa do
 * limite (premio, gachapon, evento...).
 * @default true
 *
 * @param No Repeat In Deck
 * @text Deck sem carta repetida
 * @type boolean
 * @on Proibir repetidas
 * @off Permitir
 * @desc Troca o "sameCard" do TMCard: a mesma carta nao entra duas vezes
 * no mesmo deck.
 * @default true
 *
 * @param Lower Rarity Chance
 * @text Chance da raridade menor (%)
 * @type number
 * @min 0
 * @max 100
 * @desc Cartas de raridades diferentes: chance de o sorteio da receita cair
 * na raridade menor (o resto cai na maior).
 * @default 70
 *
 * @param Title
 * @text Titulo da tela
 * @default Fusão de cartas
 *
 * @param Subtitle
 * @text Subtitulo da tela
 * @default Duas cartas do inventário viram uma carta nova
 *
 * @param Header Icon
 * @text Icone do cabecalho
 * @type number
 * @default 914
 *
 * @param Fuse Icon
 * @text Icone de "Fundir"
 * @type number
 * @default 915
 *
 * @param Fuse SE
 * @text SE da fusao
 * @type file
 * @dir audio/se
 * @default Magic3
 *
 * @param Flip SE
 * @text SE da virada
 * @type file
 * @dir audio/se
 * @default Book1
 *
 * @param Reveal ME
 * @text ME da carta
 * @type file
 * @dir audio/me
 * @default Victory2
 *
 * @param Rare ME
 * @text ME da carta rara
 * @type file
 * @dir audio/me
 * @default Fanfare2
 *
 * @param Rare ME From
 * @text Raridade do ME raro
 * @type select
 * @option Incomum
 * @value 1
 * @option Rara
 * @value 2
 * @option Lendaria
 * @value 3
 * @default 2
 *
 * @help
 * ============================================================================
 * Fusao de cartas
 * ============================================================================
 *
 * O jogador escolhe duas cartas do inventario (cartas montadas em deck nao
 * entram) e elas viram uma terceira. As duas sao consumidas.
 *
 * Cada par tem um resultado FIXO (receita): Kunemon + Mushmon da sempre a
 * mesma carta. As receitas ficam em data/DT_CardFusion.json e sao editadas
 * no Criador do Banco de Dados (Cartas > aba "Fusoes"). Par sem receita no
 * arquivo usa um sorteio fixo pelo par (sempre o mesmo resultado), com as
 * regras abaixo, ate ser gravado pelo Criador.
 *
 * Regras do sorteio das receitas:
 *   - Mesma raridade: resultado da mesma raridade.
 *   - Raridades diferentes: resultado de uma das duas, com mais chance para
 *     a menor (parametro "Chance da raridade menor").
 *   - Carta de Digimon so funde com Digimon; carta de item so com item.
 *   - O resultado evita as proprias cartas usadas.
 *
 * Na tela o resultado aparece antes de fundir quando o jogador ja conhece a
 * carta (tem ou ja teve) ou ja fez a mesma fusao; senao aparece virado, so
 * com a raridade. Se a fusao passaria do limite de copias da carta
 * resultado, ela nao e feita e a tela avisa.
 *
 * ----------------------------------------------------------------------------
 * Limite de copias
 * ----------------------------------------------------------------------------
 * Cada carta pode ter no maximo "Limite de copias" (2) somando inventario e
 * decks. Carta ganha acima do limite nao entra (vale para premio de duelo,
 * gachapon, loja, eventos) e aparece um aviso. Ao carregar um save antigo,
 * copias acima do limite e cartas repetidas no mesmo deck sao retiradas.
 *
 * ----------------------------------------------------------------------------
 * Comando de plugin
 * ----------------------------------------------------------------------------
 *   DTCardFusion Open
 *
 * Abre a tela de fusao. O evento continua depois que o jogador sai.
 *
 * ----------------------------------------------------------------------------
 * Script
 * ----------------------------------------------------------------------------
 *   DTCardFusion.open()             abre a tela (mesmo que o comando)
 *   DTCardFusion.resultOf(a, b)     id da carta que sai de a + b (0 = nada)
 *   DTCardFusion.ownedCount(id)     copias do jogador (inventario + decks)
 *
 * Deve ficar abaixo do TMCard, DT_DTerminal, DT_MainMenu, DT_CardGame e
 * DT_SaveImport.
 */

(function () {
    'use strict';

    var UI = window.DTUI;
    if (!window.TMPlugin || !window.TMPlugin.Card) {
        console.error('DT_CardFusion: o TMCard precisa estar acima deste plugin.');
        return;
    }

    var TM = window.TMPlugin.Card;
    var params = PluginManager.parameters('DT_CardFusion');

    function paramText(name, fallback) {
        var value = params[name];
        return value === undefined ? fallback : String(value);
    }

    function paramNumber(name, fallback) {
        var value = params[name];
        return value === undefined || value === '' ? fallback : Number(value);
    }

    function paramBool(name, fallback) {
        var value = params[name];
        return value === undefined || value === '' ? fallback : String(value) === 'true';
    }

    var FILE = 'DT_CardFusion.json';
    var ITEM_TYPE = 4;          // <cardType:4> = carta item
    var RARITY_FALLBACK_NAMES = ['Comum', 'Incomum', 'Rara', 'Lendária'];
    var RARITY_FALLBACK_COLORS = ['#9fb3c8', '#4fd8ff', '#ffc440', '#ff8ad8'];

    var _limit = Math.max(0, Math.floor(paramNumber('Copy Limit', 2)));
    var _limitToast = paramBool('Limit Toast', true);
    var _noRepeat = paramBool('No Repeat In Deck', true);
    var _lowerChance = Math.max(0, Math.min(100, paramNumber('Lower Rarity Chance', 70)));
    var _title = paramText('Title', 'Fusão de cartas');
    var _subtitle = paramText('Subtitle', 'Duas cartas do inventário viram uma carta nova');
    var _headerIcon = paramNumber('Header Icon', 914);
    var _fuseIcon = paramNumber('Fuse Icon', 915);
    var _fuseSe = paramText('Fuse SE', 'Magic3');
    var _flipSe = paramText('Flip SE', 'Book1');
    var _revealMe = paramText('Reveal ME', 'Victory2');
    var _rareMe = paramText('Rare ME', 'Fanfare2');
    var _rareMeFrom = paramNumber('Rare ME From', 2);

    // O TMCard le o "sameCard" a cada uso (editor original e DT_CardGame).
    if (_noRepeat) TM.SameCard = false;

    //=========================================================================
    // Cartas
    //=========================================================================

    function cardApi() {
        return window.DTCardGame || null;
    }

    function isCard(item) {
        return !!(item && item.meta && item.meta.cardCost !== undefined && DataManager.isItem(item));
    }

    function cardRare(id) {
        var item = $dataItems[id];
        var value = item && item.meta ? Number(item.meta.cardRare) : 0;
        return Math.max(0, Math.floor(value) || 0);
    }

    function isItemCard(id) {
        var item = $dataItems[id];
        return !!(item && item.meta && Number(item.meta.cardType) === ITEM_TYPE);
    }

    function rarityName(rare) {
        var api = cardApi();
        return (api && api.rarityName(rare)) || (TM.RareNames && TM.RareNames[rare]) || RARITY_FALLBACK_NAMES[rare] || '';
    }

    function rarityColor(rare) {
        var api = cardApi();
        var color = api ? api.rarityColor(rare) : '';
        return color && UI && color !== UI.MUTED ? color : (RARITY_FALLBACK_COLORS[rare] || '#9fb3c8');
    }

    function cardName(id) {
        var item = $dataItems[id];
        return item ? String(item.name || '').trim() : '';
    }

    //=========================================================================
    // Posse: inventario + decks (o TMCard tira do inventario a carta que vai
    // para um deck)
    //=========================================================================

    function deckCount(party, id) {
        var count = 0;
        (party._deck || []).forEach(function (deck) {
            (deck || []).forEach(function (cardId) {
                if (cardId === id) count++;
            });
        });
        (party._itemCards || []).forEach(function (cardId) {
            if (cardId === id) count++;
        });
        return count;
    }

    function ownedCount(id) {
        var item = $dataItems[id];
        if (!item) return 0;
        return $gameParty.numItems(item) + deckCount($gameParty, id);
    }

    // Com o jogador agora ou ja passou pela colecao (historico do
    // SceneGlossary, marcado quando a carta e ganha).
    function isKnown(id) {
        if (ownedCount(id) > 0) return true;
        var item = $dataItems[id];
        if (!item || typeof $gameParty.hasItemHistory !== 'function' || !$gameParty._itemHistory) return false;
        try {
            return !!$gameParty.hasItemHistory(item);
        } catch (e) {
            return false;
        }
    }

    //=========================================================================
    // Regras das receitas (puras: o Criador usa as mesmas com os dados do
    // disco). card = { id, rare, item }
    //=========================================================================

    function pairKey(a, b) {
        a = Number(a) || 0;
        b = Number(b) || 0;
        return a <= b ? a + '+' + b : b + '+' + a;
    }

    // Numeros "aleatorios" fixos por texto: o mesmo par sorteia sempre igual.
    function seeded(text) {
        var h = 2166136261;
        text = String(text);
        for (var i = 0; i < text.length; i++) {
            h ^= text.charCodeAt(i);
            h = Math.imul(h, 16777619);
        }
        var s = h >>> 0;
        return function () {
            s = (s + 0x6D2B79F5) | 0;
            var t = Math.imul(s ^ (s >>> 15), 1 | s);
            t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
            return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
    }

    var Rules = {
        // Raridades que a receita de a + b pode dar, a menor primeiro.
        rarities: function (a, b) {
            if (a.rare === b.rare) return [a.rare];
            return [Math.min(a.rare, b.rare), Math.max(a.rare, b.rare)];
        },

        sameKind: function (a, b) {
            return !!a.item === !!b.item;
        },

        // Cartas que podem sair numa raridade; withInputs = aceita as duas
        // usadas.
        pool: function (cards, a, b, rare, withInputs) {
            return cards.filter(function (c) {
                return !!c.item === !!a.item && c.rare === rare && (withInputs || (c.id !== a.id && c.id !== b.id));
            });
        },

        // usage (opcional): quantas receitas ja dao cada carta; o sorteio
        // prefere as menos usadas, para todas sairem de alguma receita.
        // Raridade sorteada sem outra carta (ex.: a unica lendaria e uma das
        // usadas) cai na outra raridade; so sem nenhuma o resultado repete
        // uma das usadas.
        roll: function (cards, a, b, rand, lowerChance, usage) {
            if (!Rules.sameKind(a, b)) return 0;
            var rarities = Rules.rarities(a, b);
            var order = rarities.length > 1 && rand() * 100 >= lowerChance ? [rarities[1], rarities[0]] : rarities;
            var pool = [];
            for (var i = 0; i < order.length * 2 && !pool.length; i++) {
                pool = Rules.pool(cards, a, b, order[i % order.length], i >= order.length);
            }
            if (!pool.length) return 0;
            if (usage) {
                var min = Infinity;
                pool.forEach(function (c) { min = Math.min(min, usage[c.id] || 0); });
                pool = pool.filter(function (c) { return (usage[c.id] || 0) === min; });
            }
            var pick = pool[Math.floor(rand() * pool.length)];
            if (usage) usage[pick.id] = (usage[pick.id] || 0) + 1;
            return pick.id;
        },

        // Todos os pares possiveis (a carta com ela mesma tambem).
        pairs: function (cards) {
            var list = [];
            for (var i = 0; i < cards.length; i++) {
                for (var j = i; j < cards.length; j++) {
                    if (Rules.sameKind(cards[i], cards[j])) list.push([cards[i], cards[j]]);
                }
            }
            return list;
        },

        // Receitas de todos os pares. keep = receitas que ficam como estao
        // (as outras sao sorteadas, em ordem embaralhada).
        generate: function (cards, options) {
            options = options || {};
            var rand = options.rand || Math.random;
            var lowerChance = options.lowerChance === undefined ? _lowerChance : options.lowerChance;
            var keep = options.keep || {};
            var byId = {};
            cards.forEach(function (c) { byId[c.id] = c; });
            var recipes = {};
            var usage = {};
            var todo = [];
            Rules.pairs(cards).forEach(function (pair) {
                var key = pairKey(pair[0].id, pair[1].id);
                var kept = Number(keep[key]) || 0;
                if (kept && byId[kept]) {
                    recipes[key] = kept;
                    usage[kept] = (usage[kept] || 0) + 1;
                } else {
                    todo.push(pair);
                }
            });
            for (var i = todo.length - 1; i > 0; i--) {
                var j = Math.floor(rand() * (i + 1));
                var tmp = todo[i];
                todo[i] = todo[j];
                todo[j] = tmp;
            }
            todo.forEach(function (pair) {
                var id = Rules.roll(cards, pair[0], pair[1], rand, lowerChance, usage);
                if (id) recipes[pairKey(pair[0].id, pair[1].id)] = id;
            });
            return recipes;
        },

        // '' = segue as regras; senao o motivo.
        problem: function (a, b, r) {
            if (!r) return 'missing';
            if (!Rules.sameKind(a, r)) return 'kind';
            if (Rules.rarities(a, b).indexOf(r.rare) < 0) return 'rarity';
            return '';
        }
    };

    //=========================================================================
    // Receitas do jogo (data/DT_CardFusion.json)
    //=========================================================================

    var _recipes = null;
    var _cardList = null;
    var _cardListSource = null;

    function setData(data) {
        var recipes = {};
        var raw = data && data.recipes ? data.recipes : {};
        Object.keys(raw).forEach(function (key) {
            var id = Number(raw[key]) || 0;
            if (id > 0) recipes[key] = id;
        });
        _recipes = recipes;
    }

    function loadRecipes() {
        _recipes = null;
        var xhr = new XMLHttpRequest();
        try {
            xhr.open('GET', 'data/' + FILE);
            xhr.overrideMimeType('application/json');
            xhr.onload = function () {
                var data = {};
                if (xhr.status < 400 && xhr.responseText) {
                    try {
                        data = JSON.parse(xhr.responseText);
                    } catch (e) {
                        console.warn('DT_CardFusion: ' + FILE + ' ilegível (' + e.message + ').');
                    }
                }
                setData(data);
            };
            xhr.onerror = function () {
                setData({});
            };
            xhr.send();
        } catch (e) {
            setData({});
        }
    }

    var _DataManager_loadDatabase = DataManager.loadDatabase;
    DataManager.loadDatabase = function () {
        _DataManager_loadDatabase.call(this);
        loadRecipes();
    };

    var _DataManager_isDatabaseLoaded = DataManager.isDatabaseLoaded;
    DataManager.isDatabaseLoaded = function () {
        return _recipes !== null && _DataManager_isDatabaseLoaded.call(this);
    };

    function cardInfo(item) {
        return { id: item.id, rare: cardRare(item.id), item: isItemCard(item.id) };
    }

    function cardList() {
        if (_cardList && _cardListSource === $dataItems) return _cardList;
        _cardListSource = $dataItems;
        _cardList = ($dataItems || []).filter(isCard).map(cardInfo);
        return _cardList;
    }

    function resultOf(a, b) {
        var A = $dataItems[a];
        var B = $dataItems[b];
        if (!isCard(A) || !isCard(B) || isItemCard(a) !== isItemCard(b)) return 0;
        var key = pairKey(a, b);
        var saved = (_recipes || {})[key];
        if (saved && isCard($dataItems[saved])) return saved;
        return Rules.roll(cardList(), cardInfo(A), cardInfo(B), seeded(key), _lowerChance, null);
    }

    function seenRecipes() {
        if (!$gameSystem._dtFusionSeen) $gameSystem._dtFusionSeen = {};
        return $gameSystem._dtFusionSeen;
    }

    // Tudo o que a tela precisa saber de a + b. reason: '' (pode fundir),
    // kind, copies, missing, none, limit.
    function check(a, b) {
        var out = { ok: false, reason: '', result: 0, known: false, key: pairKey(a, b) };
        var A = $dataItems[a];
        var B = $dataItems[b];
        if (!isCard(A) || !isCard(B)) {
            out.reason = 'missing';
            return out;
        }
        if (isItemCard(a) !== isItemCard(b)) {
            out.reason = 'kind';
            return out;
        }
        if ($gameParty.numItems(A) < (a === b ? 2 : 1) || $gameParty.numItems(B) < 1) out.reason = a === b ? 'copies' : 'missing';
        out.result = resultOf(a, b);
        if (!out.result) {
            out.reason = out.reason || 'none';
            return out;
        }
        out.known = !!seenRecipes()[out.key] || isKnown(out.result);
        var after = ownedCount(out.result) + 1 - (a === out.result ? 1 : 0) - (b === out.result ? 1 : 0);
        if (!out.reason && _limit > 0 && after > _limit) out.reason = 'limit';
        out.ok = !out.reason;
        return out;
    }

    // Consome as duas e entrega o resultado. Devolve o check (com isNew).
    function fuse(a, b) {
        var info = check(a, b);
        if (!info.ok) return info;
        info.isNew = !isKnown(info.result);
        $gameParty.loseItem($dataItems[a], 1);
        $gameParty.loseItem($dataItems[b], 1);
        $gameParty.gainItem($dataItems[info.result], 1);
        seenRecipes()[info.key] = true;
        return info;
    }

    //=========================================================================
    // Limite de copias
    //=========================================================================

    function isLimited(party, item) {
        return _limit > 0 && !party._dtCardMoving && isCard(item);
    }

    var _Game_Party_maxItems = Game_Party.prototype.maxItems;
    Game_Party.prototype.maxItems = function (item) {
        var max = _Game_Party_maxItems.call(this, item);
        if (!isLimited(this, item)) return max;
        return Math.min(max, Math.max(0, _limit - deckCount(this, item.id)));
    };

    // Montar/desmontar deck so muda a carta de lugar. No meio da troca a
    // carta ainda conta no deck e o limite cortaria a que volta.
    if (typeof Game_Party.prototype.changeCard === 'function') {
        var _Game_Party_changeCard = Game_Party.prototype.changeCard;
        Game_Party.prototype.changeCard = function () {
            var moving = this._dtCardMoving;
            this._dtCardMoving = true;
            try {
                return _Game_Party_changeCard.apply(this, arguments);
            } finally {
                this._dtCardMoving = moving;
            }
        };
    }

    var _toastFrame = {};

    function notifyLimit(item) {
        if (!_limitToast || !UI || !UI.pushToast) return;
        // Uma vez por carta por quadro (gainItem de varias unidades).
        var frame = Graphics.frameCount;
        if (_toastFrame[item.id] === frame) return;
        _toastFrame[item.id] = frame;
        UI.pushToast({
            appIcon: _headerIcon,
            appName: 'Cartas',
            icon: item.iconIndex,
            title: 'Limite de cópias',
            name: item.name,
            text: 'Você já tem ' + _limit + ' cópias desta carta.'
        });
    }

    var _Game_Party_gainItem = Game_Party.prototype.gainItem;
    Game_Party.prototype.gainItem = function (item, amount, includeEquip) {
        var watch = amount > 0 && this === $gameParty && isLimited(this, item);
        var before = watch ? this.numItems(item) : 0;
        _Game_Party_gainItem.call(this, item, amount, includeEquip);
        if (watch && this.numItems(item) - before < amount) notifyLimit(item);
    };

    // Save antigo: tira carta repetida do mesmo deck (volta ao inventario) e
    // corta o que passa do limite (primeiro do inventario, depois dos ultimos
    // decks).
    function fixParty(party) {
        if (!party || !party._items) return;
        var decks = party._deck || [];
        var itemCards = party._itemCards || [];
        var total = {};
        var back = function (id) {
            party._items[id] = (party._items[id] || 0) + 1;
        };
        var fits = function (id) {
            return _limit <= 0 || (total[id] || 0) < _limit;
        };
        for (var d = 0; d < Math.max(decks.length, itemCards.length); d++) {
            var deck = decks[d] || [];
            var here = {};
            for (var i = 0; i < deck.length; i++) {
                var id = deck[i];
                if (!id) continue;
                if ((_noRepeat && here[id]) || !fits(id)) {
                    deck[i] = 0;
                    back(id);
                } else {
                    here[id] = true;
                    total[id] = (total[id] || 0) + 1;
                }
            }
            var itemId = itemCards[d];
            if (itemId) {
                if (fits(itemId)) {
                    total[itemId] = (total[itemId] || 0) + 1;
                } else {
                    itemCards[d] = 0;
                    back(itemId);
                }
            }
        }
        if (_limit <= 0) return;
        Object.keys(party._items).forEach(function (key) {
            var id = Number(key);
            if (!isCard($dataItems[id])) return;
            var allowed = Math.max(0, _limit - (total[id] || 0));
            if (party._items[key] > allowed) {
                if (allowed > 0) party._items[key] = allowed;
                else delete party._items[key];
            }
        });
    }

    var _DataManager_extractSaveContents = DataManager.extractSaveContents;
    DataManager.extractSaveContents = function (contents) {
        _DataManager_extractSaveContents.call(this, contents);
        try {
            fixParty($gameParty);
        } catch (e) {
            console.error('DT_CardFusion: falha ao conferir as cartas do save.', e);
        }
    };

    //=========================================================================
    // API (antes da tela: o Criador usa Rules mesmo sem o DTUI)
    //=========================================================================

    window.DTCardFusion = {
        FILE: FILE,
        Rules: Rules,
        pairKey: pairKey,
        seeded: seeded,
        lowerChance: function () { return _lowerChance; },
        limit: function () { return _limit; },
        setData: setData,
        recipes: function () { return _recipes || {}; },
        resultOf: resultOf,
        check: check,
        ownedCount: ownedCount,
        open: function () { return false; }
    };

    if (!UI || !UI.Window_DTMenuHeader || !UI.createMenuBackdrop) {
        console.error('DT_CardFusion: DT_DTerminal e DT_MainMenu precisam estar acima deste plugin (a tela de fusão não abre).');
        return;
    }

    //=========================================================================
    // Helpers de desenho
    //=========================================================================

    var HEADER_H = 84;
    var FOOTER_H = 30;
    var EDGE = 25;
    var GAP = 8;
    var COMMAND_H = 56;
    var INTRO_FRAMES = 32;
    var OUTRO_FRAMES = 18;
    var GOOD = '#9dffb0';
    var CHIP_FILL = 'rgba(255, 255, 255, 0.05)';
    var CHIP_STROKE = 'rgba(255, 255, 255, 0.08)';
    var CHIP_FILL_ON = 'rgba(79, 216, 255, 0.20)';
    var ROW_H = 54;

    function ease(t) {
        t = Math.max(0, Math.min(1, t));
        return 1 - Math.pow(1 - t, 3);
    }

    function hexToRgba(hex, alpha) {
        var m = /^#?([0-9a-f]{6})$/i.exec(String(hex).trim());
        if (!m) return hex;
        var n = parseInt(m[1], 16);
        return 'rgba(' + Math.floor(n / 65536) + ', ' + (Math.floor(n / 256) % 256) + ', ' + (n % 256) + ', ' + alpha + ')';
    }

    function fitFont(bitmap, text, maxWidth, size, min) {
        size = Math.round(size);
        bitmap.fontSize = size;
        while (size > min && bitmap.measureTextWidth(text) > maxWidth) {
            size--;
            bitmap.fontSize = size;
        }
    }

    function wrapLines(bitmap, text, maxWidth) {
        var lines = [];
        var current = '';
        String(text).split(/\s+/).forEach(function (word) {
            if (!word) return;
            var candidate = current ? current + ' ' + word : word;
            if (current && bitmap.measureTextWidth(candidate) > maxWidth) {
                lines.push(current);
                current = word;
            } else {
                current = candidate;
            }
        });
        if (current) lines.push(current);
        return lines;
    }

    function drawStylePill(bitmap, text, x, y, h, color, fontSize, alignRight) {
        return UI.drawPill(bitmap, text, x, y, h, hexToRgba(color, 0.16), color, color, fontSize, alignRight);
    }

    function measurePill(bitmap, text, fontSize) {
        bitmap.fontSize = fontSize;
        return bitmap.measureTextWidth(text) + 20;
    }

    function drawCross(bitmap, cx, cy, size, color) {
        var ctx = bitmap._context;
        ctx.save();
        ctx.strokeStyle = color;
        ctx.lineWidth = 2.5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(cx - size, cy - size);
        ctx.lineTo(cx + size, cy + size);
        ctx.moveTo(cx + size, cy - size);
        ctx.lineTo(cx - size, cy + size);
        ctx.stroke();
        ctx.restore();
        bitmap._setDirty();
    }

    // Faces do DT_CardGame ficam prontas de forma assincrona: a janela
    // guarda as que faltam e se redesenha quando todas carregarem.
    function waitFace(win, bitmap) {
        win._dtWaitFaces = win._dtWaitFaces || [];
        if (win._dtWaitFaces.indexOf(bitmap) < 0) win._dtWaitFaces.push(bitmap);
    }

    function updateFaceWait(win) {
        var list = win._dtWaitFaces;
        if (!list || list.length === 0) return;
        for (var i = 0; i < list.length; i++) {
            if (!list[i]._dtReady) return;
        }
        win._dtWaitFaces = null;
        win.refresh();
    }

    function playSe(name) {
        if (name) AudioManager.playSe({ name: name, volume: 90, pitch: 100, pan: 0 });
    }

    // Brilho pulsando em volta do item selecionado (no lugar do cursor).
    function attachGlow(win) {
        win._dtGlow = new Sprite();
        win._dtGlow.opacity = 0;
        win.addChild(win._dtGlow);
    }

    function updateGlow(win, inset) {
        var glow = win._dtGlow;
        if (!glow) return;
        var index = win.index();
        if (!win.active || !win.visible || index < 0 || index >= win.maxItems() || !win.isOpen()) {
            glow.opacity = 0;
            return;
        }
        var rect = win.itemRect(index);
        if (!glow.bitmap || glow.bitmap.width !== rect.width || glow.bitmap.height !== rect.height) {
            var bitmap = new Bitmap(rect.width, rect.height);
            UI.fillRoundRect(bitmap, inset, inset, rect.width - inset * 2, rect.height - inset * 2, 10, null, UI.ACCENT, 2.5);
            glow.bitmap = bitmap;
        }
        glow.x = win.padding + rect.x;
        glow.y = win.padding + rect.y;
        glow.opacity = 110 + (Math.sin(Graphics.frameCount / 9) + 1) / 2 * 145;
    }

    var _fxCache = {};

    function auraBitmap(color, radius) {
        var key = 'aura:' + color + ':' + radius;
        if (_fxCache[key]) return _fxCache[key];
        var size = radius * 2;
        var bitmap = new Bitmap(size, size);
        var ctx = bitmap._context;
        var grad = ctx.createRadialGradient(radius, radius, 0, radius, radius, radius);
        grad.addColorStop(0, hexToRgba(color, 0.9));
        grad.addColorStop(0.6, hexToRgba(color, 0.45));
        grad.addColorStop(1, hexToRgba(color, 0));
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, size, size);
        bitmap._setDirty();
        _fxCache[key] = bitmap;
        return bitmap;
    }

    function ringBitmap(radius) {
        var key = 'ring:' + radius;
        if (_fxCache[key]) return _fxCache[key];
        var size = radius * 2 + 8;
        var c = size / 2;
        var bitmap = new Bitmap(size, size);
        var ctx = bitmap._context;
        ctx.save();
        ctx.lineWidth = 2;
        ctx.strokeStyle = UI.ACCENT;
        ctx.setLineDash([14, 10]);
        ctx.beginPath();
        ctx.arc(c, c, radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.lineWidth = 1;
        ctx.strokeStyle = UI.ACCENT_SOFT;
        ctx.beginPath();
        ctx.arc(c, c, radius - 12, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
        bitmap._setDirty();
        _fxCache[key] = bitmap;
        return bitmap;
    }

    function starBitmap(color) {
        var key = 'star:' + color;
        if (_fxCache[key]) return _fxCache[key];
        var s = 16;
        var c = s / 2;
        var bitmap = new Bitmap(s, s);
        var ctx = bitmap._context;
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(c, 0);
        ctx.quadraticCurveTo(c, c, s, c);
        ctx.quadraticCurveTo(c, c, c, s);
        ctx.quadraticCurveTo(c, c, 0, c);
        ctx.quadraticCurveTo(c, c, c, 0);
        ctx.fill();
        bitmap._setDirty();
        _fxCache[key] = bitmap;
        return bitmap;
    }

    //=========================================================================
    // Sprite_DTFusionStage — as tres cartas (1 + 2 = resultado) e a fusao:
    // as duas voam para o resultado, ele carrega, vira e brilha na cor da
    // raridade.
    //=========================================================================

    function Sprite_DTFusionStage() {
        this.initialize.apply(this, arguments);
    }

    Sprite_DTFusionStage.prototype = Object.create(Sprite.prototype);
    Sprite_DTFusionStage.prototype.constructor = Sprite_DTFusionStage;

    Sprite_DTFusionStage.prototype.initialize = function (cardW, cardH, slots, radius) {
        Sprite.prototype.initialize.call(this);
        this._cardW = cardW;
        this._cardH = cardH;
        this._slots = slots;
        this._phase = 'idle';
        this._count = 0;
        this._tick = 0;
        this._rare = 0;
        this._face = null;
        this._onDone = null;
        this._mePlayed = false;
        this._shake = 0;
        this._skipLock = 0;
        this._ringSpeed = 0.004;
        this._sparkles = [];
        this._holder = new Sprite();
        this.addChild(this._holder);
        var r = slots[2];
        this._ring = new Sprite(ringBitmap(radius));
        this._ring.anchor.x = 0.5;
        this._ring.anchor.y = 0.5;
        this._ring.x = r.x;
        this._ring.y = r.y;
        this._ring.opacity = 50;
        this._holder.addChild(this._ring);
        this._aura = new Sprite();
        this._aura.anchor.x = 0.5;
        this._aura.anchor.y = 0.5;
        this._aura.x = r.x;
        this._aura.y = r.y;
        this._aura.blendMode = Graphics.BLEND_ADD;
        this._aura.opacity = 0;
        this._radius = radius;
        this._holder.addChild(this._aura);
        this._cards = [];
        for (var i = 0; i < 3; i++) {
            var card = new Sprite();
            card.anchor.x = 0.5;
            card.anchor.y = 0.5;
            this._cards.push(card);
            this._holder.addChild(card);
        }
        this._sparkLayer = new Sprite();
        this._holder.addChild(this._sparkLayer);
        this.resetCards();
    };

    Sprite_DTFusionStage.prototype.resetCards = function () {
        for (var i = 0; i < 3; i++) {
            var card = this._cards[i];
            card.x = this._slots[i].x;
            card.y = this._slots[i].y;
            card.scale.x = 1;
            card.scale.y = 1;
            card.rotation = 0;
            card.setBlendColor([0, 0, 0, 0]);
        }
    };

    Sprite_DTFusionStage.prototype.isBusy = function () {
        return this._phase !== 'idle' && this._phase !== 'hold';
    };

    // views = [{ bitmap, opacity }] para Carta 1, Carta 2 e resultado.
    Sprite_DTFusionStage.prototype.setCards = function (views) {
        if (this.isBusy()) return;
        this._phase = 'idle';
        this.resetCards();
        for (var i = 0; i < 3; i++) {
            this._cards[i].bitmap = views[i].bitmap;
            this._cards[i].opacity = views[i].opacity;
        }
    };

    Sprite_DTFusionStage.prototype.start = function (resultId, onDone) {
        var api = cardApi();
        this._rare = cardRare(resultId);
        this._face = api.faceBitmap(resultId, this._cardW, this._cardH);
        this._onDone = onDone;
        this._mePlayed = false;
        this._skipLock = 8;
        this._aura.bitmap = auraBitmap(rarityColor(this._rare), Math.round(this._radius * 1.15));
        this._cards[2].bitmap = api.backBitmap(this._cardW, this._cardH);
        this._cards[2].opacity = 0;
        this.resetCards();
        this.setPhase('gather');
        playSe(_fuseSe);
    };

    Sprite_DTFusionStage.prototype.setPhase = function (phase) {
        this._phase = phase;
        this._count = 0;
    };

    Sprite_DTFusionStage.prototype.update = function () {
        Sprite.prototype.update.call(this);
        this._tick++;
        this._count++;
        if (this._skipLock > 0) this._skipLock--;
        switch (this._phase) {
        case 'idle': this.updateIdle(); break;
        case 'gather': this.updateGather(); break;
        case 'charge': this.updateCharge(); break;
        case 'flip': this.updateFlip(); break;
        case 'impact': this.updateImpact(); break;
        case 'hold': this.updateHold(); break;
        }
        this._ring.rotation += this._ringSpeed;
        this.updateSparkles();
        this.updateShake();
    };

    Sprite_DTFusionStage.prototype.updateIdle = function () {
        this._ringSpeed = 0.004;
        this._ring.opacity += (50 - this._ring.opacity) * 0.1;
        this._aura.opacity = Math.max(0, this._aura.opacity - 6);
        var bob = Math.round(Math.sin(this._tick / 28) * 3);
        for (var i = 0; i < 3; i++) this._cards[i].y = this._slots[i].y + (i === 2 ? -bob : bob);
    };

    // As duas cartas voam para o resultado, encolhem e viram luz.
    Sprite_DTFusionStage.prototype.updateGather = function () {
        var duration = 34;
        var t = Math.min(this._count / duration, 1);
        var e = t * t * (3 - 2 * t);
        var r = this._slots[2];
        for (var i = 0; i < 2; i++) {
            var card = this._cards[i];
            var s = this._slots[i];
            card.x = s.x + (r.x - s.x) * e;
            card.y = s.y + (r.y - s.y) * e - Math.sin(e * Math.PI) * 28;
            var scale = 1 - 0.5 * e;
            card.scale.x = scale;
            card.scale.y = scale;
            card.rotation = (i === 0 ? 1 : -1) * e * 0.5;
            card.setBlendColor([255, 255, 255, Math.floor(230 * e)]);
            card.opacity = 255 * (1 - Math.max(0, (t - 0.75) / 0.25));
        }
        this._cards[2].opacity = 255 * Math.max(0, (t - 0.6) / 0.4);
        this._aura.opacity = Math.round(this.auraPeak() * 0.6 * e);
        this._ringSpeed = 0.004 + 0.05 * e;
        this._ring.opacity = 50 + 150 * e;
        if (t >= 1) {
            this._cards[0].opacity = 0;
            this._cards[1].opacity = 0;
            this._cards[2].opacity = 255;
            this.burst(6);
            this.setPhase('charge');
        }
    };

    // O resultado (ainda virado) treme cada vez mais.
    Sprite_DTFusionStage.prototype.updateCharge = function () {
        var duration = 30;
        var t = Math.min(this._count / duration, 1);
        var card = this._cards[2];
        var r = this._slots[2];
        var amp = 1 + 5 * t;
        card.x = r.x + Math.round((Math.random() * 2 - 1) * amp);
        card.y = r.y + Math.round((Math.random() * 2 - 1) * amp * 0.5);
        var scale = 1 + 0.05 * t;
        card.scale.x = scale;
        card.scale.y = scale;
        this._ringSpeed = 0.054 + 0.04 * t;
        this._ring.opacity = 200 + 30 * t;
        this._aura.opacity = Math.round(this.auraPeak() * (0.6 + 0.4 * t));
        if (t >= 1) {
            card.x = r.x;
            card.y = r.y;
            this.setPhase('flip');
        }
    };

    Sprite_DTFusionStage.prototype.auraPeak = function () {
        return Math.min(255, 110 + this._rare * 48);
    };

    // Vira no meio; se a frente ainda nao carregou, espera um pouco.
    Sprite_DTFusionStage.prototype.updateFlip = function () {
        var half = 12;
        var base = 1.05;
        var card = this._cards[2];
        if (this._count <= half) {
            card.scale.x = Math.max(0.02, base * (1 - this._count / half));
            return;
        }
        if (card.bitmap !== this._face) {
            this._waitFace = (this._waitFace || 0) + 1;
            if (!this._face._dtReady && this._waitFace < 120) {
                this._count = half;
                return;
            }
            this._waitFace = 0;
            card.bitmap = this._face;
            playSe(_flipSe);
        }
        card.scale.x = base * Math.min(1, (this._count - half) / half);
        if (this._count >= half * 2) this.startImpact();
    };

    Sprite_DTFusionStage.prototype.startImpact = function () {
        this.setPhase('impact');
        this.playMe();
        this.burst(6 + this._rare * 8);
        if (this._rare >= 2) this._shake = 10 + this._rare * 4;
    };

    Sprite_DTFusionStage.prototype.playMe = function () {
        if (this._mePlayed) return;
        this._mePlayed = true;
        var name = this._rare >= _rareMeFrom ? _rareMe : _revealMe;
        if (name) AudioManager.playMe({ name: name, volume: 90, pitch: 100, pan: 0 });
    };

    Sprite_DTFusionStage.prototype.updateImpact = function () {
        var duration = 24;
        var t = Math.min(this._count / duration, 1);
        var card = this._cards[2];
        var pop = Math.sin(t * Math.PI) * 0.12;
        card.scale.x = 1 + pop;
        card.scale.y = 1 + pop;
        card.setBlendColor([255, 255, 255, Math.floor(255 * (1 - t))]);
        this._ring.scale.x = 1 + 0.25 * t;
        this._ring.scale.y = 1 + 0.25 * t;
        this._ring.opacity = 230 * (1 - t) + 50 * t;
        this._ringSpeed = 0.09 * (1 - t) + 0.004 * t;
        this._aura.opacity = Math.round(this.auraPeak() * (1 + 0.4 * Math.sin(t * Math.PI)));
        if (t >= 1) this.finish();
    };

    Sprite_DTFusionStage.prototype.updateHold = function () {
        var card = this._cards[2];
        card.y = this._slots[2].y + Math.round(Math.sin(this._tick / 28) * 4);
        var pulse = 0.85 + Math.sin(this._tick * 0.08) * 0.15;
        this._aura.opacity = Math.round(this.auraPeak() * 0.85 * pulse);
        this._ring.opacity += (50 - this._ring.opacity) * 0.1;
    };

    Sprite_DTFusionStage.prototype.finish = function () {
        var card = this._cards[2];
        card.bitmap = this._face;
        card.opacity = 255;
        card.setBlendColor([0, 0, 0, 0]);
        card.scale.x = 1;
        card.scale.y = 1;
        card.x = this._slots[2].x;
        this._cards[0].opacity = 0;
        this._cards[1].opacity = 0;
        this._ring.scale.x = 1;
        this._ring.scale.y = 1;
        this._ringSpeed = 0.004;
        this.setPhase('hold');
        var callback = this._onDone;
        this._onDone = null;
        if (callback) callback();
    };

    // Pular: vai direto para a carta revelada (a fusao ja foi feita).
    Sprite_DTFusionStage.prototype.skip = function () {
        if (!this.isBusy() || this._skipLock > 0) return;
        if (this._phase !== 'impact') {
            playSe(_flipSe);
            this.playMe();
            this.burst(6 + this._rare * 8);
        }
        this._shake = 0;
        this.finish();
    };

    Sprite_DTFusionStage.prototype.burst = function (count) {
        var color = rarityColor(this._rare);
        var r = this._slots[2];
        for (var i = 0; i < count; i++) {
            var star = new Sprite(starBitmap(color));
            star.anchor.x = 0.5;
            star.anchor.y = 0.5;
            star.blendMode = Graphics.BLEND_ADD;
            star.x = r.x;
            star.y = r.y;
            var angle = Math.random() * Math.PI * 2;
            var speed = 2 + Math.random() * (3 + this._rare);
            star._vx = Math.cos(angle) * speed;
            star._vy = Math.sin(angle) * speed;
            star._life = star._maxLife = 30 + Math.floor(Math.random() * 20);
            var scale = 0.5 + Math.random() * 0.8;
            star.scale.x = scale;
            star.scale.y = scale;
            this._sparkLayer.addChild(star);
            this._sparkles.push(star);
        }
    };

    Sprite_DTFusionStage.prototype.updateSparkles = function () {
        for (var i = this._sparkles.length - 1; i >= 0; i--) {
            var star = this._sparkles[i];
            star.x += star._vx;
            star.y += star._vy;
            star._vx *= 0.95;
            star._vy = star._vy * 0.95 + 0.05;
            star.rotation += 0.1;
            star._life--;
            star.opacity = 255 * Math.max(0, star._life / star._maxLife);
            if (star._life <= 0) {
                this._sparkLayer.removeChild(star);
                this._sparkles.splice(i, 1);
            }
        }
    };

    Sprite_DTFusionStage.prototype.updateShake = function () {
        if (this._shake > 0) {
            this._shake--;
            var power = 2 + this._rare;
            this._holder.x = Math.round((Math.random() * 2 - 1) * power);
            this._holder.y = Math.round((Math.random() * 2 - 1) * power * 0.6);
        } else {
            this._holder.x = 0;
            this._holder.y = 0;
        }
    };

    //=========================================================================
    // Window_DTFusionStage — Carta 1 + Carta 2 = resultado, nomes e situacao
    //=========================================================================

    var CARD_TOP = 30;
    var INFO_H = 150;
    var SYMBOL_W = 28;
    var SLOT_LABELS = ['CARTA 1', 'CARTA 2', 'RESULTADO'];

    function Window_DTFusionStage() {
        this.initialize.apply(this, arguments);
    }

    Window_DTFusionStage.prototype = Object.create(UI.Window_DTPanel.prototype);
    Window_DTFusionStage.prototype.constructor = Window_DTFusionStage;

    Window_DTFusionStage.prototype.initialize = function (x, y, width, height) {
        this._a = 0;
        this._b = 0;
        this._previewSlot = -1;
        this._info = null;
        this._done = null;
        this._busy = false;
        this._viewKey = '';
        UI.Window_DTPanel.prototype.initialize.call(this, x, y, width, height);
        this.computeLayout();
        this.createStage();
        this.refresh();
    };

    Window_DTFusionStage.prototype.computeLayout = function () {
        var cw = this.contentsWidth();
        var ch = this.contentsHeight();
        var w = Math.floor(Math.min((cw - 24 - SYMBOL_W * 2) / 3, (ch - CARD_TOP - INFO_H) / 1.5));
        w = Math.max(48, w);
        var h = Math.round(w * 1.5);
        var total = w * 3 + SYMBOL_W * 2;
        var x0 = Math.floor((cw - total) / 2);
        this._cardW = w;
        this._cardH = h;
        this._slotX = [0, 1, 2].map(function (i) {
            return x0 + i * (w + SYMBOL_W);
        });
    };

    Window_DTFusionStage.prototype.createStage = function () {
        var w = this._cardW;
        var h = this._cardH;
        var slots = this._slotX.map(function (x) {
            return { x: x + w / 2, y: CARD_TOP + h / 2 };
        });
        var radius = Math.round(Math.min(h / 2 + 6, w / 2 + SYMBOL_W));
        this._stage = new Sprite_DTFusionStage(w, h, slots, radius);
        this._stage.x = this.padding;
        this._stage.y = this.padding;
        this.addChild(this._stage);
    };

    Window_DTFusionStage.prototype.isBusy = function () {
        return this._busy;
    };

    // previewSlot: 0/1 = carta ainda so com o cursor em cima (mais apagada).
    Window_DTFusionStage.prototype.setCards = function (a, b, previewSlot) {
        if (this._busy || this._done) return;
        var key = a + '|' + b + '|' + previewSlot + '|' + cardApi().style();
        if (key === this._viewKey) return;
        this._viewKey = key;
        this._a = a;
        this._b = b;
        this._previewSlot = previewSlot;
        this._info = a && b ? check(a, b) : null;
        this.updateStageCards();
        this.refresh();
    };

    Window_DTFusionStage.prototype.updateStageCards = function () {
        var api = cardApi();
        var w = this._cardW;
        var h = this._cardH;
        var info = this._info;
        var views = [this._a, this._b].map(function (id, i) {
            if (!id) return { bitmap: api.emptyBitmap(w, h, 'Carta ' + (i + 1)), opacity: 200 };
            return { bitmap: api.faceBitmap(id, w, h), opacity: this._previewSlot === i ? 150 : 255 };
        }, this);
        var result;
        if (!info || !info.result) {
            result = { bitmap: api.emptyBitmap(w, h, '?'), opacity: 160 };
        } else if (info.known) {
            result = { bitmap: api.faceBitmap(info.result, w, h), opacity: this._previewSlot >= 0 ? 150 : 255 };
        } else {
            result = { bitmap: api.backBitmap(w, h), opacity: this._previewSlot >= 0 ? 150 : 255 };
        }
        views.push(result);
        this._stage.setCards(views);
    };

    Window_DTFusionStage.prototype.startFusion = function (done, onReveal) {
        this._busy = true;
        this._done = done;
        this.refresh();
        var win = this;
        this._stage.start(done.result, function () {
            win._busy = false;
            win.refresh();
            if (onReveal) onReveal();
        });
    };

    Window_DTFusionStage.prototype.skipFusion = function () {
        this._stage.skip();
    };

    // Depois do "Confirmar: continuar".
    Window_DTFusionStage.prototype.clearDone = function () {
        this._done = null;
        this._viewKey = '';
        this.setCards(0, 0, -1);
    };

    Window_DTFusionStage.prototype.refresh = function () {
        var c = this.contents;
        if (!c) return;
        c.clear();
        this.drawPanel();
        UI.drawCorners(c, 4, 4, c.width - 8, c.height - 8, 14, UI.ACCENT);
        this.drawSlotsBack();
        if (this._done) {
            this.drawDone();
        } else {
            this.drawNames();
            this.drawStatus();
        }
        this.resetFontSettings();
    };

    Window_DTFusionStage.prototype.drawSlotsBack = function () {
        var c = this.contents;
        var w = this._cardW;
        var h = this._cardH;
        var x = 12;
        var y = CARD_TOP - 8;
        var bw = c.width - 24;
        var bh = h + 16;
        UI.fillRoundRect(c, x, y, bw, bh, 10, 'rgba(6, 12, 26, 0.55)', 'rgba(79, 216, 255, 0.14)', 1);
        for (var gx = x + 16; gx < x + bw - 4; gx += 16) c.fillRect(gx, y + 2, 1, bh - 4, 'rgba(79, 216, 255, 0.05)');
        for (var gy = y + 16; gy < y + bh - 4; gy += 16) c.fillRect(x + 2, gy, bw - 4, 1, 'rgba(79, 216, 255, 0.05)');
        c.fontSize = 12;
        SLOT_LABELS.forEach(function (label, i) {
            c.textColor = i === 2 ? UI.GOLD_TEXT || UI.GOLD : UI.ACCENT;
            c.drawText(label, this._slotX[i], 2, w, 18, 'center');
        }, this);
        c.fontSize = 30;
        c.textColor = UI.MUTED;
        var my = CARD_TOP + h / 2 - 20;
        c.drawText('+', this._slotX[0] + w, my, SYMBOL_W, 40, 'center');
        c.drawText('=', this._slotX[1] + w, my, SYMBOL_W, 40, 'center');
    };

    // Nome e raridade embaixo de cada carta.
    Window_DTFusionStage.prototype.drawNames = function () {
        var c = this.contents;
        var w = this._cardW;
        var y = CARD_TOP + this._cardH + 12;
        var info = this._info;
        var ids = [this._a, this._b, info && info.result && info.known ? info.result : 0];
        ids.forEach(function (id, i) {
            var x = this._slotX[i] - 6;
            var nw = w + 12;
            if (i === 2 && info && info.result && !info.known) {
                c.fontSize = 15;
                c.textColor = UI.MUTED;
                c.drawText('???', x, y, nw, 22, 'center');
                this.drawRarePill(cardRare(info.result), x, y + 24, nw);
                return;
            }
            if (!id) return;
            var name = cardName(id);
            fitFont(c, name, nw, 15, 11);
            c.textColor = this._previewSlot === i || (i === 2 && this._previewSlot >= 0) ? '#c9d6e3' : '#ffffff';
            c.drawText(name, x, y, nw, 22, 'center');
            this.drawRarePill(cardRare(id), x, y + 24, nw);
        }, this);
    };

    Window_DTFusionStage.prototype.drawRarePill = function (rare, x, y, w) {
        var c = this.contents;
        var text = rarityName(rare).toUpperCase();
        var pw = measurePill(c, text, 11);
        drawStylePill(c, text, x + Math.floor((w - pw) / 2), y, 18, rarityColor(rare), 11, false);
    };

    // Caixa embaixo: o que falta escolher, o resultado ou por que nao da.
    Window_DTFusionStage.prototype.statusLines = function () {
        var a = this._a;
        var b = this._b;
        var info = this._info;
        if (!a || this._previewSlot === 0) return { title: 'Escolha duas cartas', text: 'As duas cartas são consumidas na fusão.', color: '#ffffff' };
        if (!b) {
            return {
                title: 'Escolha a segunda carta',
                text: isItemCard(a) ? 'Carta de item só funde com carta de item.' : 'Carta de Digimon só funde com carta de Digimon.',
                color: '#ffffff'
            };
        }
        switch (info.reason) {
        case 'kind':
            return { title: 'Tipos diferentes', text: 'Carta de item só funde com carta de item.', color: UI.POWER };
        case 'copies':
            return { title: 'Falta uma cópia', text: 'Para fundir ' + cardName(a) + ' com ela mesma, tenha 2 cópias no inventário.', color: UI.POWER };
        case 'missing':
        case 'none':
            return { title: 'Sem resultado', text: 'Estas cartas não têm fusão.', color: UI.POWER };
        case 'limit':
            return { title: 'Limite de cópias', text: 'Você já tem ' + _limit + ' cópias de ' + cardName(info.result) + '.', color: UI.POWER };
        }
        if (!info.known) return { title: 'Resultado desconhecido', text: 'Faça a fusão para descobrir a carta.', color: '#ffffff' };
        var count = ownedCount(info.result);
        return {
            title: cardName(info.result),
            text: count > 0 ? 'x' + count + ' na coleção' : 'Nenhuma na coleção agora',
            color: '#ffffff'
        };
    };

    Window_DTFusionStage.prototype.drawStatus = function () {
        var c = this.contents;
        var L = 12;
        var y = CARD_TOP + this._cardH + 62;
        var h = Math.min(74, c.height - y - 8);
        if (h < 40) return;
        var s = this.statusLines();
        var bad = s.color === UI.POWER;
        UI.fillRoundRect(c, L, y, c.width - L * 2, h, 10, bad ? 'rgba(255, 122, 122, 0.10)' : CHIP_FILL, bad ? hexToRgba(UI.POWER, 0.45) : CHIP_STROKE, 1.5);
        fitFont(c, s.title, c.width - L * 2 - 24, 20, 14);
        c.textColor = s.color;
        c.drawText(s.title, L + 12, y + 8, c.width - L * 2 - 24, 28, 'center');
        c.fontSize = 14;
        c.textColor = UI.MUTED;
        wrapLines(c, s.text, c.width - L * 2 - 24).slice(0, 2).forEach(function (line, i) {
            c.drawText(line, L + 12, y + 38 + i * 18, c.width - L * 2 - 24, 18, 'center');
        });
    };

    Window_DTFusionStage.prototype.drawDone = function () {
        var c = this.contents;
        var L = 12;
        var y = CARD_TOP + this._cardH + 14;
        var cw = c.width - L * 2;
        var d = this._done;
        if (this._busy) {
            c.fontSize = 20;
            c.textColor = UI.ACCENT;
            c.drawText('Fundindo...', L, y + 30, cw, 30, 'center');
            return;
        }
        var rare = rarityName(cardRare(d.result)).toUpperCase();
        var w1 = measurePill(c, rare, 12);
        var w2 = d.isNew ? measurePill(c, 'NOVA!', 12) : 0;
        var total = w1 + (w2 ? 6 + w2 : 0);
        var px = L + Math.floor((cw - total) / 2);
        drawStylePill(c, rare, px, y, 22, rarityColor(cardRare(d.result)), 12, false);
        if (w2) drawStylePill(c, 'NOVA!', px + w1 + 6, y, 22, GOOD, 12, false);
        var name = cardName(d.result);
        fitFont(c, name, cw, 24, 15);
        c.textColor = '#ffffff';
        c.drawText(name, L, y + 28, cw, 32, 'center');
        c.fontSize = 14;
        c.textColor = UI.MUTED;
        c.drawText(d.isNew ? 'Carta nova na coleção!' : 'x' + ownedCount(d.result) + ' na coleção', L, y + 62, cw, 20, 'center');
        c.textColor = UI.ACCENT;
        c.drawText(cardName(this._a) + ' + ' + cardName(this._b), L, y + 86, cw, 20, 'center');
    };

    //=========================================================================
    // Window_DTFusionList — cartas do inventario
    //=========================================================================

    function Window_DTFusionList() {
        this.initialize.apply(this, arguments);
    }

    Window_DTFusionList.prototype = Object.create(Window_Selectable.prototype);
    Window_DTFusionList.prototype.constructor = Window_DTFusionList;

    Window_DTFusionList.prototype.initialize = function (x, y, width, height) {
        this._data = [];
        this._first = 0;
        Window_Selectable.prototype.initialize.call(this, x, y, width, height);
        UI.skinWindow(this);
        attachGlow(this);
        this.refresh();
    };

    Window_DTFusionList.prototype.standardPadding = function () {
        return 10;
    };

    Window_DTFusionList.prototype.maxItems = function () {
        return this._data ? this._data.length : 0;
    };

    Window_DTFusionList.prototype.itemHeight = function () {
        return ROW_H;
    };

    Window_DTFusionList.prototype.item = function (index) {
        var id = this._data[index === undefined ? this.index() : index];
        return id || 0;
    };

    Window_DTFusionList.prototype.setFirst = function (id) {
        if (this._first === id) return;
        this._first = id;
        this.refresh();
    };

    Window_DTFusionList.prototype.makeItemList = function () {
        this._data = $gameParty.items().filter(isCard).map(function (item) {
            return item.id;
        }).sort(function (x, y) {
            return x - y;
        });
    };

    // '' = pode escolher; senao o selo do motivo.
    Window_DTFusionList.prototype.blockReason = function (id) {
        if (!this._first) return '';
        var info = check(this._first, id);
        if (info.reason === 'kind') return 'OUTRO TIPO';
        if (info.reason === 'copies') return 'SÓ 1 CÓPIA';
        if (info.reason === 'limit') return 'JÁ TEM ' + _limit;
        if (info.reason) return 'SEM FUSÃO';
        return '';
    };

    Window_DTFusionList.prototype.isEnabled = function (id) {
        return !!id && !this.blockReason(id);
    };

    Window_DTFusionList.prototype.isCurrentItemEnabled = function () {
        return this.isEnabled(this.item());
    };

    Window_DTFusionList.prototype.updateCursor = function () {
        this.setCursorRect(0, 0, 0, 0);
    };

    Window_DTFusionList.prototype.update = function () {
        Window_Selectable.prototype.update.call(this);
        updateGlow(this, 2);
        updateFaceWait(this);
    };

    Window_DTFusionList.prototype.select = function (index) {
        var last = this.index();
        Window_Selectable.prototype.select.call(this, index);
        if (last === index || !this.contents) return;
        if (last >= 0 && last < this.maxItems()) this.redrawItem(last);
        if (index >= 0 && index < this.maxItems()) this.redrawItem(index);
    };

    Window_DTFusionList.prototype.refresh = function () {
        this.makeItemList();
        this.createContents();
        this._dtWaitFaces = null;
        this.drawAllItems();
        if (this.maxItems() === 0) this.drawEmpty();
        if (this.index() >= this.maxItems()) this.select(this.maxItems() - 1);
    };

    Window_DTFusionList.prototype.drawEmpty = function () {
        var c = this.contents;
        c.fontSize = 16;
        c.textColor = '#ffffff';
        c.drawText('Nenhuma carta no inventário', 0, 30, c.width, 24, 'center');
        c.fontSize = 13;
        c.textColor = UI.MUTED;
        wrapLines(c, 'Cartas montadas nos decks não entram na fusão.', c.width - 30).forEach(function (line, i) {
            c.drawText(line, 15, 58 + i * 18, c.width - 30, 18, 'center');
        });
        this.resetFontSettings();
    };

    Window_DTFusionList.prototype.drawItem = function (index) {
        var id = this._data[index];
        if (!id) return;
        var rect = this.itemRect(index);
        var c = this.contents;
        var api = cardApi();
        var selected = index === this.index();
        var x = rect.x + 2;
        var y = rect.y + 3;
        var w = rect.width - 4;
        var h = rect.height - 6;
        var reason = this.blockReason(id);
        var isFirst = id === this._first;
        UI.fillRoundRect(c, x, y, w, h, 10, selected ? CHIP_FILL_ON : CHIP_FILL, isFirst ? UI.ACCENT : (selected ? UI.ACCENT_SOFT : CHIP_STROKE), 1.5);
        c.paintOpacity = reason ? 115 : 255;
        var face = api.faceBitmap(id, 28, 42);
        if (face._dtReady) {
            c.blt(face, 0, 0, face.width, face.height, x + 10, y + Math.floor((h - 42) / 2));
        } else {
            waitFace(this, face);
        }
        var tx = x + 50;
        var right = x + w - 12;
        var qty = 'x' + $gameParty.numItems($dataItems[id]);
        c.fontSize = 16;
        c.textColor = UI.ACCENT;
        var qw = c.measureTextWidth(qty);
        c.drawText(qty, right - qw, y, qw, h, 'right');
        right -= qw + 10;
        if (reason) right -= drawStylePill(c, reason, right, y + (h - 20) / 2, 20, UI.POWER, 10, true) + 8;
        var name = cardName(id);
        var nameW = Math.max(40, right - tx - 4);
        fitFont(c, name, nameW, 17, 12);
        c.textColor = selected ? '#ffffff' : '#d8e4f0';
        c.drawText(name, tx, y + 2, nameW, 24);
        var rare = cardRare(id);
        var pw = drawStylePill(c, rarityName(rare).toUpperCase(), tx, y + 27, 16, rarityColor(rare), 10, false);
        if (this._first && !reason) {
            var info = check(this._first, id);
            var label = '→ ' + (info.known ? cardName(info.result) : '???');
            var lx = tx + pw + 8;
            fitFont(c, label, Math.max(20, right - lx), 13, 10);
            c.textColor = info.known ? UI.GOLD_TEXT || UI.GOLD : UI.MUTED;
            c.drawText(label, lx, y + 24, Math.max(20, right - lx), 22);
        }
        c.paintOpacity = 255;
        this.resetFontSettings();
    };

    //=========================================================================
    // Window_DTFusionCommand — Fundir / Trocar / Sair
    //=========================================================================

    var COMMAND_WIDTHS = [0.46, 0.30, 0.24];

    function Window_DTFusionCommand() {
        this.initialize.apply(this, arguments);
    }

    Window_DTFusionCommand.prototype = Object.create(Window_Command.prototype);
    Window_DTFusionCommand.prototype.constructor = Window_DTFusionCommand;

    Window_DTFusionCommand.prototype.initialize = function (x, y, width, height) {
        this._dtW = width;
        this._dtH = height;
        this._canFuse = false;
        Window_Command.prototype.initialize.call(this, x, y);
        UI.skinWindow(this);
        attachGlow(this);
    };

    Window_DTFusionCommand.prototype.windowWidth = function () {
        return this._dtW;
    };

    Window_DTFusionCommand.prototype.windowHeight = function () {
        return this._dtH;
    };

    Window_DTFusionCommand.prototype.standardPadding = function () {
        return 10;
    };

    Window_DTFusionCommand.prototype.maxCols = function () {
        return 3;
    };

    Window_DTFusionCommand.prototype.setCanFuse = function (value) {
        if (this._canFuse === value) return;
        this._canFuse = value;
        this.refresh();
    };

    Window_DTFusionCommand.prototype.makeCommandList = function () {
        this.addCommand('Fundir', 'fuse', this._canFuse);
        this.addCommand('Trocar', 'swap');
        this.addCommand('Sair', 'exit');
    };

    Window_DTFusionCommand.prototype.itemRect = function (index) {
        var inner = this.contentsWidth() - GAP * (COMMAND_WIDTHS.length - 1);
        var x = 0;
        for (var i = 0; i < index; i++) x += Math.floor(inner * COMMAND_WIDTHS[i]) + GAP;
        var w = index === COMMAND_WIDTHS.length - 1 ? this.contentsWidth() - x : Math.floor(inner * COMMAND_WIDTHS[index]);
        return new Rectangle(x, 0, w, this.contentsHeight());
    };

    Window_DTFusionCommand.prototype.updateCursor = function () {
        this.setCursorRect(0, 0, 0, 0);
    };

    Window_DTFusionCommand.prototype.update = function () {
        Window_Command.prototype.update.call(this);
        updateGlow(this, 2);
    };

    Window_DTFusionCommand.prototype.select = function (index) {
        var last = this.index();
        Window_Command.prototype.select.call(this, index);
        if (last === index || !this.contents) return;
        if (last >= 0 && last < this.maxItems()) this.redrawItem(last);
        if (index >= 0 && index < this.maxItems()) this.redrawItem(index);
    };

    // A cena toca o SE da fusao no lugar do OK.
    Window_DTFusionCommand.prototype.playOkSound = function () {
        if (this.currentSymbol() !== 'fuse') Window_Command.prototype.playOkSound.call(this);
    };

    Window_DTFusionCommand.prototype.drawItem = function (index) {
        var rect = this.itemRect(index);
        var c = this.contents;
        var selected = index === this.index() && this.active;
        var enabled = this.isCommandEnabled(index);
        var symbol = this.commandSymbol(index);
        var name = this.commandName(index);
        UI.fillRoundRect(c, rect.x + 2, rect.y + 2, rect.width - 4, rect.height - 4, 10,
            selected ? CHIP_FILL_ON : CHIP_FILL, selected ? UI.ACCENT_SOFT : CHIP_STROKE, 1.5);
        c.paintOpacity = enabled && this.active ? 255 : 120;
        var iconSize = 22;
        var cy = rect.y + (rect.height - iconSize) / 2;
        c.fontSize = 16;
        c.textColor = selected ? '#ffffff' : '#d8e4f0';
        var lw = c.measureTextWidth(name);
        var icon = symbol === 'fuse' ? _fuseIcon : 0;
        var hasMark = icon > 0 || symbol === 'exit';
        var gx = rect.x + Math.floor((rect.width - ((hasMark ? iconSize + 8 : 0) + lw)) / 2);
        if (symbol === 'exit') {
            drawCross(c, gx + iconSize / 2, rect.y + rect.height / 2, 6, UI.MUTED);
        } else if (icon > 0) {
            UI.drawIconScaled(c, icon, gx, cy, iconSize);
        }
        c.drawText(name, gx + (hasMark ? iconSize + 8 : 0), rect.y, lw + 4, rect.height);
        c.paintOpacity = 255;
        this.resetFontSettings();
    };

    Window_DTFusionCommand.prototype.activate = function () {
        Window_Command.prototype.activate.call(this);
        this.refresh();
    };

    Window_DTFusionCommand.prototype.deactivate = function () {
        Window_Command.prototype.deactivate.call(this);
        if (this.contents) this.refresh();
    };

    //=========================================================================
    // Moldura das telas DT: fundo, cabecalho, rodape com dica, varredura e
    // animacoes de entrada/saida (como no DT_CardGacha)
    //=========================================================================

    function makeLayout() {
        var w = Graphics.boxWidth;
        var h = Graphics.boxHeight;
        var footerY = h - FOOTER_H - 8;
        var bodyY = 12 + HEADER_H - 9 + GAP;
        var bodyH = footerY - 6 - bodyY;
        var innerW = w - EDGE * 2;
        var leftW = Math.floor((innerW - GAP) * 0.56);
        var rightX = EDGE + leftW + GAP;
        var stageH = bodyH - COMMAND_H - GAP;
        return {
            stage: { x: EDGE, y: bodyY, w: leftW, h: stageH },
            command: { x: EDGE, y: bodyY + stageH + GAP, w: leftW, h: COMMAND_H },
            list: { x: rightX, y: bodyY, w: w - EDGE - rightX, h: bodyH },
            footer: { x: EDGE, y: footerY, w: innerW, h: FOOTER_H }
        };
    }

    // Janelas com skinWindow desenham o painel 3 px para dentro; as
    // Window_DTPanel, 9 px.
    function skinRect(p) {
        return { x: p.x - 3, y: p.y - 3, w: p.w + 6, h: p.h + 6 };
    }

    function panelRect(p) {
        return { x: p.x - 9, y: p.y - 9, w: p.w + 18, h: p.h + 18 };
    }

    function createChrome(scene, info) {
        scene._dtFrame = 0;
        scene._dtFade = 0;
        scene._dtOutro = null;
        scene._dtHintText = null;
        scene._dtHeaderKey = null;
        var index = scene.getChildIndex(scene._windowLayer);
        scene._dtDimmer = UI.createMenuBackdrop();
        scene.addChildAt(scene._dtDimmer, index++);
        scene._dtHeader = new UI.Window_DTMenuHeader(16, 12, Graphics.boxWidth - 32, HEADER_H, info);
        scene._dtHeader.alpha = 0;
        scene.addChildAt(scene._dtHeader, index++);
        var f = scene._dtLayout.footer;
        scene._dtFooter = new Sprite(new Bitmap(f.w, f.h));
        scene._dtFooter.x = f.x;
        scene._dtFooter.y = f.y;
        scene._dtFooter.opacity = 0;
        scene.addChildAt(scene._dtFooter, index++);
        scene._dtFooterDot = UI.createDotSprite(UI.ACCENT);
        scene._dtFooterDot.x = f.x + 18;
        scene._dtFooterDot.y = f.y + f.h / 2;
        scene._dtFooterDot.opacity = 0;
        scene.addChildAt(scene._dtFooterDot, index++);
        var bmp = new Bitmap(Graphics.boxWidth, 24);
        bmp.gradientFillRect(0, 0, bmp.width, 12, 'rgba(79, 216, 255, 0)', 'rgba(79, 216, 255, 0.35)', true);
        bmp.gradientFillRect(0, 12, bmp.width, 12, 'rgba(79, 216, 255, 0.35)', 'rgba(79, 216, 255, 0)', true);
        scene._dtScanline = new Sprite(bmp);
        scene._dtScanline.opacity = 0;
        scene.addChild(scene._dtScanline);
    }

    // Janela que entra deslizando (dx) e sai para o mesmo lado.
    function addSlide(scene, win, dx, delay) {
        scene._dtSlides = scene._dtSlides || [];
        win._dtBaseX = win.x;
        win._dtOutroDir = dx < 0 ? -1 : 1;
        win.alpha = 0;
        scene._dtSlides.push({ win: win, x: win.x, dx: dx, delay: delay });
    }

    function setHint(scene, text) {
        if (scene._dtHintText === text) return;
        scene._dtHintText = text;
        var bmp = scene._dtFooter.bitmap;
        bmp.clear();
        UI.fillRoundRect(bmp, 1, 1, bmp.width - 2, bmp.height - 2, bmp.height / 2 - 1, 'rgba(8, 16, 34, 0.80)', UI.ACCENT_SOFT, 1.5);
        bmp.fontSize = 13;
        bmp.textColor = UI.ACCENT;
        bmp.drawText('D-TERMINAL OS', 34, 0, 160, bmp.height);
        bmp.fontSize = 14;
        bmp.textColor = UI.MUTED;
        bmp.drawText(text, 150, 0, bmp.width - 170, bmp.height, 'center');
    }

    function updateChrome(scene, hint) {
        if (!scene._dtHeader) return;
        scene._dtFrame++;
        if (scene._dtOutro !== null) {
            updateOutro(scene);
        } else {
            updateIntro(scene);
        }
        var key = scene.dtHeaderKey ? scene.dtHeaderKey() : '';
        if (key !== scene._dtHeaderKey) {
            scene._dtHeaderKey = key;
            scene._dtHeader.refresh();
        }
        setHint(scene, hint);
        scene._dtFooterDot.opacity = (110 + (Math.sin(Graphics.frameCount / 10) + 1) / 2 * 145) * scene._dtFade;
    }

    function updateIntro(scene) {
        var f = scene._dtFrame;
        if (f > INTRO_FRAMES + 20) return;
        var e0 = ease(f / 14);
        scene._dtHeader.alpha = e0;
        scene._dtFooter.opacity = 255 * e0;
        scene._dtFade = e0;
        (scene._dtSlides || []).forEach(function (s) {
            var e = ease((f - s.delay) / 18);
            s.win.x = s.x + Math.round((1 - e) * s.dx);
            s.win.alpha = e;
        });
        var line = scene._dtScanline;
        var t = f / INTRO_FRAMES;
        line.y = -24 + t * (Graphics.boxHeight + 24);
        line.opacity = t < 1 ? 255 * (1 - t) : 0;
    }

    // Saida: o inverso da entrada. O SceneManager so troca de cena quando
    // isBusy() volta a false.
    function startOutro(scene) {
        if (!scene._dtHeader || scene._dtOutro !== null) return;
        scene._dtOutro = 0;
        var from = { header: scene._dtHeader.alpha, windows: [] };
        scene._windowLayer.children.forEach(function (win) {
            if (win.deactivate) win.deactivate();
            from.windows.push({ win: win, x: win.x, alpha: win.alpha, dir: win._dtOutroDir || 0 });
        });
        scene._dtOutroFrom = from;
    }

    function updateOutro(scene) {
        var f = Math.min(++scene._dtOutro, OUTRO_FRAMES);
        var from = scene._dtOutroFrom;
        var kSide = 1 - ease(f / 11);
        var kAll = 1 - ease((f - 6) / (OUTRO_FRAMES - 6));
        from.windows.forEach(function (e) {
            e.win.x = e.x + Math.round((1 - kSide) * 40 * e.dir);
            e.win.alpha = e.alpha * kSide;
        });
        scene._dtHeader.alpha = from.header * kAll;
        scene._dtFade = kAll;
        scene._dtFooter.opacity = 255 * kAll;
        scene._dtDimmer.opacity = 255 * kAll;
        var line = scene._dtScanline;
        var t = f / OUTRO_FRAMES;
        line.y = Graphics.boxHeight - t * (Graphics.boxHeight + 24);
        line.opacity = t < 1 ? 255 * (1 - t) : 0;
    }

    function chromeBusy(scene) {
        return scene._dtOutro !== null && scene._dtOutro !== undefined && scene._dtOutro < OUTRO_FRAMES;
    }

    //=========================================================================
    // Scene_DTCardFusion
    //   pick     lista ativa: Confirmar poe a carta na posicao livre
    //   confirm  as duas escolhidas: Fundir / Trocar / Sair
    //   fuse     animacao (Confirmar pula)
    //   done     carta revelada (Confirmar continua)
    //=========================================================================

    function Scene_DTCardFusion() {
        this.initialize.apply(this, arguments);
    }

    Scene_DTCardFusion.prototype = Object.create(Scene_MenuBase.prototype);
    Scene_DTCardFusion.prototype.constructor = Scene_DTCardFusion;

    Scene_DTCardFusion.prototype.create = function () {
        Scene_MenuBase.prototype.create.call(this);
        ImageManager.reserveSystem('IconSet');
        this._dtLayout = makeLayout();
        this._dtMode = 'pick';
        this._a = 0;
        this._b = 0;
        this._doneLock = 0;
        this.createDTWindows();
        var scene = this;
        createChrome(this, {
            icon: _headerIcon,
            tag: 'CARTAS',
            title: _title,
            subtitle: _subtitle,
            right: function () {
                return [{ text: 'Coleção ' + scene.collectionCount() + ' / ' + cardList().length }];
            }
        });
    };

    Scene_DTCardFusion.prototype.createDTWindows = function () {
        var L = this._dtLayout;

        var sr = panelRect(L.stage);
        this._stageWindow = new Window_DTFusionStage(sr.x, sr.y, sr.w, sr.h);
        this.addWindow(this._stageWindow);
        addSlide(this, this._stageWindow, -40, 6);

        var cr = skinRect(L.command);
        this._commandWindow = new Window_DTFusionCommand(cr.x, cr.y, cr.w, cr.h);
        this._commandWindow.setHandler('fuse', this.onFuse.bind(this));
        this._commandWindow.setHandler('swap', this.backToPick.bind(this));
        this._commandWindow.setHandler('exit', this.popScene.bind(this));
        this._commandWindow.setHandler('cancel', this.backToPick.bind(this));
        this._commandWindow.deactivate();
        this.addWindow(this._commandWindow);
        addSlide(this, this._commandWindow, -40, 8);

        var lr = skinRect(L.list);
        this._listWindow = new Window_DTFusionList(lr.x, lr.y, lr.w, lr.h);
        this._listWindow.setHandler('ok', this.onListOk.bind(this));
        this._listWindow.setHandler('cancel', this.onListCancel.bind(this));
        this.addWindow(this._listWindow);
        addSlide(this, this._listWindow, 40, 9);
        this._listWindow.select(0);
        this._listWindow.activate();
    };

    Scene_DTCardFusion.prototype.collectionCount = function () {
        return cardList().filter(function (c) {
            return ownedCount(c.id) > 0;
        }).length;
    };

    // A colecao do cabecalho so muda na revelacao (nao entrega carta nova
    // durante a animacao).
    Scene_DTCardFusion.prototype.dtHeaderKey = function () {
        return this._headerKey || 0;
    };

    Scene_DTCardFusion.prototype.onListOk = function () {
        var id = this._listWindow.item();
        if (!this._a) {
            this._a = id;
            this._listWindow.setFirst(id);
            this._listWindow.activate();
            return;
        }
        this._b = id;
        this._dtMode = 'confirm';
        this._stageWindow.setCards(this._a, this._b, -1);
        this._commandWindow.setCanFuse(check(this._a, this._b).ok);
        this._commandWindow.select(0);
        this._commandWindow.activate();
    };

    Scene_DTCardFusion.prototype.onListCancel = function () {
        if (!this._a) {
            this.popScene();
            return;
        }
        this._a = 0;
        this._listWindow.setFirst(0);
        this._listWindow.activate();
    };

    Scene_DTCardFusion.prototype.backToPick = function () {
        this._b = 0;
        this._dtMode = 'pick';
        this._commandWindow.deactivate();
        this._listWindow.activate();
    };

    // Consome, entrega e marca a receita na hora; a animacao so mostra.
    Scene_DTCardFusion.prototype.onFuse = function () {
        var done = fuse(this._a, this._b);
        if (!done.ok) {
            SoundManager.playBuzzer();
            this._commandWindow.activate();
            return;
        }
        this._dtMode = 'fuse';
        this._commandWindow.deactivate();
        this._stageWindow.startFusion(done, this.onRevealed.bind(this));
    };

    Scene_DTCardFusion.prototype.onRevealed = function () {
        this._dtMode = 'done';
        this._doneLock = 10;
        this._headerKey = (this._headerKey || 0) + 1;
    };

    Scene_DTCardFusion.prototype.finishDone = function () {
        SoundManager.playCursor();
        this._a = 0;
        this._b = 0;
        this._dtMode = 'pick';
        this._stageWindow.clearDone();
        this._listWindow._first = -1;
        this._listWindow.setFirst(0);
        this._listWindow.select(Math.max(0, Math.min(this._listWindow.index(), this._listWindow.maxItems() - 1)));
        this._listWindow.activate();
    };

    Scene_DTCardFusion.prototype.update = function () {
        Scene_MenuBase.prototype.update.call(this);
        if (this._dtMode === 'pick') this.updatePreview();
        if (this._dtMode === 'fuse' && this.isSkipTriggered()) this._stageWindow.skipFusion();
        if (this._dtMode === 'done') {
            if (this._doneLock > 0) {
                this._doneLock--;
            } else if (Input.isTriggered('ok') || Input.isTriggered('cancel') || TouchInput.isTriggered() || TouchInput.isCancelled()) {
                this.finishDone();
            }
        }
        updateChrome(this, this.dtHint());
    };

    // O cursor da lista mostra a carta na posicao livre (mais apagada).
    Scene_DTCardFusion.prototype.updatePreview = function () {
        var hover = this._listWindow.active ? this._listWindow.item() : 0;
        if (!this._a) {
            this._stageWindow.setCards(hover, 0, hover ? 0 : -1);
        } else {
            this._stageWindow.setCards(this._a, hover, hover ? 1 : -1);
        }
    };

    Scene_DTCardFusion.prototype.isSkipTriggered = function () {
        return Input.isTriggered('ok') || Input.isTriggered('cancel') || TouchInput.isTriggered() || TouchInput.isCancelled();
    };

    Scene_DTCardFusion.prototype.dtHint = function () {
        switch (this._dtMode) {
        case 'fuse': return 'Confirmar: pular a animação';
        case 'done': return 'Confirmar: continuar';
        case 'confirm': return 'Esq. / Dir.: escolher      Confirmar: selecionar      Cancelar: trocar a segunda';
        }
        if (this._listWindow.maxItems() === 0) return 'Cancelar: sair';
        if (this._a) return 'Confirmar: escolher a segunda carta      Cancelar: tirar a primeira';
        return 'Confirmar: escolher a primeira carta      Cancelar: sair';
    };

    Scene_DTCardFusion.prototype.stop = function () {
        Scene_MenuBase.prototype.stop.call(this);
        startOutro(this);
    };

    Scene_DTCardFusion.prototype.isBusy = function () {
        return chromeBusy(this) || Scene_MenuBase.prototype.isBusy.call(this);
    };

    //=========================================================================
    // Comando de plugin e API
    //=========================================================================

    function openScene() {
        if (!cardApi()) {
            console.error('DT_CardFusion: o DT_CardGame precisa estar acima deste plugin.');
            return false;
        }
        SceneManager.push(Scene_DTCardFusion);
        return true;
    }

    var _Game_Interpreter_pluginCommand = Game_Interpreter.prototype.pluginCommand;
    Game_Interpreter.prototype.pluginCommand = function (command, args) {
        _Game_Interpreter_pluginCommand.call(this, command, args);
        if (String(command).toLowerCase() !== 'dtcardfusion') return;
        var sub = String(args[0] || '').toLowerCase();
        if (sub === 'open') openScene();
    };

    window.Scene_DTCardFusion = Scene_DTCardFusion;
    window.DTCardFusion.open = openScene;
})();
