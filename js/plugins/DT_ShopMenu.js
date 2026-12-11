//=============================================================================
// DT_ShopMenu.js
//=============================================================================
/*:
 * @plugindesc v1.0 Loja no Visual DigiTati (mesma linguagem do menu de
 * itens). Requer DT_DTerminal, DT_MainMenu e DT_ItemMenu acima.
 * @author Walter
 *
 * @param Header Icon
 * @text Icone do cabecalho
 * @type number
 * @default 208
 *
 * @param Currency Icon
 * @text Icone da moeda
 * @type number
 * @default 464
 *
 * @param Command Icons
 * @text Icones das opcoes
 * @desc simbolo=icone separados por ";" (buy, sell, equip...). Sair usa
 * um X desenhado.
 * @default buy=210; sell=314; equip=951
 *
 * @param Command Names
 * @text Nomes das opcoes
 * @desc simbolo=nome separados por ";". Sem nome = termo do banco de dados.
 * @default buy=Comprar; sell=Vender; equip=Equipar; cancel=Sair
 *
 * @param Command Descriptions
 * @text Descricoes das opcoes
 * @desc simbolo=texto separados por ";".
 * @default buy=Veja os produtos à venda e compre o que precisar.; sell=Venda itens da bolsa em troca de Bits.; equip=Troque os equipamentos do grupo sem sair da loja.; cancel=Feche a loja e volte ao mapa.
 *
 * @param Shop Titles
 * @text Titulos das lojas
 * @desc nome no BO_CustomShops=titulo separados por ";". Sem titulo = o
 * proprio nome.
 * @default Shopping Secreto - Pilgrim Village - Desconto 1=Shopping Secreto - Pilgrim Village; Shopping Secreto - Pilgrim Village - Desconto 2=Shopping Secreto - Pilgrim Village
 *
 * @param Default Title
 * @text Titulo padrao
 * @desc Titulo das lojas abertas pelo comando de evento "Loja". Vazio =
 * nome do mapa (ou "Loja").
 * @default
 *
 * @help
 * ============================================================================
 * Loja
 * ============================================================================
 *
 * So muda o visual do Scene_Shop: as opcoes, precos, estoque, descontos e
 * lojas "so compra" continuam vindo do YEP_ShopMenuCore, do BO_CustomShops e
 * do comando de evento "Processamento de Loja".
 *
 *   Opcoes     Abas no topo (Comprar / Vender / Equipar / Sair) com a
 *              quantidade de produtos e de itens que podem ser vendidos.
 *   Vitrine    Os produtos ficam sempre a mostra na lista da esquerda, com
 *              preco, estoque e quanto ja ha na bolsa.
 *   Detalhes   Icone grande, preco, estoque, descricao, efeitos (itens) ou
 *              atributos (equipamentos) e o que muda em quem esta no grupo
 *              e pode equipar o item.
 *   Vender     As abas viram as categorias da bolsa (as mesmas do menu de
 *              itens). Na lista, Esquerda/Direita ou Q/W trocam de
 *              categoria.
 *   Quantidade Popup ao lado do item: Esquerda/Direita mudam de 1 em 1,
 *              Cima/Baixo de 10 em 10; mostra o total e os Bits depois.
 *   Equipar    Cartoes do grupo no lugar dos detalhes; a tela de
 *              Equipamentos abre com o icone da aba Equipar.
 *
 * Deve ficar abaixo do YEP_ShopMenuCore, BO_CustomShops, YEP_ItemCore,
 * YEP_X_ItemCategories, DT_DTerminal, DT_MainMenu e DT_ItemMenu.
 */

(function () {
    'use strict';

    var UI = window.DTUI;
    if (!UI || !UI.Window_DTMenuHeader) {
        console.error('DT_ShopMenu: DT_DTerminal e DT_MainMenu precisam estar acima deste plugin.');
        return;
    }
    if (!window.Window_DTItemDetail || !window.Window_DTItemCategory) {
        console.error('DT_ShopMenu: DT_ItemMenu precisa estar acima deste plugin.');
        return;
    }
    if (!window.Imported || !window.Imported.YEP_ShopMenuCore) {
        console.error('DT_ShopMenu: requer o YEP_ShopMenuCore.');
        return;
    }

    var ItemDetail = window.Window_DTItemDetail;
    var ItemCategory = window.Window_DTItemCategory;

    var params = PluginManager.parameters('DT_ShopMenu');

    function parsePairs(text) {
        var map = {};
        String(text).split(';').forEach(function (pair) {
            var cut = pair.indexOf('=');
            if (cut < 0) return;
            var key = pair.slice(0, cut).trim();
            if (key) map[key] = pair.slice(cut + 1).trim();
        });
        return map;
    }

    function paramText(name, fallback) {
        var value = params[name];
        return value === undefined ? fallback : String(value);
    }

    function paramNumber(name, fallback) {
        var value = params[name];
        return value === undefined || value === '' ? fallback : Number(value);
    }

    var _headerIcon = paramNumber('Header Icon', 208);
    var _currencyIcon = paramNumber('Currency Icon', 464);
    var _commandIcons = parsePairs(paramText('Command Icons', 'buy=210; sell=314; equip=951'));
    var _commandNames = parsePairs(paramText('Command Names', 'buy=Comprar; sell=Vender; equip=Equipar; cancel=Sair'));
    var _commandTexts = parsePairs(paramText('Command Descriptions',
        'buy=Veja os produtos à venda e compre o que precisar.; sell=Venda itens da bolsa em troca de Bits.; ' +
        'equip=Troque os equipamentos do grupo sem sair da loja.; cancel=Feche a loja e volte ao mapa.'));
    var _shopTitles = parsePairs(paramText('Shop Titles', ''));
    var _defaultTitle = paramText('Default Title', '').trim();

    var HEADER_H = 84;      // mesmo cabecalho do menu principal
    var FOOTER_H = 30;
    var EDGE = 25;          // bordas dos paineis, alinhadas ao cabecalho
    var GAP = 8;
    var TAB_ROW_H = 48;
    var TABS_H = TAB_ROW_H + 16 - 6;
    var ROW_H = 50;
    var NUMBER_W = 340;
    var NUMBER_H = 262;
    var DETAIL_MARGIN = 18;
    var INTRO_FRAMES = 32;
    var OUTRO_FRAMES = 18;
    var SWAP_FRAMES = 10;
    var NOTICE_FRAMES = 240;
    var GOOD = '#9dffb0';
    var BAD = '#ff9a9a';
    var POPUP_BG = 'rgba(8, 16, 34, 0.97)';

    //=========================================================================
    // Layout — retangulos visiveis dos paineis (iguais aos do menu de
    // itens). Janelas com skinWindow desenham o painel 3 px para dentro; as
    // Window_DTPanel, 9 px.
    //=========================================================================

    function makeLayout() {
        var w = Graphics.boxWidth;
        var h = Graphics.boxHeight;
        var footerY = h - FOOTER_H - 8;
        var tabsY = 12 + HEADER_H - 9 + GAP;
        var bodyY = tabsY + TABS_H + GAP;
        var bodyH = footerY - 6 - bodyY;
        var innerW = w - EDGE * 2;
        var listW = Math.floor((innerW - GAP) / 2);
        var detailX = EDGE + listW + GAP;
        return {
            tabs: { x: EDGE, y: tabsY, w: innerW, h: TABS_H },
            list: { x: EDGE, y: bodyY, w: listW, h: bodyH },
            detail: { x: detailX, y: bodyY, w: w - EDGE - detailX, h: bodyH },
            footer: { x: EDGE, y: footerY, w: innerW, h: FOOTER_H }
        };
    }

    function skinRect(p) {
        return { x: p.x - 3, y: p.y - 3, w: p.w + 6, h: p.h + 6 };
    }

    function panelRect(p) {
        return { x: p.x - 9, y: p.y - 9, w: p.w + 18, h: p.h + 18 };
    }

    //=========================================================================
    // Helpers de desenho
    //=========================================================================

    function ease(t) {
        t = Math.max(0, Math.min(1, t));
        return 1 - Math.pow(1 - t, 3);
    }

    function pad2(n) {
        return (n < 10 ? '0' : '') + n;
    }

    function signed(n) {
        return (n > 0 ? '+' : '') + n;
    }

    function fmt(n) {
        return UI.formatNumber(Math.max(0, Number(n) || 0));
    }

    function stripCodes(text) {
        return String(text || '').replace(/\\[A-Za-z]+\[[^\]]*\]/g, '').trim();
    }

    function firstIconCode(text) {
        var match = /\\i\[(\d+)\]/i.exec(String(text || ''));
        return match ? Number(match[1]) : 0;
    }

    function countText(n) {
        if (n === 0) return 'Nenhum item';
        return n === 1 ? '1 item' : n + ' itens';
    }

    function productText(n) {
        if (n === 0) return 'Nenhum produto';
        return n === 1 ? '1 produto' : n + ' produtos';
    }

    // Icone ampliado sem suavizar (pixel art nitida).
    function drawIconCrisp(bitmap, iconIndex, x, y, size) {
        if (!iconIndex) return;
        var ctx = bitmap._context;
        var smooth = ctx.imageSmoothingEnabled;
        ctx.imageSmoothingEnabled = false;
        UI.drawIconScaled(bitmap, iconIndex, x, y, size);
        ctx.imageSmoothingEnabled = smooth;
    }

    // Reduz a fonte ate o texto caber (sem passar de min).
    function fitFont(bitmap, text, maxWidth, size, min) {
        bitmap.fontSize = size;
        while (size > min && bitmap.measureTextWidth(text) > maxWidth) {
            size--;
            bitmap.fontSize = size;
        }
    }

    // Quebra o texto em linhas que cabem em maxWidth (fonte atual do bitmap).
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

    // Contador pequeno no canto da aba; right = borda direita.
    function drawBadge(bitmap, text, right, y, strong) {
        bitmap.fontSize = 11;
        var w = Math.max(18, bitmap.measureTextWidth(text) + 10);
        // Texto escuro em 11 px some na fonte pixelada: sempre branco.
        UI.fillRoundRect(bitmap, right - w, y, w, 16, 8,
            strong ? 'rgba(79, 216, 255, 0.50)' : 'rgba(79, 216, 255, 0.22)', strong ? UI.ACCENT : null, 1);
        bitmap.textColor = '#ffffff';
        bitmap.drawText(text, right - w, y, w, 16, 'center');
    }

    // "X" desenhado (a fonte do jogo pode nao ter o caractere).
    function drawCross(bitmap, cx, cy, color, r) {
        r = r || 6;
        var ctx = bitmap._context;
        ctx.save();
        ctx.strokeStyle = color;
        ctx.lineWidth = r > 8 ? 3.5 : 2.5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(cx - r, cy - r);
        ctx.lineTo(cx + r, cy + r);
        ctx.moveTo(cx + r, cy - r);
        ctx.lineTo(cx - r, cy + r);
        ctx.stroke();
        ctx.restore();
        bitmap._setDirty();
    }

    // Triangulo (setas do seletor de quantidade); dir: -1 esquerda, 1 direita.
    function drawTriangle(bitmap, cx, cy, size, dir, color) {
        var ctx = bitmap._context;
        ctx.save();
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(cx + dir * size, cy);
        ctx.lineTo(cx - dir * size * 0.7, cy - size);
        ctx.lineTo(cx - dir * size * 0.7, cy + size);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
        bitmap._setDirty();
    }

    // Valor em Bits com o icone da moeda a esquerda; right = borda direita.
    // Retorna onde o icone comeca.
    function drawAmountRight(bitmap, text, right, y, h, color, size) {
        bitmap.fontSize = size;
        var tw = bitmap.measureTextWidth(text);
        bitmap.textColor = color;
        bitmap.drawText(text, right - tw, y, tw, h, 'right');
        var iconSize = Math.min(22, size + 4);
        UI.drawIconScaled(bitmap, _currencyIcon, right - tw - iconSize - 4, y + Math.floor((h - iconSize) / 2), iconSize);
        return right - tw - iconSize - 4;
    }

    // Mesmo valor a partir da esquerda; retorna onde o texto termina.
    function drawAmountLeft(bitmap, text, x, y, h, color, size) {
        var iconSize = Math.min(24, size + 4);
        UI.drawIconScaled(bitmap, _currencyIcon, x, y + Math.floor((h - iconSize) / 2), iconSize);
        bitmap.fontSize = size;
        var tw = bitmap.measureTextWidth(text);
        bitmap.textColor = color;
        bitmap.drawText(text, x + iconSize + 6, y, tw + 2, h);
        return x + iconSize + 6 + tw;
    }

    // Cantoneiras como sprite filho de uma janela (acompanham a janela).
    function attachCorners(win) {
        var sprite = new Sprite(new Bitmap(Math.max(1, win.width), Math.max(1, win.height)));
        UI.drawCorners(sprite.bitmap, 4, 4, win.width - 8, win.height - 8, 12, UI.ACCENT);
        win.addChild(sprite);
    }

    // Brilho pulsando em volta do item selecionado (no lugar do cursor).
    function attachGlow(win) {
        win._dtGlow = new Sprite();
        win._dtGlow.opacity = 0;
        win.addChild(win._dtGlow);
    }

    function updateGlow(win, ix, iy) {
        var glow = win._dtGlow;
        if (!glow) return;
        var index = win.index();
        if (!win.active || !win.visible || index < 0 || index >= win.maxItems() || !win.isOpen()) {
            glow.opacity = 0;
            return;
        }
        var rect = win.itemRect(index);
        if (rect.y < 0 || rect.y + rect.height > win.contentsHeight()) {
            glow.opacity = 0;
            return;
        }
        if (!glow.bitmap || glow.bitmap.width !== rect.width || glow.bitmap.height !== rect.height) {
            var bitmap = new Bitmap(rect.width, rect.height);
            UI.fillRoundRect(bitmap, ix, iy, rect.width - ix * 2, rect.height - iy * 2, 10, null, UI.ACCENT, 2.5);
            glow.bitmap = bitmap;
        }
        glow.x = win.padding + rect.x;
        glow.y = win.padding + rect.y;
        glow.opacity = 110 + (Math.sin(Graphics.frameCount / 9) + 1) / 2 * 145;
    }

    // Redesenha o item que perdeu e o que ganhou a selecao.
    function redrawSelection(win, last, index) {
        if (last === index || !win.contents) return;
        if (last >= 0 && last < win.maxItems()) win.redrawItem(last);
        if (index >= 0 && index < win.maxItems()) win.redrawItem(index);
    }

    function redrawCurrent(win) {
        var index = win.index();
        if (win.contents && index >= 0 && index < win.maxItems()) win.redrawItem(index);
    }

    function chipStyle(fill, stroke, color) {
        return { fill: fill, stroke: stroke, color: color };
    }

    var STYLE_ACCENT = chipStyle('rgba(79, 216, 255, 0.14)', UI.ACCENT, UI.ACCENT);
    var STYLE_GOLD = chipStyle('rgba(255, 196, 64, 0.16)', UI.GOLD, UI.GOLD_TEXT);
    var STYLE_MUTED = chipStyle('rgba(255, 255, 255, 0.06)', 'rgba(255, 255, 255, 0.22)', UI.MUTED);
    var STYLE_BAD = chipStyle('rgba(255, 122, 122, 0.16)', UI.POWER, BAD);
    var STYLE_GOOD = chipStyle('rgba(157, 255, 176, 0.14)', GOOD, GOOD);

    function drawStyledPill(bitmap, text, x, y, h, style, size, alignRight) {
        return UI.drawPill(bitmap, text, x, y, h, style.fill, style.stroke, style.color, size, alignRight);
    }

    //=========================================================================
    // Loja, itens e grupo
    //=========================================================================

    // Loja do BO_CustomShops aberta agora (null no comando de evento).
    function activeShop() {
        return $gameTemp.getActiveShop ? $gameTemp.getActiveShop() : null;
    }

    // Estoque do BO_CustomShops: -1 = sem limite.
    function stockOf(item) {
        var shop = activeShop();
        if (!shop || !item || !shop.getStockQuantity) return -1;
        var value = shop.getStockQuantity(item);
        return typeof value === 'number' ? value : -1;
    }

    function shopTitle() {
        var shop = activeShop();
        var name = shop ? String(shop.Name || '') : '';
        if (name) return _shopTitles[name] || name;
        return _defaultTitle || $gameMap.displayName() || 'Loja';
    }

    function commandIcon(symbol) {
        if (symbol === 'cancel') return 'cross';
        return Number(_commandIcons[symbol] || 0);
    }

    function isIndependent(item) {
        return !!item && !!DataManager.isIndependent && DataManager.isIndependent(item);
    }

    function baseOf(item) {
        if (!item || !isIndependent(item) || !DataManager.getBaseItem) return item;
        return DataManager.getBaseItem(item) || item;
    }

    function isEquipment(item) {
        return DataManager.isWeapon(item) || DataManager.isArmor(item);
    }

    // Quanto ha na bolsa (itens independentes contam todas as copias).
    function possessionOf(item) {
        if (!item || item.isSwitch) return 0;
        if (isIndependent(item) && $gameParty.numIndependentItems) {
            return $gameParty.numIndependentItems(baseOf(item));
        }
        return $gameParty.numItems(item);
    }

    // Mesma regra do Galv_NewItemIndication.
    function isNewItem(item) {
        if (!item || !window.Imported || !window.Imported.Galv_NewItemIndication) return false;
        var seen = $gameSystem._seenItems;
        if (!seen) return false;
        var type = null;
        if (item.itypeId) type = 'items';
        if (item.wtypeId) type = 'weapons';
        if (item.atypeId) type = 'armors';
        return !!type && !!seen[type] && !seen[type][item.id];
    }

    function typeLabel(item) {
        if (!item) return '';
        if (item.isSwitch) return 'Serviço';
        if (DataManager.isItem(item)) {
            if (item.itypeId === 2) return 'Item importante';
            return item.consumable ? 'Consumível' : 'Item';
        }
        if (DataManager.isWeapon(item)) {
            return $dataSystem.weaponTypes[item.wtypeId] || $dataSystem.equipTypes[item.etypeId] || 'Arma';
        }
        if (DataManager.isArmor(item)) {
            return $dataSystem.equipTypes[item.etypeId] || $dataSystem.armorTypes[item.atypeId] || 'Equipamento';
        }
        return '';
    }

    var OCCASIONS = ['Uso: mapa e batalha', 'Uso: em batalha', 'Uso: fora de batalha', 'Não pode ser usado'];

    // As quebras (\n e <br>) das descricoes foram feitas para a janela de
    // ajuda antiga, mais larga: so quebra depois de fim de frase.
    function descriptionText(item) {
        var text = String(item.description || '').replace(/\r/g, '');
        text = text.replace(/[ \t]*(?:<br>|\n)[ \t]*/gi, '<dtbr>').replace(/(?:<dtbr>)+/g, '<dtbr>');
        text = text.replace(/([.!?:)])<dtbr>/g, '$1<br>').replace(/<dtbr>/g, ' ');
        return text.replace(/[ \t]{2,}/g, ' ').trim();
    }

    // Digimons (lista do DigicoreSystem): fora da batalha eles nao ficam no
    // $gameParty. So atores que ja existem no save (sem spoiler).
    var _digimonIds = null;

    function digimonActorIds() {
        if (!_digimonIds) {
            try {
                _digimonIds = JSON.parse(PluginManager.parameters('DigicoreSystem')['Digimon Actors'] || '[]').map(Number);
            } catch (e) {
                _digimonIds = [];
            }
        }
        return _digimonIds;
    }

    function equipHolders() {
        var seen = {};
        var list = [];
        var digimons = digimonActorIds().map(function (id) {
            return $gameActors._data[id];
        });
        $gameParty.allMembers().concat(digimons).forEach(function (actor) {
            if (!actor || seen[actor.actorId()]) return;
            seen[actor.actorId()] = true;
            list.push(actor);
        });
        return list;
    }

    // Quantos do mesmo item (mesma base) estao equipados agora.
    function inUseCount(item) {
        if (!isEquipment(item)) return 0;
        var base = baseOf(item);
        var count = 0;
        equipHolders().forEach(function (actor) {
            actor.equips().forEach(function (equip) {
                if (equip && baseOf(equip) === base) count++;
            });
        });
        return count;
    }

    // Mesmo filtro da lista de venda (categoria + "aceita" do BO), sem a
    // janela.
    function sellIncludes(symbol, ext, item) {
        if (!item) return false;
        try {
            return !!Window_ShopSell.prototype.includes.call({ _category: symbol, _ext: ext }, item);
        } catch (e) {
            return false;
        }
    }

    // Espaco da bolsa de equipamentos (limite do YEP_ItemCore).
    function capacityLine(sample) {
        if (!sample || !isEquipment(sample) || !$gameParty.getIndependentItemTypeMax) return null;
        var max = $gameParty.getIndependentItemTypeMax(sample);
        if (!max) return null;
        var cur = $gameParty.getIndependentItemTypeCur(sample);
        var color = UI.MUTED;
        if (cur >= max) color = UI.POWER;
        else if (cur >= max * 0.9) color = UI.GOLD_TEXT;
        return { text: 'Espaço: ' + cur + '/' + max, color: color };
    }

    function categorySample(categoryWindow) {
        if (!categoryWindow || categoryWindow.index() < 0) return null;
        var symbol = categoryWindow.currentSymbol();
        var ext = categoryWindow.currentExt();
        if (symbol === 'weapon' || symbol === 'WType' || (symbol === 'EType' && Number(ext) === 1)) return $dataWeapons[1];
        if (symbol === 'armor' || symbol === 'AType' || symbol === 'EType') return $dataArmors[1];
        return null;
    }

    // Por que o produto nao pode ser comprado (alem do preco).
    function buyBlockLabel(item) {
        if (!item || item.isSwitch) return '';
        if (stockOf(item) === 0) return 'ESGOTADO';
        if (isIndependent(item) && $gameParty.getIndependentItemTypeMax) {
            var max = $gameParty.getIndependentItemTypeMax(item);
            if (max && $gameParty.getIndependentItemTypeCur(item) >= max) return 'BOLSA CHEIA';
            return '';
        }
        if ($gameParty.hasMaxItems(item)) return 'NO MÁXIMO';
        return '';
    }

    //=========================================================================
    // Comparacao com o grupo — o que muda em quem pode equipar o item
    //=========================================================================

    // Defesa M. (param 5) nao e usada no jogo.
    var HIDDEN_PARAMS = [5];
    var DEFAULT_PARAMS = [0, 1, 2, 3, 4, 6, 7];
    var PARAM_SHORT = { 0: 'HP', 1: 'MP', 2: 'ATK', 3: 'DEF', 4: 'MOV', 6: 'AGI', 7: 'SOR' };

    function parseIdList(raw) {
        if (!raw) return null;
        var list = null;
        try {
            var data = JSON.parse(raw);
            if (Array.isArray(data)) list = data.map(Number);
        } catch (e) {
            list = String(raw).split(/[^\d]+/).filter(Boolean).map(Number);
        }
        return list && list.length ? list : null;
    }

    // Mesmos atributos escolhidos no ALOE_X_YEP_Equip_StatusMenu_InBattleStatus.
    var EQUIP_PARAMS = (parseIdList(PluginManager.parameters('ALOE_X_YEP_Equip_StatusMenu_InBattleStatus').EquipParameters) ||
        DEFAULT_PARAMS).filter(function (id) {
        return id >= 0 && id < 8 && HIDDEN_PARAMS.indexOf(id) < 0;
    });

    function visibleParamCount(item) {
        var count = 0;
        for (var i = 0; i < 8; i++) {
            if (HIDDEN_PARAMS.indexOf(i) < 0 && item.params && item.params[i]) count++;
        }
        return count;
    }

    // Espaco que o item ocuparia: um vazio, senao o de menor bonus.
    function bestSlotFor(actor, item) {
        var slots = actor.equipSlots();
        var equips = actor.equips();
        var best = -1;
        var bestScore = Infinity;
        for (var i = 0; i < slots.length; i++) {
            if (slots[i] !== item.etypeId) continue;
            if (actor.isEquipChangeOk && !actor.isEquipChangeOk(i)) continue;
            if (!equips[i]) return i;
            var score = equips[i].params ? equips[i].params.reduce(function (a, b) {
                return a + b;
            }, 0) : 0;
            if (score < bestScore) {
                bestScore = score;
                best = i;
            }
        }
        return best;
    }

    // Copia do ator com o item: conta tambem os states que o equipamento da
    // (DigicoreSystem), como na tela de Equipamentos.
    function compareActor(actor, item) {
        var slot = bestSlotFor(actor, item);
        if (slot < 0) return null;
        var current = actor.equips()[slot];
        if (current && baseOf(current) === baseOf(item)) return { actor: actor, same: true, diffs: [] };
        var temp = JsonEx.makeDeepCopy(actor);
        temp.forceChangeEquip(slot, item);
        if (window.DigicoreSystem && window.DigicoreSystem.previewEquipChange) {
            window.DigicoreSystem.previewEquipChange(actor, temp);
        }
        var diffs = [];
        EQUIP_PARAMS.forEach(function (paramId) {
            var diff = temp.param(paramId) - actor.param(paramId);
            if (diff) diffs.push({ paramId: paramId, diff: diff });
        });
        return { actor: actor, same: false, diffs: diffs };
    }

    function compareRows(item) {
        if (!isEquipment(item)) return [];
        var rows = [];
        $gameParty.members().forEach(function (actor) {
            if (!actor.canEquip(item)) return;
            try {
                var row = compareActor(actor, item);
                if (row) rows.push(row);
            } catch (e) {
                console.error('DT_ShopMenu: erro na comparacao de ' + actor.name(), e);
            }
        });
        return rows;
    }

    //=========================================================================
    // Abas (opcoes da loja) — mesmo visual das abas do menu de itens
    //=========================================================================

    function drawTabIcon(bitmap, icon, x, y, size) {
        if (icon === 'cross') {
            drawCross(bitmap, x + size / 2, y + size / 2, UI.MUTED, Math.round(size / 4));
        } else {
            UI.drawIconScaled(bitmap, icon, x, y, size);
        }
    }

    function Window_DTShopCommand() {
        this.initialize.apply(this, arguments);
    }

    Window_DTShopCommand.prototype = Object.create(Window_ShopCommand.prototype);
    Window_DTShopCommand.prototype.constructor = Window_DTShopCommand;

    Window_DTShopCommand.prototype.initialize = function (x, y, width, purchaseOnly) {
        this._dtWidth = width;
        this._dtBadgeFn = null;
        Window_ShopCommand.prototype.initialize.call(this, width, purchaseOnly);
        this.move(x, y, this.width, this.height);
        UI.skinWindow(this);
        attachGlow(this);
    };

    Window_DTShopCommand.prototype.windowWidth = function () {
        return this._dtWidth || 240;
    };

    Window_DTShopCommand.prototype.windowHeight = function () {
        return this.fittingHeight(1);
    };

    Window_DTShopCommand.prototype.numVisibleRows = function () {
        return 1;
    };

    Window_DTShopCommand.prototype.maxCols = function () {
        return Math.max(1, this.maxItems());
    };

    Window_DTShopCommand.prototype.standardPadding = function () {
        return 8;
    };

    Window_DTShopCommand.prototype.lineHeight = function () {
        return TAB_ROW_H;
    };

    Window_DTShopCommand.prototype.spacing = function () {
        return 6;
    };

    Window_DTShopCommand.prototype.updateCursor = function () {
        this.setCursorRect(0, 0, 0, 0);
    };

    Window_DTShopCommand.prototype.processAlign = function () {
    };

    Window_DTShopCommand.prototype.update = function () {
        Window_ShopCommand.prototype.update.call(this);
        updateGlow(this, 1, 2);
    };

    Window_DTShopCommand.prototype.select = function (index) {
        var last = this.index();
        Window_ShopCommand.prototype.select.call(this, index);
        redrawSelection(this, last, index);
    };

    // A aba atual muda de estilo quando a lista assume o controle.
    Window_DTShopCommand.prototype.activate = function () {
        Window_ShopCommand.prototype.activate.call(this);
        redrawCurrent(this);
    };

    Window_DTShopCommand.prototype.deactivate = function () {
        Window_ShopCommand.prototype.deactivate.call(this);
        redrawCurrent(this);
    };

    Window_DTShopCommand.prototype.setBadgeSource = function (fn) {
        this._dtBadgeFn = fn;
        this.refresh();
    };

    Window_DTShopCommand.prototype.tabIcon = function (index) {
        var symbol = this.commandSymbol(index);
        return commandIcon(symbol) || firstIconCode(this.commandName(index));
    };

    Window_DTShopCommand.prototype.tabLabel = function (index) {
        return _commandNames[this.commandSymbol(index)] || stripCodes(this.commandName(index));
    };

    Window_DTShopCommand.prototype.tabBadge = function (index) {
        return this._dtBadgeFn ? this._dtBadgeFn(this.commandSymbol(index)) : '';
    };

    Window_DTShopCommand.prototype.drawItem = function (index) {
        var rect = this.itemRect(index);
        var c = this.contents;
        var current = index === this.index();
        var enabled = this.isCommandEnabled(index);
        var icon = this.tabIcon(index);
        var label = this.tabLabel(index);
        var badge = this.tabBadge(index);
        var x = rect.x + 1;
        var y = rect.y + 2;
        var w = rect.width - 2;
        var h = rect.height - 4;
        var fill = 'rgba(255, 255, 255, 0.05)';
        if (current) fill = this.active ? 'rgba(79, 216, 255, 0.22)' : 'rgba(79, 216, 255, 0.12)';
        UI.fillRoundRect(c, x, y, w, h, 10, fill, current ? UI.ACCENT_SOFT : 'rgba(255, 255, 255, 0.08)', 1.5);
        // Aba aberta enquanto a lista esta ativa: tracinho embaixo.
        if (current && !this.active) UI.fillRoundRect(c, x + w / 2 - 16, y + h - 4, 32, 3, 1.5, UI.ACCENT, null);
        c.paintOpacity = enabled ? 255 : 110;
        var color = current ? '#ffffff' : (enabled ? '#c9d6e3' : UI.MUTED);
        if (w >= 120) {
            // Aba larga: icone a esquerda do nome.
            fitFont(c, label, w - 52, 16, 11);
            var tw = Math.min(c.measureTextWidth(label), w - 52);
            var sx = x + Math.floor((w - 34 - tw) / 2);
            drawTabIcon(c, icon, sx, y + Math.floor((h - 26) / 2), 26);
            c.textColor = color;
            c.drawText(label, sx + 34, y, tw + 4, h);
        } else {
            drawTabIcon(c, icon, x + Math.floor((w - 24) / 2), y + 3, 24);
            fitFont(c, label, w - 8, 13, 10);
            c.textColor = color;
            c.drawText(label, x + 2, y + 27, w - 4, 16, 'center');
        }
        c.paintOpacity = 255;
        if (badge) drawBadge(c, badge, x + w - 4, y + 3, current);
        this.resetFontSettings();
    };

    //=========================================================================
    // Window_DTShopCategory — categorias da venda (abas do menu de itens),
    // contando so o que esta na bolsa e a loja aceita
    //=========================================================================

    function Window_DTShopCategory() {
        this.initialize.apply(this, arguments);
    }

    Window_DTShopCategory.prototype = Object.create(ItemCategory.prototype);
    Window_DTShopCategory.prototype.constructor = Window_DTShopCategory;

    Window_DTShopCategory.prototype.makeCategoryInfo = function () {
        ItemCategory.prototype.makeCategoryInfo.call(this);
        var bag = $gameParty.allItems();
        this._dtInfo.forEach(function (info, i) {
            var command = this._list[i];
            info.count = 0;
            info.fresh = 0;
            bag.forEach(function (item) {
                if (!sellIncludes(command.symbol, command.ext, item)) return;
                info.count++;
                if (isNewItem(item)) info.fresh++;
            });
        }, this);
    };

    //=========================================================================
    // Lista de compra — produtos em "chips" com preco, estoque e posse
    //=========================================================================

    function drawRowChip(c, x, y, w, h, selected) {
        UI.fillRoundRect(c, x, y, w, h, 10,
            selected ? 'rgba(79, 216, 255, 0.20)' : 'rgba(255, 255, 255, 0.05)',
            selected ? UI.ACCENT_SOFT : 'rgba(255, 255, 255, 0.08)', 1.5);
    }

    // Nome em cima, linha de informacoes embaixo.
    function drawRowText(win, item, tx, y, w, sub, selected, enabled) {
        var c = win.contents;
        fitFont(c, item.name, w, 17, 12);
        if (item.textColor !== undefined) c.textColor = win.textColor(item.textColor);
        else c.textColor = enabled ? (selected ? '#ffffff' : '#d8e4f0') : UI.MUTED;
        c.drawText(item.name, tx, y + 3, w, 24);
        if (!sub) return;
        fitFont(c, sub, w, 12, 10);
        c.textColor = UI.MUTED;
        c.drawText(sub, tx, y + 25, w, 16);
    }

    // Selecao so aparece com a lista em uso (na vitrine fica neutra).
    function applySelectionVisibility(proto) {
        proto.setSelectionVisible = function (visible) {
            if (this._dtShowSelection === visible) return;
            this._dtShowSelection = visible;
            redrawCurrent(this);
        };

        proto.isRowSelected = function (index) {
            return !!this._dtShowSelection && index === this.index();
        };
    }

    function Window_DTShopBuy() {
        this.initialize.apply(this, arguments);
    }

    Window_DTShopBuy.prototype = Object.create(Window_ShopBuy.prototype);
    Window_DTShopBuy.prototype.constructor = Window_DTShopBuy;
    applySelectionVisibility(Window_DTShopBuy.prototype);

    Window_DTShopBuy.prototype.initialize = function (x, y, width, height, goods) {
        this._dtWidth = width;
        this._dtShowSelection = false;
        Window_ShopBuy.prototype.initialize.call(this, x, y, height, goods);
        UI.skinWindow(this);
        attachCorners(this);
        attachGlow(this);
    };

    Window_DTShopBuy.prototype.windowWidth = function () {
        return this._dtWidth || 400;
    };

    Window_DTShopBuy.prototype.standardPadding = function () {
        return 10;
    };

    Window_DTShopBuy.prototype.maxCols = function () {
        return 1;
    };

    Window_DTShopBuy.prototype.itemHeight = function () {
        return ROW_H;
    };

    Window_DTShopBuy.prototype.updateCursor = function () {
        this.setCursorRect(0, 0, 0, 0);
    };

    Window_DTShopBuy.prototype.update = function () {
        Window_ShopBuy.prototype.update.call(this);
        updateGlow(this, 2, 3);
    };

    Window_DTShopBuy.prototype.select = function (index) {
        var last = this.index();
        Window_ShopBuy.prototype.select.call(this, index);
        redrawSelection(this, last, index);
    };

    Window_DTShopBuy.prototype.refresh = function () {
        Window_ShopBuy.prototype.refresh.call(this);
        if (this.maxItems() === 0) this.drawEmpty();
    };

    Window_DTShopBuy.prototype.drawEmpty = function () {
        var c = this.contents;
        c.fontSize = 16;
        c.textColor = UI.MUTED;
        c.drawText('Nada à venda no momento.', 0, Math.floor(c.height / 2) - 14, c.width, 28, 'center');
        this.resetFontSettings();
    };

    Window_DTShopBuy.prototype.subLine = function (item) {
        var parts = [typeLabel(item)];
        if (!item.isSwitch) parts.push('Na bolsa: ' + possessionOf(item));
        var stock = stockOf(item);
        if (stock > 0) parts.push('Estoque: ' + stock);
        return parts.filter(Boolean).join('  ·  ');
    };

    Window_DTShopBuy.prototype.drawItem = function (index) {
        var item = this._data[index];
        if (!item) return;
        var rect = this.itemRect(index);
        var c = this.contents;
        var selected = this.isRowSelected(index);
        var x = rect.x + 2;
        var y = rect.y + 3;
        var w = rect.width - 4;
        var h = rect.height - 6;
        drawRowChip(c, x, y, w, h, selected);
        var enabled = this.isEnabled(item);
        c.paintOpacity = enabled ? 255 : 120;
        this.drawIcon(item.iconIndex || 0, x + 8, y + (h - Window_Base._iconHeight) / 2);
        c.paintOpacity = 255;

        var right = x + w - 10;
        var price = this.price(item);
        var block = buyBlockLabel(item);
        if (block) {
            right -= drawStyledPill(c, block, right, y + (h - 22) / 2, 22, block === 'ESGOTADO' ? STYLE_BAD : STYLE_MUTED, 11, true) + 8;
        } else if (typeof price === 'number') {
            var afford = price <= this._money;
            right = drawAmountRight(c, fmt(price), right, y, h, afford ? UI.GOLD_TEXT : BAD, 17) - 8;
        } else {
            right -= drawStyledPill(c, String(price), right, y + (h - 22) / 2, 22, STYLE_ACCENT, 11, true) + 8;
        }
        var tx = x + 48;
        drawRowText(this, item, tx, y, Math.max(40, right - tx - 4), this.subLine(item), selected, enabled);
        this.resetFontSettings();
    };

    //=========================================================================
    // Lista de venda — itens da bolsa com o valor de venda
    //=========================================================================

    function Window_DTShopSell() {
        this.initialize.apply(this, arguments);
    }

    Window_DTShopSell.prototype = Object.create(Window_ShopSell.prototype);
    Window_DTShopSell.prototype.constructor = Window_DTShopSell;
    applySelectionVisibility(Window_DTShopSell.prototype);

    Window_DTShopSell.prototype.initialize = function (x, y, width, height) {
        this._dtShowSelection = false;
        this._dtSwitchCategory = null;
        this._dtPriceFn = null;
        Window_ShopSell.prototype.initialize.call(this, x, y, width, height);
        this.move(x, y, width, height);
        this.createContents();
        UI.skinWindow(this);
        attachCorners(this);
        attachGlow(this);
    };

    Window_DTShopSell.prototype.standardPadding = function () {
        return 10;
    };

    Window_DTShopSell.prototype.maxCols = function () {
        return 1;
    };

    Window_DTShopSell.prototype.itemHeight = function () {
        return ROW_H;
    };

    Window_DTShopSell.prototype.updateCursor = function () {
        this.setCursorRect(0, 0, 0, 0);
    };

    Window_DTShopSell.prototype.update = function () {
        Window_ShopSell.prototype.update.call(this);
        updateGlow(this, 2, 3);
    };

    Window_DTShopSell.prototype.select = function (index) {
        var last = this.index();
        Window_ShopSell.prototype.select.call(this, index);
        redrawSelection(this, last, index);
    };

    Window_DTShopSell.prototype.setCategorySwitcher = function (fn) {
        this._dtSwitchCategory = fn;
    };

    Window_DTShopSell.prototype.setPriceSource = function (fn) {
        this._dtPriceFn = fn;
    };

    Window_DTShopSell.prototype.sellPrice = function (item) {
        return this._dtPriceFn ? this._dtPriceFn(item) : Math.floor(item.price / 2);
    };

    // A lista tem uma coluna so: Esquerda/Direita trocam de categoria.
    Window_DTShopSell.prototype.processCursorMove = function () {
        if (this.isOpenAndActive() && this._dtSwitchCategory) {
            var dir = 0;
            if (Input.isRepeated('right')) dir = 1;
            else if (Input.isRepeated('left')) dir = -1;
            if (dir !== 0) {
                this._dtSwitchCategory(dir, true);
                return;
            }
        }
        Window_ShopSell.prototype.processCursorMove.call(this);
    };

    Window_DTShopSell.prototype.refresh = function () {
        Window_ShopSell.prototype.refresh.call(this);
        var count = this.maxItems();
        if (count === 0) this.drawEmpty();
        // Item que acabou era o ultimo da lista: o cursor sobe junto.
        if (this.index() >= count && this.index() > 0) this.select(Math.max(0, count - 1));
    };

    Window_DTShopSell.prototype.drawEmpty = function () {
        var c = this.contents;
        c.fontSize = 16;
        c.textColor = UI.MUTED;
        c.drawText('Nada para vender nesta categoria.', 0, Math.floor(c.height / 2) - 14, c.width, 28, 'center');
        this.resetFontSettings();
    };

    Window_DTShopSell.prototype.drawItem = function (index) {
        var item = this._data[index];
        if (!item) return;
        var rect = this.itemRect(index);
        var c = this.contents;
        var selected = this.isRowSelected(index);
        var x = rect.x + 2;
        var y = rect.y + 3;
        var w = rect.width - 4;
        var h = rect.height - 6;
        drawRowChip(c, x, y, w, h, selected);
        var enabled = this.isEnabled(item);
        c.paintOpacity = enabled ? 255 : 120;
        this.drawIcon(item.iconIndex || 0, x + 8, y + (h - Window_Base._iconHeight) / 2);
        c.paintOpacity = 255;

        var right = x + w - 10;
        if (enabled) {
            right = drawAmountRight(c, '+' + fmt(this.sellPrice(item)), right, y, h, UI.GOLD_TEXT, 17) - 8;
        } else {
            right -= drawStyledPill(c, 'NÃO VENDE', right, y + (h - 22) / 2, 22, STYLE_MUTED, 11, true) + 8;
        }
        // Texto escuro pequeno sobre ciano some na fonte pixelada.
        if (isNewItem(item)) {
            right -= drawStyledPill(c, 'NOVO', right, y + (h - 20) / 2, 20, STYLE_ACCENT, 11, true) + 6;
        }
        var sub = typeLabel(item) + '  ·  Na bolsa: ' + $gameParty.numItems(item);
        var tx = x + 48;
        drawRowText(this, item, tx, y, Math.max(40, right - tx - 4), sub, selected, enabled);
        this.resetFontSettings();
    };

    //=========================================================================
    // Window_DTShopNumber — popup de quantidade ao lado do item
    //=========================================================================

    function Window_DTShopNumber() {
        this.initialize.apply(this, arguments);
    }

    Window_DTShopNumber.prototype = Object.create(Window_ShopNumber.prototype);
    Window_DTShopNumber.prototype.constructor = Window_DTShopNumber;

    Window_DTShopNumber.prototype.initialize = function () {
        this._dtRects = {};
        Window_ShopNumber.prototype.initialize.call(this, 0, 0, NUMBER_H);
        UI.skinWindow(this, POPUP_BG, UI.ACCENT);
    };

    Window_DTShopNumber.prototype.windowWidth = function () {
        return NUMBER_W;
    };

    Window_DTShopNumber.prototype.standardPadding = function () {
        return 10;
    };

    Window_DTShopNumber.prototype.processAlign = function () {
    };

    // Os botoes de toque do RPG Maker dao lugar as setas do proprio popup.
    Window_DTShopNumber.prototype.placeButtons = function () {
    };

    Window_DTShopNumber.prototype.updateButtonsVisiblity = function () {
        this.hideButtons();
    };

    Window_DTShopNumber.prototype.updateCursor = function () {
        this.setCursorRect(0, 0, 0, 0);
    };

    // Abre com animacao, como o popup de opcoes do menu de itens.
    Window_DTShopNumber.prototype.show = function () {
        var wasVisible = this.visible;
        Window_ShopNumber.prototype.show.call(this);
        if (!wasVisible) {
            this.openness = 0;
            this.open();
        }
    };

    Window_DTShopNumber.prototype.update = function () {
        Window_ShopNumber.prototype.update.call(this);
        this.updateDTTouch();
    };

    Window_DTShopNumber.prototype.updateDTTouch = function () {
        if (!this.isOpenAndActive() || !TouchInput.isTriggered()) return;
        var x = this.canvasToLocalX(TouchInput.x) - this.padding;
        var y = this.canvasToLocalY(TouchInput.y) - this.padding;
        var r = this._dtRects;
        function hit(rect) {
            return rect && x >= rect.x && y >= rect.y && x < rect.x + rect.w && y < rect.y + rect.h;
        }
        if (hit(r.minus)) this.changeNumber(-1);
        else if (hit(r.plus)) this.changeNumber(1);
        else if (hit(r.ok)) this.processOk();
    };

    Window_DTShopNumber.prototype.infoText = function (selling) {
        var item = this._item;
        var parts = [];
        if (!item.isSwitch) parts.push('Na bolsa: ' + possessionOf(item));
        if (!selling) {
            var stock = stockOf(item);
            if (stock >= 0) parts.push('Estoque: ' + stock);
        }
        return parts.join('  ·  ');
    };

    Window_DTShopNumber.prototype.drawStepButton = function (rect, dir, enabled) {
        var c = this.contents;
        UI.fillRoundRect(c, rect.x, rect.y, rect.w, rect.h, 10,
            enabled ? 'rgba(79, 216, 255, 0.16)' : 'rgba(255, 255, 255, 0.04)',
            enabled ? UI.ACCENT_SOFT : 'rgba(255, 255, 255, 0.10)', 1.5);
        drawTriangle(c, rect.x + rect.w / 2, rect.y + rect.h / 2, 7, dir, enabled ? UI.ACCENT : 'rgba(159, 179, 200, 0.45)');
    };

    Window_DTShopNumber.prototype.drawLine = function (label, y, h, maxWidth) {
        var c = this.contents;
        var w = maxWidth || c.width - 16;
        fitFont(c, label, w, 14, 11);
        c.textColor = UI.MUTED;
        c.drawText(label, 8, y, w, h);
    };

    Window_DTShopNumber.prototype.refresh = function () {
        var c = this.contents;
        c.clear();
        var item = this._item;
        if (!item) return;
        var selling = this.isSelling();
        var L = 8;
        var W = c.width - L * 2;
        UI.drawCorners(c, 1, 1, c.width - 2, c.height - 2, 10, UI.ACCENT);

        c.fontSize = 13;
        c.textColor = UI.ACCENT;
        c.drawText(selling ? 'VENDER' : 'COMPRAR', L, 2, W, 20);
        c.fontSize = 12;
        c.textColor = UI.MUTED;
        c.drawText(this.infoText(selling), L, 2, W, 20, 'right');

        UI.drawIconScaled(c, item.iconIndex || 0, L, 27, 28);
        fitFont(c, item.name, W - 38, 18, 13);
        c.textColor = item.textColor !== undefined ? this.textColor(item.textColor) : '#ffffff';
        c.drawText(item.name, L + 38, 24, W - 38, 34);

        // Seletor: [<]  quantidade  [>]
        var btnW = 46;
        var numW = 104;
        var bh = 38;
        var sx = Math.floor((c.width - (btnW * 2 + numW + 16)) / 2);
        var sy = 64;
        var r = this._dtRects;
        r.minus = { x: sx, y: sy, w: btnW, h: bh };
        r.plus = { x: sx + btnW + numW + 16, y: sy, w: btnW, h: bh };
        this.drawStepButton(r.minus, -1, this._number > 1);
        this.drawStepButton(r.plus, 1, this._number < this._max);
        var nx = sx + btnW + 8;
        UI.fillRoundRect(c, nx, sy, numW, bh, 10, 'rgba(79, 216, 255, 0.10)', UI.ACCENT, 2);
        c.fontSize = 26;
        c.textColor = '#ffffff';
        c.drawText(String(this._number), nx, sy, numW, bh, 'center');
        c.fontSize = 12;
        c.textColor = UI.MUTED;
        c.drawText('Máximo: ' + this._max, L, sy + bh + 2, W, 18, 'center');

        c.fillRect(L, 126, W, 1, 'rgba(255, 255, 255, 0.14)');
        var price = Number(this._price) || 0;
        var total = price * this._number;
        this.drawLine('Preço por unidade', 132, 24);
        drawAmountRight(c, fmt(price), L + W, 132, 24, '#ffffff', 15);
        this.drawLine('Total', 158, 26);
        drawAmountRight(c, (selling ? '+' : '-') + fmt(total), L + W, 158, 26, selling ? GOOD : UI.GOLD_TEXT, 19);

        // Saldo: Bits agora > Bits depois
        var gold = $gameParty.gold();
        var after = selling ? gold + total : gold - total;
        c.fontSize = 15;
        var afterText = fmt(after);
        var aw = c.measureTextWidth(afterText);
        c.textColor = '#ffffff';
        c.drawText(afterText, L + W - aw, 186, aw, 24, 'right');
        var caretX = L + W - aw - 16;
        drawTriangle(c, caretX + 4, 198, 5, 1, UI.MUTED);
        var nowText = fmt(gold);
        var nw = c.measureTextWidth(nowText);
        c.textColor = UI.MUTED;
        c.drawText(nowText, caretX - 6 - nw, 186, nw, 24, 'right');
        this.drawLine('Saldo', 186, 24, caretX - 6 - nw - L - 8);

        var by = c.height - 28;
        r.ok = { x: L, y: by, w: W, h: 26 };
        UI.fillRoundRect(c, L, by, W, 26, 13, 'rgba(79, 216, 255, 0.22)', UI.ACCENT, 1.5);
        c.fontSize = 14;
        c.textColor = '#ffffff';
        c.drawText(selling ? 'Confirmar: vender' : 'Confirmar: comprar', L, by, W, 26, 'center');
        this.resetFontSettings();
    };

    //=========================================================================
    // Window_DTShopDetail — painel da direita: produto (compra/venda),
    // categoria da venda ou a opcao selecionada nas abas. Faz o papel do
    // Window_ShopInfo e do Window_ShopStatus do YEP.
    //=========================================================================

    function Window_DTShopDetail() {
        this.initialize.apply(this, arguments);
    }

    Window_DTShopDetail.prototype = Object.create(ItemDetail.prototype);
    Window_DTShopDetail.prototype.constructor = Window_DTShopDetail;

    Window_DTShopDetail.prototype.initialize = function (x, y, width, height) {
        this._dtScene = null;
        this._dtKey = null;
        this._dtDirty = true;
        this._dtCompare = null;
        ItemDetail.prototype.initialize.call(this, x, y, width, height);
    };

    Window_DTShopDetail.prototype.setShopScene = function (scene) {
        this._dtScene = scene;
        this._dtDirty = true;
    };

    // O conteudo vem do estado da loja (dtDetailContext); os setItem e
    // refresh do RPG Maker/YEP so pedem um redesenho.
    Window_DTShopDetail.prototype.setItem = function () {
        this._dtDirty = true;
    };

    Window_DTShopDetail.prototype.refresh = function () {
        this._dtDirty = true;
        this._dtCompare = null;
    };

    Window_DTShopDetail.prototype.update = function () {
        ItemDetail.prototype.update.call(this);
        var ctx = this._dtScene ? this._dtScene.dtDetailContext() : null;
        var key = contextKey(ctx);
        if (key !== this._dtKey || this._dtDirty) {
            this._dtKey = key;
            this._dtDirty = false;
            this.redraw(ctx);
        }
    };

    function itemKey(item) {
        if (!item) return '';
        var kind = 'i';
        if (DataManager.isWeapon(item)) kind = 'w';
        else if (DataManager.isArmor(item)) kind = 'a';
        else if (item.isSwitch) kind = 's';
        return kind + item.id;
    }

    function contextKey(ctx) {
        if (!ctx) return '';
        return [ctx.mode, ctx.symbol || '', itemKey(ctx.item), ctx.catIndex === undefined ? '' : ctx.catIndex,
            ctx.cmdIndex === undefined ? '' : ctx.cmdIndex, $gameParty.gold()].join('|');
    }

    Window_DTShopDetail.prototype.redraw = function (ctx) {
        var c = this.contents;
        c.clear();
        this.drawPanel();
        UI.drawCorners(c, 4, 4, c.width - 8, c.height - 8, 14, UI.ACCENT);
        if (ctx && this._dtScene) {
            if (ctx.mode === 'buy' || ctx.mode === 'sell') this.drawShopItem(ctx);
            else if (ctx.mode === 'category') this.drawSellCategory();
            else this.drawCommandOverview(ctx);
        }
        this.resetFontSettings();
    };

    Window_DTShopDetail.prototype.drawTitleRight = function (text, y) {
        var c = this.contents;
        c.fontSize = 12;
        c.textColor = UI.MUTED;
        c.drawText(text, DETAIL_MARGIN, y, c.width - DETAIL_MARGIN * 2, 18, 'right');
    };

    // Selos com quebra de linha; retorna onde a ultima linha termina.
    Window_DTShopDetail.prototype.drawPillRow = function (pills, x, y, maxX) {
        var c = this.contents;
        var px = x;
        var py = y;
        pills.forEach(function (pill) {
            c.fontSize = 12;
            var pw = c.measureTextWidth(pill.text) + 20;
            if (px > x && px + pw > maxX) {
                px = x;
                py += 28;
            }
            px += drawStyledPill(c, pill.text, px, py, 22, pill.style, 12, false) + 6;
        });
        return pills.length ? py + 22 : y;
    };

    Window_DTShopDetail.prototype.itemPills = function (item, buying) {
        var pills = [];
        function add(text, style) {
            pills.push({ text: text, style: style });
        }
        if (buying) {
            var stock = stockOf(item);
            if (stock === 0) add('Esgotado', STYLE_BAD);
            else if (stock > 0) add('Estoque: ' + stock, STYLE_ACCENT);
        }
        if (!item.isSwitch) add('Na bolsa: ' + possessionOf(item), STYLE_ACCENT);
        var inUse = inUseCount(item);
        if (inUse > 0) add('Em uso: ' + inUse, STYLE_GOLD);
        if (buying) {
            var block = buyBlockLabel(item);
            if (block === 'BOLSA CHEIA') add('Bolsa de equipamentos cheia', STYLE_BAD);
            else if (block === 'NO MÁXIMO') add('Quantidade máxima', STYLE_BAD);
        }
        if (DataManager.isItem(item) && OCCASIONS[item.occasion]) {
            add(OCCASIONS[item.occasion], item.occasion === 3 ? STYLE_MUTED : STYLE_ACCENT);
        }
        return pills;
    };

    Window_DTShopDetail.prototype.drawShopItem = function (ctx) {
        var scene = this._dtScene;
        var item = ctx.item;
        var buying = ctx.mode === 'buy';
        var c = this.contents;
        var L = DETAIL_MARGIN;
        var box = 92;
        UI.fillRoundRect(c, L, 18, box, box, 18, 'rgba(79, 216, 255, 0.10)', UI.ACCENT_SOFT, 2);
        drawIconCrisp(c, item.iconIndex || 0, L + 14, 32, 64);

        var tx = L + box + 16;
        var tw = c.width - tx - L;
        c.fontSize = 13;
        c.textColor = UI.ACCENT;
        c.drawText((buying ? 'À VENDA' : 'VENDER') + '  ·  ' + typeLabel(item).toUpperCase(), tx, 16, tw, 18);
        fitFont(c, item.name, tw, 24, 15);
        c.textColor = item.textColor !== undefined ? this.textColor(item.textColor) : '#ffffff';
        c.drawText(item.name, tx, 33, tw, 32);

        // Preco (compra) ou valor de venda, por unidade.
        var py = 66;
        if (buying) {
            var price = scene.dtBuyPrice(item);
            var afford = price <= $gameParty.gold();
            var end = drawAmountLeft(c, fmt(price), tx, py, 28, afford ? UI.GOLD_TEXT : BAD, 20);
            c.fontSize = 12;
            c.textColor = afford ? UI.MUTED : BAD;
            c.drawText(afford ? 'por unidade' : TextManager.currencyUnit + ' insuficientes', end + 8, py + 2, tx + tw - end - 8, 26);
        } else if (scene.dtCanSell(item)) {
            var gain = drawAmountLeft(c, '+' + fmt(scene.dtSellPrice(item)), tx, py, 28, UI.GOLD_TEXT, 20);
            c.fontSize = 12;
            c.textColor = UI.MUTED;
            c.drawText('por unidade', gain + 8, py + 2, tx + tw - gain - 8, 26);
        } else {
            drawStyledPill(c, 'Esta loja não compra este item', tx, py + 3, 22, STYLE_MUTED, 12, false);
        }

        var pillsBottom = this.drawPillRow(this.itemPills(item, buying), tx, 100, tx + tw);
        var dy = Math.max(124, pillsBottom + 12);
        c.fillRect(L, dy, c.width - L * 2, 1, 'rgba(255, 255, 255, 0.14)');
        var ty = dy + 12;
        var text = descriptionText(item);
        this.resetFontSettings();
        if (text) {
            this._dtTextY = ty;
            this.drawTextEx('<WordWrap>' + text, L, ty);
            ty = this._dtTextY + 26;
        }
        ty += 10;
        if (DataManager.isItem(item)) {
            this.drawEffects(item, ty);
            return;
        }
        if (!isEquipment(item)) return;
        var count = visibleParamCount(item);
        if (count > 0) {
            this.drawParams(item, ty);
            ty += 24 + Math.ceil(count / 2) * 34 + 4;
        }
        if (buying) this.drawComparison(item, ty);
    };

    Window_DTShopDetail.prototype.compareFor = function (item) {
        var key = itemKey(item);
        if (!this._dtCompare || this._dtCompare.key !== key) {
            this._dtCompare = { key: key, rows: compareRows(item) };
        }
        return this._dtCompare.rows;
    };

    // Quem esta no grupo e pode usar o item: o que muda se equipar.
    Window_DTShopDetail.prototype.drawComparison = function (item, top) {
        var c = this.contents;
        var L = DETAIL_MARGIN;
        var W = c.width - L * 2;
        var bottom = c.height - 8;
        if (top + 24 + 28 > bottom) return;
        var rows = this.compareFor(item);
        if (rows.length === 0) return;
        this.drawSectionTitle('NO GRUPO', top);
        this.drawTitleRight('SE EQUIPAR', top);
        var win = this;
        rows.forEach(function (row, i) {
            var y = top + 22 + i * 32;
            if (y + 28 > bottom) return;
            UI.fillRoundRect(c, L, y, W, 28, 8, 'rgba(255, 255, 255, 0.05)', 'rgba(255, 255, 255, 0.10)', 1);
            UI.fillRoundRect(c, L + 3, y + 3, 22, 22, 5, 'rgba(79, 216, 255, 0.10)', null);
            UI.drawActorPortrait(win, row.actor, L + 3, y + 3, 22);
            var right = L + W - 6;
            if (row.same) {
                right -= drawStyledPill(c, 'Já usa', right, y + 4, 20, STYLE_MUTED, 11, true) + 4;
            } else if (row.diffs.length === 0) {
                right -= drawStyledPill(c, 'Sem mudança', right, y + 4, 20, STYLE_MUTED, 11, true) + 4;
            } else {
                var minRight = L + 110;
                var shown = row.diffs.slice(0, 3);
                for (var k = shown.length - 1; k >= 0; k--) {
                    var d = shown[k];
                    var label = (PARAM_SHORT[d.paramId] || TextManager.param(d.paramId)) + ' ' + signed(d.diff);
                    c.fontSize = 11;
                    if (right - c.measureTextWidth(label) - 20 < minRight) break;
                    right -= drawStyledPill(c, label, right, y + 4, 20, d.diff > 0 ? STYLE_GOOD : STYLE_BAD, 11, true) + 4;
                }
            }
            fitFont(c, row.actor.name(), right - L - 34, 14, 11);
            c.textColor = '#ffffff';
            c.drawText(row.actor.name(), L + 32, y, right - L - 34, 28);
        });
    };

    // Resumo grande (opcao da loja ou categoria da venda).
    Window_DTShopDetail.prototype.drawOverview = function (o) {
        var c = this.contents;
        var L = DETAIL_MARGIN;
        var W = c.width - L * 2;
        c.fontSize = 13;
        c.textColor = UI.ACCENT;
        c.drawText(o.tag, L, 14, W, 18);
        if (o.counter) {
            c.textColor = UI.MUTED;
            c.drawText(o.counter, L, 14, W, 18, 'right');
        }
        var box = 120;
        var bx = (c.width - box) / 2;
        var by = 52;
        UI.fillRoundRect(c, bx, by, box, box, 24, 'rgba(79, 216, 255, 0.10)', UI.ACCENT_SOFT, 2);
        c.paintOpacity = o.dim ? 140 : 255;
        if (o.icon === 'cross') drawCross(c, bx + box / 2, by + box / 2, UI.MUTED, 22);
        else drawIconCrisp(c, o.icon, bx + 20, by + 20, 80);
        c.paintOpacity = 255;

        fitFont(c, o.title, W, 28, 18);
        c.textColor = '#ffffff';
        c.drawText(o.title, L, by + box + 14, W, 36, 'center');
        var y = by + box + 52;
        c.fontSize = 15;
        c.textColor = UI.MUTED;
        wrapLines(c, o.text || '', W).slice(0, 3).forEach(function (line) {
            c.drawText(line, L, y, W, 22, 'center');
            y += 22;
        });
        if (o.pills && o.pills.length) {
            y += 8;
            c.fontSize = 12;
            var total = -6;
            o.pills.forEach(function (pill) {
                total += c.measureTextWidth(pill.text) + 26;
            });
            var px = Math.floor((c.width - total) / 2);
            o.pills.forEach(function (pill) {
                px += drawStyledPill(c, pill.text, px, y, 22, pill.style, 12, false) + 6;
            });
        }
        c.fillRect(L, c.height - 52, W, 1, 'rgba(255, 255, 255, 0.12)');
        c.fontSize = 15;
        c.textColor = o.footerColor || UI.ACCENT;
        c.drawText(o.footer || '', L, c.height - 44, W, 26, 'center');
    };

    Window_DTShopDetail.prototype.drawCommandOverview = function (ctx) {
        var scene = this._dtScene;
        var cmd = scene._commandWindow;
        var symbol = ctx.symbol || '';
        var index = cmd.index();
        var enabled = index >= 0 ? cmd.isCommandEnabled(index) : true;
        var name = index >= 0 ? cmd.tabLabel(index) : '';
        var icon = index >= 0 ? cmd.tabIcon(index) : 0;
        var o = {
            tag: 'LOJA  ·  ' + String(name).toUpperCase(),
            counter: index >= 0 ? pad2(index + 1) + ' / ' + pad2(cmd.maxItems()) : '',
            icon: icon,
            title: name,
            text: _commandTexts[symbol] || '',
            pills: [],
            footer: 'Confirmar',
            dim: !enabled
        };
        if (symbol === 'buy') {
            var products = scene._buyWindow.maxItems();
            o.pills.push({ text: productText(products), style: STYLE_ACCENT });
            var range = scene.dtPriceRange();
            if (range) o.pills.push({ text: range, style: STYLE_GOLD });
            if (products > 0 && scene.dtAllSoldOut()) o.pills.push({ text: 'Esgotado', style: STYLE_BAD });
            o.footer = products > 0 ? 'Confirmar: ver os produtos' : 'Nada à venda no momento.';
            if (products === 0) o.footerColor = UI.MUTED;
        } else if (symbol === 'sell') {
            if (!enabled) {
                o.footer = 'Esta loja não compra itens.';
                o.footerColor = UI.MUTED;
            } else {
                var count = scene.dtSellableCount();
                o.pills.push({ text: count === 1 ? '1 item vendável' : count + ' itens vendáveis', style: count > 0 ? STYLE_ACCENT : STYLE_MUTED });
                o.footer = count > 0 ? 'Confirmar: escolher a categoria' : 'Nada na bolsa para vender aqui.';
                if (count === 0) o.footerColor = UI.MUTED;
            }
        } else if (symbol === 'equip') {
            var members = $gameParty.size();
            o.pills.push({ text: members === 1 ? '1 no grupo' : members + ' no grupo', style: STYLE_ACCENT });
            o.footer = 'Confirmar: escolher o personagem';
        } else if (symbol === 'cancel') {
            o.footer = 'Confirmar: sair da loja';
            o.footerColor = UI.MUTED;
        }
        this.drawOverview(o);
    };

    Window_DTShopDetail.prototype.drawSellCategory = function () {
        var scene = this._dtScene;
        var cat = scene._categoryWindow;
        var index = cat.index();
        var info = index >= 0 ? cat.categoryInfo(index) : null;
        if (!info) return;
        var value = scene.dtCategoryValue(cat._list[index]);
        var pills = [];
        if (value > 0) pills.push({ text: 'Vale até ' + fmt(value) + ' ' + TextManager.currencyUnit, style: STYLE_GOLD });
        if (info.fresh > 0) pills.push({ text: info.fresh === 1 ? '1 novo' : info.fresh + ' novos', style: STYLE_ACCENT });
        this.drawOverview({
            tag: 'VENDER  ·  CATEGORIA',
            counter: pad2(index + 1) + ' / ' + pad2(cat.maxItems()),
            icon: info.icon,
            title: info.title,
            text: countText(info.count) + (info.count > 0 ? ' na bolsa' : ''),
            pills: pills,
            footer: info.count > 0 ? 'Confirmar: ver os itens' : 'Nada para vender nesta categoria.',
            footerColor: info.count > 0 ? UI.ACCENT : UI.MUTED,
            dim: info.count === 0
        });
    };

    //=========================================================================
    // Scene_Shop — fundo, cabecalho, abas, vitrine, detalhes, rodape e
    // animacoes. A logica (precos, estoque, compra e venda) continua a do
    // RPG Maker / YEP_ShopMenuCore / BO_CustomShops.
    //=========================================================================

    var _Scene_Shop_create = Scene_Shop.prototype.create;
    Scene_Shop.prototype.create = function () {
        this._dtLayout = makeLayout();
        _Scene_Shop_create.call(this);
        this._dtFrame = 0;
        this._dtFade = 1;
        this._dtOutro = null;
        this._dtHeaderKey = null;
        this._dtHintKey = null;
        this._dtNotice = null;
        this._dtSellMode = false;
        this._dtSwap = SWAP_FRAMES;
        // Descricao e Bits ficam no painel de detalhes e no cabecalho.
        this._helpWindow.hide();
        // Popup de quantidade por cima das listas.
        this.addWindow(this._numberWindow);
        this._buyWindow.setMoney(this.money());
        this._commandWindow.setBadgeSource(this.dtCommandBadge.bind(this));
        this.restoreDTCommand();
        $gameParty.members().forEach(function (actor) {
            if (actor.faceName()) ImageManager.loadFace(actor.faceName());
        });
        this.createDTBackground();
        this.createDTHeader();
        this.createDTFooter();
        this.createDTScanline();
        this._dtBase = {
            tabsY: this._commandWindow.y,
            listX: this._buyWindow.x,
            detailX: this._statusWindow.x
        };
        this.updateDTState();
        this.updateDTLayout();
    };

    var _Scene_Shop_start = Scene_Shop.prototype.start;
    Scene_Shop.prototype.start = function () {
        _Scene_Shop_start.call(this);
        // Rostos dos cartoes e da comparacao ja carregados.
        if (this._actorWindow) this._actorWindow.refresh();
        this._statusWindow.refresh();
        this._dtHeader.refresh();
    };

    Scene_Shop.prototype.createCommandWindow = function () {
        var r = skinRect(this._dtLayout.tabs);
        this._commandWindow = new Window_DTShopCommand(r.x, r.y, r.w, this._purchaseOnly);
        this.addWindow(this._commandWindow);
        this.setCommandWindowHandlers();
    };

    // Detalhes: faz o papel do Window_ShopInfo e do Window_ShopStatus.
    Scene_Shop.prototype.createInfoWindow = function () {
        var r = panelRect(this._dtLayout.detail);
        this._infoWindow = new Window_DTShopDetail(r.x, r.y, r.w, r.h);
        this._infoWindow.setShopScene(this);
        this.addWindow(this._infoWindow);
    };

    Scene_Shop.prototype.createStatusWindow = function () {
        this._statusWindow = this._infoWindow;
        this._buyWindow.setStatusWindow(this._statusWindow);
        this._sellWindow.setStatusWindow(this._statusWindow);
    };

    // A vitrine fica sempre a mostra: a janela vazia do RPG Maker nao
    // aparece mais.
    Scene_Shop.prototype.createDummyWindow = function () {
        this._dummyWindow = new Window_Base(0, 0, 64, 64);
        this._dummyWindow.hide();
        this._dummyWindow.show = function () {
        };
    };

    // Bits no cabecalho; a janela de dinheiro so guarda o valor.
    Scene_Shop.prototype.createGoldWindow = function () {
        this._goldWindow = new Window_Gold(0, 0);
        this._goldWindow.hide();
    };

    // Adicionado no fim do create (por cima das listas).
    Scene_Shop.prototype.createNumberWindow = function () {
        this._numberWindow = new Window_DTShopNumber();
        this._numberWindow.hide();
        this._numberWindow.setHandler('ok', this.onNumberOk.bind(this));
        this._numberWindow.setHandler('cancel', this.onNumberCancel.bind(this));
    };

    Scene_Shop.prototype.createBuyWindow = function () {
        var r = skinRect(this._dtLayout.list);
        var win = new Window_DTShopBuy(r.x, r.y, r.w, r.h, this._goods);
        win.setHelpWindow(this._helpWindow);
        win.setInfoWindow(this._infoWindow);
        win.setHandler('ok', this.onBuyOk.bind(this));
        win.setHandler('cancel', this.onBuyCancel.bind(this));
        this._buyWindow = win;
        this.addWindow(win);
    };

    Scene_Shop.prototype.createCategoryWindow = function () {
        var r = skinRect(this._dtLayout.tabs);
        var win = new Window_DTShopCategory(r.x, r.y, r.w);
        win.setHelpWindow(this._helpWindow);
        win.hide();
        win.deactivate();
        win.setHandler('ok', this.onCategoryOk.bind(this));
        win.setHandler('cancel', this.onCategoryCancel.bind(this));
        this._categoryWindow = win;
        this.addWindow(win);
    };

    Scene_Shop.prototype.createSellWindow = function () {
        var r = skinRect(this._dtLayout.list);
        var win = new Window_DTShopSell(r.x, r.y, r.w, r.h);
        win.setHelpWindow(this._helpWindow);
        win.hide();
        win.setInfoWindow(this._infoWindow);
        win.setHandler('ok', this.onSellOk.bind(this));
        win.setHandler('cancel', this.onSellCancel.bind(this));
        win.setHandler('pageup', this.dtSwitchCategory.bind(this, -1, false));
        win.setHandler('pagedown', this.dtSwitchCategory.bind(this, 1, false));
        win.setCategorySwitcher(this.dtSwitchCategory.bind(this));
        win.setPriceSource(this.dtSellPrice.bind(this));
        this._sellWindow = win;
        this._categoryWindow.setItemWindow(win);
        this.addWindow(win);
    };

    // Equipar: cartoes do grupo (DT_MainMenu) no lugar dos detalhes.
    var _Scene_Shop_createActorWindow = Scene_Shop.prototype.createActorWindow;
    Scene_Shop.prototype.createActorWindow = function () {
        _Scene_Shop_createActorWindow.call(this);
        var r = skinRect(this._dtLayout.detail);
        var win = this._actorWindow;
        // Cartoes mais altos: com 5 linhas os icones de estado cobririam
        // a barra de MP nesta largura.
        win.numVisibleRows = function () {
            return 4;
        };
        win.move(r.x, r.y, r.w, r.h);
        win.createContents();
        win.refresh();
        UI.skinWindow(win);
        attachCorners(win);
    };

    // A tela de Equipamentos abre com o icone da aba Equipar; ao voltar, a
    // aba continua selecionada.
    var _Scene_Shop_onActorOk = Scene_Shop.prototype.onActorOk;
    Scene_Shop.prototype.onActorOk = function () {
        if (this._commandWindow.currentSymbol() === 'equip') {
            var icon = commandIcon('equip');
            $gameTemp._dtAccessIcon = icon > 0 ? { symbol: 'equip', icon: icon } : null;
            $gameTemp._dtShopReturn = 'equip';
        }
        _Scene_Shop_onActorOk.call(this);
    };

    Scene_Shop.prototype.restoreDTCommand = function () {
        var symbol = $gameTemp._dtShopReturn;
        $gameTemp._dtShopReturn = null;
        if (!symbol) return;
        var index = this._commandWindow.findSymbol(symbol);
        if (index >= 0) this._commandWindow.select(index);
    };

    var _Scene_Shop_commandBuy = Scene_Shop.prototype.commandBuy;
    Scene_Shop.prototype.commandBuy = function () {
        _Scene_Shop_commandBuy.call(this);
        var list = this._buyWindow;
        if (list.index() < 0 && list.maxItems() > 0) list.select(0);
    };

    // Popup de quantidade logo abaixo (ou acima) do item escolhido.
    var _Scene_Shop_onBuyOk = Scene_Shop.prototype.onBuyOk;
    Scene_Shop.prototype.onBuyOk = function () {
        _Scene_Shop_onBuyOk.call(this);
        if (this._numberWindow.active) this.placeDTNumberWindow(this._buyWindow);
    };

    var _Scene_Shop_onSellOk = Scene_Shop.prototype.onSellOk;
    Scene_Shop.prototype.onSellOk = function () {
        _Scene_Shop_onSellOk.call(this);
        if (this._numberWindow.active) this.placeDTNumberWindow(this._sellWindow);
    };

    Scene_Shop.prototype.placeDTNumberWindow = function (list) {
        var win = this._numberWindow;
        var panel = this._dtLayout.list;
        var rect = list.itemRect(Math.max(0, list.index()));
        var rowTop = list.y + list.padding + rect.y;
        var y = rowTop + rect.height - 2;
        if (y + win.height > panel.y + panel.h + 3) y = rowTop - win.height + 2;
        var minY = panel.y - 3;
        var maxY = panel.y + panel.h + 3 - win.height;
        win.x = this._dtBase ? this._dtBase.listX + Math.floor((list.width - win.width) / 2) : list.x;
        win.y = Math.max(minY, Math.min(maxY, y));
    };

    // Depois da compra/venda: aviso no rodape e contadores atualizados.
    var _Scene_Shop_onNumberOk = Scene_Shop.prototype.onNumberOk;
    Scene_Shop.prototype.onNumberOk = function () {
        var item = this._item;
        var number = this._numberWindow.number();
        var selling = this.isSelling();
        var price = selling ? this.sellingPrice() : this.buyingPrice();
        _Scene_Shop_onNumberOk.call(this);
        if (!item) return;
        var amount = (Number(price) || 0) * number;
        var text = (selling ? 'Vendido: ' : 'Comprado: ') + item.name + ' x' + number + '   ' +
            (selling ? '+' : '-') + fmt(amount) + ' ' + TextManager.currencyUnit;
        this._dtNotice = { text: text, frames: NOTICE_FRAMES };
        this._categoryWindow.refreshCounts();
        this._commandWindow.refresh();
        this._statusWindow.refresh();
    };

    // Troca de categoria direto da lista de venda (Esquerda/Direita, Q/W).
    Scene_Shop.prototype.dtSwitchCategory = function (dir, playSound) {
        var cat = this._categoryWindow;
        var list = this._sellWindow;
        var n = cat.maxItems();
        if (n <= 1) {
            list.activate();
            return;
        }
        if (playSound) SoundManager.playCursor();
        list.deactivate();
        cat.select((cat.index() + dir + n) % n);
        list.setCategory(cat.currentSymbol());
        if (list.setExt) list.setExt(cat.currentExt());
        cat.refreshCounts();
        list.activate();
        list.select(0);
    };

    //-------------------------------------------------------------------------
    // Estado da loja (usado pelos detalhes, cabecalho e rodape)
    //-------------------------------------------------------------------------

    // command / buy / category / sell / number-buy / number-sell / equip
    Scene_Shop.prototype.dtMode = function () {
        var cmd = this._commandWindow;
        if (!cmd || cmd.active) return 'command';
        var symbol = cmd.currentSymbol();
        if (this._numberWindow && this._numberWindow.visible) return symbol === 'sell' ? 'number-sell' : 'number-buy';
        if (symbol === 'sell') return this._sellWindow.active ? 'sell' : 'category';
        if (symbol === 'buy') return 'buy';
        if (this._actorWindow && this._actorWindow.visible) return 'equip';
        return 'command';
    };

    function isSellMode(mode) {
        return mode === 'sell' || mode === 'category' || mode === 'number-sell';
    }

    Scene_Shop.prototype.dtDetailContext = function () {
        var mode = this.dtMode();
        var item;
        if (mode === 'buy' || mode === 'number-buy') {
            item = mode === 'number-buy' ? this._item : this._buyWindow.item();
            if (item) return { mode: 'buy', item: item };
            return { mode: 'command', symbol: 'buy', cmdIndex: this._commandWindow.index() };
        }
        if (mode === 'sell' || mode === 'number-sell') {
            item = mode === 'number-sell' ? this._item : this._sellWindow.item();
            if (item) return { mode: 'sell', item: item };
        }
        if (isSellMode(mode)) return { mode: 'category', catIndex: this._categoryWindow.index() };
        return { mode: 'command', symbol: this._commandWindow.currentSymbol(), cmdIndex: this._commandWindow.index() };
    };

    Scene_Shop.prototype.dtBuyPrice = function (item) {
        var price = this._buyWindow.price(item);
        return typeof price === 'number' ? price : (Number(price) || 0);
    };

    // Preco de venda pelas regras da loja (YEP <Sell Price>, BO).
    Scene_Shop.prototype.dtSellPrice = function (item) {
        var saved = this._item;
        this._item = item;
        var price = 0;
        try {
            price = Number(this.sellingPrice()) || 0;
        } finally {
            this._item = saved;
        }
        return Math.max(0, price);
    };

    Scene_Shop.prototype.dtCanSell = function (item) {
        return !!item && !!this._sellWindow.isEnabled(item);
    };

    Scene_Shop.prototype.dtSellableItems = function () {
        var shop = activeShop();
        return $gameParty.allItems().filter(function (item) {
            return (!shop || !shop.accepts || shop.accepts(item)) && this.dtCanSell(item);
        }, this);
    };

    Scene_Shop.prototype.dtSellableCount = function () {
        return this.dtSellableItems().length;
    };

    // Valor de venda de tudo da categoria que pode ser vendido.
    Scene_Shop.prototype.dtCategoryValue = function (command) {
        if (!command) return 0;
        var total = 0;
        $gameParty.allItems().forEach(function (item) {
            if (!sellIncludes(command.symbol, command.ext, item) || !this.dtCanSell(item)) return;
            total += this.dtSellPrice(item) * $gameParty.numItems(item);
        }, this);
        return total;
    };

    Scene_Shop.prototype.dtPriceRange = function () {
        var list = this._buyWindow;
        var prices = (list._data || []).map(function (item) {
            return list.price(item);
        }).filter(function (price) {
            return typeof price === 'number';
        });
        if (prices.length === 0) return '';
        var min = Math.min.apply(null, prices);
        var max = Math.max.apply(null, prices);
        var unit = ' ' + TextManager.currencyUnit;
        return min === max ? fmt(min) + unit : fmt(min) + ' a ' + fmt(max) + unit;
    };

    Scene_Shop.prototype.dtAllSoldOut = function () {
        var data = this._buyWindow._data || [];
        return data.length > 0 && data.every(function (item) {
            return stockOf(item) === 0;
        });
    };

    Scene_Shop.prototype.dtCommandBadge = function (symbol) {
        var n = 0;
        if (symbol === 'buy') n = this._buyWindow ? this._buyWindow.maxItems() : 0;
        else if (symbol === 'sell' && !this._purchaseOnly && this._sellWindow) n = this.dtSellableCount();
        return n > 0 ? String(n) : '';
    };

    Scene_Shop.prototype.dtCurrentItem = function () {
        var ctx = this.dtDetailContext();
        return ctx.item || null;
    };

    //-------------------------------------------------------------------------
    // Visual
    //-------------------------------------------------------------------------

    Scene_Shop.prototype.createDTBackground = function () {
        this._dtDimmer = UI.createMenuBackdrop();
        this.addChildAt(this._dtDimmer, this.getChildIndex(this._windowLayer));
    };

    Scene_Shop.prototype.createDTHeader = function () {
        var scene = this;
        this._dtHeader = new UI.Window_DTMenuHeader(16, 12, Graphics.boxWidth - 32, HEADER_H, {
            icon: _headerIcon,
            tag: 'D-TERMINAL · LOJA',
            title: shopTitle(),
            subtitle: function () {
                return scene.dtHeaderSubtitle();
            },
            right: function () {
                return scene.dtHeaderRight();
            }
        });
        this.addChildAt(this._dtHeader, this.getChildIndex(this._windowLayer));
    };

    Scene_Shop.prototype.dtHeaderSubtitle = function () {
        var mode = this.dtMode();
        var item = this._item;
        if (mode === 'number-buy' && item) return 'Comprar ' + item.name + '  ·  quantos?';
        if (mode === 'number-sell' && item) return 'Vender ' + item.name + '  ·  quantos?';
        if (mode === 'equip') return 'Equipar  ·  escolha o personagem';
        if (isSellMode(mode)) {
            var cat = this._categoryWindow;
            var info = cat.index() >= 0 ? cat.categoryInfo(cat.index()) : null;
            return info ? 'Vender  ·  ' + info.title + '  ·  ' + countText(info.count) : 'Vender';
        }
        var products = productText(this._buyWindow.maxItems()) + ' à venda';
        if (mode === 'buy') return 'Comprar  ·  ' + products;
        return products;
    };

    Scene_Shop.prototype.dtCapacity = function () {
        if (isSellMode(this.dtMode()) && !this._sellWindow.active && !this._numberWindow.visible) {
            return capacityLine(categorySample(this._categoryWindow));
        }
        return capacityLine(this.dtCurrentItem());
    };

    Scene_Shop.prototype.dtHeaderRight = function () {
        var lines = [{ text: fmt($gameParty.gold()), icon: _currencyIcon }];
        var capacity = this.dtCapacity();
        if (capacity) lines.push(capacity);
        return lines;
    };

    Scene_Shop.prototype.updateDTHeader = function () {
        var capacity = this.dtCapacity();
        var key = this.dtHeaderSubtitle() + '|' + $gameParty.gold() + '|' + (capacity ? capacity.text : '');
        if (key === this._dtHeaderKey) return;
        this._dtHeaderKey = key;
        this._dtHeader.refresh();
    };

    // Barra fina no rodape com um ponto piscando e a dica de controles.
    Scene_Shop.prototype.createDTFooter = function () {
        var f = this._dtLayout.footer;
        this._dtFooter = new Sprite(new Bitmap(f.w, f.h));
        this._dtFooter.x = f.x;
        this._dtFooter.y = f.y;
        this.addChildAt(this._dtFooter, this.getChildIndex(this._windowLayer));
        this._dtFooterDot = UI.createDotSprite(UI.ACCENT);
        this._dtFooterDot.x = f.x + 18;
        this._dtFooterDot.y = f.y + f.h / 2;
        this.addChildAt(this._dtFooterDot, this.getChildIndex(this._windowLayer));
    };

    Scene_Shop.prototype.setDTHint = function (text, color) {
        var key = text + '|' + (color || '');
        if (this._dtHintKey === key) return;
        this._dtHintKey = key;
        var bmp = this._dtFooter.bitmap;
        bmp.clear();
        UI.fillRoundRect(bmp, 1, 1, bmp.width - 2, bmp.height - 2, bmp.height / 2 - 1, 'rgba(8, 16, 34, 0.80)', UI.ACCENT_SOFT, 1.5);
        bmp.fontSize = 13;
        bmp.textColor = UI.ACCENT;
        bmp.drawText('D-TERMINAL OS', 34, 0, 160, bmp.height);
        bmp.fontSize = 14;
        bmp.textColor = color || UI.MUTED;
        bmp.drawText(text, 150, 0, bmp.width - 170, bmp.height, 'center');
    };

    Scene_Shop.prototype.dtHintText = function () {
        switch (this.dtMode()) {
        case 'buy':
            return 'Cima / Baixo: produto      Confirmar: comprar      Cancelar: voltar';
        case 'category':
            return 'Esq. / Dir.: categoria      Confirmar: ver itens      Cancelar: voltar';
        case 'sell':
            return 'Cima / Baixo: item      Esq. / Dir.: categoria      Confirmar: vender      Cancelar: voltar';
        case 'number-buy':
            return 'Esq./Dir.: -1/+1      Cima/Baixo: +10/-10      Confirmar: comprar      Cancelar: voltar';
        case 'number-sell':
            return 'Esq./Dir.: -1/+1      Cima/Baixo: +10/-10      Confirmar: vender      Cancelar: voltar';
        case 'equip':
            return 'Cima / Baixo: escolher      Confirmar: equipar      Cancelar: voltar';
        default:
            return 'Esq. / Dir.: escolher      Confirmar: abrir      Cancelar: sair da loja';
        }
    };

    // Linha de varredura descendo pela tela ao abrir (como no D-Terminal).
    Scene_Shop.prototype.createDTScanline = function () {
        var bmp = new Bitmap(Graphics.boxWidth, 24);
        bmp.gradientFillRect(0, 0, bmp.width, 12, 'rgba(79, 216, 255, 0)', 'rgba(79, 216, 255, 0.35)', true);
        bmp.gradientFillRect(0, 12, bmp.width, 12, 'rgba(79, 216, 255, 0.35)', 'rgba(79, 216, 255, 0)', true);
        this._dtScanline = new Sprite(bmp);
        this._dtScanline.opacity = 0;
        this.addChild(this._dtScanline);
    };

    var _Scene_Shop_update = Scene_Shop.prototype.update;
    Scene_Shop.prototype.update = function () {
        _Scene_Shop_update.call(this);
        if (!this._dtHeader) return;
        this._dtFrame++;
        if (this._dtOutro !== null) {
            this.updateDTOutro();
        } else {
            this.updateDTState();
            this.updateDTLayout();
        }
        this.updateDTHeader();
        // Aviso da ultima compra/venda no rodape ate escolher outra quantidade.
        var mode = this.dtMode();
        if (mode === 'number-buy' || mode === 'number-sell') this._dtNotice = null;
        var notice = this._dtNotice;
        if (notice && notice.frames > 0) {
            notice.frames--;
            this.setDTHint(notice.text, UI.GOLD_TEXT);
        } else {
            this.setDTHint(this.dtHintText());
        }
        this._dtFooterDot.opacity = (110 + (Math.sin(Graphics.frameCount / 10) + 1) / 2 * 145) * this._dtFade;
    };

    // Quem aparece em cada momento. Os metodos do RPG Maker/YEP escondem e
    // mostram janelas (lista de compra, janela vazia, status); aqui o
    // estado da loja decide.
    Scene_Shop.prototype.updateDTState = function () {
        var mode = this.dtMode();
        var sell = isSellMode(mode);
        if (sell !== this._dtSellMode) {
            this._dtSellMode = sell;
            this._dtSwap = 0;
        } else if (this._dtSwap < SWAP_FRAMES) {
            this._dtSwap++;
        }
        this._commandWindow.visible = !sell;
        this._categoryWindow.visible = sell;
        this._buyWindow.visible = !sell;
        this._sellWindow.visible = sell;
        this._helpWindow.visible = false;
        var actorShown = !!this._actorWindow && this._actorWindow.visible;
        this._statusWindow.visible = !actorShown;
        this._buyWindow.setSelectionVisible(mode === 'buy' || mode === 'number-buy');
        this._sellWindow.setSelectionVisible(mode === 'sell' || mode === 'number-sell');
    };

    // Entrada: cabecalho em fade, abas descendo, vitrine pela esquerda e
    // detalhes pela direita. Ao entrar/sair da venda, abas e lista trocam
    // com um deslize curto.
    Scene_Shop.prototype.updateDTLayout = function () {
        var f = this._dtFrame;
        var base = this._dtBase;
        if (!base) return;
        var e0 = ease(f / 14);
        var e1 = ease((f - 3) / 16);
        var e2 = ease((f - 6) / 18);
        var e3 = ease((f - 9) / 18);
        var s = ease(this._dtSwap / SWAP_FRAMES);
        this._dtHeader.alpha = e0;
        this._dtFooter.opacity = 255 * e0;
        this._dtFade = e0;
        var tabsY = base.tabsY - Math.round((1 - e1) * 20) - Math.round((1 - s) * 10);
        [this._commandWindow, this._categoryWindow].forEach(function (win) {
            win.y = tabsY;
            win.alpha = e1 * s;
        });
        var listX = base.listX - Math.round((1 - e2) * 40) - Math.round((1 - s) * 16);
        [this._buyWindow, this._sellWindow].forEach(function (win) {
            win.x = listX;
            win.alpha = e2 * s;
        });
        this._statusWindow.x = base.detailX + Math.round((1 - e3) * 40);
        this._statusWindow.alpha = e3;
        var line = this._dtScanline;
        if (f <= INTRO_FRAMES + 2) {
            var t = f / INTRO_FRAMES;
            line.y = -24 + t * (Graphics.boxHeight + 24);
            line.opacity = t < 1 ? 255 * (1 - t) : 0;
        }
    };

    // Saida: o inverso da entrada. O SceneManager so troca de cena quando
    // isBusy() volta a false, entao a animacao roda antes de fechar.
    var _Scene_Shop_stop = Scene_Shop.prototype.stop;
    Scene_Shop.prototype.stop = function () {
        _Scene_Shop_stop.call(this);
        this.startDTOutro();
    };

    var _Scene_Shop_isBusy = Scene_Shop.prototype.isBusy;
    Scene_Shop.prototype.isBusy = function () {
        var outro = this._dtOutro !== null && this._dtOutro !== undefined && this._dtOutro < OUTRO_FRAMES;
        return outro || _Scene_Shop_isBusy.call(this);
    };

    Scene_Shop.prototype.startDTOutro = function () {
        if (!this._dtHeader || this._dtOutro !== null) return;
        this._dtOutro = 0;
        var from = { header: this._dtHeader.alpha, windows: [] };
        this._windowLayer.children.forEach(function (win) {
            if (win.deactivate) win.deactivate();
            from.windows.push({ win: win, x: win.x, y: win.y, alpha: win.alpha });
        });
        this._dtOutroFrom = from;
    };

    // Detalhes e popup saem primeiro, depois vitrine e abas e por fim
    // cabecalho, rodape e fundo, com a varredura subindo pela tela.
    Scene_Shop.prototype.updateDTOutro = function () {
        var f = Math.min(++this._dtOutro, OUTRO_FRAMES);
        var from = this._dtOutroFrom;
        var kSide = 1 - ease(f / 10);
        var kList = 1 - ease((f - 3) / 11);
        var kAll = 1 - ease((f - 6) / (OUTRO_FRAMES - 6));
        var scene = this;
        from.windows.forEach(function (e) {
            var win = e.win;
            if (win === scene._buyWindow || win === scene._sellWindow) {
                win.x = e.x - Math.round((1 - kList) * 40);
                win.alpha = e.alpha * kList;
            } else if (win === scene._statusWindow || win === scene._actorWindow) {
                win.x = e.x + Math.round((1 - kSide) * 40);
                win.alpha = e.alpha * kSide;
            } else if (win === scene._commandWindow || win === scene._categoryWindow) {
                win.y = e.y - Math.round((1 - kList) * 20);
                win.alpha = e.alpha * kList;
            } else {
                win.alpha = e.alpha * kSide;
            }
        });
        this._dtHeader.alpha = from.header * kAll;
        this._dtFade = kAll;
        this._dtFooter.opacity = 255 * kAll;
        this._dtDimmer.opacity = 255 * kAll;
        var line = this._dtScanline;
        var t = f / OUTRO_FRAMES;
        line.y = Graphics.boxHeight - t * (Graphics.boxHeight + 24);
        line.opacity = t < 1 ? 255 * (1 - t) : 0;
    };

    window.Window_DTShopCommand = Window_DTShopCommand;
    window.Window_DTShopBuy = Window_DTShopBuy;
    window.Window_DTShopSell = Window_DTShopSell;
    window.Window_DTShopNumber = Window_DTShopNumber;
    window.Window_DTShopDetail = Window_DTShopDetail;
})();
