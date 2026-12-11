//=============================================================================
// DT_ItemMenu.js
//=============================================================================
/*:
 * @plugindesc v1.0 Menu de itens no estilo "Digivice/D-Terminal" (mesma
 * linguagem do menu principal). Requer DT_DTerminal e DT_MainMenu acima.
 * @author Walter
 *
 * @param Header Icon
 * @text Icone do cabecalho
 * @type number
 * @default 176
 *
 * @param Currency Icon
 * @text Icone da moeda
 * @type number
 * @default 464
 *
 * @param Category Icons
 * @text Icones das categorias
 * @desc categoria=icone separados por ";". Categorias do YEP_X_ItemCategories
 * (keyItem, Consumable, EType:2...). Sem icone = icone do 1o item dela.
 * @default keyItem=880; Consumable=888; EType:2=152; EType:3=140; EType:6=151; EType:5=887; EType:7=741; EType:9=1602
 *
 * @param Category Names
 * @text Nomes das categorias
 * @desc categoria=nome da aba|titulo separados por ";". Sem titulo = nome
 * da aba. Sem nome = nome do YEP_X_ItemCategories.
 * @default keyItem=Importantes|Itens importantes; Consumable=Consumíveis|Itens consumíveis; EType:2=Roupas; EType:3=Sapatos; EType:6=Chapéus; EType:5=Digicores; EType:7=Brincos; EType:9=Malwares
 *
 * @param Hide Empty Categories
 * @text Abas que somem vazias
 * @desc Categorias separadas por ";" que so aparecem quando ha algum item
 * delas (na bolsa ou equipado).
 * @default EType:7; EType:9
 *
 * @help
 * ============================================================================
 * Menu de itens
 * ============================================================================
 *
 * So muda o visual do Scene_Item do YEP_ItemCore: as categorias continuam
 * vindo do YEP_X_ItemCategories, o "novo" do Galv_NewItemIndication, os
 * itens equipados do YEP_ItemCore e o uso dos itens do proprio RPG Maker.
 *
 *   Abas       Categorias com icone, quantidade de itens e um ponto dourado
 *              quando ha item novo nelas.
 *   Lista      Itens em "chips" (quantidade, selo NOVO, quem equipa).
 *   Detalhes   Icone grande, tipo, quantidade, uso, alvo, descricao,
 *              efeitos (itens) ou atributos (equipamentos). Sem item
 *              selecionado, mostra o resumo da categoria.
 *   Opcoes     Popup ao lado do item (Usar / Cancelar).
 *   Alvo       Cartoes do grupo (os mesmos do menu principal) no lugar dos
 *              detalhes.
 *
 * Na lista, Esquerda/Direita ou Q/W trocam de categoria sem voltar as abas.
 * A ultima categoria aberta e lembrada ate o jogo ser fechado. As abas de
 * "Abas que somem vazias" (Brincos e Malwares) so aparecem quando ha algum
 * item delas.
 *
 * Deve ficar abaixo do YEP_ItemCore, YEP_X_ItemCategories,
 * Galv_NewItemIndication, DT_DTerminal e DT_MainMenu.
 */

(function () {
    'use strict';

    var UI = window.DTUI;
    if (!UI || !UI.Window_DTMenuHeader) {
        console.error('DT_ItemMenu: DT_DTerminal e DT_MainMenu precisam estar acima deste plugin.');
        return;
    }
    if (typeof Window_ItemActionCommand === 'undefined') {
        console.error('DT_ItemMenu: requer o YEP_ItemCore com "Updated Scene Item" ligado.');
        return;
    }

    var params = PluginManager.parameters('DT_ItemMenu');

    var DEFAULT_ICONS = 'keyItem=880; Consumable=888; EType:2=152; EType:3=140; EType:6=151; EType:5=887; EType:7=741; EType:9=1602';
    var DEFAULT_NAMES = 'keyItem=Importantes|Itens importantes; Consumable=Consumíveis|Itens consumíveis; EType:2=Roupas; EType:3=Sapatos; EType:6=Chapéus; EType:5=Digicores; EType:7=Brincos; EType:9=Malwares';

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

    function paramNumber(name, fallback) {
        var value = params[name];
        return value === undefined || value === '' ? fallback : Number(value);
    }

    var _headerIcon = paramNumber('Header Icon', 176);
    var _currencyIcon = paramNumber('Currency Icon', 464);
    var _categoryIcons = parsePairs(params['Category Icons'] !== undefined ? params['Category Icons'] : DEFAULT_ICONS);
    var _categoryNames = parsePairs(params['Category Names'] !== undefined ? params['Category Names'] : DEFAULT_NAMES);
    var _hideWhenEmpty = String(params['Hide Empty Categories'] !== undefined ? params['Hide Empty Categories'] : 'EType:7; EType:9')
        .split(';').map(function (key) {
            return key.trim();
        }).filter(Boolean);

    var HEADER_H = 84;      // mesmo cabecalho do menu principal
    var FOOTER_H = 30;
    var EDGE = 25;          // bordas dos paineis, alinhadas ao cabecalho
    var GAP = 8;
    var TAB_ROW_H = 48;
    var TABS_H = TAB_ROW_H + 16 - 6;
    var ROW_H = 50;
    var ACTION_ROW_H = 40;
    var INTRO_FRAMES = 32;
    var OUTRO_FRAMES = 18;
    var GOOD = '#9dffb0';
    var BAD = '#ff9a9a';

    //=========================================================================
    // Layout — retangulos visiveis dos paineis. Janelas com skinWindow
    // desenham o painel 3 px para dentro; as Window_DTPanel, 9 px.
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

    function countText(n) {
        if (n === 0) return 'Nenhum item';
        return n === 1 ? '1 item' : n + ' itens';
    }

    function freshText(n) {
        return n === 1 ? '1 novo' : n + ' novos';
    }

    function stripCodes(text) {
        return String(text || '').replace(/\\[A-Za-z]+\[[^\]]*\]/g, '').trim();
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

    // Contador pequeno no canto da aba; right = borda direita.
    function drawBadge(bitmap, text, right, y, strong) {
        bitmap.fontSize = 11;
        var w = Math.max(18, bitmap.measureTextWidth(text) + 10);
        // Texto escuro em 11 px some na fonte pixelada: sempre branco.
        UI.fillRoundRect(bitmap, right - w, y, w, 16, 8,
            strong ? UI.accent(0.50) : UI.accent(0.22), strong ? UI.ACCENT : null, 1);
        bitmap.textColor = '#ffffff';
        bitmap.drawText(text, right - w, y, w, 16, 'center');
    }

    function drawDot(bitmap, cx, cy, r, color) {
        var ctx = bitmap._context;
        ctx.save();
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        bitmap._setDirty();
    }

    // "X" desenhado (a fonte do jogo pode nao ter o caractere).
    function drawCross(bitmap, cx, cy, color) {
        var ctx = bitmap._context;
        ctx.save();
        ctx.strokeStyle = color;
        ctx.lineWidth = 2.5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(cx - 6, cy - 6);
        ctx.lineTo(cx + 6, cy + 6);
        ctx.moveTo(cx + 6, cy - 6);
        ctx.lineTo(cx - 6, cy + 6);
        ctx.stroke();
        ctx.restore();
        bitmap._setDirty();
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

    function chipStyle(fill, stroke, color) {
        return { fill: fill, stroke: stroke, color: color };
    }

    // Cor do tema atual (personagem da tela/janela; ver DT_CharacterColors).
    function styleAccent() {
        return chipStyle(UI.accent(0.14), UI.ACCENT, UI.ACCENT);
    }
    var STYLE_GOLD = chipStyle('rgba(255, 196, 64, 0.16)', UI.GOLD, UI.GOLD_TEXT);
    var STYLE_MUTED = chipStyle('rgba(255, 255, 255, 0.06)', 'rgba(255, 255, 255, 0.22)', UI.MUTED);

    //=========================================================================
    // Categorias e itens
    //=========================================================================

    function categoryKey(command) {
        if (!command) return '';
        if (command.ext === null || command.ext === undefined) return command.symbol;
        return command.symbol + ':' + command.ext;
    }

    // Mesmo filtro da lista (YEP_X_ItemCategories), sem precisar da janela.
    function categoryIncludes(symbol, ext, item) {
        if (!item) return false;
        try {
            return !!Window_ItemList.prototype.includes.call({ _category: symbol, _ext: ext }, item);
        } catch (e) {
            return false;
        }
    }

    var _fallbackIcons = {};

    function categoryIcon(command) {
        var key = categoryKey(command);
        var value = Number(_categoryIcons[key] || 0);
        if (value > 0) return value;
        if (_fallbackIcons[key] === undefined) {
            _fallbackIcons[key] = 0;
            [$dataItems, $dataWeapons, $dataArmors].some(function (list) {
                return list.some(function (item) {
                    if (!item || !item.iconIndex || !categoryIncludes(command.symbol, command.ext, item)) return false;
                    _fallbackIcons[key] = item.iconIndex;
                    return true;
                });
            });
        }
        return _fallbackIcons[key];
    }

    function categoryNames(command) {
        var name = stripCodes(command ? command.name : '');
        var raw = _categoryNames[categoryKey(command)];
        if (!raw) return { label: name, title: name };
        var parts = raw.split('|');
        var label = parts[0].trim() || name;
        return { label: label, title: (parts[1] || '').trim() || label };
    }

    function equipsListed() {
        return typeof Yanfly !== 'undefined' && !!Yanfly.Param && !!Yanfly.Param.ItemShEquipped;
    }

    // Digimons (lista do DigicoreSystem, a mesma do
    // YEP_ItemSynthesis_DigimonEquip): fora da batalha eles nao ficam no
    // $gameParty, entao o YEP_ItemCore nao via o que esta equipado neles.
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

    // Humanos do grupo + Digimons. So atores que ja existem no save: criar
    // um Digimon ainda nao recrutado geraria os equipamentos iniciais dele.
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

    // Equipados que nao estao na bolsa (cada item uma vez). Independentes
    // sao instancias proprias; os nao independentes (<Not Independent
    // Item>) entram so quando nao ha nenhum na bolsa.
    function equippedEntries(bag, includes) {
        var list = [];
        if (!equipsListed()) return list;
        equipHolders().forEach(function (actor) {
            actor.equips().forEach(function (equip) {
                if (!equip || list.indexOf(equip) >= 0 || bag.indexOf(equip) >= 0) return;
                if (!includes || includes(equip)) list.push(equip);
            });
        });
        return list;
    }

    // Mesma lista do Window_DTItemList: bolsa + equipados.
    function partyEntries() {
        var bag = $gameParty.allItems();
        return bag.concat(equippedEntries(bag, null));
    }

    function carriersOf(item) {
        if (!item) return [];
        return equipHolders().filter(function (actor) {
            return actor.equips().indexOf(item) >= 0;
        });
    }

    // "Agumon" ou "Agumon +2" (mais gente usando o mesmo item).
    function carrierLabel(carriers) {
        var text = carriers[0].name();
        return carriers.length > 1 ? text + ' +' + (carriers.length - 1) : text;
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

    function showsQuantity(item) {
        if (DataManager.isIndependent(item)) return false;
        var count = $gameParty.numItems(item);
        if (count <= 0) return false;
        return !(DataManager.isItem(item) && item.itypeId === 2 && count <= 1);
    }

    function typeLabel(item) {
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

    var SCOPES = {
        1: '1 inimigo',
        2: 'Todos os inimigos',
        3: '1 inimigo aleatório',
        4: '2 inimigos aleatórios',
        5: '3 inimigos aleatórios',
        6: '4 inimigos aleatórios',
        7: '1 aliado',
        8: 'Todos os aliados',
        9: '1 aliado caído',
        10: 'Aliados caídos',
        11: 'O próprio usuário'
    };

    var DAMAGE_TYPES = {
        1: 'Dano em HP',
        2: 'Dano em MP',
        3: 'Recupera HP',
        4: 'Recupera MP',
        5: 'Absorve HP',
        6: 'Absorve MP'
    };

    // Selos ao lado do icone: quantidade / quem equipa, uso e alvo.
    function itemPills(item) {
        var pills = [];
        function add(text, style) {
            pills.push({ text: text, style: style });
        }
        var carriers = carriersOf(item);
        if (DataManager.isIndependent(item)) {
            if (carriers.length === 0) add('Na bolsa', styleAccent());
        } else {
            var count = $gameParty.numItems(item);
            if (count > 0 || carriers.length === 0) add('Na bolsa: ' + count, styleAccent());
        }
        if (carriers.length > 0) add('Equipado: ' + carrierLabel(carriers), STYLE_GOLD);
        if (DataManager.isItem(item)) {
            var occasion = item.occasion;
            if (OCCASIONS[occasion]) add(OCCASIONS[occasion], occasion === 3 ? STYLE_MUTED : styleAccent());
            if (occasion !== 3 && SCOPES[item.scope]) add('Alvo: ' + SCOPES[item.scope], styleAccent());
        }
        return pills;
    }

    // As quebras (\n e <br>) das descricoes foram feitas para a janela de
    // ajuda antiga, mais larga. Aqui o texto e redistribuido: so continua
    // quebrando a linha depois de fim de frase (". ! ? : )").
    function descriptionText(item) {
        var text = String(item.description || '').replace(/\r/g, '');
        text = text.replace(/[ \t]*(?:<br>|\n)[ \t]*/gi, '<dtbr>').replace(/(?:<dtbr>)+/g, '<dtbr>');
        text = text.replace(/([.!?:)])<dtbr>/g, '$1<br>').replace(/<dtbr>/g, ' ');
        return text.replace(/[ \t]{2,}/g, ' ').trim();
    }

    function recoverChip(chips, label, effect) {
        var parts = [];
        if (effect.value1) parts.push(signed(Math.round(effect.value1 * 100)) + '%');
        if (effect.value2) parts.push(signed(effect.value2));
        if (parts.length === 0) return;
        var bad = effect.value1 < 0 || effect.value2 < 0;
        chips.push({ text: label + ' ' + parts.join(' '), icons: [], color: bad ? BAD : GOOD });
    }

    // Efeitos do item (os de Evento Comum ficam so na descricao).
    function effectChips(item) {
        var chips = [];
        var addStates = [];
        var removeStates = [];
        var buffs = [];
        var debuffs = [];
        var removeBuffs = [];
        if (item.damage && DAMAGE_TYPES[item.damage.type]) {
            chips.push({ text: DAMAGE_TYPES[item.damage.type], icons: [], color: '#ffffff' });
        }
        (item.effects || []).forEach(function (effect) {
            var state;
            switch (effect.code) {
            case Game_Action.EFFECT_RECOVER_HP:
                recoverChip(chips, TextManager.hpA, effect);
                break;
            case Game_Action.EFFECT_RECOVER_MP:
                recoverChip(chips, TextManager.mpA, effect);
                break;
            case Game_Action.EFFECT_GAIN_TP:
                if (effect.value1) chips.push({ text: TextManager.tpA + ' ' + signed(effect.value1), icons: [], color: GOOD });
                break;
            case Game_Action.EFFECT_ADD_STATE:
                state = $dataStates[effect.dataId];
                if (state && state.iconIndex) addStates.push(state.iconIndex);
                break;
            case Game_Action.EFFECT_REMOVE_STATE:
                state = $dataStates[effect.dataId];
                if (state && state.iconIndex) removeStates.push(state.iconIndex);
                break;
            case Game_Action.EFFECT_ADD_BUFF:
                buffs.push(Game_BattlerBase.ICON_BUFF_START + effect.dataId);
                break;
            case Game_Action.EFFECT_ADD_DEBUFF:
                debuffs.push(Game_BattlerBase.ICON_DEBUFF_START + effect.dataId);
                break;
            case Game_Action.EFFECT_REMOVE_BUFF:
                removeBuffs.push(Game_BattlerBase.ICON_BUFF_START + effect.dataId);
                break;
            case Game_Action.EFFECT_REMOVE_DEBUFF:
                removeBuffs.push(Game_BattlerBase.ICON_DEBUFF_START + effect.dataId);
                break;
            case Game_Action.EFFECT_GROW:
                chips.push({ text: TextManager.param(effect.dataId) + ' ' + signed(effect.value1) + ' (permanente)', icons: [], color: GOOD });
                break;
            case Game_Action.EFFECT_LEARN_SKILL:
                state = $dataSkills[effect.dataId];
                if (state) chips.push({ text: 'Aprende ' + state.name, icons: [], color: '#ffffff' });
                break;
            }
        });
        if (addStates.length) chips.push({ text: 'Causa', icons: addStates.slice(0, 6), color: '#ffffff' });
        if (removeStates.length) chips.push({ text: 'Remove', icons: removeStates.slice(0, 6), color: '#ffffff' });
        if (buffs.length) chips.push({ text: 'Fortalece', icons: buffs.slice(0, 6), color: '#ffffff' });
        if (debuffs.length) chips.push({ text: 'Enfraquece', icons: debuffs.slice(0, 6), color: '#ffffff' });
        if (removeBuffs.length) chips.push({ text: 'Anula', icons: removeBuffs.slice(0, 6), color: '#ffffff' });
        return chips;
    }

    // Defesa M. (param 5) nao e usada no jogo.
    var HIDDEN_PARAMS = [5];

    function paramEntries(item) {
        var list = [];
        for (var i = 0; i < 8; i++) {
            if (HIDDEN_PARAMS.indexOf(i) >= 0) continue;
            var value = item.params ? item.params[i] : 0;
            if (value) list.push({ name: TextManager.param(i), value: value });
        }
        return list;
    }

    // Espaco da bolsa de equipamentos (limite do YEP_ItemCore), so nas
    // categorias de equipamento.
    function capacityLine(categoryWindow) {
        if (!categoryWindow || !$gameParty.getIndependentItemTypeMax) return null;
        var symbol = categoryWindow.currentSymbol();
        var ext = categoryWindow.currentExt();
        var sample = null;
        if (symbol === 'weapon' || symbol === 'WType' || (symbol === 'EType' && Number(ext) === 1)) {
            sample = $dataWeapons[1];
        } else if (symbol === 'armor' || symbol === 'AType' || symbol === 'EType') {
            sample = $dataArmors[1];
        }
        if (!sample) return null;
        var max = $gameParty.getIndependentItemTypeMax(sample);
        if (!max) return null;
        var cur = $gameParty.getIndependentItemTypeCur(sample);
        var color = UI.MUTED;
        if (cur >= max) color = UI.POWER;
        else if (cur >= max * 0.9) color = UI.GOLD_TEXT;
        return { text: 'Espaço: ' + cur + '/' + max, color: color };
    }

    //=========================================================================
    // Window_DTItemCategory — abas com icone, nome curto e contador
    //=========================================================================

    function Window_DTItemCategory() {
        this.initialize.apply(this, arguments);
    }

    Window_DTItemCategory.prototype = Object.create(Window_ItemCategory.prototype);
    Window_DTItemCategory.prototype.constructor = Window_DTItemCategory;

    Window_DTItemCategory.prototype.initialize = function (x, y, width) {
        this._dtWidth = width;
        this._dtInfo = null;
        Window_ItemCategory.prototype.initialize.call(this);
        this.x = x;
        this.y = y;
        UI.skinWindow(this);
        attachGlow(this);
    };

    Window_DTItemCategory.prototype.windowWidth = function () {
        return this._dtWidth || Graphics.boxWidth - 32;
    };

    Window_DTItemCategory.prototype.numVisibleRows = function () {
        return 1;
    };

    Window_DTItemCategory.prototype.maxCols = function () {
        return Math.max(1, this.maxItems());
    };

    Window_DTItemCategory.prototype.standardPadding = function () {
        return 8;
    };

    Window_DTItemCategory.prototype.lineHeight = function () {
        return TAB_ROW_H;
    };

    Window_DTItemCategory.prototype.spacing = function () {
        return 6;
    };

    Window_DTItemCategory.prototype.updateCursor = function () {
        this.setCursorRect(0, 0, 0, 0);
    };

    Window_DTItemCategory.prototype.update = function () {
        Window_ItemCategory.prototype.update.call(this);
        updateGlow(this, 1, 2);
    };

    Window_DTItemCategory.prototype.select = function (index) {
        var last = this.index();
        Window_ItemCategory.prototype.select.call(this, index);
        redrawSelection(this, last, index);
    };

    // A aba atual muda de estilo quando a lista assume o controle.
    Window_DTItemCategory.prototype.activate = function () {
        Window_ItemCategory.prototype.activate.call(this);
        this.redrawCurrent();
    };

    Window_DTItemCategory.prototype.deactivate = function () {
        Window_ItemCategory.prototype.deactivate.call(this);
        this.redrawCurrent();
    };

    Window_DTItemCategory.prototype.redrawCurrent = function () {
        var index = this.index();
        if (this.contents && index >= 0 && index < this.maxItems()) this.redrawItem(index);
    };

    Window_DTItemCategory.prototype.refresh = function () {
        this._dtInfo = null;
        Window_ItemCategory.prototype.refresh.call(this);
    };

    // Brincos e Malwares so aparecem quando ha algum item deles.
    Window_DTItemCategory.prototype.makeCommandList = function () {
        Window_ItemCategory.prototype.makeCommandList.call(this);
        var entries = null;
        this._list = this._list.filter(function (command) {
            if (_hideWhenEmpty.indexOf(categoryKey(command)) < 0) return true;
            entries = entries || partyEntries();
            return entries.some(function (item) {
                return categoryIncludes(command.symbol, command.ext, item);
            });
        });
    };

    Window_DTItemCategory.prototype.indexOfKey = function (key) {
        for (var i = 0; i < this._list.length; i++) {
            if (categoryKey(this._list[i]) === key) return i;
        }
        return -1;
    };

    // Recalcula contadores e "novos" sem refazer a lista de comandos.
    Window_DTItemCategory.prototype.refreshCounts = function () {
        this._dtInfo = null;
        Window_Selectable.prototype.refresh.call(this);
    };

    Window_DTItemCategory.prototype.categoryInfo = function (index) {
        if (!this._dtInfo) this.makeCategoryInfo();
        return this._dtInfo[index] || null;
    };

    Window_DTItemCategory.prototype.makeCategoryInfo = function () {
        var entries = partyEntries();
        this._dtInfo = this._list.map(function (command) {
            var names = categoryNames(command);
            var info = { label: names.label, title: names.title, icon: categoryIcon(command), count: 0, fresh: 0 };
            entries.forEach(function (item) {
                if (!categoryIncludes(command.symbol, command.ext, item)) return;
                info.count++;
                if (isNewItem(item)) info.fresh++;
            });
            return info;
        });
    };

    Window_DTItemCategory.prototype.drawItem = function (index) {
        var info = this.categoryInfo(index);
        if (!info) return;
        var rect = this.itemRect(index);
        var c = this.contents;
        var current = index === this.index();
        var x = rect.x + 1;
        var y = rect.y + 2;
        var w = rect.width - 2;
        var h = rect.height - 4;
        var fill = 'rgba(255, 255, 255, 0.05)';
        if (current) fill = this.active ? UI.accent(0.22) : UI.accent(0.12);
        UI.fillRoundRect(c, x, y, w, h, 10, fill, current ? UI.ACCENT_SOFT : 'rgba(255, 255, 255, 0.08)', 1.5);
        // Aba aberta enquanto a lista esta ativa: tracinho embaixo.
        if (current && !this.active) UI.fillRoundRect(c, x + w / 2 - 16, y + h - 4, 32, 3, 1.5, UI.ACCENT, null);

        var empty = info.count === 0;
        c.paintOpacity = empty && !current ? 110 : 255;
        UI.drawIconScaled(c, info.icon, x + (w - 24) / 2, y + 3, 24);
        c.paintOpacity = 255;
        fitFont(c, info.label, w - 8, 13, 10);
        c.textColor = current ? '#ffffff' : (empty ? UI.MUTED : '#c9d6e3');
        c.drawText(info.label, x + 2, y + 27, w - 4, 16, 'center');
        if (info.count > 0) drawBadge(c, String(info.count), x + w - 4, y + 3, current);
        if (info.fresh > 0) drawDot(c, x + 10, y + 10, 4, UI.GOLD);
        this.resetFontSettings();
    };

    //=========================================================================
    // Window_DTItemList — itens em "chips" com brilho no selecionado
    //=========================================================================

    function Window_DTItemList() {
        this.initialize.apply(this, arguments);
    }

    Window_DTItemList.prototype = Object.create(Window_ItemList.prototype);
    Window_DTItemList.prototype.constructor = Window_DTItemList;

    Window_DTItemList.prototype.initialize = function (x, y, width, height) {
        Window_ItemList.prototype.initialize.call(this, x, y, width, height);
        // O YEP_ItemCore forca meia tela de largura no Scene_Item.
        this.move(x, y, width, height);
        this.createContents();
        this._dtSwitchCategory = null;
        UI.skinWindow(this);
        attachCorners(this);
        attachGlow(this);
    };

    Window_DTItemList.prototype.standardPadding = function () {
        return 10;
    };

    Window_DTItemList.prototype.maxCols = function () {
        return 1;
    };

    Window_DTItemList.prototype.itemHeight = function () {
        return ROW_H;
    };

    Window_DTItemList.prototype.updateCursor = function () {
        this.setCursorRect(0, 0, 0, 0);
    };

    Window_DTItemList.prototype.update = function () {
        Window_ItemList.prototype.update.call(this);
        updateGlow(this, 2, 3);
    };

    Window_DTItemList.prototype.select = function (index) {
        var last = this.index();
        Window_ItemList.prototype.select.call(this, index);
        redrawSelection(this, last, index);
    };

    // No lugar do YEP_ItemCore (que so olha $gameParty.members()): inclui o
    // que esta equipado nos Digimons. Equipados vem antes, como no YEP.
    Window_DTItemList.prototype.listEquippedItems = function () {
        var bag = this._data;
        this._data = equippedEntries(bag, this.includes.bind(this)).concat(bag);
    };

    Window_DTItemList.prototype.setCategorySwitcher = function (fn) {
        this._dtSwitchCategory = fn;
    };

    // A lista tem uma coluna so: Esquerda/Direita trocam de categoria.
    Window_DTItemList.prototype.processCursorMove = function () {
        if (this.isOpenAndActive() && this._dtSwitchCategory) {
            var dir = 0;
            if (Input.isRepeated('right')) dir = 1;
            else if (Input.isRepeated('left')) dir = -1;
            if (dir !== 0) {
                this._dtSwitchCategory(dir, true);
                return;
            }
        }
        Window_ItemList.prototype.processCursorMove.call(this);
    };

    Window_DTItemList.prototype.refresh = function () {
        Window_ItemList.prototype.refresh.call(this);
        var count = this.maxItems();
        if (count === 0) this.drawEmpty();
        // Item que acabou era o ultimo da lista: o cursor sobe junto.
        if (this.index() >= count && this.index() > 0) this.select(Math.max(0, count - 1));
    };

    Window_DTItemList.prototype.drawEmpty = function () {
        var c = this.contents;
        c.fontSize = 16;
        c.textColor = UI.MUTED;
        c.drawText('Nenhum item nesta categoria.', 0, Math.floor(c.height / 2) - 14, c.width, 28, 'center');
        this.resetFontSettings();
    };

    Window_DTItemList.prototype.drawItem = function (index) {
        var item = this._data[index];
        if (!item) return;
        var rect = this.itemRect(index);
        var c = this.contents;
        var selected = index === this.index();
        var x = rect.x + 2;
        var y = rect.y + 3;
        var w = rect.width - 4;
        var h = rect.height - 6;
        UI.fillRoundRect(c, x, y, w, h, 10,
            selected ? UI.accent(0.20) : 'rgba(255, 255, 255, 0.05)',
            selected ? UI.ACCENT_SOFT : 'rgba(255, 255, 255, 0.08)', 1.5);
        var enabled = this.isEnabled(item);
        c.paintOpacity = enabled ? 255 : 120;
        this.drawIcon(item.iconIndex, x + 8, y + (h - Window_Base._iconHeight) / 2);
        c.paintOpacity = 255;

        // Da direita para a esquerda: quem equipa, quantidade, selo NOVO.
        var right = x + w - 10;
        var carriers = carriersOf(item);
        if (carriers.length > 0) {
            right -= UI.drawPill(c, carrierLabel(carriers), right, y + (h - 22) / 2, 22, STYLE_GOLD.fill, STYLE_GOLD.stroke, STYLE_GOLD.color, 12, true) + 6;
        }
        if (showsQuantity(item)) {
            var amount = 'x' + $gameParty.numItems(item);
            c.fontSize = 16;
            c.textColor = UI.ACCENT;
            var aw = c.measureTextWidth(amount);
            c.drawText(amount, right - aw, y, aw, h, 'right');
            right -= aw + 10;
        }
        if (isNewItem(item)) {
            right -= UI.drawPill(c, 'NOVO', right, y + (h - 20) / 2, 20, UI.ACCENT, null, UI.DARK_TEXT, 11, true) + 6;
        }
        var tx = x + 48;
        var nameW = Math.max(40, right - tx - 4);
        // Nome longo ao lado da etiqueta de quem equipa: fonte menor em vez
        // de texto achatado.
        fitFont(c, item.name, nameW, 18, 13);
        if (item.textColor !== undefined) c.textColor = this.textColor(item.textColor);
        else c.textColor = selected ? '#ffffff' : '#d8e4f0';
        c.drawText(item.name, tx, y, nameW, h);
        this.resetFontSettings();
    };

    // Espaco pega o item e o poe acima de outro; ordem guardada por
    // categoria. Consumiveis comecam em A-Z (ver DTUI.listSort).
    function listCategoryKey(win) {
        var ext = win._ext === 'none' ? null : win._ext;
        return 'item:' + categoryKey({ symbol: win._category, ext: ext });
    }

    if (UI.listSort) UI.listSort.install(Window_DTItemList.prototype, listCategoryKey);

    //=========================================================================
    // Window_DTItemDetail — detalhes do item (no lugar do Window_ItemStatus
    // e do Window_ItemInfo) ou resumo da categoria
    //=========================================================================

    var DETAIL_MARGIN = 18;

    function Window_DTItemDetail() {
        this.initialize.apply(this, arguments);
    }

    Window_DTItemDetail.prototype = Object.create(UI.Window_DTPanel.prototype);
    Window_DTItemDetail.prototype.constructor = Window_DTItemDetail;

    Window_DTItemDetail.prototype.initialize = function (x, y, width, height) {
        UI.Window_DTPanel.prototype.initialize.call(this, x, y, width, height);
        this._item = null;
        this._categoryWindow = null;
        this._catIndex = -1;
        this._dtTextY = 0;
        this.refresh();
    };

    Window_DTItemDetail.prototype.standardFontSize = function () {
        return 17;
    };

    Window_DTItemDetail.prototype.wordwrapWidth = function () {
        return this.contents.width - DETAIL_MARGIN;
    };

    Window_DTItemDetail.prototype.setCategoryWindow = function (win) {
        this._categoryWindow = win;
        this.refresh();
    };

    Window_DTItemDetail.prototype.setItem = function (item) {
        if (this._item === item) return;
        this._item = item;
        this.refresh();
    };

    // Sem item, o resumo acompanha a aba selecionada.
    Window_DTItemDetail.prototype.update = function () {
        UI.Window_DTPanel.prototype.update.call(this);
        if (!this._item && this._categoryWindow && this._categoryWindow.index() !== this._catIndex) this.refresh();
    };

    // Icones no meio do texto (\i[n]) menores, para caberem na linha.
    var INLINE_ICON = 22;

    // _checkWordWrapMode: o YEP_MessageCore esta so medindo uma palavra.
    Window_DTItemDetail.prototype.processDrawIcon = function (iconIndex, textState) {
        if (!this._checkWordWrapMode) {
            var h = textState.height || this.lineHeight();
            UI.drawIconScaled(this.contents, iconIndex, textState.x + 1, textState.y + Math.floor((h - INLINE_ICON) / 2), INLINE_ICON);
        }
        textState.x += INLINE_ICON + 4;
    };

    // Guarda onde a descricao terminou (o drawTextEx so devolve a largura).
    Window_DTItemDetail.prototype.processNewLine = function (textState) {
        UI.Window_DTPanel.prototype.processNewLine.call(this, textState);
        if (!this._checkWordWrapMode) this._dtTextY = Math.max(this._dtTextY, textState.y);
    };

    Window_DTItemDetail.prototype.refresh = function () {
        var c = this.contents;
        c.clear();
        this.drawPanel();
        UI.drawCorners(c, 4, 4, c.width - 8, c.height - 8, 14, UI.ACCENT);
        this._catIndex = this._categoryWindow ? this._categoryWindow.index() : -1;
        if (this._item) {
            this.drawItemDetail(this._item);
        } else {
            this.drawCategoryOverview();
        }
        this.resetFontSettings();
    };

    Window_DTItemDetail.prototype.drawItemDetail = function (item) {
        var c = this.contents;
        var L = DETAIL_MARGIN;
        var box = 92;
        UI.fillRoundRect(c, L, 18, box, box, 18, UI.accent(0.10), UI.ACCENT_SOFT, 2);
        drawIconCrisp(c, item.iconIndex, L + 14, 32, 64);

        var tx = L + box + 16;
        var tw = c.width - tx - L;
        c.fontSize = 13;
        c.textColor = UI.ACCENT;
        c.drawText(typeLabel(item).toUpperCase(), tx, 20, tw, 18);
        fitFont(c, item.name, tw, 24, 17);
        c.textColor = item.textColor !== undefined ? this.textColor(item.textColor) : '#ffffff';
        c.drawText(item.name, tx, 38, tw, 34);

        var px = tx;
        var py = 78;
        itemPills(item).forEach(function (pill) {
            c.fontSize = 12;
            var pw = c.measureTextWidth(pill.text) + 20;
            if (px > tx && px + pw > tx + tw) {
                px = tx;
                py += 28;
            }
            px += UI.drawPill(c, pill.text, px, py, 22, pill.style.fill, pill.style.stroke, pill.style.color, 12, false) + 6;
        });

        var dy = Math.max(124, py + 34);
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
        } else {
            this.drawParams(item, ty);
        }
    };

    Window_DTItemDetail.prototype.drawSectionTitle = function (text, y) {
        var c = this.contents;
        c.fontSize = 13;
        c.textColor = UI.ACCENT;
        c.drawText(text, DETAIL_MARGIN, y, c.width - DETAIL_MARGIN * 2, 18);
    };

    Window_DTItemDetail.prototype.drawEffects = function (item, y) {
        var chips = effectChips(item);
        if (chips.length === 0) return;
        var c = this.contents;
        var L = DETAIL_MARGIN;
        var maxX = c.width - L;
        var bottom = c.height - 8;
        this.drawSectionTitle('EFEITOS', y);
        var x = L;
        var cy = y + 24;
        chips.forEach(function (chip) {
            c.fontSize = 14;
            var textW = c.measureTextWidth(chip.text);
            var w = Math.min(maxX - L, textW + 20 + (chip.icons.length ? 4 + chip.icons.length * 24 : 0));
            if (x > L && x + w > maxX) {
                x = L;
                cy += 34;
            }
            if (cy + 28 > bottom) return;
            UI.fillRoundRect(c, x, cy, w, 28, 8, 'rgba(255, 255, 255, 0.06)', 'rgba(255, 255, 255, 0.14)', 1.5);
            c.textColor = chip.color;
            c.drawText(chip.text, x + 10, cy, textW, 28);
            var ix = x + 14 + textW;
            chip.icons.forEach(function (icon) {
                UI.drawIconScaled(c, icon, ix, cy + 3, 22);
                ix += 24;
            });
            x += w + 6;
        });
    };

    Window_DTItemDetail.prototype.drawParams = function (item, y) {
        var list = paramEntries(item);
        if (list.length === 0) return;
        var c = this.contents;
        var L = DETAIL_MARGIN;
        var colW = Math.floor((c.width - L * 2 - 8) / 2);
        var bottom = c.height - 8;
        this.drawSectionTitle('ATRIBUTOS', y);
        list.forEach(function (param, i) {
            var x = L + (i % 2) * (colW + 8);
            var cy = y + 24 + Math.floor(i / 2) * 34;
            if (cy + 28 > bottom) return;
            UI.fillRoundRect(c, x, cy, colW, 28, 8, 'rgba(255, 255, 255, 0.06)', 'rgba(255, 255, 255, 0.14)', 1.5);
            c.fontSize = 14;
            c.textColor = UI.MUTED;
            c.drawText(param.name, x + 10, cy, colW - 20, 28);
            c.fontSize = 16;
            c.textColor = param.value > 0 ? GOOD : BAD;
            c.drawText(signed(param.value), x + 10, cy, colW - 20, 28, 'right');
        });
    };

    Window_DTItemDetail.prototype.drawCategoryOverview = function () {
        var cat = this._categoryWindow;
        var index = cat ? cat.index() : -1;
        var info = cat && index >= 0 ? cat.categoryInfo(index) : null;
        if (!info) return;
        var c = this.contents;
        var L = DETAIL_MARGIN;
        c.fontSize = 13;
        c.textColor = UI.ACCENT;
        c.drawText('CATEGORIA', L, 14, c.width - L * 2, 18);
        c.textColor = UI.MUTED;
        c.drawText(pad2(index + 1) + ' / ' + pad2(cat.maxItems()), L, 14, c.width - L * 2, 18, 'right');

        var box = 120;
        var bx = (c.width - box) / 2;
        var by = 62;
        UI.fillRoundRect(c, bx, by, box, box, 24, UI.accent(0.10), UI.ACCENT_SOFT, 2);
        c.paintOpacity = info.count > 0 ? 255 : 140;
        drawIconCrisp(c, info.icon, bx + 20, by + 20, 80);
        c.paintOpacity = 255;

        fitFont(c, info.title, c.width - L * 2, 28, 20);
        c.textColor = '#ffffff';
        c.drawText(info.title, L, by + box + 18, c.width - L * 2, 36, 'center');
        c.fontSize = 16;
        c.textColor = UI.MUTED;
        c.drawText(countText(info.count) + (info.count > 0 ? ' na bolsa' : ''), L, by + box + 56, c.width - L * 2, 24, 'center');
        if (info.fresh > 0) {
            var label = info.fresh === 1 ? '1 ITEM NOVO' : info.fresh + ' ITENS NOVOS';
            c.fontSize = 12;
            var pw = c.measureTextWidth(label) + 20;
            UI.drawPill(c, label, (c.width - pw) / 2, by + box + 88, 22, STYLE_GOLD.fill, STYLE_GOLD.stroke, STYLE_GOLD.color, 12, false);
        }

        c.fillRect(L, c.height - 52, c.width - L * 2, 1, 'rgba(255, 255, 255, 0.12)');
        c.fontSize = 15;
        c.textColor = info.count > 0 ? UI.ACCENT : UI.MUTED;
        c.drawText(info.count > 0 ? 'Confirmar: ver os itens' : 'Nenhum item nesta categoria.', L, c.height - 44, c.width - L * 2, 26, 'center');
    };

    //=========================================================================
    // Window_ItemActionCommand (YEP) — popup "Usar / Cancelar" ao lado do
    // item. A classe so e usada no Scene_Item.
    //=========================================================================

    Window_ItemActionCommand.prototype.standardPadding = function () {
        return 10;
    };

    Window_ItemActionCommand.prototype.windowWidth = function () {
        return 220;
    };

    Window_ItemActionCommand.prototype.windowHeight = function () {
        return this.fittingHeight(Math.max(1, this.maxItems()));
    };

    Window_ItemActionCommand.prototype.lineHeight = function () {
        return ACTION_ROW_H;
    };

    // Comandos extras de outros plugins usam drawTextEx (\i[]); o
    // RS_MessageAlign ignoraria o x pedido.
    Window_ItemActionCommand.prototype.processAlign = function () {
    };

    Window_ItemActionCommand.prototype.updateCursor = function () {
        this.setCursorRect(0, 0, 0, 0);
    };

    // O tamanho acompanha a quantidade de comandos; abre com animacao.
    var _Action_setItem = Window_ItemActionCommand.prototype.setItem;
    Window_ItemActionCommand.prototype.setItem = function (item) {
        this._item = item;
        this.clearCommandList();
        this.makeCommandList();
        this.height = this.windowHeight();
        _Action_setItem.call(this, item);
        this.openness = 0;
        this.open();
    };

    var _Action_update = Window_ItemActionCommand.prototype.update;
    Window_ItemActionCommand.prototype.update = function () {
        _Action_update.call(this);
        updateGlow(this, 2, 3);
    };

    Window_ItemActionCommand.prototype.select = function (index) {
        var last = this.index();
        Window_Command.prototype.select.call(this, index);
        redrawSelection(this, last, index);
    };

    Window_ItemActionCommand.prototype.drawItem = function (index) {
        var rect = this.itemRect(index);
        var c = this.contents;
        var selected = index === this.index();
        var enabled = this.isCommandEnabled(index);
        var x = rect.x + 2;
        var y = rect.y + 3;
        var w = rect.width - 4;
        var h = rect.height - 6;
        var cy = y + h / 2;
        UI.fillRoundRect(c, x, y, w, h, 10,
            selected ? UI.accent(0.20) : 'rgba(255, 255, 255, 0.05)',
            selected ? UI.ACCENT_SOFT : 'rgba(255, 255, 255, 0.08)', 1.5);
        var symbol = this.commandSymbol(index);
        var textColor = enabled ? (selected ? '#ffffff' : '#d8e4f0') : UI.MUTED;
        c.paintOpacity = enabled ? 255 : 120;
        if (symbol === 'use') {
            UI.drawIconScaled(c, this._item ? this._item.iconIndex : 0, x + 8, cy - 13, 26);
            c.fontSize = 18;
            c.textColor = textColor;
            c.drawText('Usar', x + 42, y, w - 52, h);
            if (!enabled) {
                c.fontSize = 12;
                c.drawText('indisponível', x + 42, y, w - 54, h, 'right');
            }
        } else if (symbol === 'cancel') {
            drawCross(c, x + 21, cy, UI.MUTED);
            c.fontSize = 18;
            c.textColor = textColor;
            c.drawText(stripCodes(this.commandName(index)), x + 42, y, w - 52, h);
        } else {
            this.resetFontSettings();
            this.drawTextEx(this.commandName(index), x + 10, y + (h - this.lineHeight() + 6) / 2);
        }
        c.paintOpacity = 255;
        this.resetFontSettings();
    };

    //=========================================================================
    // Scene_Item — fundo, cabecalho, abas, lista, detalhes, rodape e
    // animacoes (a logica de uso continua a do RPG Maker / YEP)
    //=========================================================================

    var _Scene_Item_create = Scene_Item.prototype.create;
    Scene_Item.prototype.create = function () {
        this._dtLayout = makeLayout();
        _Scene_Item_create.call(this);
        this._dtFrame = 0;
        this._dtFade = 1;
        this._dtOutro = null;
        this._dtHeaderKey = null;
        this._dtHintText = null;
        // A descricao aparece no painel de detalhes.
        this._helpWindow.hide();
        this.createDTBackground();
        this.createDTHeader();
        this.createDTFooter();
        this.createDTScanline();
        this._dtBase = {
            tabsY: this._categoryWindow.y,
            listX: this._itemWindow.x,
            detailX: this._statusWindow.x
        };
    };

    var _Scene_Item_start = Scene_Item.prototype.start;
    Scene_Item.prototype.start = function () {
        _Scene_Item_start.call(this);
        // Rostos dos cartoes ja carregados.
        this._actorWindow.refresh();
        this._dtHeader.refresh();
    };

    Scene_Item.prototype.createCategoryWindow = function () {
        var r = skinRect(this._dtLayout.tabs);
        var win = new Window_DTItemCategory(r.x, r.y, r.w);
        win.setHelpWindow(this._helpWindow);
        win.setHandler('ok', this.onCategoryOk.bind(this));
        win.setHandler('cancel', this.popScene.bind(this));
        // Lembrada pela categoria (as abas mudam quando Brincos/Malwares
        // aparecem ou somem).
        var last = win.indexOfKey($gameTemp._dtItemCategory || '');
        if (last > 0) win.select(last);
        this._categoryWindow = win;
        this.addWindow(win);
    };

    // Mesmo que o YEP_ItemCore, com a lista nova e os detalhes num painel so.
    Scene_Item.prototype.createItemWindow = function () {
        var r = skinRect(this._dtLayout.list);
        var win = new Window_DTItemList(r.x, r.y, r.w, r.h);
        win.setHelpWindow(this._helpWindow);
        win.setHandler('ok', this.onItemOk.bind(this));
        win.setHandler('cancel', this.onItemCancel.bind(this));
        win.setHandler('pageup', this.dtSwitchCategory.bind(this, -1, false));
        win.setHandler('pagedown', this.dtSwitchCategory.bind(this, 1, false));
        win.setCategorySwitcher(this.dtSwitchCategory.bind(this));
        this._itemWindow = win;
        this.addWindow(win);
        this._categoryWindow.setItemWindow(win);
        this.createStatusWindow();
        this.createInfoWindow();
        this.createActionWindow();
        this._categoryWindow.setHandler('cancel', this.exitScene.bind(this));
    };

    Scene_Item.prototype.createStatusWindow = function () {
        var r = panelRect(this._dtLayout.detail);
        this._statusWindow = new Window_DTItemDetail(r.x, r.y, r.w, r.h);
        this._statusWindow.setCategoryWindow(this._categoryWindow);
        this._itemWindow.setStatusWindow(this._statusWindow);
        this.addWindow(this._statusWindow);
    };

    // Descricao e informacoes ficam no mesmo painel dos detalhes.
    Scene_Item.prototype.createInfoWindow = function () {
        this._infoWindow = this._statusWindow;
    };

    var _Scene_Item_createActionWindow = Scene_Item.prototype.createActionWindow;
    Scene_Item.prototype.createActionWindow = function () {
        _Scene_Item_createActionWindow.call(this);
        UI.skinWindow(this._itemActionWindow, UI.PANEL_BG, UI.ACCENT);
        attachGlow(this._itemActionWindow);
    };

    // Escolha do alvo: cartoes do grupo (DT_MainMenu) no lugar dos detalhes.
    var _Scene_Item_createActorWindow = Scene_Item.prototype.createActorWindow;
    Scene_Item.prototype.createActorWindow = function () {
        _Scene_Item_createActorWindow.call(this);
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

    Scene_Item.prototype.showSubWindow = function (window) {
        Scene_ItemBase.prototype.showSubWindow.call(this, window);
        if (window === this._actorWindow) window.x = skinRect(this._dtLayout.detail).x;
    };

    // Popup de opcoes logo abaixo (ou acima) do item escolhido.
    var _Scene_Item_onItemOk = Scene_Item.prototype.onItemOk;
    Scene_Item.prototype.onItemOk = function () {
        _Scene_Item_onItemOk.call(this);
        this.placeDTActionWindow();
    };

    Scene_Item.prototype.placeDTActionWindow = function () {
        var win = this._itemActionWindow;
        var list = this._itemWindow;
        var panel = this._dtLayout.list;
        var rect = list.itemRect(Math.max(0, list.index()));
        var rowTop = list.y + list.padding + rect.y;
        var y = rowTop + rect.height - 2;
        if (y + win.height > panel.y + panel.h + 3) y = rowTop - win.height + 2;
        win.x = list.x + list.width - win.width - 12;
        win.y = Math.max(panel.y - 3, y);
    };

    // Itens novos vistos ou usados mudam os contadores das abas.
    var _Scene_Item_onItemCancel = Scene_Item.prototype.onItemCancel;
    Scene_Item.prototype.onItemCancel = function () {
        _Scene_Item_onItemCancel.call(this);
        this.refreshDTCounts();
    };

    var _Scene_Item_useItem = Scene_Item.prototype.useItem;
    Scene_Item.prototype.useItem = function () {
        _Scene_Item_useItem.call(this);
        this.refreshDTCounts();
    };

    Scene_Item.prototype.refreshDTCounts = function () {
        this._categoryWindow.refreshCounts();
        this._statusWindow.refresh();
    };

    // Troca de categoria direto da lista (Esquerda/Direita, Q/W).
    Scene_Item.prototype.dtSwitchCategory = function (dir, playSound) {
        var cat = this._categoryWindow;
        var list = this._itemWindow;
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

    Scene_Item.prototype.createDTBackground = function () {
        this._dtDimmer = UI.createMenuBackdrop();
        this.addChildAt(this._dtDimmer, this.getChildIndex(this._windowLayer));
    };

    Scene_Item.prototype.createDTHeader = function () {
        var scene = this;
        this._dtHeader = new UI.Window_DTMenuHeader(16, 12, Graphics.boxWidth - 32, HEADER_H, {
            icon: _headerIcon,
            tag: 'D-TERMINAL · BOLSA DE ITENS',
            title: 'Itens',
            subtitle: function () {
                return scene.dtHeaderSubtitle();
            },
            right: function () {
                return scene.dtHeaderRight();
            }
        });
        this.addChildAt(this._dtHeader, this.getChildIndex(this._windowLayer));
    };

    Scene_Item.prototype.dtHeaderSubtitle = function () {
        if (this._actorWindow && this._actorWindow.active) {
            var item = this.item();
            return item ? 'Usar ' + item.name + ' em quem?' : 'Usar em quem?';
        }
        var list = this._itemWindow;
        var picked = list && list.dtPickedItem ? list.dtPickedItem() : null;
        if (picked) return 'Movendo ' + stripCodes(picked.name) + '  ·  escolha o item que vai ficar abaixo';
        var cat = this._categoryWindow;
        var info = cat && cat.index() >= 0 ? cat.categoryInfo(cat.index()) : null;
        if (!info) return '';
        var text = info.title + '  ·  ' + countText(info.count);
        if (info.fresh > 0) text += '  ·  ' + freshText(info.fresh);
        return text;
    };

    Scene_Item.prototype.dtHeaderRight = function () {
        var lines = [{ text: UI.formatNumber($gameParty.gold()), icon: _currencyIcon }];
        var capacity = capacityLine(this._categoryWindow);
        if (capacity) lines.push(capacity);
        return lines;
    };

    Scene_Item.prototype.updateDTHeader = function () {
        var capacity = capacityLine(this._categoryWindow);
        var key = this.dtHeaderSubtitle() + '|' + $gameParty.gold() + '|' + (capacity ? capacity.text : '');
        if (key === this._dtHeaderKey) return;
        this._dtHeaderKey = key;
        this._dtHeader.refresh();
    };

    // Barra fina no rodape com um ponto piscando e a dica de controles.
    Scene_Item.prototype.createDTFooter = function () {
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

    Scene_Item.prototype.setDTHint = function (text) {
        if (this._dtHintText === text) return;
        this._dtHintText = text;
        var bmp = this._dtFooter.bitmap;
        bmp.clear();
        UI.fillRoundRect(bmp, 1, 1, bmp.width - 2, bmp.height - 2, bmp.height / 2 - 1, 'rgba(8, 16, 34, 0.80)', UI.ACCENT_SOFT, 1.5);
        bmp.fontSize = 13;
        bmp.textColor = UI.ACCENT;
        bmp.drawText('D-TERMINAL OS', 34, 0, 160, bmp.height);
        bmp.fontSize = 14;
        bmp.textColor = UI.MUTED;
        bmp.drawText(text, 150, 0, bmp.width - 170, bmp.height, 'center');
    };

    Scene_Item.prototype.dtHintText = function () {
        if (this._actorWindow.active) {
            return 'Cima / Baixo: escolher      Confirmar: usar      Cancelar: voltar';
        }
        if (this._itemActionWindow && this._itemActionWindow.active) {
            return 'Cima / Baixo: escolher      Confirmar: selecionar      Cancelar: fechar';
        }
        if (this._itemWindow.active) {
            if (this._itemWindow.dtPickedItem) {
                if (this._itemWindow.dtPickedItem()) return UI.listSort.PICK_HINT;
                return 'Cima / Baixo: item    Esq. / Dir.: categoria    Confirmar: opções    ' + UI.listSort.HINT + '    Cancelar: voltar';
            }
            return 'Cima / Baixo: item      Esq. / Dir.: categoria      Confirmar: opções      Cancelar: voltar';
        }
        return 'Esq. / Dir.: categoria      Confirmar: ver itens      Cancelar: sair';
    };

    // Linha de varredura descendo pela tela ao abrir (como no D-Terminal).
    Scene_Item.prototype.createDTScanline = function () {
        var bmp = new Bitmap(Graphics.boxWidth, 24);
        bmp.gradientFillRect(0, 0, bmp.width, 12, UI.accent(0), UI.accent(0.35), true);
        bmp.gradientFillRect(0, 12, bmp.width, 12, UI.accent(0.35), UI.accent(0), true);
        this._dtScanline = new Sprite(bmp);
        this._dtScanline.opacity = 0;
        this.addChild(this._dtScanline);
    };

    var _Scene_Item_update = Scene_Item.prototype.update;
    Scene_Item.prototype.update = function () {
        _Scene_Item_update.call(this);
        if (!this._dtHeader) return;
        this._dtFrame++;
        if (this._dtOutro !== null) {
            this.updateDTOutro();
        } else {
            this.updateDTIntro();
        }
        this._statusWindow.visible = !this._actorWindow.visible;
        this.updateDTHeader();
        this.setDTHint(this.dtHintText());
        this._dtFooterDot.opacity = (110 + (Math.sin(Graphics.frameCount / 10) + 1) / 2 * 145) * this._dtFade;
        var cat = this._categoryWindow;
        if (cat.index() >= 0) $gameTemp._dtItemCategory = categoryKey(cat._list[cat.index()]);
    };

    // Entrada: cabecalho em fade, abas descendo, lista pela esquerda e
    // detalhes pela direita, com a varredura descendo pela tela.
    Scene_Item.prototype.updateDTIntro = function () {
        var f = this._dtFrame;
        var base = this._dtBase;
        if (!base || f > INTRO_FRAMES + 12) return;
        var e0 = ease(f / 14);
        var e1 = ease((f - 3) / 16);
        var e2 = ease((f - 6) / 18);
        var e3 = ease((f - 9) / 18);
        this._dtHeader.alpha = e0;
        this._dtFooter.opacity = 255 * e0;
        this._dtFade = e0;
        this._categoryWindow.y = base.tabsY - Math.round((1 - e1) * 20);
        this._categoryWindow.alpha = e1;
        this._itemWindow.x = base.listX - Math.round((1 - e2) * 40);
        this._itemWindow.alpha = e2;
        this._statusWindow.x = base.detailX + Math.round((1 - e3) * 40);
        this._statusWindow.alpha = e3;
        var line = this._dtScanline;
        var t = f / INTRO_FRAMES;
        line.y = -24 + t * (Graphics.boxHeight + 24);
        line.opacity = t < 1 ? 255 * (1 - t) : 0;
    };

    // Saida: o inverso da entrada. O SceneManager so troca de cena quando
    // isBusy() volta a false, entao a animacao roda antes de fechar.
    var _Scene_Item_stop = Scene_Item.prototype.stop;
    Scene_Item.prototype.stop = function () {
        _Scene_Item_stop.call(this);
        this.startDTOutro();
    };

    var _Scene_Item_isBusy = Scene_Item.prototype.isBusy;
    Scene_Item.prototype.isBusy = function () {
        var outro = this._dtOutro !== null && this._dtOutro !== undefined && this._dtOutro < OUTRO_FRAMES;
        return outro || _Scene_Item_isBusy.call(this);
    };

    Scene_Item.prototype.startDTOutro = function () {
        if (!this._dtHeader || this._dtOutro !== null) return;
        this._dtOutro = 0;
        var from = { header: this._dtHeader.alpha, windows: [] };
        this._windowLayer.children.forEach(function (win) {
            if (win.deactivate) win.deactivate();
            from.windows.push({ win: win, x: win.x, y: win.y, alpha: win.alpha });
        });
        this._dtOutroFrom = from;
    };

    // Detalhes saem primeiro, depois lista e abas e por fim cabecalho,
    // rodape e fundo, com a varredura subindo pela tela.
    Scene_Item.prototype.updateDTOutro = function () {
        var f = Math.min(++this._dtOutro, OUTRO_FRAMES);
        var from = this._dtOutroFrom;
        var kSide = 1 - ease(f / 10);
        var kList = 1 - ease((f - 3) / 11);
        var kAll = 1 - ease((f - 6) / (OUTRO_FRAMES - 6));
        var scene = this;
        from.windows.forEach(function (e) {
            var win = e.win;
            if (win === scene._itemWindow) {
                win.x = e.x - Math.round((1 - kList) * 40);
                win.alpha = e.alpha * kList;
            } else if (win === scene._statusWindow || win === scene._actorWindow) {
                win.x = e.x + Math.round((1 - kSide) * 40);
                win.alpha = e.alpha * kSide;
            } else if (win === scene._categoryWindow) {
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

    window.Window_DTItemCategory = Window_DTItemCategory;
    window.Window_DTItemList = Window_DTItemList;
    window.Window_DTItemDetail = Window_DTItemDetail;
})();
