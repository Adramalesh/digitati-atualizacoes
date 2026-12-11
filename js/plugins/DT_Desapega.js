//=============================================================================
// DT_Desapega.js
//=============================================================================
/*:
 * @plugindesc v1.1 Site Desapega sem Eventos Comuns: vitrine, encomenda,
 * retirada nos Correios, popup de chegada e aviso de novidades.
 * @author Walter
 *
 * @param Products
 * @text Itens a venda
 * @type struct<DTProduct>[]
 * @desc Vitrine do Site Desapega, na ordem. Cada entrada precisa ser um
 * item/arma/armadura diferente.
 * @default ["{\"name\":\"CD ROOM - Pacote de 30mb\",\"kind\":\"item\",\"itemId\":\"10\",\"amount\":\"1\",\"icon\":\"891\",\"price\":\"1500\",\"minutes\":\"5\",\"freeShipping\":\"true\",\"description\":\"\\\"O \\\\\\\\ii[10] libera uma habilidade para o Agente. Aumenta o Movimento em +1.\\\"\",\"show\":\"$gameSwitches.value(52)\",\"unique\":\"true\",\"boughtSwitch\":\"145\",\"onDeliver\":\"\\\"\\\"\"}","{\"name\":\"Coturno Reforçado\",\"kind\":\"armor\",\"itemId\":\"9\",\"amount\":\"1\",\"icon\":\"140\",\"price\":\"2000\",\"minutes\":\"5\",\"freeShipping\":\"true\",\"description\":\"\\\"O \\\\\\\\ia[9] é um equipamento para Agentes. Aumenta o Movimento em +1 para quem equipar.\\\\nEm boas condições, pouco tempo de uso. Não aceito troca.\\\"\",\"show\":\"$gameSwitches.value(52)\",\"unique\":\"true\",\"boughtSwitch\":\"146\",\"onDeliver\":\"\\\"\\\"\"}","{\"name\":\"Anti-Paralisia\",\"kind\":\"armor\",\"itemId\":\"10\",\"amount\":\"1\",\"icon\":\"883\",\"price\":\"2000\",\"minutes\":\"10\",\"freeShipping\":\"true\",\"description\":\"\\\"O \\\\\\\\ia[10] é um Digicore. Seus Digimons ganham imunidade a Paralisia.\\\\nCansado de levar Paralisia em DataBase Forest? Agora já era! Esse Digicore resolve sua vida.\\\"\",\"show\":\"$gameSwitches.value(52)\",\"unique\":\"true\",\"boughtSwitch\":\"147\",\"onDeliver\":\"\\\"if (!$gameParty.hasItem($dataItems[352])) $gameParty.gainItem($dataItems[352], 1);\\\"\"}","{\"name\":\"CD ROOM - Cabo DSL\",\"kind\":\"item\",\"itemId\":\"16\",\"amount\":\"1\",\"icon\":\"891\",\"price\":\"10000\",\"minutes\":\"10\",\"freeShipping\":\"true\",\"description\":\"\\\"O \\\\\\\\ii[16] libera uma habilidade para o Agente. Aumenta o ataque em 10% e diminui a defesa em 20%.\\\\nConsegui explorando Factory Town.\\\"\",\"show\":\"$gameSwitches.value(618)\",\"unique\":\"true\",\"boughtSwitch\":\"148\",\"onDeliver\":\"\\\"\\\"\"}","{\"name\":\"Defray555\",\"kind\":\"armor\",\"itemId\":\"28\",\"amount\":\"1\",\"icon\":\"1602\",\"price\":\"15000\",\"minutes\":\"10\",\"freeShipping\":\"true\",\"description\":\"\\\"O \\\\\\\\ia[28] é um Malware. 30% de chance de aplicar 10% redução de ataque no inimigo que acertar um ataque em um Digimon aliado.\\\\nSó compre se souber usar.\\\"\",\"show\":\"$gameSwitches.value(618)\",\"unique\":\"true\",\"boughtSwitch\":\"149\",\"onDeliver\":\"\\\"\\\"\"}","{\"name\":\"Brinco do Escudo Superior\",\"kind\":\"armor\",\"itemId\":\"29\",\"amount\":\"1\",\"icon\":\"743\",\"price\":\"10000\",\"minutes\":\"10\",\"freeShipping\":\"true\",\"description\":\"\\\"O \\\\\\\\ia[29] é um Brinco. Aumenta a defesa em 10% para os humanos.\\\\nA Joalheria Rosemon lança mais uma coleção imperdível.\\\"\",\"show\":\"$gameSwitches.value(618)\",\"unique\":\"true\",\"boughtSwitch\":\"150\",\"onDeliver\":\"\\\"\\\"\"}","{\"name\":\"Colar Abençoado\",\"kind\":\"armor\",\"itemId\":\"90\",\"amount\":\"1\",\"icon\":\"5354\",\"price\":\"85000\",\"minutes\":\"5\",\"freeShipping\":\"true\",\"description\":\"\\\"O \\\\\\\\ia[90] é um colar equipado no slot de Chapéu. Enquanto equipado, libera uma habilidade para o agente chamado Toque da Vida. Acorda um humano desmaiado com 1 de HP.\\\"\",\"show\":\"$gameSwitches.value(1411)\",\"unique\":\"true\",\"boughtSwitch\":\"196\",\"onDeliver\":\"\\\"\\\"\"}","{\"name\":\"Placa de Mineração\",\"kind\":\"armor\",\"itemId\":\"91\",\"amount\":\"1\",\"icon\":\"884\",\"price\":\"65000\",\"minutes\":\"5\",\"freeShipping\":\"true\",\"description\":\"\\\"O \\\\\\\\ia[91] é um Digicore. Ele é um daqueles Digicores que só podem ser equipados em humanos. ENTRETANTO, para compensar, o efeito dele é bueno! +50 de ATK quando estiver com 1 de HP, decaindo conforme a vida aumenta.\\\"\",\"show\":\"$gameSwitches.value(1411)\",\"unique\":\"true\",\"boughtSwitch\":\"198\",\"onDeliver\":\"\\\"\\\"\"}"]
 *
 * @param Site Icon
 * @text Icone do site
 * @desc Pisca ao lado do D-Terminal no menu principal quando ha novidade.
 * @type number
 * @default 208
 *
 * @param Arrived Switch
 * @text Switch: encomenda chegou
 * @desc Ligada enquanto a encomenda espera ser retirada. Use como condicao
 * da pagina dos pontos de retirada (Correios).
 * @type switch
 * @default 51
 *
 * @param Pending Switch
 * @text Switch: encomenda a caminho
 * @desc Opcional. Ligada do pedido ate a chegada. Nao use a 50 enquanto o
 * Evento Comum 20 (paralelo, sistema antigo) existir.
 * @type switch
 * @default 0
 *
 * @param First Access Switch
 * @text Switch: primeiro acesso
 * @desc Ligada depois das mensagens do primeiro acesso ao site.
 * @type switch
 * @default 49
 *
 * @param First Access Messages
 * @text Mensagens do primeiro acesso
 * @desc Mostradas dentro do D-Terminal na primeira vez que o site e aberto.
 * @type struct<DTMessage>[]
 * @default ["{\"face\":\"\",\"faceIndex\":\"0\",\"rows\":\"6\",\"text\":\"\\\"O site Desapega é um mercado online de rede privada para certos computadores por serem exclusivos de Agentes, cujo objetivo é vender itens raros. Caso encomende um item, terá que esperar ele ser entregue. Você irá poder verificar na sua caixa de correios. Nota: só pode encomendar um item por vez.\\\"\"}","{\"face\":\"MC\",\"faceIndex\":\"0\",\"rows\":\"0\",\"text\":\"\\\"(Meu pai deve ter posto o login dele aqui.)\\\"\"}"]
 *
 * @param One Order Text
 * @text Texto: uma por vez
 * @desc Ao tentar encomendar com outra encomenda pendente.
 * @default Só pode uma encomenda por vez.
 *
 * @param No Money Text
 * @text Texto: sem bytes
 * @default Você não tem bytes suficiente.
 *
 * @param Pickup Balloon
 * @text Retirada: balao
 * @desc Balao no jogador ao usar o ponto de retirada (0 = nenhum).
 * @type number
 * @default 8
 *
 * @param Pickup Face
 * @text Retirada: face
 * @type file
 * @dir img/faces/
 * @require 1
 * @default MC
 *
 * @param Pickup Face Index
 * @text Retirada: indice da face
 * @type number
 * @max 7
 * @default 0
 *
 * @param Pickup Text
 * @text Retirada: texto
 * @default Chegou uma encomenda.
 *
 * @param Pickup SE
 * @text Retirada: SE
 * @type file
 * @dir audio/se/
 * @require 1
 * @default Item3
 *
 * @param Received Title
 * @text Retirada: titulo da janela
 * @desc Janela do item recebido, no estilo do Site Desapega.
 * @default ENCOMENDA RECEBIDA!
 *
 * @param Received Subtitle
 * @text Retirada: subtitulo da janela
 * @default Você adquiriu
 *
 * @param Empty Text
 * @text Retirada: sem encomenda
 * @desc Fala quando nao ha nada para retirar. Vazio = nada acontece.
 * @default Nenhuma encomenda para mim.
 *
 * @param Popup SE
 * @text Popup: SE
 * @type file
 * @dir audio/se/
 * @require 1
 * @default mixkit-soap-bubble-sound-2925
 *
 * @param Popup Duration
 * @text Popup: duracao (frames)
 * @desc Tempo parado na tela, sem contar a entrada e a saida (60 = 1 s).
 * @type number
 * @min 30
 * @default 240
 *
 * @param Popup Title
 * @text Popup: titulo
 * @default Sua encomenda chegou!
 *
 * @param Popup Text
 * @text Popup: texto
 * @default Retire nos Correios.
 *
 * @help
 * ============================================================================
 * Site Desapega
 * ============================================================================
 *
 * Vitrine, encomenda, contagem e entrega ficam todas neste plugin, sem
 * Evento Comum. A tela continua sendo a do DT_DTerminal.
 *
 * Itens: cadastrados em "Itens a venda". Preco, minutos, "Frete gratis" e a
 * descricao aparecem na vitrine (quebra de linha na descricao = nova linha).
 * "Condicao para aparecer" e codigo JS, ex.: $gameSwitches.value(52).
 * "Compra unica" deixa o item como "Adquirido" depois de encomendado.
 * "Switch de comprado" (opcional) e ligada ao encomendar; se um evento
 * liga-la, o item tambem conta como adquirido.
 *
 * Encomenda: sempre uma por vez; a proxima so depois de retirar a atual.
 * O tempo e contado pelo proprio plugin (tempo de jogo, vai no save). O
 * Timer do RPG Maker nao e usado. Desde a v1.1 a contagem segue o relogio
 * (60 passos de logica por segundo), sem atrasar quando o fps cai nem
 * adiantar em monitor de 120/144 Hz. Corre no mapa, nas batalhas e nos
 * menus; para fora da partida (titulo, game over) e com o jogo fechado.
 * Encomenda a caminho num save da v1.0 continua com o tempo que faltava.
 *
 * Chegada: popup no canto inferior direito (mapa e batalha; se chegar num
 * menu, aparece ao voltar ao mapa), liga a "Switch: encomenda chegou" e o
 * icone do site pisca ao lado do D-Terminal no menu principal ate o jogador
 * abrir o Site Desapega. Item novo a venda tambem faz o icone piscar.
 * O popup e o mesmo dos e-mails (DT_DTerminal): se chegarem juntos, ficam
 * empilhados.
 *
 * Comandos de plugin:
 *   DTDesapega Retirar
 *     Ponto de retirada (Correios ou qualquer evento). Entrega a encomenda
 *     que chegou: fala de "Retirada: texto" e depois a janela do item no
 *     estilo do Site Desapega (espera o jogador confirmar). Sem encomenda,
 *     mostra a "Retirada: sem encomenda".
 *     Sugestao: pagina com a condicao "Switch: encomenda chegou".
 *   DTDesapega Chegar
 *     Faz a encomenda atual chegar na hora (para testes).
 *
 * Saves antigos: na primeira carga, as switches do sistema antigo (Eventos
 * Comuns 900-907, 20 e 12) viram o estado novo. Encomenda a caminho continua
 * com o tempo que faltava no Timer (o Timer e desligado) e encomenda que ja
 * tinha chegado continua esperando nos Correios.
 *
 * Script: DTDesapega.hasOrder(), DTDesapega.isArrived(),
 *         DTDesapega.remainingSeconds(),
 *         DTDesapega.arrive()  (= DTDesapega Chegar)
 */
/*~struct~DTProduct:
 * @param name
 * @text Nome
 * @desc Vazio = nome do item.
 *
 * @param kind
 * @text Tipo
 * @type select
 * @option item
 * @option weapon
 * @option armor
 * @default item
 *
 * @param itemId
 * @text ID do item/arma/armadura
 * @type number
 * @min 1
 * @default 1
 *
 * @param amount
 * @text Quantidade
 * @type number
 * @min 1
 * @default 1
 *
 * @param icon
 * @text Icone
 * @desc 0 = icone do item.
 * @type number
 * @default 0
 *
 * @param price
 * @text Preco (bytes)
 * @type number
 * @default 0
 *
 * @param minutes
 * @text Minutos para entregar
 * @type number
 * @decimals 1
 * @default 5
 *
 * @param freeShipping
 * @text Frete gratis
 * @type boolean
 * @default true
 *
 * @param description
 * @text Descricao
 * @type note
 * @default ""
 *
 * @param show
 * @text Condicao para aparecer
 * @desc Codigo JS. Vazio = sempre aparece.
 *
 * @param unique
 * @text Compra unica
 * @desc true = depois de encomendado fica "Adquirido".
 * @type boolean
 * @default true
 *
 * @param boughtSwitch
 * @text Switch de comprado
 * @desc Opcional. Ligada ao encomendar; ligada por evento, o item conta
 * como ja adquirido.
 * @type switch
 * @default 0
 *
 * @param onDeliver
 * @text Script ao retirar
 * @desc Opcional. Codigo JS rodado quando o item e retirado.
 * @type note
 * @default ""
 */
/*~struct~DTMessage:
 * @param face
 * @text Face
 * @type file
 * @dir img/faces/
 * @require 1
 *
 * @param faceIndex
 * @text Indice da face
 * @type number
 * @max 7
 * @default 0
 *
 * @param rows
 * @text Linhas da janela
 * @desc 0 = padrao (YEP_MessageCore).
 * @type number
 * @default 0
 *
 * @param text
 * @text Texto
 * @type note
 * @default ""
 */

window.Imported = window.Imported || {};
window.Imported.DT_Desapega = true;

(function () {
    'use strict';

    var params = PluginManager.parameters('DT_Desapega');

    function paramNumber(name, fallback) {
        var value = params[name];
        return value === undefined || value === '' ? fallback : Number(value);
    }

    function paramText(name, fallback) {
        var value = params[name];
        return value === undefined ? fallback : String(value);
    }

    // Campos "note" chegam como string JSON ("texto\ncom quebras").
    function parseNote(raw) {
        if (!raw) return '';
        try {
            var value = JSON.parse(raw);
            return typeof value === 'string' ? value : String(raw);
        } catch (e) {
            return String(raw);
        }
    }

    function parseStructList(raw, label) {
        if (!raw) return [];
        try {
            return JSON.parse(raw).map(function (json) {
                return JSON.parse(json);
            });
        } catch (e) {
            console.error('DT_Desapega: parametro "' + label + '" invalido', e);
            return [];
        }
    }

    var KIND_PREFIX = { item: 'i', weapon: 'w', armor: 'a' };
    var ESCAPE_CODE = { item: 'ii', weapon: 'iw', armor: 'ia' };

    function productKey(kind, itemId) {
        return (KIND_PREFIX[kind] || 'i') + itemId;
    }

    var _products = parseStructList(params['Products'], 'Itens a venda').map(function (raw) {
        var kind = KIND_PREFIX[raw.kind] ? String(raw.kind) : 'item';
        var itemId = Number(raw.itemId || 0);
        return {
            key: productKey(kind, itemId),
            name: String(raw.name || '').trim(),
            kind: kind,
            itemId: itemId,
            amount: Math.max(1, Number(raw.amount || 1)),
            icon: Number(raw.icon || 0),
            price: Math.max(0, Number(raw.price || 0)),
            minutes: Math.max(0, Number(raw.minutes || 0)),
            freeShipping: String(raw.freeShipping) !== 'false',
            description: parseNote(raw.description).trim(),
            show: String(raw.show || '').trim(),
            unique: String(raw.unique) !== 'false',
            boughtSwitch: Number(raw.boughtSwitch || 0),
            onDeliver: parseNote(raw.onDeliver).trim()
        };
    }).filter(function (product) {
        return product.itemId > 0;
    });

    var _firstAccessMessages = parseStructList(params['First Access Messages'], 'Mensagens do primeiro acesso').map(function (raw) {
        return {
            face: String(raw.face || ''),
            faceIndex: Number(raw.faceIndex || 0),
            rows: Number(raw.rows || 0),
            text: parseNote(raw.text)
        };
    }).filter(function (message) {
        return message.text.trim() !== '';
    });

    var _siteIcon = paramNumber('Site Icon', 208);
    var _arrivedSwitch = paramNumber('Arrived Switch', 51);
    var _pendingSwitch = paramNumber('Pending Switch', 0);
    var _firstAccessSwitch = paramNumber('First Access Switch', 49);
    var _oneOrderText = paramText('One Order Text', 'Só pode uma encomenda por vez.');
    var _noMoneyText = paramText('No Money Text', 'Você não tem bytes suficiente.');
    var _pickupBalloon = paramNumber('Pickup Balloon', 8);
    var _pickupFace = paramText('Pickup Face', 'MC');
    var _pickupFaceIndex = paramNumber('Pickup Face Index', 0);
    var _pickupText = paramText('Pickup Text', 'Chegou uma encomenda.');
    var _pickupSe = paramText('Pickup SE', 'Item3');
    var _receivedTitle = paramText('Received Title', 'ENCOMENDA RECEBIDA!');
    var _receivedSubtitle = paramText('Received Subtitle', 'Você adquiriu');
    var _emptyText = paramText('Empty Text', 'Nenhuma encomenda para mim.');
    var _popupSe = paramText('Popup SE', 'mixkit-soap-bubble-sound-2925');
    var _popupDuration = Math.max(30, paramNumber('Popup Duration', 240));
    var _popupTitle = paramText('Popup Title', 'Sua encomenda chegou!');
    var _popupText = paramText('Popup Text', 'Retire nos Correios.');

    // Sistema antigo (Eventos Comuns 900-907 / 20 / 12): por item, a switch
    // "a caminho" (Timer rodando) e a "chegou" (esperando nos Correios).
    var LEGACY_ORDERS = [
        { kind: 'item', itemId: 10, transit: 121, arrived: 122 },
        { kind: 'armor', itemId: 9, transit: 124, arrived: 125 },
        { kind: 'armor', itemId: 10, transit: 127, arrived: 128 },
        { kind: 'item', itemId: 16, transit: 136, arrived: 137 },
        { kind: 'armor', itemId: 28, transit: 139, arrived: 140 },
        { kind: 'armor', itemId: 29, transit: 142, arrived: 143 },
        { kind: 'armor', itemId: 90, transit: 197, arrived: 200 },
        { kind: 'armor', itemId: 91, transit: 199, arrived: 201 }
    ];
    var LEGACY_ORDER_SWITCH = 50; // ligava o Evento Comum 20 (paralelo)
    var LEGACY_TIMER_SWITCH = 54;

    //=========================================================================
    // Itens
    //=========================================================================

    function dataOf(kind, itemId) {
        if (kind === 'weapon') return $dataWeapons[itemId];
        if (kind === 'armor') return $dataArmors[itemId];
        return $dataItems[itemId];
    }

    function findProduct(key) {
        for (var i = 0; i < _products.length; i++) {
            if (_products[i].key === key) return _products[i];
        }
        return null;
    }

    function productName(product) {
        if (product.name) return product.name;
        var data = dataOf(product.kind, product.itemId);
        return data ? data.name : '';
    }

    function productIcon(product) {
        if (product.icon) return product.icon;
        var data = dataOf(product.kind, product.itemId);
        return data ? data.iconIndex : 0;
    }

    function reportConditionError(product, error) {
        console.error('DT_Desapega: erro na condicao do item "' + productName(product) + '"', error);
    }

    function isProductVisible(product) {
        if (!product.show) return true;
        if (!product._showFn) {
            try {
                product._showFn = new Function('return (' + product.show + ');');
            } catch (e) {
                reportConditionError(product, e);
                product._showFn = function () {
                    return false;
                };
            }
        }
        try {
            return !!product._showFn();
        } catch (e) {
            reportConditionError(product, e);
            return false;
        }
    }

    function visibleProducts() {
        return _products.filter(isProductVisible);
    }

    //=========================================================================
    // Estado (vai no save, dentro do $gameSystem)
    //=========================================================================

    function newState() {
        return { order: null, bought: {}, seen: {}, arrivalUnseen: false, firstAccess: false };
    }

    function state() {
        if (!$gameSystem._dtDesapega) migrateLegacy($gameSystem);
        convertReadyAt($gameSystem);
        return $gameSystem._dtDesapega;
    }

    var _Game_System_initialize = Game_System.prototype.initialize;
    Game_System.prototype.initialize = function () {
        _Game_System_initialize.call(this);
        this._dtDesapega = newState();
    };

    // Save sem o estado novo = save do sistema antigo.
    var _Game_System_onAfterLoad = Game_System.prototype.onAfterLoad;
    Game_System.prototype.onAfterLoad = function () {
        _Game_System_onAfterLoad.call(this);
        if (!this._dtDesapega) migrateLegacy(this);
        syncSwitches();
    };

    function setSwitch(id, value) {
        if (id > 0 && $gameSwitches.value(id) !== value) $gameSwitches.setValue(id, value);
    }

    function syncSwitches() {
        var order = state().order;
        setSwitch(_pendingSwitch, !!order && !order.arrived);
        setSwitch(_arrivedSwitch, !!order && order.arrived);
    }

    function makeOrder(product, frames) {
        return {
            key: product.key,
            kind: product.kind,
            itemId: product.itemId,
            amount: product.amount,
            name: productName(product),
            icon: productIcon(product),
            framesLeft: Math.max(0, Math.round(frames)),
            arrived: false
        };
    }

    // v1.0 guardava a hora de chegada no Graphics.frameCount (quadros
    // desenhados, que atrasa quando o fps cai). Vira o que faltava no save.
    function convertReadyAt(system) {
        var order = system._dtDesapega && system._dtDesapega.order;
        if (!order || order.readyAt === undefined) return;
        var now = typeof system._framesOnSave === 'number' ? system._framesOnSave : Graphics.frameCount;
        if (order.framesLeft === undefined) order.framesLeft = Math.max(0, order.readyAt - now);
        delete order.readyAt;
    }

    function migrateLegacy(system) {
        var st = newState();
        system._dtDesapega = st;
        var timerWasOrder = false;
        LEGACY_ORDERS.forEach(function (entry) {
            var inTransit = $gameSwitches.value(entry.transit);
            var arrived = $gameSwitches.value(entry.arrived);
            if (!inTransit && !arrived) return;
            if (inTransit) timerWasOrder = true;
            if (!st.order) {
                var key = productKey(entry.kind, entry.itemId);
                var product = findProduct(key) || { key: key, kind: entry.kind, itemId: entry.itemId, amount: 1, name: '', icon: 0 };
                var frames = !arrived && $gameTimer.isWorking() ? $gameTimer._frames : 0;
                st.order = makeOrder(product, frames);
                st.order.arrived = arrived;
                st.arrivalUnseen = arrived;
            }
            $gameSwitches.setValue(entry.transit, false);
            $gameSwitches.setValue(entry.arrived, false);
        });
        if (timerWasOrder) $gameTimer.stop();
        setSwitch(LEGACY_ORDER_SWITCH, false);
        setSwitch(LEGACY_TIMER_SWITCH, false);
        if (_firstAccessSwitch > 0 && $gameSwitches.value(_firstAccessSwitch)) {
            st.firstAccess = true;
            visibleProducts().forEach(function (product) {
                st.seen[product.key] = true;
            });
        }
    }

    //=========================================================================
    // Encomenda
    //=========================================================================

    function isBought(product) {
        if (!product.unique) return false;
        if (state().bought[product.key]) return true;
        return product.boughtSwitch > 0 && $gameSwitches.value(product.boughtSwitch);
    }

    function isNewProduct(product) {
        return !state().seen[product.key] && !isBought(product);
    }

    function remainingSeconds() {
        var order = state().order;
        if (!order || order.arrived) return 0;
        return Math.max(0, Math.ceil(order.framesLeft / 60));
    }

    // '' = pode encomendar; senao o motivo.
    function orderBlock(product) {
        if (isBought(product)) return 'bought';
        if (state().order) return 'order';
        if ($gameParty.gold() < product.price) return 'money';
        return '';
    }

    function placeOrder(product) {
        if (orderBlock(product)) return false;
        var st = state();
        $gameParty.loseGold(product.price);
        st.order = makeOrder(product, product.minutes * 3600);
        st.seen[product.key] = true;
        if (product.unique) st.bought[product.key] = true;
        if (product.boughtSwitch > 0) $gameSwitches.setValue(product.boughtSwitch, true);
        syncSwitches();
        return true;
    }

    function arrive() {
        var st = state();
        var order = st.order;
        if (!order || order.arrived) return;
        order.arrived = true;
        st.arrivalUnseen = true;
        syncSwitches();
        // Aviso do DT_DTerminal: empilha com os de e-mail se chegarem juntos.
        if (window.DTUI && window.DTUI.pushToast) {
            window.DTUI.pushToast({
                appIcon: _siteIcon,
                appName: 'Site Desapega',
                icon: order.icon,
                title: _popupTitle,
                name: order.name,
                text: _popupText,
                se: _popupSe,
                duration: _popupDuration
            });
        }
    }

    function updateOrder() {
        var order = state().order;
        if (order && !order.arrived && order.framesLeft <= 0) arrive();
    }

    // 1 passo de logica = 1/60 s de jogo, com qualquer fps ou monitor (o
    // TDDP_FluidTimestep roda a logica a 60 por segundo). Corre em toda cena
    // do jogo; fora da partida (inicio, titulo, game over) nao.
    function tickOrder() {
        if (!$gameSystem || !$gameSystem._dtDesapega) return;
        var order = state().order;
        if (order && !order.arrived && order.framesLeft > 0) order.framesLeft--;
    }

    function countsTime(scene) {
        return !!scene && !(scene instanceof Scene_Boot) && !(scene instanceof Scene_Title) &&
            !(scene instanceof Scene_Gameover);
    }

    function deliver(order) {
        var st = state();
        st.order = null;
        st.arrivalUnseen = false;
        syncSwitches();
        var data = dataOf(order.kind, order.itemId);
        if (data) $gameParty.gainItem(data, order.amount);
        var product = findProduct(order.key);
        if (product && product.onDeliver) {
            try {
                new Function(product.onDeliver)();
            } catch (e) {
                console.error('DT_Desapega: erro no script de retirada de "' + order.name + '"', e);
            }
        }
    }

    //=========================================================================
    // Novidades (icone piscando no menu)
    //=========================================================================

    function newProductCount() {
        return visibleProducts().filter(isNewProduct).length;
    }

    function hasNews() {
        return state().arrivalUnseen || newProductCount() > 0;
    }

    function markSeen() {
        var st = state();
        visibleProducts().forEach(function (product) {
            st.seen[product.key] = true;
        });
        st.arrivalUnseen = false;
    }

    function formatClock(seconds) {
        var m = Math.floor(seconds / 60);
        var s = seconds % 60;
        return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
    }

    function statusText() {
        var order = state().order;
        if (!order) return '';
        if (order.arrived) return 'Encomenda nos Correios';
        return 'Encomenda a caminho · ' + formatClock(remainingSeconds());
    }

    function badgeText() {
        var order = state().order;
        if (order) return order.arrived ? 'CHEGOU' : 'A CAMINHO';
        return newProductCount() > 0 ? 'NOVO' : '';
    }

    //=========================================================================
    // Listas de comandos (mensagens rodadas pelo interpretador)
    //=========================================================================

    function endCommand() {
        return { code: 0, indent: 0, parameters: [] };
    }

    function pluginLine(text) {
        return { code: 356, indent: 0, parameters: [text] };
    }

    function scriptLine(text) {
        return { code: 355, indent: 0, parameters: [text] };
    }

    function seCommand(name) {
        return { code: 250, indent: 0, parameters: [{ name: name, volume: 90, pitch: 100, pan: 0 }] };
    }

    // position: 0 topo, 1 meio, 2 embaixo. rows > 0 muda as linhas da janela
    // (YEP_MessageCore) so para esta mensagem.
    function pushMessage(list, face, faceIndex, position, text, rows) {
        var restoreRows = rows > 0 && $gameSystem.messageRows ? $gameSystem.messageRows() : 0;
        if (restoreRows) list.push(pluginLine('MessageRows ' + rows));
        list.push({ code: 101, indent: 0, parameters: [face || '', faceIndex || 0, 0, position] });
        String(text).replace(/\r/g, '').split('\n').forEach(function (line) {
            list.push({ code: 401, indent: 0, parameters: [line] });
        });
        if (restoreRows) list.push(pluginLine('MessageRows ' + restoreRows));
    }

    function firstAccessCommands() {
        var st = state();
        if (st.firstAccess || (_firstAccessSwitch > 0 && $gameSwitches.value(_firstAccessSwitch))) return null;
        if (_firstAccessMessages.length === 0) return null;
        var list = [];
        _firstAccessMessages.forEach(function (message) {
            pushMessage(list, message.face, message.faceIndex, 1, message.text, message.rows);
        });
        list.push(endCommand());
        return list;
    }

    function markFirstAccess() {
        state().firstAccess = true;
        setSwitch(_firstAccessSwitch, true);
    }

    function blockMessageCommands(reason) {
        var list = [seCommand('Buzzer1')];
        pushMessage(list, '', 0, 1, '\\TA[1]\n<br>\n' + (reason === 'money' ? _noMoneyText : _oneOrderText), 3);
        list.push(endCommand());
        return list;
    }

    function itemCode(order) {
        return '\\' + (ESCAPE_CODE[order.kind] || 'ii') + '[' + order.itemId + ']';
    }

    function canShowReceived() {
        return !!(window.DTUI && window.DTUI.Window_DTBanner);
    }

    function pickupCommands() {
        var list = [];
        var order = state().order;
        var balloon = { code: 213, indent: 0, parameters: [-1, _pickupBalloon, false] };
        if (!order || !order.arrived) {
            syncSwitches();
            if (_emptyText) {
                if (_pickupBalloon > 0) list.push(balloon);
                pushMessage(list, _pickupFace, _pickupFaceIndex, 2, _emptyText, 0);
            }
        } else {
            deliver(order);
            if (_pickupBalloon > 0) list.push(balloon);
            if (_pickupText) pushMessage(list, _pickupFace, _pickupFaceIndex, 2, _pickupText, 0);
            if (_pickupSe) list.push(seCommand(_pickupSe));
            if (canShowReceived()) {
                var info = { icon: order.icon, name: order.name, amount: order.amount };
                list.push(scriptLine('DTDesapega.showReceived(this, ' + JSON.stringify(info) + ');'));
            } else {
                pushMessage(list, '', 0, 2, _receivedSubtitle + ' ' + itemCode(order) + '.', 0);
            }
        }
        list.push(endCommand());
        return list;
    }

    // O evento espera a janela do item recebido ser fechada.
    function showReceived(interpreter, info) {
        $gameTemp._dtDesapegaReceived = info;
        interpreter.setWaitMode('dtDesapegaReceived');
    }

    var _Game_Interpreter_updateWaitMode = Game_Interpreter.prototype.updateWaitMode;
    Game_Interpreter.prototype.updateWaitMode = function () {
        if (this._waitMode === 'dtDesapegaReceived') {
            if ($gameTemp._dtDesapegaReceived) return true;
            this._waitMode = '';
            return false;
        }
        return _Game_Interpreter_updateWaitMode.call(this);
    };

    var _Game_Interpreter_pluginCommand = Game_Interpreter.prototype.pluginCommand;
    Game_Interpreter.prototype.pluginCommand = function (command, args) {
        _Game_Interpreter_pluginCommand.call(this, command, args);
        if (String(command).toUpperCase() !== 'DTDESAPEGA') return;
        switch (String(args[0] || '').toUpperCase()) {
        case 'RETIRAR':
            this.setupChild(pickupCommands(), this._eventId);
            break;
        case 'CHEGAR':
            arrive();
            break;
        }
    };

    //=========================================================================
    // Sprite_DTDesapegaReceived — item recebido nos Correios, com a mesma
    // tela do Site Desapega: fundo escurecido, painel do "ENCOMENDA
    // REALIZADA!" (Window_DTBanner do DT_DTerminal), flash e "Confirmar para
    // continuar".
    //=========================================================================

    var RECEIVED_INPUT_WAIT = 20;
    var RECEIVED_FADE = 10;

    function Sprite_DTDesapegaReceived() {
        this.initialize.apply(this, arguments);
    }

    Sprite_DTDesapegaReceived.prototype = Object.create(Sprite.prototype);
    Sprite_DTDesapegaReceived.prototype.constructor = Sprite_DTDesapegaReceived;

    Sprite_DTDesapegaReceived.prototype.initialize = function (info) {
        Sprite.prototype.initialize.call(this);
        this._info = info;
        this._tick = 0;
        this._closing = -1;
        this.createDimmer();
        this.createBanner();
        this.createHint();
        this.createFlash();
    };

    Sprite_DTDesapegaReceived.prototype.createDimmer = function () {
        var w = Graphics.boxWidth;
        var h = Graphics.boxHeight;
        var bmp = new Bitmap(w, h);
        bmp.fillAll('rgba(2, 6, 16, 0.62)');
        bmp.gradientFillRect(0, 0, w, 200, 'rgba(10, 40, 80, 0.55)', 'rgba(10, 40, 80, 0)', true);
        for (var y = 0; y < h; y += 4) bmp.fillRect(0, y, w, 1, 'rgba(79, 216, 255, 0.025)');
        this._dimmer = new Sprite(bmp);
        this._dimmer.opacity = 0;
        this.addChild(this._dimmer);
    };

    Sprite_DTDesapegaReceived.prototype.createBanner = function () {
        this._banner = new window.DTUI.Window_DTBanner();
        this._banner.visible = true;
        this.addChild(this._banner);
        var iconSet = ImageManager.loadSystem('IconSet');
        if (iconSet.isReady()) {
            this.refreshBanner();
        } else {
            iconSet.addLoadListener(this.refreshBanner.bind(this));
        }
    };

    Sprite_DTDesapegaReceived.prototype.refreshBanner = function () {
        var info = this._info;
        var text = info.name + (info.amount > 1 ? ' x' + info.amount : '');
        this._banner.setup(_receivedTitle, _receivedSubtitle, info.icon, text);
    };

    Sprite_DTDesapegaReceived.prototype.createHint = function () {
        var bmp = new Bitmap(Graphics.boxWidth, 28);
        bmp.fontSize = 16;
        bmp.textColor = window.DTUI.ACCENT;
        bmp.drawText('Confirmar para continuar', 0, 0, bmp.width, 28, 'center');
        this._hint = new Sprite(bmp);
        this._hint.y = this._banner.y + this._banner.height + 8;
        this._hint.opacity = 0;
        this.addChild(this._hint);
    };

    Sprite_DTDesapegaReceived.prototype.createFlash = function () {
        var bmp = new Bitmap(Graphics.boxWidth, Graphics.boxHeight);
        bmp.fillAll('#ffffff');
        this._flash = new Sprite(bmp);
        this._flash.opacity = 200;
        this.addChild(this._flash);
    };

    Sprite_DTDesapegaReceived.prototype.update = function () {
        Sprite.prototype.update.call(this);
        this._tick++;
        if (this._closing >= 0) {
            this._closing++;
            this.opacity = 255 * Math.max(0, 1 - this._closing / RECEIVED_FADE);
            return;
        }
        this._dimmer.opacity = Math.min(255, this._tick * 26);
        if (this._flash.opacity > 0) this._flash.opacity -= 10;
        var ready = this._tick > RECEIVED_INPUT_WAIT;
        this._hint.opacity = ready ? 140 + (Math.sin(this._tick / 12) + 1) / 2 * 115 : 0;
        if (ready && (Input.isTriggered('ok') || Input.isTriggered('cancel') || TouchInput.isTriggered())) {
            SoundManager.playOk();
            this._closing = 0;
        }
    };

    Sprite_DTDesapegaReceived.prototype.isDone = function () {
        return this._closing >= RECEIVED_FADE;
    };

    // Ao fechar, libera o evento que esta esperando (showReceived).
    function updateReceived(scene) {
        var panel = scene._dtDesapegaReceived;
        if (panel) {
            if (!panel.isDone()) return;
            scene.removeChild(panel);
            scene._dtDesapegaReceived = null;
            $gameTemp._dtDesapegaReceived = null;
            return;
        }
        if (!$gameTemp._dtDesapegaReceived) return;
        scene._dtDesapegaReceived = new Sprite_DTDesapegaReceived($gameTemp._dtDesapegaReceived);
        scene.addChild(scene._dtDesapegaReceived);
    }

    //=========================================================================
    // Contagem: o tempo corre em qualquer cena do jogo; a chegada (e o popup
    // do DT_DTerminal) so acontece no mapa (inclusive batalha SRPG), na
    // batalha e nos menus.
    //=========================================================================

    var _SceneManager_updateScene = SceneManager.updateScene;
    SceneManager.updateScene = function () {
        _SceneManager_updateScene.call(this);
        if (this.isCurrentSceneStarted() && countsTime(this._scene)) tickOrder();
    };

    var _Scene_Map_update = Scene_Map.prototype.update;
    Scene_Map.prototype.update = function () {
        _Scene_Map_update.call(this);
        updateOrder();
        updateReceived(this);
    };

    var _Scene_Battle_update = Scene_Battle.prototype.update;
    Scene_Battle.prototype.update = function () {
        _Scene_Battle_update.call(this);
        updateOrder();
    };

    var _Scene_MenuBase_update = Scene_MenuBase.prototype.update;
    Scene_MenuBase.prototype.update = function () {
        _Scene_MenuBase_update.call(this);
        updateOrder();
    };

    //=========================================================================
    // API usada pelo DT_DTerminal (vitrine) e pelo DT_MainMenu (aviso)
    //=========================================================================

    window.DTDesapega = {
        siteIcon: function () {
            return _siteIcon;
        },
        shopEntries: function () {
            var order = state().order;
            return visibleProducts().map(function (product) {
                var orderStatus = '';
                if (order && order.key === product.key) orderStatus = order.arrived ? 'arrived' : 'transit';
                return {
                    key: product.key,
                    name: productName(product),
                    icon: productIcon(product),
                    price: product.price,
                    minutes: product.minutes,
                    freeShipping: product.freeShipping,
                    description: product.description,
                    bought: isBought(product),
                    orderStatus: orderStatus,
                    isNew: isNewProduct(product)
                };
            });
        },
        orderBlock: function (key) {
            var product = findProduct(key);
            return product ? orderBlock(product) : 'missing';
        },
        placeOrder: function (key) {
            var product = findProduct(key);
            return !!product && placeOrder(product);
        },
        hasOrder: function () {
            return !!state().order;
        },
        isArrived: function () {
            var order = state().order;
            return !!order && order.arrived;
        },
        remainingSeconds: remainingSeconds,
        arrive: arrive,
        statusText: statusText,
        badgeText: badgeText,
        hasNews: hasNews,
        newProductCount: newProductCount,
        markSeen: markSeen,
        firstAccessCommands: firstAccessCommands,
        markFirstAccess: markFirstAccess,
        blockMessageCommands: blockMessageCommands,
        showReceived: showReceived
    };
})();
