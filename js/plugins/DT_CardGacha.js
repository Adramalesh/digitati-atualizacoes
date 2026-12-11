//=============================================================================
// DT_CardGacha.js
//=============================================================================
/*:
 * @plugindesc v1.1 Gachapon de cartas (TMCard) no Visual DigiTati: paga um
 * preco fixo e ganha uma carta aleatoria. Maquinas configuradas aqui.
 * @author Walter
 *
 * @param Machines
 * @text Maquinas
 * @desc Cada maquina: identificador, preco, cartas e chance por raridade.
 * No evento: DTGacha Open <identificador>
 * @type struct<Machine>[]
 * @default ["{\"id\":\"DDB\",\"name\":\"Gachapon DDB\",\"tag\":\"GACHAPON\",\"description\":\"Loja oficial Digimon Digital Battle\",\"price\":\"200\",\"cards\":\"[\\\"1501\\\",\\\"1502\\\",\\\"1506\\\",\\\"1521\\\",\\\"1504\\\",\\\"1507\\\",\\\"1509\\\",\\\"1518\\\",\\\"1519\\\"]\",\"chance0\":\"61\",\"chance1\":\"25\",\"chance2\":\"14\",\"chance3\":\"0\",\"icon\":\"0\"}","{\"id\":\"DDB_BOOST\",\"name\":\"Gachapon DDB\",\"tag\":\"GACHAPON\",\"description\":\"Loja oficial Digimon Digital Battle  ·  Boost do Regional\",\"price\":\"200\",\"cards\":\"[\\\"1501\\\",\\\"1502\\\",\\\"1506\\\",\\\"1521\\\",\\\"1504\\\",\\\"1507\\\",\\\"1509\\\",\\\"1518\\\",\\\"1505\\\",\\\"1519\\\",\\\"1515\\\",\\\"1523\\\"]\",\"chance0\":\"61\",\"chance1\":\"25\",\"chance2\":\"14\",\"chance3\":\"0\",\"icon\":\"0\"}"]
 *
 * @param Header Icon
 * @text Icone do cabecalho
 * @type number
 * @desc Usado quando a maquina nao define o proprio icone.
 * @default 914
 *
 * @param Spin Icon
 * @text Icone de "Girar"
 * @type number
 * @default 915
 *
 * @param Cards Icon
 * @text Icone de "Cartas"
 * @type number
 * @default 953
 *
 * @param Currency Icon
 * @text Icone da moeda
 * @type number
 * @default 464
 *
 * @param Hide Unknown
 * @text Cartas que faltam
 * @type boolean
 * @on Viradas (sem spoiler)
 * @off Mostrar a frente
 * @desc Como aparecem as cartas da maquina que o jogador nunca teve.
 * @default true
 *
 * @param Pay SE
 * @text SE do pagamento
 * @type file
 * @dir audio/se
 * @default Coin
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
 * @desc A partir desta raridade toca o "ME da carta rara".
 * @default 2
 *
 * @param No Money SE
 * @text SE sem dinheiro
 * @type file
 * @dir audio/se
 * @default Buzzer1
 *
 * @param Limit Refund
 * @text Reembolso no limite (%)
 * @type number
 * @min 0
 * @max 100
 * @desc Carta sorteada que o jogador ja tem no limite de copias (DT_CardFusion)
 * nao entra; volta esta porcentagem do preco do giro.
 * @default 50
 *
 * @param Odds Format
 * @text Formato das chances
 * @desc Texto de cada raridade no codigo \CHANCES[id].
 * %1 = raridade, %2 = porcentagem.
 * @default %1 %2%
 *
 * @help
 * ============================================================================
 * Gachapon de cartas no Visual DigiTati
 * ============================================================================
 *
 * Substitui a logica de gacha que ficava copiada nos eventos das vendedoras
 * (variaveis 629 e 635-640, pools em script, imagem 99). O jogador paga o
 * preco, uma carta aleatoria sai da maquina, vira na tela e vai para o
 * inventario. Ele pode girar de novo sem sair.
 *
 * Tela: maquina com a carta sorteada a esquerda; chances por raridade e as
 * cartas da maquina a direita ("Cartas" abre a ficha de cada uma). Cartas
 * que o jogador nunca teve aparecem viradas (parametro "Cartas que faltam").
 *
 * ----------------------------------------------------------------------------
 * Configurar uma maquina (parametro "Maquinas")
 * ----------------------------------------------------------------------------
 *   Identificador   nome usado no evento (DDB, DDB_BOOST...), sem espacos
 *   Preco por giro  em Bits (0 = gratis)
 *   Cartas          escolha os itens de carta (1500+). A RARIDADE vem da
 *                   tag <cardRare> de cada carta, nao precisa separar.
 *                   Repetir uma carta na lista deixa ela mais provavel
 *                   dentro da raridade dela.
 *   Chances         porcentagem de cada raridade. Raridade sem carta na
 *                   maquina e ignorada e as outras sao reajustadas.
 *
 * ----------------------------------------------------------------------------
 * Comando de plugin
 * ----------------------------------------------------------------------------
 *   DTGacha Open DDB
 *
 * Abre a maquina DDB. O evento continua depois que o jogador sai da tela.
 *
 * ----------------------------------------------------------------------------
 * Codigo de texto
 * ----------------------------------------------------------------------------
 *   \CHANCES[DDB]
 *
 * Em qualquer mensagem, vira as chances da maquina, por exemplo
 * "Comum 61%, Incomum 25% e Rara 14%" (formato no parametro "Formato das
 * chances"). Usado no cartaz das lojas, que assim nunca fica desatualizado.
 *
 * ----------------------------------------------------------------------------
 * Script
 * ----------------------------------------------------------------------------
 *   DTCardGacha.open('DDB')        abre a tela (mesmo que o comando)
 *   DTCardGacha.roll('DDB')        sorteia um id de carta (nao entrega)
 *   DTCardGacha.oddsText('DDB')    o mesmo texto do \CHANCES[DDB]
 *
 * Posse de carta conta o inventario e as cartas montadas nos decks (o
 * TMCard tira do inventario a carta que vai para um deck).
 *
 * Limite de copias (DT_CardFusion): se a carta sorteada ja esta no limite,
 * ela nao entra e o jogador recebe de volta "Reembolso no limite" (50%) do
 * preco, quando a carta vira.
 *
 * Deve ficar abaixo do TMCard, DT_DTerminal, DT_MainMenu e DT_CardGame.
 */

/*~struct~Machine:
 * @param id
 * @text Identificador
 * @desc Usado no comando: DTGacha Open <identificador>. Sem espacos.
 * @default DDB
 *
 * @param name
 * @text Nome na tela
 * @default Gachapon
 *
 * @param tag
 * @text Etiqueta
 * @desc Texto pequeno acima do nome, no cabecalho.
 * @default GACHAPON
 *
 * @param description
 * @text Descricao
 * @desc Linha abaixo do nome, no cabecalho.
 * @default
 *
 * @param price
 * @text Preco por giro
 * @type number
 * @min 0
 * @default 200
 *
 * @param cards
 * @text Cartas
 * @desc A raridade vem da tag <cardRare> de cada carta. Repetir uma carta
 * deixa ela mais provavel dentro da raridade.
 * @type item[]
 * @default []
 *
 * @param chance0
 * @text Chance Comum (%)
 * @type number
 * @decimals 1
 * @min 0
 * @default 61
 *
 * @param chance1
 * @text Chance Incomum (%)
 * @type number
 * @decimals 1
 * @min 0
 * @default 25
 *
 * @param chance2
 * @text Chance Rara (%)
 * @type number
 * @decimals 1
 * @min 0
 * @default 14
 *
 * @param chance3
 * @text Chance Lendaria (%)
 * @type number
 * @decimals 1
 * @min 0
 * @default 0
 *
 * @param icon
 * @text Icone
 * @type number
 * @desc Icone do cabecalho. 0 = o padrao do plugin.
 * @default 0
 */

(function () {
    'use strict';

    var UI = window.DTUI;
    if (!UI || !UI.Window_DTMenuHeader || !UI.createMenuBackdrop) {
        console.error('DT_CardGacha: DT_DTerminal e DT_MainMenu precisam estar acima deste plugin.');
        return;
    }

    var params = PluginManager.parameters('DT_CardGacha');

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

    function parseJson(text, fallback) {
        try {
            return JSON.parse(text);
        } catch (e) {
            return fallback;
        }
    }

    var RARITIES = 4;
    var DEFAULT_CHANCES = [61, 25, 14, 0];
    var RARITY_FALLBACK_NAMES = ['Comum', 'Incomum', 'Rara', 'Lendária'];
    var RARITY_FALLBACK_COLORS = ['#9fb3c8', '#4fd8ff', '#ffc440', '#ff8ad8'];

    var _headerIcon = paramNumber('Header Icon', 914);
    var _spinIcon = paramNumber('Spin Icon', 915);
    var _cardsIcon = paramNumber('Cards Icon', 953);
    var _currencyIcon = paramNumber('Currency Icon', 464);
    var _hideUnknown = paramBool('Hide Unknown', true);
    var _paySe = paramText('Pay SE', 'Coin');
    var _flipSe = paramText('Flip SE', 'Book1');
    var _revealMe = paramText('Reveal ME', 'Victory2');
    var _rareMe = paramText('Rare ME', 'Fanfare2');
    var _rareMeFrom = paramNumber('Rare ME From', 2);
    var _noMoneySe = paramText('No Money SE', 'Buzzer1');
    var _oddsFormat = paramText('Odds Format', '%1 %2%');
    var _limitRefund = Math.max(0, Math.min(100, paramNumber('Limit Refund', 50)));
    var _machines = parseMachines(params.Machines);

    var HEADER_H = 84;      // mesmo cabecalho do menu principal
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

    //=========================================================================
    // Maquinas (parametro)
    //=========================================================================

    function parseMachines(text) {
        var map = {};
        (parseJson(text || '[]', []) || []).forEach(function (raw) {
            var data = parseJson(raw, null);
            if (!data) return;
            var id = String(data.id || '').trim();
            if (!id) return;
            var chances = [];
            for (var r = 0; r < RARITIES; r++) {
                var value = data['chance' + r];
                chances.push(value === undefined || value === '' ? DEFAULT_CHANCES[r] : Math.max(0, Number(value) || 0));
            }
            map[id.toUpperCase()] = {
                id: id,
                name: String(data.name || id),
                tag: String(data.tag || 'GACHAPON'),
                description: String(data.description || ''),
                price: Math.max(0, Math.floor(Number(data.price) || 0)),
                cards: (parseJson(data.cards || '[]', []) || []).map(Number).filter(function (n) {
                    return n > 0;
                }),
                chances: chances,
                icon: Number(data.icon) || 0
            };
        });
        return map;
    }

    function machine(id) {
        return _machines[String(id || '').trim().toUpperCase()] || null;
    }

    //=========================================================================
    // Cartas
    //=========================================================================

    function cardApi() {
        return window.DTCardGame || null;
    }

    function isCard(item) {
        return !!(item && item.meta && item.meta.cardCost !== undefined);
    }

    function cardRare(id) {
        var item = $dataItems[id];
        var value = item && item.meta ? Number(item.meta.cardRare) : 0;
        return Math.max(0, Math.min(RARITIES - 1, Math.floor(value) || 0));
    }

    function rarityName(rare) {
        var api = cardApi();
        return (api && api.rarityName(rare)) || RARITY_FALLBACK_NAMES[rare] || '';
    }

    function rarityColor(rare) {
        var api = cardApi();
        var color = api ? api.rarityColor(rare) : '';
        return color && color !== UI.MUTED ? color : (RARITY_FALLBACK_COLORS[rare] || UI.MUTED);
    }

    // Inventario + decks montados: o TMCard tira do inventario a carta que
    // vai para um deck.
    function ownedCount(id) {
        var item = $dataItems[id];
        if (!item) return 0;
        var count = $gameParty.numItems(item);
        if (typeof $gameParty.maxDeck !== 'function' || typeof $gameParty.cards !== 'function') return count;
        var tm = window.TMPlugin && window.TMPlugin.Card;
        for (var d = 0; d < $gameParty.maxDeck(); d++) {
            ($gameParty.cards(d) || []).forEach(function (card) {
                if (card && card.id === id) count++;
            });
            if (tm && tm.UseItemCard && typeof $gameParty.itemCard === 'function') {
                var itemCard = $gameParty.itemCard(d);
                if (itemCard && itemCard.id === id) count++;
            }
        }
        return count;
    }

    // Com o jogador agora ou ja passou pela colecao (historico do
    // SceneGlossary, que marca o item quando ele e ganho).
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

    // Cartas validas da maquina por raridade, com a chance ja reajustada:
    // raridade sem carta (ou com chance 0) fica de fora.
    function poolGroups(m) {
        var groups = [];
        for (var r = 0; r < RARITIES; r++) {
            groups.push({ rare: r, weight: m.chances[r], entries: [], cards: [], chance: 0 });
        }
        m.cards.forEach(function (id) {
            if (!isCard($dataItems[id])) return;
            var group = groups[cardRare(id)];
            group.entries.push(id);
            if (group.cards.indexOf(id) < 0) group.cards.push(id);
        });
        var live = groups.filter(function (g) {
            return g.entries.length > 0;
        });
        var total = live.reduce(function (sum, g) {
            return sum + g.weight;
        }, 0);
        live.forEach(function (g) {
            // Nenhuma chance configurada para as raridades presentes: iguais.
            g.chance = total > 0 ? g.weight / total : 1 / live.length;
        });
        return live.filter(function (g) {
            return g.chance > 0;
        });
    }

    function poolCards(m) {
        var list = [];
        poolGroups(m).forEach(function (g) {
            list = list.concat(g.cards);
        });
        return list;
    }

    function roll(m) {
        var groups = poolGroups(m);
        if (groups.length === 0) return 0;
        var r = Math.random();
        var group = groups[groups.length - 1];
        for (var i = 0; i < groups.length; i++) {
            if (r < groups[i].chance) {
                group = groups[i];
                break;
            }
            r -= groups[i].chance;
        }
        return group.entries[Math.floor(Math.random() * group.entries.length)];
    }

    function percentText(rate) {
        var value = Math.round(rate * 1000) / 10;
        return String(value).replace('.', ',');
    }

    function oddsText(id) {
        var m = machine(id);
        if (!m) return '';
        var parts = poolGroups(m).map(function (g) {
            return _oddsFormat.replace(/%1/g, rarityName(g.rare)).replace(/%2/g, percentText(g.chance));
        });
        if (parts.length <= 1) return parts.join('');
        return parts.slice(0, -1).join(', ') + ' e ' + parts[parts.length - 1];
    }

    function priceText(price) {
        return price > 0 ? UI.formatNumber(price) : 'Grátis';
    }

    // Conhecidas no momento: a tela so atualiza depois que a carta vira,
    // para a lista nao entregar o resultado antes da animacao.
    function makeState(m) {
        var state = { known: {}, sessionNew: {} };
        refreshKnown(state, m);
        return state;
    }

    function refreshKnown(state, m) {
        state.known = {};
        m.cards.forEach(function (id) {
            if (isCard($dataItems[id])) state.known[id] = isKnown(id);
        });
    }

    function progress(state, m) {
        var ids = poolCards(m);
        var known = ids.filter(function (id) {
            return state.known[id];
        }).length;
        return { known: known, total: ids.length };
    }

    //=========================================================================
    // Helpers de desenho
    //=========================================================================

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

    // Barra fina na cor da raridade.
    function drawRateBar(bitmap, x, y, w, h, rate, color) {
        if (w <= 4) return;
        UI.fillRoundRect(bitmap, x, y, w, h, h / 2, 'rgba(255, 255, 255, 0.10)', null);
        if (rate <= 0) return;
        UI.fillRoundRect(bitmap, x, y, Math.max(h, Math.round(w * Math.min(1, rate))), h, h / 2, color, null);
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

    //=========================================================================
    // Bitmaps da animacao (cache por cor)
    //=========================================================================

    var _fxCache = {};

    function auraBitmap(color, radius) {
        var key = 'aura:' + color + ':' + radius;
        if (_fxCache[key]) return _fxCache[key];
        var size = radius * 2;
        var bitmap = new Bitmap(size, size);
        var ctx = bitmap._context;
        var grad = ctx.createRadialGradient(radius, radius, 0, radius, radius, radius);
        // A carta cobre o centro: o brilho precisa aparecer em volta dela.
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
        ctx.fillStyle = UI.ACCENT;
        for (var i = 0; i < 4; i++) {
            var a = i * Math.PI / 2 + Math.PI / 4;
            ctx.beginPath();
            ctx.arc(c + Math.cos(a) * radius, c + Math.sin(a) * radius, 3, 0, Math.PI * 2);
            ctx.fill();
        }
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
    // Sprite_DTGachaStage — a carta da maquina: parada (verso), carregando,
    // virando e o impacto com brilho na cor da raridade.
    //=========================================================================

    function Sprite_DTGachaStage() {
        this.initialize.apply(this, arguments);
    }

    Sprite_DTGachaStage.prototype = Object.create(Sprite.prototype);
    Sprite_DTGachaStage.prototype.constructor = Sprite_DTGachaStage;

    Sprite_DTGachaStage.prototype.initialize = function (cardW, cardH, ringRadius) {
        Sprite.prototype.initialize.call(this);
        this._cardW = cardW;
        this._cardH = cardH;
        this._ringRadius = ringRadius;
        this._phase = 'idle';
        this._count = 0;
        this._tick = 0;
        this._cardId = 0;
        this._rare = 0;
        this._onReveal = null;
        this._mePlayed = false;
        this._shake = 0;
        this._skipLock = 0;
        this._ringSpeed = 0.004;
        this._auraLevel = 0;
        this._sparkles = [];
        this._holder = new Sprite();
        this.addChild(this._holder);
        this.createRing();
        this.createAura();
        this.createCard();
        this._sparkLayer = new Sprite();
        this._holder.addChild(this._sparkLayer);
    };

    Sprite_DTGachaStage.prototype.createRing = function () {
        this._ring = new Sprite(ringBitmap(this._ringRadius));
        this._ring.anchor.x = 0.5;
        this._ring.anchor.y = 0.5;
        this._ring.opacity = 60;
        this._holder.addChild(this._ring);
    };

    Sprite_DTGachaStage.prototype.createAura = function () {
        this._aura = new Sprite();
        this._aura.anchor.x = 0.5;
        this._aura.anchor.y = 0.5;
        this._aura.blendMode = Graphics.BLEND_ADD;
        this._aura.opacity = 0;
        this._holder.addChild(this._aura);
    };

    Sprite_DTGachaStage.prototype.createCard = function () {
        this._card = new Sprite(this.backBitmap());
        this._card.anchor.x = 0.5;
        this._card.anchor.y = 0.5;
        this._holder.addChild(this._card);
    };

    Sprite_DTGachaStage.prototype.backBitmap = function () {
        return cardApi().backBitmap(this._cardW, this._cardH);
    };

    Sprite_DTGachaStage.prototype.isBusy = function () {
        return this._phase !== 'idle' && this._phase !== 'hold';
    };

    // Comeca o giro de uma carta ja sorteada (e ja entregue).
    Sprite_DTGachaStage.prototype.start = function (cardId, onReveal) {
        this._cardId = cardId;
        this._rare = cardRare(cardId);
        this._onReveal = onReveal;
        this._mePlayed = false;
        this._skipLock = 8;
        this._face = cardApi().faceBitmap(cardId, this._cardW, this._cardH);
        this._aura.bitmap = auraBitmap(rarityColor(this._rare), Math.round(this._ringRadius * 1.15));
        this.setPhase(this._card.bitmap === this.backBitmap() ? 'charge' : 'swap');
    };

    Sprite_DTGachaStage.prototype.setPhase = function (phase) {
        this._phase = phase;
        this._count = 0;
    };

    Sprite_DTGachaStage.prototype.update = function () {
        Sprite.prototype.update.call(this);
        this._tick++;
        this._count++;
        if (this._skipLock > 0) this._skipLock--;
        switch (this._phase) {
        case 'idle': this.updateIdle(); break;
        case 'swap': this.updateSwap(); break;
        case 'charge': this.updateCharge(); break;
        case 'flip': this.updateFlip(); break;
        case 'impact': this.updateImpact(); break;
        case 'hold': this.updateHold(); break;
        }
        this._ring.rotation += this._ringSpeed;
        this.updateSparkles();
        this.updateShake();
    };

    Sprite_DTGachaStage.prototype.bob = function () {
        this._card.y = Math.round(Math.sin(this._tick / 28) * 4);
    };

    Sprite_DTGachaStage.prototype.updateIdle = function () {
        this.bob();
        this._card.x = 0;
        this._ringSpeed = 0.004;
        this._ring.opacity += (60 - this._ring.opacity) * 0.1;
        this._aura.opacity = Math.max(0, this._aura.opacity - 6);
    };

    // A carta anterior vira de volta para o verso.
    Sprite_DTGachaStage.prototype.updateSwap = function () {
        var half = 8;
        if (this._count <= half) {
            this._card.scale.x = Math.max(0.02, 1 - this._count / half);
        } else {
            if (this._card.bitmap !== this.backBitmap()) this._card.bitmap = this.backBitmap();
            this._card.scale.x = Math.min(1, (this._count - half) / half);
        }
        this._aura.opacity = Math.max(0, this._aura.opacity - 20);
        if (this._count >= half * 2) {
            this._card.scale.x = 1;
            this.setPhase('charge');
        }
    };

    // Carregando: a carta treme cada vez mais e o brilho da raridade cresce.
    Sprite_DTGachaStage.prototype.updateCharge = function () {
        var duration = 40;
        var t = Math.min(this._count / duration, 1);
        var amp = 1 + 5 * t;
        this._card.x = Math.round((Math.random() * 2 - 1) * amp);
        this._card.y = Math.round((Math.random() * 2 - 1) * amp * 0.5);
        var scale = 1 + 0.05 * t;
        this._card.scale.x = scale;
        this._card.scale.y = scale;
        this._ringSpeed = 0.004 + 0.09 * t;
        this._ring.opacity = 60 + 170 * t;
        this._aura.opacity = Math.round(this.auraPeak() * t);
        if (t >= 1) {
            this._card.x = 0;
            this._card.y = 0;
            this.setPhase('flip');
        }
    };

    Sprite_DTGachaStage.prototype.auraPeak = function () {
        return Math.min(255, 110 + this._rare * 48);
    };

    // Vira no meio; se a frente ainda nao carregou, espera um pouco.
    Sprite_DTGachaStage.prototype.updateFlip = function () {
        var half = 12;
        var base = 1.05;
        if (this._count <= half) {
            this._card.scale.x = Math.max(0.02, base * (1 - this._count / half));
            return;
        }
        if (this._card.bitmap !== this._face) {
            this._waitFace = (this._waitFace || 0) + 1;
            if (!this._face._dtReady && this._waitFace < 120) {
                this._count = half;
                return;
            }
            this._waitFace = 0;
            this._card.bitmap = this._face;
            playSe(_flipSe);
        }
        this._card.scale.x = base * Math.min(1, (this._count - half) / half);
        if (this._count >= half * 2) this.startImpact();
    };

    Sprite_DTGachaStage.prototype.startImpact = function () {
        this.setPhase('impact');
        this._card.scale.x = 1;
        this._card.scale.y = 1;
        this.playMe();
        this.burst();
        if (this._rare >= 2) this._shake = 10 + this._rare * 4;
    };

    Sprite_DTGachaStage.prototype.playMe = function () {
        if (this._mePlayed) return;
        this._mePlayed = true;
        var name = this._rare >= _rareMeFrom ? _rareMe : _revealMe;
        if (name) AudioManager.playMe({ name: name, volume: 90, pitch: 100, pan: 0 });
    };

    Sprite_DTGachaStage.prototype.updateImpact = function () {
        var duration = 24;
        var t = Math.min(this._count / duration, 1);
        var pop = Math.sin(t * Math.PI) * 0.12;
        this._card.scale.x = 1 + pop;
        this._card.scale.y = 1 + pop;
        this._card.setBlendColor([255, 255, 255, Math.floor(255 * (1 - t))]);
        this._ring.scale.x = 1 + 0.25 * t;
        this._ring.scale.y = 1 + 0.25 * t;
        this._ring.opacity = 230 * (1 - t) + 60 * t;
        this._ringSpeed = 0.09 * (1 - t) + 0.004 * t;
        this._aura.opacity = Math.round(this.auraPeak() * (1 + 0.4 * Math.sin(t * Math.PI)));
        if (t >= 1) this.finish();
    };

    Sprite_DTGachaStage.prototype.updateHold = function () {
        this.bob();
        var pulse = 0.85 + Math.sin(this._tick * 0.08) * 0.15;
        this._aura.opacity = Math.round(this.auraPeak() * 0.85 * pulse);
        this._ring.opacity += (60 - this._ring.opacity) * 0.1;
    };

    Sprite_DTGachaStage.prototype.finish = function () {
        this._card.bitmap = this._face;
        this._card.setBlendColor([0, 0, 0, 0]);
        this._card.scale.x = 1;
        this._card.scale.y = 1;
        this._card.x = 0;
        this._ring.scale.x = 1;
        this._ring.scale.y = 1;
        this._ringSpeed = 0.004;
        this.setPhase('hold');
        var callback = this._onReveal;
        this._onReveal = null;
        if (callback) callback();
    };

    // Pular: vai direto para a carta revelada (o premio ja foi entregue).
    Sprite_DTGachaStage.prototype.skip = function () {
        if (!this.isBusy() || this._skipLock > 0) return;
        if (this._phase !== 'impact') {
            playSe(_flipSe);
            this.playMe();
            this.burst();
        }
        this._shake = 0;
        this.finish();
    };

    Sprite_DTGachaStage.prototype.burst = function () {
        var color = rarityColor(this._rare);
        var count = 6 + this._rare * 8;
        for (var i = 0; i < count; i++) {
            var star = new Sprite(starBitmap(color));
            star.anchor.x = 0.5;
            star.anchor.y = 0.5;
            star.blendMode = Graphics.BLEND_ADD;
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

    Sprite_DTGachaStage.prototype.updateSparkles = function () {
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

    Sprite_DTGachaStage.prototype.updateShake = function () {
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
    // Window_DTGachaMachine — a maquina: preco, carta, resultado e coleção
    //=========================================================================

    var CARD_TOP = 40;
    var RESULT_SPACE = 140;

    function Window_DTGachaMachine() {
        this.initialize.apply(this, arguments);
    }

    Window_DTGachaMachine.prototype = Object.create(UI.Window_DTPanel.prototype);
    Window_DTGachaMachine.prototype.constructor = Window_DTGachaMachine;

    Window_DTGachaMachine.prototype.initialize = function (x, y, width, height, m, state) {
        this._machine = m;
        this._state = state;
        this._result = null;
        this._spinning = false;
        UI.Window_DTPanel.prototype.initialize.call(this, x, y, width, height);
        this.createStage();
        this.refresh();
    };

    Window_DTGachaMachine.prototype.cardSize = function () {
        var h = Math.max(120, Math.min(252, this.contentsHeight() - CARD_TOP - RESULT_SPACE));
        return { w: Math.round(h / 1.5), h: h };
    };

    Window_DTGachaMachine.prototype.createStage = function () {
        var size = this.cardSize();
        var radius = Math.min(Math.floor(this.contentsWidth() / 2) - 16, Math.round(size.h / 2) + 4);
        this._stage = new Sprite_DTGachaStage(size.w, size.h, radius);
        this._stage.x = this.padding + this.contentsWidth() / 2;
        this._stage.y = this.padding + CARD_TOP + size.h / 2;
        this.addChild(this._stage);
    };

    Window_DTGachaMachine.prototype.isSpinning = function () {
        return this._spinning;
    };

    Window_DTGachaMachine.prototype.startSpin = function (result, onReveal) {
        this._spinning = true;
        this._result = result;
        this.refresh();
        var win = this;
        this._stage.start(result.cardId, function () {
            win._spinning = false;
            if (onReveal) {
                onReveal();
            } else {
                win.refresh();
            }
        });
    };

    Window_DTGachaMachine.prototype.skipSpin = function () {
        this._stage.skip();
    };

    Window_DTGachaMachine.prototype.refresh = function () {
        var c = this.contents;
        c.clear();
        this.drawPanel();
        UI.drawCorners(c, 4, 4, c.width - 8, c.height - 8, 14, UI.ACCENT);
        this.drawTop();
        this.drawStageBack();
        this.drawResult();
        this.drawProgress();
        this.resetFontSettings();
    };

    Window_DTGachaMachine.prototype.drawTop = function () {
        var c = this.contents;
        var L = 18;
        var price = this._machine.price;
        var text = priceText(price);
        c.fontSize = 14;
        var tw = c.measureTextWidth(text);
        var icon = price > 0 ? 20 : 0;
        var pw = tw + 20 + (icon ? icon + 4 : 0);
        var px = c.width - L - pw;
        UI.fillRoundRect(c, px, 9, pw, 24, 12, hexToRgba(UI.GOLD, 0.16), UI.GOLD, 1.5);
        if (icon) UI.drawIconScaled(c, _currencyIcon, px + 8, 11, icon);
        c.textColor = UI.GOLD_TEXT;
        c.drawText(text, px + 10 + (icon ? icon + 4 : 0), 9, tw, 24);
        c.fontSize = 13;
        c.textColor = UI.ACCENT;
        c.drawText('UMA CARTA ALEATÓRIA POR GIRO', L, 10, px - L - 8, 22);
    };

    // Fundo do palco: grade fina, como a janela de arte das cartas.
    Window_DTGachaMachine.prototype.drawStageBack = function () {
        var c = this.contents;
        var size = this.cardSize();
        var x = 18;
        var y = CARD_TOP - 6;
        var w = c.width - 36;
        var h = size.h + 12;
        UI.fillRoundRect(c, x, y, w, h, 10, 'rgba(6, 12, 26, 0.55)', 'rgba(79, 216, 255, 0.14)', 1);
        for (var gx = x + 16; gx < x + w - 4; gx += 16) c.fillRect(gx, y + 2, 1, h - 4, 'rgba(79, 216, 255, 0.05)');
        for (var gy = y + 16; gy < y + h - 4; gy += 16) c.fillRect(x + 2, gy, w - 4, 1, 'rgba(79, 216, 255, 0.05)');
    };

    Window_DTGachaMachine.prototype.drawResult = function () {
        var c = this.contents;
        var cw = c.width;
        var L = 18;
        var y = CARD_TOP + this.cardSize().h + 12;
        var r = this._result;
        if (this._spinning) {
            c.fontSize = 20;
            c.textColor = UI.ACCENT;
            c.drawText('Sorteando...', L, y + 16, cw - L * 2, 30, 'center');
            return;
        }
        if (!r) {
            var empty = poolCards(this._machine).length === 0;
            c.fontSize = 22;
            c.textColor = '#ffffff';
            c.drawText(empty ? 'Máquina vazia' : 'Tente a sorte!', L, y + 4, cw - L * 2, 30, 'center');
            c.fontSize = 14;
            c.textColor = UI.MUTED;
            var hint = empty ? 'Nenhuma carta configurada nesta máquina.'
                : 'Cada giro entrega uma carta da lista ao lado.';
            c.drawText(hint, L, y + 38, cw - L * 2, 20, 'center');
            return;
        }
        var api = cardApi();
        var data = api.cardData(r.cardId);
        var rare = rarityName(r.rare).toUpperCase();
        var w1 = measurePill(c, rare, 12);
        var badge = r.isNew ? 'NOVA!' : r.capped ? 'LIMITE' : '';
        var w2 = badge ? measurePill(c, badge, 12) : 0;
        var total = w1 + (w2 ? 6 + w2 : 0);
        var px = Math.floor((cw - total) / 2);
        drawStylePill(c, rare, px, y, 22, rarityColor(r.rare), 12, false);
        if (w2) drawStylePill(c, badge, px + w1 + 6, y, 22, r.isNew ? GOOD : UI.POWER, 12, false);
        var name = data ? data.name : '';
        fitFont(c, name, cw - L * 2, 24, 15);
        c.textColor = '#ffffff';
        c.drawText(name, L, y + 26, cw - L * 2, 32, 'center');
        var count = ownedCount(r.cardId);
        c.fontSize = 14;
        if (r.capped) {
            c.textColor = UI.GOLD_TEXT;
            c.drawText('Já tem ' + count + ' cópias' + (r.refund > 0 ? '  ·  ' + UI.formatNumber(r.refund) + ' Bits de volta' : ''), L, y + 60, cw - L * 2, 20, 'center');
            return;
        }
        c.textColor = UI.MUTED;
        c.drawText(r.isNew ? 'Carta nova na coleção!' : 'x' + count + ' na coleção', L, y + 60, cw - L * 2, 20, 'center');
    };

    Window_DTGachaMachine.prototype.drawProgress = function () {
        var c = this.contents;
        var L = 18;
        var p = progress(this._state, this._machine);
        var y = c.height - 40;
        c.fontSize = 12;
        c.textColor = UI.MUTED;
        c.drawText('COLEÇÃO DESTA MÁQUINA', L, y, c.width - L * 2, 18);
        c.fontSize = 14;
        c.textColor = p.total > 0 && p.known >= p.total ? GOOD : '#ffffff';
        c.drawText(p.known + ' / ' + p.total, L, y, c.width - L * 2, 18, 'right');
        UI.drawBar(c, L, y + 24, c.width - L * 2, 6, p.total > 0 ? p.known / p.total : 0);
    };

    //=========================================================================
    // Window_DTGachaCommand — Girar / Cartas / Sair em "chips"
    //=========================================================================

    var COMMAND_WIDTHS = [0.48, 0.29, 0.23];

    function Window_DTGachaCommand() {
        this.initialize.apply(this, arguments);
    }

    Window_DTGachaCommand.prototype = Object.create(Window_Command.prototype);
    Window_DTGachaCommand.prototype.constructor = Window_DTGachaCommand;

    Window_DTGachaCommand.prototype.initialize = function (x, y, width, height, m) {
        this._dtW = width;
        this._dtH = height;
        this._machine = m;
        this._dtLock = false;
        Window_Command.prototype.initialize.call(this, x, y);
        UI.skinWindow(this);
        attachGlow(this);
    };

    Window_DTGachaCommand.prototype.windowWidth = function () {
        return this._dtW;
    };

    Window_DTGachaCommand.prototype.windowHeight = function () {
        return this._dtH;
    };

    Window_DTGachaCommand.prototype.standardPadding = function () {
        return 10;
    };

    Window_DTGachaCommand.prototype.maxCols = function () {
        return 3;
    };

    Window_DTGachaCommand.prototype.canSpin = function () {
        return poolCards(this._machine).length > 0 && $gameParty.gold() >= this._machine.price;
    };

    Window_DTGachaCommand.prototype.makeCommandList = function () {
        this.addCommand('Girar', 'spin', this.canSpin());
        this.addCommand('Cartas', 'cards', poolCards(this._machine).length > 0);
        this.addCommand('Sair', 'cancel');
    };

    Window_DTGachaCommand.prototype.itemRect = function (index) {
        var inner = this.contentsWidth() - GAP * (COMMAND_WIDTHS.length - 1);
        var x = 0;
        for (var i = 0; i < index; i++) x += Math.floor(inner * COMMAND_WIDTHS[i]) + GAP;
        var w = index === COMMAND_WIDTHS.length - 1 ? this.contentsWidth() - x : Math.floor(inner * COMMAND_WIDTHS[index]);
        return new Rectangle(x, 0, w, this.contentsHeight());
    };

    Window_DTGachaCommand.prototype.updateCursor = function () {
        this.setCursorRect(0, 0, 0, 0);
    };

    Window_DTGachaCommand.prototype.update = function () {
        Window_Command.prototype.update.call(this);
        updateGlow(this, 2);
    };

    Window_DTGachaCommand.prototype.select = function (index) {
        var last = this.index();
        Window_Command.prototype.select.call(this, index);
        if (last === index || !this.contents) return;
        if (last >= 0 && last < this.maxItems()) this.redrawItem(last);
        if (index >= 0 && index < this.maxItems()) this.redrawItem(index);
    };

    // Depois de uma carta, espera soltar o OK: segurar o botao nao pode
    // gastar Bits em giros seguidos.
    Window_DTGachaCommand.prototype.lockUntilRelease = function () {
        this._dtLock = true;
    };

    Window_DTGachaCommand.prototype.isInputLocked = function () {
        if (!this._dtLock) return false;
        if (Input.isPressed('ok') || TouchInput.isPressed()) return true;
        this._dtLock = false;
        return false;
    };

    Window_DTGachaCommand.prototype.processHandling = function () {
        if (this.isInputLocked()) return;
        Window_Command.prototype.processHandling.call(this);
    };

    Window_DTGachaCommand.prototype.processTouch = function () {
        if (this.isInputLocked()) return;
        Window_Command.prototype.processTouch.call(this);
    };

    // A cena toca o SE do pagamento no lugar do OK.
    Window_DTGachaCommand.prototype.playOkSound = function () {
        if (this.currentSymbol() !== 'spin') Window_Command.prototype.playOkSound.call(this);
    };

    Window_DTGachaCommand.prototype.playBuzzerSound = function () {
        if (this.currentSymbol() === 'spin' && _noMoneySe) {
            playSe(_noMoneySe);
        } else {
            Window_Command.prototype.playBuzzerSound.call(this);
        }
    };

    Window_DTGachaCommand.prototype.drawItem = function (index) {
        var rect = this.itemRect(index);
        var c = this.contents;
        var selected = index === this.index();
        var enabled = this.isCommandEnabled(index);
        var symbol = this.commandSymbol(index);
        var name = this.commandName(index);
        UI.fillRoundRect(c, rect.x + 2, rect.y + 2, rect.width - 4, rect.height - 4, 10,
            selected ? CHIP_FILL_ON : CHIP_FILL, selected ? UI.ACCENT_SOFT : CHIP_STROKE, 1.5);
        c.paintOpacity = enabled ? 255 : 120;
        var iconSize = 22;
        var cy = rect.y + (rect.height - iconSize) / 2;
        c.fontSize = 16;
        c.textColor = selected ? '#ffffff' : '#d8e4f0';
        if (symbol === 'spin') {
            var price = this._machine.price;
            var text = priceText(price);
            var nx = rect.x + 10 + iconSize + 6;
            var nameW = c.measureTextWidth(name);
            UI.drawIconScaled(c, _spinIcon, rect.x + 10, cy, iconSize);
            c.drawText(name, nx, rect.y, nameW + 4, rect.height);
            c.fontSize = 14;
            var tw = c.measureTextWidth(text);
            var right = rect.x + rect.width - 10;
            c.textColor = $gameParty.gold() >= price ? UI.GOLD_TEXT : UI.POWER;
            c.drawText(text, right - tw, rect.y, tw, rect.height, 'right');
            // O icone da moeda so entra se nao encostar no "Girar".
            var coinX = right - tw - 22;
            if (price > 0 && coinX >= nx + nameW + 8) {
                UI.drawIconScaled(c, _currencyIcon, coinX, rect.y + (rect.height - 18) / 2, 18);
            }
        } else {
            var lw = c.measureTextWidth(name);
            var gx = rect.x + Math.floor((rect.width - (iconSize + 8 + lw)) / 2);
            if (symbol === 'cancel') {
                drawCross(c, gx + iconSize / 2, rect.y + rect.height / 2, 6, UI.MUTED);
            } else {
                UI.drawIconScaled(c, _cardsIcon, gx, cy, iconSize);
            }
            c.drawText(name, gx + iconSize + 8, rect.y, lw + 4, rect.height);
        }
        c.paintOpacity = 255;
        this.resetFontSettings();
    };

    //=========================================================================
    // Window_DTGachaPool — chances por raridade e as cartas da maquina
    //=========================================================================

    var POOL_TOP = 32;
    var BLOCK_HEAD = 30;
    var BLOCK_GAP = 10;
    var CARD_GAP = 8;
    var ROW_GAP = 8;

    function Window_DTGachaPool() {
        this.initialize.apply(this, arguments);
    }

    Window_DTGachaPool.prototype = Object.create(Window_Selectable.prototype);
    Window_DTGachaPool.prototype.constructor = Window_DTGachaPool;

    Window_DTGachaPool.prototype.initialize = function (x, y, width, height, m, state) {
        this._machine = m;
        this._state = state;
        this._entries = [];
        this._rows = [];
        this._blocks = [];
        Window_Selectable.prototype.initialize.call(this, x, y, width, height);
        UI.skinWindow(this);
        attachGlow(this);
        this.refresh();
    };

    Window_DTGachaPool.prototype.standardPadding = function () {
        return 10;
    };

    Window_DTGachaPool.prototype.maxItems = function () {
        return this._entries ? this._entries.length : 0;
    };

    Window_DTGachaPool.prototype.item = function (index) {
        var entry = this._entries[index === undefined ? this.index() : index];
        return entry ? entry.id : 0;
    };

    // Tudo cabe no painel: a carta encolhe ate as linhas caberem.
    Window_DTGachaPool.prototype.buildLayout = function () {
        var groups = poolGroups(this._machine);
        var cw = this.contentsWidth();
        var ch = this.contentsHeight();
        var fw = 64;
        var fh = 96;
        var perRow = 1;
        var fits = function (count) {
            return Math.ceil(count / perRow) * (fh + ROW_GAP);
        };
        for (; fw >= 30; fw -= 2) {
            fh = Math.round(fw * 1.5);
            perRow = Math.max(1, Math.floor((cw - 8 + CARD_GAP) / (fw + CARD_GAP)));
            var total = POOL_TOP;
            groups.forEach(function (g, i) {
                total += (i > 0 ? BLOCK_GAP : 0) + BLOCK_HEAD + fits(g.cards.length);
            });
            if (total <= ch) break;
        }
        var entries = [];
        var rows = [];
        var blocks = [];
        var y = POOL_TOP;
        groups.forEach(function (g, gi) {
            if (gi > 0) y += BLOCK_GAP;
            blocks.push({ group: g, y: y });
            y += BLOCK_HEAD;
            g.cards.forEach(function (id, i) {
                var col = i % perRow;
                if (col === 0) rows.push([]);
                rows[rows.length - 1].push(entries.length);
                entries.push({
                    id: id,
                    rare: g.rare,
                    x: 6 + col * (fw + CARD_GAP),
                    y: y + Math.floor(i / perRow) * (fh + ROW_GAP),
                    w: fw,
                    h: fh,
                    row: rows.length - 1
                });
            });
            y += fits(g.cards.length);
        });
        this._entries = entries;
        this._rows = rows;
        this._blocks = blocks;
    };

    Window_DTGachaPool.prototype.itemRect = function (index) {
        var e = this._entries[index];
        if (!e) return new Rectangle(0, 0, 0, 0);
        return new Rectangle(e.x - 4, e.y - 4, e.w + 8, e.h + 8);
    };

    // Sem rolagem: o layout ja cabe inteiro.
    Window_DTGachaPool.prototype.topRow = function () {
        return 0;
    };

    Window_DTGachaPool.prototype.maxTopRow = function () {
        return 0;
    };

    Window_DTGachaPool.prototype.setTopRow = function () {
    };

    Window_DTGachaPool.prototype.maxPageItems = function () {
        return this.maxItems();
    };

    Window_DTGachaPool.prototype.ensureCursorVisible = function () {
    };

    Window_DTGachaPool.prototype.cursorPagedown = function () {
    };

    Window_DTGachaPool.prototype.cursorPageup = function () {
    };

    Window_DTGachaPool.prototype.updateCursor = function () {
        this.setCursorRect(0, 0, 0, 0);
    };

    Window_DTGachaPool.prototype.cursorRight = function (wrap) {
        var i = this.index();
        if (i < this.maxItems() - 1) this.select(i + 1);
        else if (wrap) this.select(0);
    };

    Window_DTGachaPool.prototype.cursorLeft = function (wrap) {
        var i = this.index();
        if (i > 0) this.select(i - 1);
        else if (wrap) this.select(this.maxItems() - 1);
    };

    Window_DTGachaPool.prototype.cursorDown = function (wrap) {
        this.moveRow(1, wrap);
    };

    Window_DTGachaPool.prototype.cursorUp = function (wrap) {
        this.moveRow(-1, wrap);
    };

    // Linha de cima/baixo, na carta mais proxima da coluna atual.
    Window_DTGachaPool.prototype.moveRow = function (dir, wrap) {
        var current = this._entries[this.index()];
        if (!current || this._rows.length < 2) return;
        var row = current.row + dir;
        if (row < 0 || row >= this._rows.length) {
            if (!wrap) return;
            row = row < 0 ? this._rows.length - 1 : 0;
        }
        var best = -1;
        var bestDist = Infinity;
        this._rows[row].forEach(function (index) {
            var dist = Math.abs(this._entries[index].x - current.x);
            if (dist < bestDist) {
                bestDist = dist;
                best = index;
            }
        }, this);
        if (best >= 0) this.select(best);
    };

    Window_DTGachaPool.prototype.update = function () {
        Window_Selectable.prototype.update.call(this);
        updateGlow(this, 1);
        updateFaceWait(this);
    };

    Window_DTGachaPool.prototype.refresh = function () {
        this.buildLayout();
        var c = this.contents;
        if (!c) return;
        c.clear();
        this._dtWaitFaces = null;
        this.drawHeader();
        this._blocks.forEach(this.drawBlockHeader, this);
        this.drawAllItems();
        this.resetFontSettings();
    };

    Window_DTGachaPool.prototype.drawHeader = function () {
        var c = this.contents;
        var count = this._entries.length;
        c.fontSize = 13;
        c.textColor = UI.ACCENT;
        c.drawText('CHANCES E CARTAS', 6, 2, c.width - 12, 20);
        c.textColor = UI.MUTED;
        c.drawText(count === 1 ? '1 carta' : count + ' cartas', 6, 2, c.width - 12, 20, 'right');
        c.fillRect(6, 25, c.width - 12, 1, 'rgba(255, 255, 255, 0.12)');
    };

    Window_DTGachaPool.prototype.drawBlockHeader = function (block) {
        var c = this.contents;
        var g = block.group;
        var y = block.y;
        var color = rarityColor(g.rare);
        var pw = drawStylePill(c, rarityName(g.rare).toUpperCase(), 6, y + 3, 20, color, 11, false);
        var pct = percentText(g.chance) + '%';
        c.fontSize = 17;
        c.textColor = '#ffffff';
        var px = 6 + pw + 8;
        var pctW = c.measureTextWidth(pct);
        c.drawText(pct, px, y, pctW + 4, 26);
        var known = g.cards.filter(function (id) {
            return this._state.known[id];
        }, this).length;
        var countText = known + ' / ' + g.cards.length;
        c.fontSize = 13;
        var tw = c.measureTextWidth(countText);
        c.textColor = known >= g.cards.length ? GOOD : UI.MUTED;
        c.drawText(countText, c.width - 6 - tw, y, tw, 26, 'right');
        var bx = px + pctW + 12;
        drawRateBar(c, bx, y + 11, c.width - 6 - tw - 12 - bx, 5, g.chance, color);
    };

    Window_DTGachaPool.prototype.drawItem = function (index) {
        var e = this._entries[index];
        if (!e) return;
        var api = cardApi();
        var c = this.contents;
        var known = !!this._state.known[e.id];
        var showFace = known || !_hideUnknown;
        var face = showFace ? api.faceBitmap(e.id, e.w, e.h) : api.backBitmap(e.w, e.h);
        if (!face._dtReady) {
            waitFace(this, face);
            return;
        }
        c.paintOpacity = known ? 255 : (showFace ? 150 : 110);
        c.blt(face, 0, 0, face.width, face.height, e.x, e.y);
        c.paintOpacity = 255;
        if (this._state.sessionNew[e.id]) {
            // Texto escuro em fonte pequena some na fonte pixelada: branco.
            UI.drawPill(c, 'NOVA', e.x + e.w + 3, e.y - 3, 15, 'rgba(46, 160, 90, 0.92)', GOOD, '#ffffff', 10, true);
        }
    };

    //=========================================================================
    // Window_DTGachaDetail — a ficha do DT_CardGame; carta que falta
    // aparece virada
    //=========================================================================

    var Window_DTGachaDetail = null;

    function defineDetailWindow() {
        var api = cardApi();
        if (!api || !api.Window_DTCardDetail) return;
        var Base = api.Window_DTCardDetail;

        Window_DTGachaDetail = function () {
            this.initialize.apply(this, arguments);
        };
        Window_DTGachaDetail.prototype = Object.create(Base.prototype);
        Window_DTGachaDetail.prototype.constructor = Window_DTGachaDetail;

        Window_DTGachaDetail.prototype.initialize = function (x, y, width, height, m, state) {
            this._machine = m;
            this._state = state;
            Base.prototype.initialize.call(this, x, y, width, height);
        };

        Window_DTGachaDetail.prototype.showCard = function (cardId) {
            var mode = 'none';
            if (cardId) mode = this._state.known[cardId] || !_hideUnknown ? 'card' : 'unknown';
            this.setCard(cardId || 0, mode);
        };

        Window_DTGachaDetail.prototype.refresh = function () {
            if (this._mode === 'card') {
                Base.prototype.refresh.call(this);
                return;
            }
            var c = this.contents;
            c.clear();
            this.drawPanel();
            UI.drawCorners(c, 4, 4, c.width - 8, c.height - 8, 14, UI.ACCENT);
            if (this._mode === 'unknown') this.drawUnknown();
            this.resetFontSettings();
        };

        // Quantas o jogador tem, na linha do atributo (a direita).
        Window_DTGachaDetail.prototype.drawCardDetail = function (data) {
            Base.prototype.drawCardDetail.call(this, data);
            var c = this.contents;
            var count = ownedCount(data.id);
            var text = count > 0 ? 'x' + count + ' na coleção' : (this._state.known[data.id] ? 'Nenhuma agora' : 'Ainda não obtida');
            var tx = 18 + 144 + 16;
            c.fontSize = 13;
            c.textColor = count > 0 ? UI.ACCENT : UI.MUTED;
            c.drawText(text, tx, 16, c.width - tx - 18, 18, 'right');
        };

        Window_DTGachaDetail.prototype.drawUnknown = function () {
            var c = this.contents;
            var L = 18;
            var face = cardApi().backBitmap(144, 216);
            if (face._dtReady) {
                c.paintOpacity = 150;
                c.blt(face, 0, 0, face.width, face.height, L, 16);
                c.paintOpacity = 255;
            } else {
                waitFace(this, face);
            }
            var tx = L + 144 + 16;
            var tw = c.width - tx - L;
            var rare = cardRare(this._cardId);
            c.fontSize = 13;
            c.textColor = UI.MUTED;
            c.drawText('CARTA', tx, 16, tw, 18);
            fitFont(c, 'Carta desconhecida', tw, 24, 15);
            c.drawText('Carta desconhecida', tx, 34, tw, 32);
            drawStylePill(c, rarityName(rare), tx, 72, 22, rarityColor(rare), 12, false);
            c.fontSize = 14;
            c.textColor = '#c9d6e3';
            var group = poolGroups(this._machine).filter(function (g) {
                return g.rare === rare;
            })[0];
            var text = 'Esta carta ainda não faz parte da sua coleção. Gire a máquina para descobrir qual é.';
            if (group) text += ' Raridade ' + rarityName(rare) + ': ' + percentText(group.chance) + '% por giro.';
            wrapLines(c, text, tw).forEach(function (line, i) {
                c.drawText(line, tx, 108 + i * 20, tw, 20);
            });
        };
    }

    defineDetailWindow();

    //=========================================================================
    // Moldura das telas DT: fundo, cabecalho, rodape com dica, varredura e
    // animacoes de entrada/saida (como no DT_CardGame)
    //=========================================================================

    function makeLayout() {
        var w = Graphics.boxWidth;
        var h = Graphics.boxHeight;
        var footerY = h - FOOTER_H - 8;
        var bodyY = 12 + HEADER_H - 9 + GAP;
        var bodyH = footerY - 6 - bodyY;
        var innerW = w - EDGE * 2;
        var leftW = Math.floor((innerW - GAP) / 2);
        var rightX = EDGE + leftW + GAP;
        var machineH = bodyH - COMMAND_H - GAP;
        return {
            left: { x: EDGE, y: bodyY, w: leftW, h: bodyH },
            machine: { x: EDGE, y: bodyY, w: leftW, h: machineH },
            command: { x: EDGE, y: bodyY + machineH + GAP, w: leftW, h: COMMAND_H },
            pool: { x: rightX, y: bodyY, w: w - EDGE - rightX, h: bodyH },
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

    // Troca de modo: a janela reaparece deslizando um pouco.
    function popWindow(scene, win, dx) {
        scene._dtPops = scene._dtPops || [];
        win._dtPop = 0;
        win._dtPopDx = dx;
        win.alpha = 0;
        if (scene._dtPops.indexOf(win) < 0) scene._dtPops.push(win);
    }

    function updatePops(scene) {
        var list = scene._dtPops;
        if (!list) return;
        for (var i = list.length - 1; i >= 0; i--) {
            var win = list[i];
            win._dtPop++;
            var e = ease(win._dtPop / 12);
            win.x = win._dtBaseX + Math.round((1 - e) * win._dtPopDx);
            win.alpha = e;
            if (win._dtPop >= 12) list.splice(i, 1);
        }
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
            updatePops(scene);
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
            if (scene._dtPops && scene._dtPops.indexOf(s.win) >= 0) return;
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
    // Scene_DTGacha
    //=========================================================================

    function Scene_DTGacha() {
        this.initialize.apply(this, arguments);
    }

    Scene_DTGacha.prototype = Object.create(Scene_MenuBase.prototype);
    Scene_DTGacha.prototype.constructor = Scene_DTGacha;

    Scene_DTGacha.prototype.prepare = function (m) {
        this._machine = m;
    };

    Scene_DTGacha.prototype.create = function () {
        Scene_MenuBase.prototype.create.call(this);
        ImageManager.reserveSystem('IconSet');
        this._dtLayout = makeLayout();
        this._dtMode = 'menu';
        this._state = makeState(this._machine);
        this._pending = null;
        this.createDTWindows();
        var scene = this;
        var m = this._machine;
        createChrome(this, {
            icon: m.icon || _headerIcon,
            tag: m.tag,
            title: m.name,
            subtitle: function () {
                return scene.dtHeaderSubtitle();
            },
            right: function () {
                var p = progress(scene._state, m);
                return [
                    { text: UI.formatNumber($gameParty.gold()), icon: _currencyIcon },
                    { text: 'Coleção ' + p.known + ' / ' + p.total }
                ];
            }
        });
    };

    Scene_DTGacha.prototype.createDTWindows = function () {
        var L = this._dtLayout;
        var m = this._machine;

        var mr = panelRect(L.machine);
        this._machineWindow = new Window_DTGachaMachine(mr.x, mr.y, mr.w, mr.h, m, this._state);
        this.addWindow(this._machineWindow);
        addSlide(this, this._machineWindow, -40, 6);

        var cr = skinRect(L.command);
        this._commandWindow = new Window_DTGachaCommand(cr.x, cr.y, cr.w, cr.h, m);
        this._commandWindow.setHandler('spin', this.onSpin.bind(this));
        this._commandWindow.setHandler('cards', this.onCards.bind(this));
        this._commandWindow.setHandler('cancel', this.popScene.bind(this));
        this.addWindow(this._commandWindow);
        addSlide(this, this._commandWindow, -40, 8);

        var pr = skinRect(L.pool);
        this._poolWindow = new Window_DTGachaPool(pr.x, pr.y, pr.w, pr.h, m, this._state);
        this._poolWindow.setHandler('cancel', this.onPoolCancel.bind(this));
        this._poolWindow.deactivate();
        this.addWindow(this._poolWindow);
        addSlide(this, this._poolWindow, 40, 9);

        if (Window_DTGachaDetail) {
            var dr = panelRect(L.left);
            this._detailWindow = new Window_DTGachaDetail(dr.x, dr.y, dr.w, dr.h, m, this._state);
            this._detailWindow._dtBaseX = this._detailWindow.x;
            this._detailWindow._dtOutroDir = -1;
            this._detailWindow.hide();
            this.addWindow(this._detailWindow);
        }
    };

    Scene_DTGacha.prototype.dtHeaderSubtitle = function () {
        var m = this._machine;
        if (m.description) return m.description;
        var count = poolCards(m).length;
        return (count === 1 ? '1 carta' : count + ' cartas') + '  ·  ' + priceText(m.price) + ' por giro';
    };

    Scene_DTGacha.prototype.dtHeaderKey = function () {
        var p = progress(this._state, this._machine);
        return $gameParty.gold() + '|' + p.known;
    };

    // Sorteia, cobra e entrega na hora; a animacao so mostra o resultado.
    Scene_DTGacha.prototype.onSpin = function () {
        var m = this._machine;
        var cardId = $gameParty.gold() >= m.price ? roll(m) : 0;
        if (!cardId) {
            playSe(_noMoneySe);
            this._commandWindow.activate();
            return;
        }
        var isNew = !isKnown(cardId);
        // No limite de copias a carta nao entra (sem o aviso do DT_CardFusion:
        // a tela ja mostra) e parte do preco volta na revelacao.
        var capped = $gameParty.hasMaxItems($dataItems[cardId]);
        $gameParty.loseGold(m.price);
        if (!capped) $gameParty.gainItem($dataItems[cardId], 1);
        playSe(_paySe);
        this._pending = {
            cardId: cardId, rare: cardRare(cardId), isNew: isNew,
            capped: capped, refund: capped ? Math.floor(m.price * _limitRefund / 100) : 0
        };
        this._dtMode = 'spin';
        this._commandWindow.refresh();
        this._commandWindow.deactivate();
        this._machineWindow.startSpin(this._pending, this.onRevealed.bind(this));
    };

    Scene_DTGacha.prototype.onRevealed = function () {
        var result = this._pending;
        this._pending = null;
        if (result && result.isNew) this._state.sessionNew[result.cardId] = true;
        if (result && result.refund > 0) {
            $gameParty.gainGold(result.refund);
            SoundManager.playShop();
        }
        refreshKnown(this._state, this._machine);
        this._machineWindow.refresh();
        this._poolWindow.refresh();
        this._commandWindow.refresh();
        this._commandWindow.lockUntilRelease();
        this._commandWindow.activate();
        this._dtMode = 'menu';
    };

    Scene_DTGacha.prototype.onCards = function () {
        this._dtMode = 'browse';
        this._machineWindow.hide();
        this._commandWindow.hide();
        var pool = this._poolWindow;
        pool.select(Math.max(0, Math.min(pool.index(), pool.maxItems() - 1)));
        pool.activate();
        if (this._detailWindow) {
            this._detailWindow.show();
            this._detailWindow.showCard(pool.item());
            this._detailWindow.refresh();
            popWindow(this, this._detailWindow, -24);
        }
    };

    Scene_DTGacha.prototype.onPoolCancel = function () {
        this._dtMode = 'menu';
        this._poolWindow.deactivate();
        if (this._detailWindow) this._detailWindow.hide();
        this._machineWindow.show();
        this._commandWindow.show();
        popWindow(this, this._machineWindow, -24);
        popWindow(this, this._commandWindow, -24);
        this._commandWindow.activate();
    };

    Scene_DTGacha.prototype.update = function () {
        Scene_MenuBase.prototype.update.call(this);
        if (this._dtMode === 'spin' && this.isSkipTriggered()) this._machineWindow.skipSpin();
        if (this._dtMode === 'browse' && this._detailWindow) this._detailWindow.showCard(this._poolWindow.item());
        updateChrome(this, this.dtHint());
    };

    Scene_DTGacha.prototype.isSkipTriggered = function () {
        return Input.isTriggered('ok') || Input.isTriggered('cancel') || TouchInput.isTriggered() || TouchInput.isCancelled();
    };

    Scene_DTGacha.prototype.dtHint = function () {
        if (this._dtMode === 'spin') return 'Confirmar: pular a animação';
        if (this._dtMode === 'browse') return 'Setas: escolher a carta      Cancelar: voltar';
        var cmd = this._commandWindow;
        if (cmd.currentSymbol() === 'spin' && !cmd.isCurrentItemEnabled() && poolCards(this._machine).length > 0) {
            return 'Bits insuficientes para girar      Cancelar: sair';
        }
        return 'Esq. / Dir.: escolher      Confirmar: selecionar      Cancelar: sair';
    };

    Scene_DTGacha.prototype.stop = function () {
        Scene_MenuBase.prototype.stop.call(this);
        startOutro(this);
    };

    Scene_DTGacha.prototype.isBusy = function () {
        return chromeBusy(this) || Scene_MenuBase.prototype.isBusy.call(this);
    };

    //=========================================================================
    // Comando de plugin, codigo de texto e API
    //=========================================================================

    function openMachine(id) {
        var m = machine(id);
        if (!m) {
            console.warn('DT_CardGacha: a maquina "' + id + '" nao existe no parametro Maquinas.');
            return false;
        }
        if (!cardApi()) {
            console.error('DT_CardGacha: o DT_CardGame precisa estar acima deste plugin.');
            return false;
        }
        SceneManager.push(Scene_DTGacha);
        SceneManager.prepareNextScene(m);
        return true;
    }

    var _Game_Interpreter_pluginCommand = Game_Interpreter.prototype.pluginCommand;
    Game_Interpreter.prototype.pluginCommand = function (command, args) {
        _Game_Interpreter_pluginCommand.call(this, command, args);
        if (String(command).toLowerCase() !== 'dtgacha') return;
        var sub = String(args[0] || '').toLowerCase();
        if (sub === 'open') openMachine(args[1]);
    };

    // \CHANCES[id] -> "Comum 61%, Incomum 25% e Rara 14%". (\G... nao serve:
    // o RPG Maker troca todo \G pela moeda.)
    var _Window_Base_convertEscapeCharacters = Window_Base.prototype.convertEscapeCharacters;
    Window_Base.prototype.convertEscapeCharacters = function (text) {
        text = _Window_Base_convertEscapeCharacters.call(this, text);
        return text.replace(/\x1bCHANCES\[([^\]]+)\]/gi, function (all, id) {
            return oddsText(id);
        });
    };

    window.Scene_DTGacha = Scene_DTGacha;
    window.DTCardGacha = {
        open: openMachine,
        machine: machine,
        roll: function (id) {
            var m = machine(id);
            return m ? roll(m) : 0;
        },
        oddsText: oddsText
    };
})();
