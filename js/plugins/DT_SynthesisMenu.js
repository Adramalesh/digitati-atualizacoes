//=============================================================================
// DT_SynthesisMenu.js
//=============================================================================
/*:
 * @plugindesc v1.0 Melhoria de Digicore (YEP_ItemSynthesis) no Visual
 * DigiTati. Requer DT_DTerminal, DT_MainMenu e DT_ItemMenu acima.
 * @author Walter
 *
 * @param Header Icon
 * @text Icone do cabecalho
 * @desc Vazio = o icone de "synthesis" no "Command Icons" do DT_MainMenu.
 * @default
 *
 * @param Currency Icon
 * @text Icone da moeda
 * @type number
 * @default 464
 *
 * @param Title
 * @text Titulo
 * @default Melhorar Digicore
 *
 * @param Command Icons
 * @text Icones das abas
 * @desc simbolo=icone separados por ";" (item, weapon, armor). Sair usa
 * um X desenhado.
 * @default item=176; weapon=135; armor=887
 *
 * @param Command Names
 * @text Nomes das abas
 * @desc simbolo=nome separados por ";". Sem nome = texto do YEP_ItemSynthesis.
 * @default item=Itens; weapon=Armas; armor=Digicores; cancel=Sair
 *
 * @param Command Descriptions
 * @text Descricoes das abas
 * @desc simbolo=texto separados por ";".
 * @default item=Combine materiais para criar novos itens.; weapon=Combine materiais para criar novas armas.; armor=Leve um Digicore para a próxima versão com Digikeys e Bits.; cancel=Feche a tela e volte ao mapa.
 *
 * @help
 * ============================================================================
 * Melhorar Digicore
 * ============================================================================
 *
 * So muda o visual do Scene_Synthesis (comando de plugin OpenSynthesis). As
 * receitas, custos, desbloqueios e o consumo dos ingredientes continuam do
 * YEP_ItemSynthesis e do YEP_ItemSynthesis_DigimonEquip (Digicores
 * equipados em Digimons contam como ingredientes).
 *
 *   Abas        Digicores / Sair, com a quantidade de melhorias.
 *   Lista       Os Digicores que podem ser melhorados, com o custo em Bits.
 *   Detalhes    Versao atual -> nova versao, descricao, requerimentos (na
 *               bolsa + equipado, com quem esta usando) e se ja da para
 *               melhorar. Avisa antes de quem o Digicore sera retirado.
 *   Quantidade  Popup ao lado do item: Esquerda/Direita mudam de 1 em 1,
 *               Cima/Baixo de 10 em 10; mostra o total e os Bits depois.
 *   Resultado   Cartao com a nova versao e de quem o Digicore saiu (no
 *               lugar da janela de aviso do YEP_ItemSynthesis_DigimonEquip).
 *
 * Deve ficar abaixo do YEP_ItemSynthesis, YEP_ItemSynthesis_DigimonEquip,
 * DT_DTerminal, DT_MainMenu e DT_ItemMenu.
 */

(function () {
    'use strict';

    var UI = window.DTUI;
    if (!UI || !UI.Window_DTMenuHeader) {
        console.error('DT_SynthesisMenu: DT_DTerminal e DT_MainMenu precisam estar acima deste plugin.');
        return;
    }
    if (!window.Window_DTItemDetail) {
        console.error('DT_SynthesisMenu: DT_ItemMenu precisa estar acima deste plugin.');
        return;
    }
    if (!window.Imported || !window.Imported.YEP_ItemSynthesis || typeof Scene_Synthesis === 'undefined') {
        console.error('DT_SynthesisMenu: requer o YEP_ItemSynthesis.');
        return;
    }

    var ItemDetail = window.Window_DTItemDetail;

    var params = PluginManager.parameters('DT_SynthesisMenu');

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

    var _currencyIcon = paramNumber('Currency Icon', 464);
    var _title = paramText('Title', 'Melhorar Digicore');
    var _commandIcons = parsePairs(paramText('Command Icons', 'item=176; weapon=135; armor=887'));
    var _commandNames = parsePairs(paramText('Command Names', 'item=Itens; weapon=Armas; armor=Digicores; cancel=Sair'));
    var _commandTexts = parsePairs(paramText('Command Descriptions',
        'item=Combine materiais para criar novos itens.; weapon=Combine materiais para criar novas armas.; ' +
        'armor=Leve um Digicore para a próxima versão com Digikeys e Bits.; cancel=Feche a tela e volte ao mapa.'));

    // Mesmo icone da opcao "synthesis" do menu principal (lido na hora: o
    // usuario troca os icones nos parametros).
    function headerIcon() {
        var own = paramNumber('Header Icon', 0);
        if (own > 0) return own;
        var main = parsePairs(PluginManager.parameters('DT_MainMenu')['Command Icons'] || '');
        return Number(main.synthesis) || 219;
    }

    var HEADER_H = 84;      // mesmo cabecalho do menu principal
    var FOOTER_H = 30;
    var EDGE = 25;          // bordas dos paineis, alinhadas ao cabecalho
    var GAP = 8;
    var TAB_ROW_H = 48;
    var TABS_H = TAB_ROW_H + 16 - 6;
    var ROW_H = 50;
    var NUMBER_W = 340;
    var DETAIL_MARGIN = 18;
    var INTRO_FRAMES = 32;
    var OUTRO_FRAMES = 18;
    var RESULT_W = 460;
    var RESULT_IN = 14;
    var RESULT_INPUT_DELAY = 16;
    var GOOD = '#9dffb0';
    var BAD = '#ff9a9a';
    var POPUP_BG = 'rgba(8, 16, 34, 0.97)';
    var CRAFT_SYMBOLS = ['item', 'weapon', 'armor'];

    //=========================================================================
    // Layout — mesmos retangulos da loja e do menu de itens. Janelas com
    // skinWindow desenham o painel 3 px para dentro; as Window_DTPanel, 9 px.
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

    // Seta "versao atual -> nova versao": tracejado de dados + ponta.
    function drawUpgradeArrow(bitmap, cx, cy, w, color) {
        var ctx = bitmap._context;
        var left = cx - w / 2;
        var tip = cx + w / 2;
        ctx.save();
        ctx.fillStyle = color;
        for (var x = left; x < tip - 14; x += 8) {
            ctx.globalAlpha = 0.35 + 0.65 * (x - left) / Math.max(1, w - 14);
            ctx.fillRect(x, cy - 1.5, 4, 3);
        }
        ctx.globalAlpha = 1;
        ctx.beginPath();
        ctx.moveTo(tip, cy);
        ctx.lineTo(tip - 11, cy - 8);
        ctx.lineTo(tip - 11, cy + 8);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
        bitmap._setDirty();
    }

    // Quadro com o icone grande (versao atual apagada, nova em destaque).
    function drawIconBox(bitmap, iconIndex, x, y, size, highlight, dim) {
        UI.fillRoundRect(bitmap, x, y, size, size, Math.round(size * 0.21),
            highlight ? 'rgba(79, 216, 255, 0.14)' : 'rgba(255, 255, 255, 0.05)',
            highlight ? UI.ACCENT : 'rgba(255, 255, 255, 0.18)', 2);
        var icon = size >= 80 ? 64 : 32;
        bitmap.paintOpacity = dim ? 150 : 255;
        drawIconCrisp(bitmap, iconIndex, x + Math.floor((size - icon) / 2), y + Math.floor((size - icon) / 2), icon);
        bitmap.paintOpacity = 255;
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

    // Selo com ponto, para "Confirmar: continuar" (mesmo do DT_BattleResults
    // e do DT_CardRewards).
    function makeHintBitmap(text) {
        var measure = new Bitmap(4, 4);
        measure.fontSize = 13;
        var left = 24;
        var w = Math.ceil(measure.measureTextWidth(text)) + left + 14;
        var bitmap = new Bitmap(w, 24);
        UI.fillRoundRect(bitmap, 1, 1, w - 2, 22, 11, UI.PANEL_BG, UI.ACCENT, 1.5);
        var ctx = bitmap._context;
        ctx.save();
        ctx.fillStyle = UI.ACCENT;
        ctx.beginPath();
        ctx.arc(14, 12, 3.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        bitmap._setDirty();
        bitmap.fontSize = 13;
        bitmap.textColor = '#ffffff';
        bitmap.drawText(text, left, 0, w - left - 8, 24);
        return bitmap;
    }

    //=========================================================================
    // Receitas, estoque e grupo — contagens do YEP_ItemSynthesis_DigimonEquip
    // (bolsa + equipado em humanos e Digimons)
    //=========================================================================

    function stock() {
        return window.DTSynthesisStock || null;
    }

    function isEquipment(item) {
        return DataManager.isWeapon(item) || DataManager.isArmor(item);
    }

    function effectiveCount(item) {
        var s = stock();
        return s ? s.effective(item) : $gameParty.numItems(item);
    }

    function ownedCount(item) {
        var s = stock();
        return s ? s.owned(item) : $gameParty.numItems(item);
    }

    function equippedCount(item) {
        var s = stock();
        return s ? s.equipped(item) : 0;
    }

    function holdersOf(item) {
        var s = stock();
        return s && equippedCount(item) > 0 ? s.holders(item) : [];
    }

    // [{actor, item}] que perderiam o ingrediente se melhorar "times" vezes.
    function plannedUnequips(recipe, times) {
        var s = stock();
        return s && recipe ? s.plannedUnequips(recipe, times) : [];
    }

    function ingredientsOf(recipe) {
        var list = [];
        if (!recipe || !recipe.synthIngredients) return list;
        for (var i = 0; i < recipe.synthIngredients.length; i++) {
            var ingredient = DataManager.getSynthesisIngredient(recipe, i);
            if (ingredient) list.push({ item: ingredient, quantity: DataManager.getSynthesisQuantity(recipe, i) });
        }
        return list;
    }

    // Versao atual: o ingrediente que e equipamento (ex.: EXP Boost 1.0 ao
    // criar o 2.0).
    function fromIngredient(recipe) {
        var s = stock();
        if (s) return s.equippableIngredient(recipe);
        var rows = ingredientsOf(recipe).filter(function (row) {
            return isEquipment(row.item);
        });
        return rows.length ? rows[0].item : null;
    }

    function usesIngredient(recipe, item) {
        return ingredientsOf(recipe).some(function (row) {
            return row.item === item;
        });
    }

    var MASK_UNKNOWN = String(Yanfly.Param.ISMaskUnknown) === 'true';

    function isMasked(item) {
        return MASK_UNKNOWN && !!item && !$gameSystem.hasSynthed(item);
    }

    function displayName(item) {
        if (!item) return '';
        if (!isMasked(item)) return item.name;
        return item.maskName || Yanfly.Util.maskString(item.name, Yanfly.Param.ISMaskText);
    }

    function canCraft(item, times) {
        if (!item) return false;
        if ($gamePlayer.isDebugThrough()) return true;
        return $gameSystem.canSynthesize(item, times || 1);
    }

    // Por que nao da para melhorar agora ('' = da).
    function blockReason(item, times) {
        if (!item || canCraft(item, times)) return '';
        times = times || 1;
        if (ownedCount(item) >= $gameParty.maxItems(item)) return 'Limite na bolsa';
        var missing = ingredientsOf(item).filter(function (row) {
            return row.quantity * times > effectiveCount(row.item);
        });
        if (missing.length) return 'Falta: ' + missing[0].item.name;
        if (item.synthCost * times > $gameParty.gold()) return TextManager.currencyUnit + ' insuficientes';
        return 'Indisponível';
    }

    function recipesFor(symbol) {
        if (symbol === 'item') return Scene_Synthesis.availableItems();
        if (symbol === 'weapon') return Scene_Synthesis.availableWeapons();
        if (symbol === 'armor') return Scene_Synthesis.availableArmors();
        return [];
    }

    function isCraftSymbol(symbol) {
        return CRAFT_SYMBOLS.indexOf(symbol) >= 0;
    }

    function typeLabel(item) {
        if (!item) return '';
        if (DataManager.isWeapon(item)) return $dataSystem.weaponTypes[item.wtypeId] || $dataSystem.equipTypes[item.etypeId] || 'Arma';
        if (DataManager.isArmor(item)) return $dataSystem.equipTypes[item.etypeId] || $dataSystem.armorTypes[item.atypeId] || 'Equipamento';
        return item.consumable ? 'Consumível' : 'Item';
    }

    // As quebras (\n e <br>) das descricoes foram feitas para a janela de
    // ajuda antiga, mais larga: so quebra depois de fim de frase.
    function descriptionText(item) {
        var text = String(item.description || '').replace(/\r/g, '');
        text = text.replace(/[ \t]*(?:<br>|\n)[ \t]*/gi, '<dtbr>').replace(/(?:<dtbr>)+/g, '<dtbr>');
        text = text.replace(/([.!?:)])<dtbr>/g, '$1<br>').replace(/<dtbr>/g, ' ');
        return text.replace(/[ \t]{2,}/g, ' ').trim();
    }

    function namesText(entries) {
        var seen = {};
        var names = [];
        entries.forEach(function (entry) {
            var name = entry.actor.name();
            if (seen[name]) return;
            seen[name] = true;
            names.push(name);
        });
        return names.join(', ');
    }

    function recipeCountText(n) {
        if (n === 0) return 'Nenhuma melhoria';
        return n === 1 ? '1 melhoria' : n + ' melhorias';
    }

    function readyText(n) {
        if (n === 0) return 'nenhuma pronta';
        return n === 1 ? '1 pronta' : n + ' prontas';
    }

    function craftedLabel(symbol) {
        if (symbol === 'item') return Yanfly.Param.ISCraftedItems;
        if (symbol === 'weapon') return Yanfly.Param.ISCraftedWeapons;
        if (symbol === 'armor') return Yanfly.Param.ISCraftedArmors;
        return '';
    }

    function craftedCounts(symbol) {
        if (symbol === 'item') return { done: $gameSystem.synthedItems().length, total: Yanfly.IS.SynthesisItemTotal };
        if (symbol === 'weapon') return { done: $gameSystem.synthedWeapons().length, total: Yanfly.IS.SynthesisWeaponTotal };
        if (symbol === 'armor') return { done: $gameSystem.synthedArmors().length, total: Yanfly.IS.SynthesisArmorTotal };
        return null;
    }

    function itemKey(item) {
        if (!item) return '';
        var kind = 'i';
        if (DataManager.isWeapon(item)) kind = 'w';
        else if (DataManager.isArmor(item)) kind = 'a';
        return kind + item.id;
    }

    //=========================================================================
    // Window_DTSynthesisCommand — abas (mesmo visual das abas da loja)
    //=========================================================================

    function commandIcon(symbol) {
        if (symbol === 'cancel') return 'cross';
        return Number(_commandIcons[symbol] || 0);
    }

    function drawTabIcon(bitmap, icon, x, y, size) {
        if (icon === 'cross') {
            drawCross(bitmap, x + size / 2, y + size / 2, UI.MUTED, Math.round(size / 4));
        } else {
            UI.drawIconScaled(bitmap, icon, x, y, size);
        }
    }

    function Window_DTSynthesisCommand() {
        this.initialize.apply(this, arguments);
    }

    Window_DTSynthesisCommand.prototype = Object.create(Window_SynthesisCommand.prototype);
    Window_DTSynthesisCommand.prototype.constructor = Window_DTSynthesisCommand;

    Window_DTSynthesisCommand.prototype.initialize = function (x, y, width) {
        this._dtWidth = width;
        this._dtBadgeFn = null;
        Window_SynthesisCommand.prototype.initialize.call(this);
        this.move(x, y, this.width, this.height);
        UI.skinWindow(this);
        attachGlow(this);
    };

    Window_DTSynthesisCommand.prototype.windowWidth = function () {
        return this._dtWidth || 240;
    };

    Window_DTSynthesisCommand.prototype.windowHeight = function () {
        return this.fittingHeight(1);
    };

    Window_DTSynthesisCommand.prototype.numVisibleRows = function () {
        return 1;
    };

    Window_DTSynthesisCommand.prototype.maxCols = function () {
        return Math.max(1, this.maxItems());
    };

    Window_DTSynthesisCommand.prototype.standardPadding = function () {
        return 8;
    };

    Window_DTSynthesisCommand.prototype.lineHeight = function () {
        return TAB_ROW_H;
    };

    Window_DTSynthesisCommand.prototype.spacing = function () {
        return 6;
    };

    Window_DTSynthesisCommand.prototype.updateCursor = function () {
        this.setCursorRect(0, 0, 0, 0);
    };

    Window_DTSynthesisCommand.prototype.processAlign = function () {
    };

    Window_DTSynthesisCommand.prototype.update = function () {
        Window_SynthesisCommand.prototype.update.call(this);
        updateGlow(this, 1, 2);
    };

    Window_DTSynthesisCommand.prototype.select = function (index) {
        var last = this.index();
        Window_SynthesisCommand.prototype.select.call(this, index);
        redrawSelection(this, last, index);
    };

    // A aba atual muda de estilo quando a lista assume o controle.
    Window_DTSynthesisCommand.prototype.activate = function () {
        Window_SynthesisCommand.prototype.activate.call(this);
        redrawCurrent(this);
    };

    Window_DTSynthesisCommand.prototype.deactivate = function () {
        Window_SynthesisCommand.prototype.deactivate.call(this);
        redrawCurrent(this);
    };

    // Receitas que sumiram (ultimo Digicore melhorado): o cursor nao fica
    // fora das abas.
    Window_DTSynthesisCommand.prototype.refresh = function () {
        Window_SynthesisCommand.prototype.refresh.call(this);
        if (this.index() >= this.maxItems()) this.select(Math.max(0, this.maxItems() - 1));
    };

    Window_DTSynthesisCommand.prototype.setBadgeSource = function (fn) {
        this._dtBadgeFn = fn;
        this.refresh();
    };

    Window_DTSynthesisCommand.prototype.tabIcon = function (index) {
        var symbol = this.commandSymbol(index);
        return commandIcon(symbol) || firstIconCode(this.commandName(index));
    };

    Window_DTSynthesisCommand.prototype.tabLabel = function (index) {
        return _commandNames[this.commandSymbol(index)] || stripCodes(this.commandName(index));
    };

    Window_DTSynthesisCommand.prototype.tabBadge = function (index) {
        return this._dtBadgeFn ? this._dtBadgeFn(this.commandSymbol(index)) : '';
    };

    Window_DTSynthesisCommand.prototype.drawItem = function (index) {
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
    // Window_DTSynthesisList — receitas em "chips" com o custo em Bits
    //=========================================================================

    function Window_DTSynthesisList() {
        this.initialize.apply(this, arguments);
    }

    Window_DTSynthesisList.prototype = Object.create(Window_SynthesisList.prototype);
    Window_DTSynthesisList.prototype.constructor = Window_DTSynthesisList;

    Window_DTSynthesisList.prototype.initialize = function (commandWindow, x, y, width, height) {
        this._dtWidth = width;
        this._dtShowSelection = false;
        this._categorySymbol = null;
        Window_SynthesisList.prototype.initialize.call(this, commandWindow);
        this.move(x, y, width, height);
        this.refresh();
        UI.skinWindow(this);
        attachCorners(this);
        attachGlow(this);
    };

    Window_DTSynthesisList.prototype.windowWidth = function () {
        return this._dtWidth || Graphics.boxWidth / 2;
    };

    Window_DTSynthesisList.prototype.standardPadding = function () {
        return 10;
    };

    Window_DTSynthesisList.prototype.maxCols = function () {
        return 1;
    };

    Window_DTSynthesisList.prototype.itemHeight = function () {
        return ROW_H;
    };

    Window_DTSynthesisList.prototype.updateCursor = function () {
        this.setCursorRect(0, 0, 0, 0);
    };

    Window_DTSynthesisList.prototype.processAlign = function () {
    };

    // Selecao so aparece com a lista em uso (com as abas, fica neutra).
    Window_DTSynthesisList.prototype.setSelectionVisible = function (visible) {
        if (this._dtShowSelection === visible) return;
        this._dtShowSelection = visible;
        redrawCurrent(this);
    };

    Window_DTSynthesisList.prototype.isRowSelected = function (index) {
        return !!this._dtShowSelection && index === this.index();
    };

    // Na aba "Sair" a lista continua mostrando a ultima categoria.
    Window_DTSynthesisList.prototype.dtSyncCategory = function () {
        var symbol = this._commandWindow ? this._commandWindow.currentSymbol() : null;
        if (isCraftSymbol(symbol)) {
            this._categorySymbol = symbol;
        } else if (!isCraftSymbol(this._categorySymbol) && this._commandWindow) {
            var list = this._commandWindow._list || [];
            for (var i = 0; i < list.length; i++) {
                if (isCraftSymbol(list[i].symbol)) {
                    this._categorySymbol = list[i].symbol;
                    break;
                }
            }
        }
    };

    Window_DTSynthesisList.prototype.update = function () {
        Window_Selectable.prototype.update.call(this);
        var before = this._categorySymbol;
        this.dtSyncCategory();
        if (this._categorySymbol !== before) this.refresh();
        updateGlow(this, 2, 3);
    };

    Window_DTSynthesisList.prototype.select = function (index) {
        var last = this.index();
        Window_SynthesisList.prototype.select.call(this, index);
        redrawSelection(this, last, index);
    };

    Window_DTSynthesisList.prototype.setCategory = function () {
    };

    Window_DTSynthesisList.prototype.makeItemList = function () {
        this._data = recipesFor(this._categorySymbol);
    };

    Window_DTSynthesisList.prototype.refresh = function () {
        this.dtSyncCategory();
        this.makeItemList();
        this.createContents();
        this.drawAllItems();
        var count = this.maxItems();
        if (count === 0) this.drawEmpty();
        // Receita que sumiu era a ultima: o cursor sobe junto.
        if (this.index() >= count) this.select(count - 1);
    };

    Window_DTSynthesisList.prototype.drawEmpty = function () {
        var c = this.contents;
        if (!c) return;
        c.fontSize = 16;
        c.textColor = UI.MUTED;
        c.drawText('Nada para melhorar no momento.', 0, Math.floor(c.height / 2) - 14, c.width, 28, 'center');
        this.resetFontSettings();
    };

    Window_DTSynthesisList.prototype.drawItem = function (index) {
        var item = this._data[index];
        if (!item) return;
        var rect = this.itemRect(index);
        var c = this.contents;
        var selected = this.isRowSelected(index);
        var x = rect.x + 2;
        var y = rect.y + 3;
        var w = rect.width - 4;
        var h = rect.height - 6;
        UI.fillRoundRect(c, x, y, w, h, 10,
            selected ? 'rgba(79, 216, 255, 0.20)' : 'rgba(255, 255, 255, 0.05)',
            selected ? UI.ACCENT_SOFT : 'rgba(255, 255, 255, 0.08)', 1.5);
        var enabled = this.isEnabled(item);
        c.paintOpacity = enabled ? 255 : 120;
        this.drawIcon(item.iconIndex || 0, x + 8, y + (h - Window_Base._iconHeight) / 2);
        c.paintOpacity = 255;

        var right = x + w - 10;
        if (item.synthCost > 0) {
            var afford = item.synthCost <= $gameParty.gold();
            right = drawAmountRight(c, fmt(item.synthCost), right, y, h, afford ? UI.GOLD_TEXT : BAD, 16) - 8;
        }
        var tx = x + 48;
        var tw = Math.max(40, right - tx - 4);
        var name = displayName(item);
        fitFont(c, name, tw, 17, 12);
        c.fontItalic = isMasked(item) && Yanfly.Param.ISMaskItalic;
        c.textColor = enabled ? (selected ? '#ffffff' : '#d8e4f0') : UI.MUTED;
        c.drawText(name, tx, y + 3, tw, 24);
        c.fontItalic = false;
        var from = fromIngredient(item);
        var sub = from ? 'A partir de ' + from.name : typeLabel(item);
        fitFont(c, sub, tw, 12, 10);
        c.textColor = UI.MUTED;
        c.drawText(sub, tx, y + 25, tw, 16);
        this.resetFontSettings();
    };

    //=========================================================================
    // Window_DTSynthesisDetail — painel da direita: a receita (versao atual
    // -> nova, descricao, requerimentos) ou a aba selecionada. Faz o papel
    // do Window_SynthesisStatus e do Window_SynthesisIngredients.
    //=========================================================================

    function Window_DTSynthesisDetail() {
        this.initialize.apply(this, arguments);
    }

    Window_DTSynthesisDetail.prototype = Object.create(ItemDetail.prototype);
    Window_DTSynthesisDetail.prototype.constructor = Window_DTSynthesisDetail;

    Window_DTSynthesisDetail.prototype.initialize = function (x, y, width, height) {
        this._dtScene = null;
        this._dtKey = null;
        this._dtDirty = true;
        ItemDetail.prototype.initialize.call(this, x, y, width, height);
    };

    Window_DTSynthesisDetail.prototype.setSynthesisScene = function (scene) {
        this._dtScene = scene;
        this._dtDirty = true;
    };

    // O conteudo vem do estado da cena (dtDetailContext); os refresh do
    // YEP e o setEquipIngredient do DigimonEquip so pedem um redesenho.
    Window_DTSynthesisDetail.prototype.setItem = function () {
        this._dtDirty = true;
    };

    Window_DTSynthesisDetail.prototype.refresh = function () {
        this._dtDirty = true;
    };

    Window_DTSynthesisDetail.prototype.setEquipIngredient = function () {
        this._dtDirty = true;
    };

    Window_DTSynthesisDetail.prototype.update = function () {
        UI.Window_DTPanel.prototype.update.call(this);
        var ctx = this._dtScene ? this._dtScene.dtDetailContext() : null;
        var key = this.contextKey(ctx);
        if (key !== this._dtKey || this._dtDirty) {
            this._dtKey = key;
            this._dtDirty = false;
            this.redraw(ctx);
        }
    };

    Window_DTSynthesisDetail.prototype.contextKey = function (ctx) {
        if (!ctx) return '';
        return [ctx.mode, ctx.symbol || '', itemKey(ctx.item), ctx.index === undefined ? '' : ctx.index,
            ctx.cmdIndex === undefined ? '' : ctx.cmdIndex, $gameParty.gold()].join('|');
    };

    Window_DTSynthesisDetail.prototype.redraw = function (ctx) {
        var c = this.contents;
        c.clear();
        this.drawPanel();
        UI.drawCorners(c, 4, 4, c.width - 8, c.height - 8, 14, UI.ACCENT);
        if (ctx && this._dtScene) {
            if (ctx.mode === 'recipe') this.drawRecipe(ctx);
            else this.drawCommandOverview(ctx);
        }
        this.resetFontSettings();
    };

    Window_DTSynthesisDetail.prototype.drawRecipe = function (ctx) {
        var item = ctx.item;
        var c = this.contents;
        var L = DETAIL_MARGIN;
        var W = c.width - L * 2;
        var list = this._dtScene._listWindow;
        c.fontSize = 13;
        c.textColor = UI.ACCENT;
        c.drawText('MELHORIA  ·  ' + typeLabel(item).toUpperCase(), L, 12, W, 18);
        if (ctx.index >= 0) {
            c.textColor = UI.MUTED;
            c.drawText(pad2(ctx.index + 1) + ' / ' + pad2(list.maxItems()), L, 12, W, 18, 'right');
        }

        // Versao atual -> nova versao
        var from = fromIngredient(item);
        var box = 84;
        var by = 38;
        var name = displayName(item);
        if (from) {
            var arrowW = 44;
            var colW = Math.floor((W - arrowW) / 2);
            var toX = L + colW + arrowW;
            drawIconBox(c, from.iconIndex, L + Math.floor((colW - box) / 2), by, box, false, true);
            drawIconBox(c, isMasked(item) ? 0 : item.iconIndex, toX + Math.floor((colW - box) / 2), by, box, true, false);
            drawUpgradeArrow(c, L + colW + arrowW / 2, by + box / 2, arrowW - 8, UI.ACCENT);
            fitFont(c, from.name, colW, 15, 11);
            c.textColor = UI.MUTED;
            c.drawText(from.name, L, by + box + 6, colW, 22, 'center');
            fitFont(c, name, colW, 15, 11);
            c.textColor = '#ffffff';
            c.drawText(name, toX, by + box + 6, colW, 22, 'center');
        } else {
            drawIconBox(c, item.iconIndex, L + Math.floor((W - box) / 2), by, box, true, false);
            fitFont(c, name, W, 16, 11);
            c.textColor = '#ffffff';
            c.drawText(name, L, by + box + 6, W, 22, 'center');
        }

        var dy = by + box + 36;
        c.fillRect(L, dy, W, 1, 'rgba(255, 255, 255, 0.14)');
        var ty = dy + 10;
        var text = isMasked(item) ? Yanfly.Param.ISMaskHelpText : descriptionText(item);
        this.resetFontSettings();
        if (text) {
            this._dtTextY = ty;
            this.drawTextEx('<WordWrap>' + text, L, ty);
            ty = this._dtTextY + 26;
        }
        ty += 8;
        this.drawRequirements(item, ty, c.height - 50);
        this.drawRecipeStatus(item, c.height - 40);
    };

    // Ingredientes (na bolsa + equipado) e o custo em Bits.
    Window_DTSynthesisDetail.prototype.drawRequirements = function (item, top, bottom) {
        var c = this.contents;
        var L = DETAIL_MARGIN;
        var W = c.width - L * 2;
        var rows = ingredientsOf(item);
        if (rows.length === 0 && item.synthCost <= 0) return;
        this.drawSectionTitle(String(Yanfly.Param.ISIngredientsList || 'Requerimentos').toUpperCase(), top);
        var y = top + 22;
        var win = this;
        rows.forEach(function (row) {
            if (y + 28 > bottom) return;
            win.drawRequirementRow(row.item, row.quantity, L, y, W);
            y += 32;
        });
        if (item.synthCost > 0 && y + 28 <= bottom) {
            UI.fillRoundRect(c, L, y, W, 28, 8, 'rgba(255, 255, 255, 0.05)', 'rgba(255, 255, 255, 0.10)', 1);
            UI.drawIconScaled(c, _currencyIcon, L + 4, y + 2, 24);
            var afford = item.synthCost <= $gameParty.gold();
            c.fontSize = 15;
            c.textColor = afford ? UI.GOLD_TEXT : BAD;
            c.drawText(fmt(item.synthCost), L, y, W - 10, 28, 'right');
            c.fontSize = 14;
            c.textColor = '#d8e4f0';
            c.drawText(TextManager.currencyUnit, L + 34, y, W - 120, 28);
        }
    };

    Window_DTSynthesisDetail.prototype.drawRequirementRow = function (ingredient, quantity, x, y, w) {
        var c = this.contents;
        UI.fillRoundRect(c, x, y, w, 28, 8, 'rgba(255, 255, 255, 0.05)', 'rgba(255, 255, 255, 0.10)', 1);
        UI.drawIconScaled(c, ingredient.iconIndex || 0, x + 4, y + 2, 24);
        var have = effectiveCount(ingredient);
        var right = x + w - 10;
        c.fontSize = 15;
        var needText = '/' + quantity;
        var nw = c.measureTextWidth(needText);
        c.textColor = UI.MUTED;
        c.drawText(needText, right - nw, y, nw, 28, 'right');
        var haveText = String(have);
        var hw = c.measureTextWidth(haveText);
        c.textColor = have >= quantity ? GOOD : BAD;
        c.drawText(haveText, right - nw - hw, y, hw, 28, 'right');
        right -= nw + hw + 8;
        // Quem esta usando (Digicore equipado tambem conta).
        var holders = holdersOf(ingredient);
        if (holders.length) {
            var label = 'Em ' + holders[0].name() + (holders.length > 1 ? ' +' + (holders.length - 1) : '');
            right -= drawStyledPill(c, label, right, y + 4, 20, STYLE_GOLD, 11, true) + 6;
        }
        var tx = x + 34;
        fitFont(c, ingredient.name, right - tx - 2, 14, 11);
        c.textColor = '#d8e4f0';
        c.drawText(ingredient.name, tx, y, right - tx - 2, 28);
    };

    // Selo no rodape do painel: pronto / de quem sai / o que falta.
    Window_DTSynthesisDetail.prototype.drawRecipeStatus = function (item, y) {
        var c = this.contents;
        var L = DETAIL_MARGIN;
        var W = c.width - L * 2;
        var reason = blockReason(item, 1);
        var style = STYLE_GOOD;
        var text = 'Pronto para melhorar';
        if (reason) {
            style = STYLE_BAD;
            text = reason;
        } else {
            var plan = plannedUnequips(item, 1);
            if (plan.length) {
                style = STYLE_GOLD;
                text = 'Pronto  ·  será retirado de ' + namesText(plan);
            }
        }
        UI.fillRoundRect(c, L, y, W, 28, 14, style.fill, style.stroke, 1.5);
        fitFont(c, text, W - 20, 14, 11);
        c.textColor = style.color;
        c.drawText(text, L + 10, y, W - 20, 28, 'center');
    };

    // Resumo grande da aba selecionada (mesmo layout da loja).
    Window_DTSynthesisDetail.prototype.drawOverview = function (o) {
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

    Window_DTSynthesisDetail.prototype.drawCommandOverview = function (ctx) {
        var scene = this._dtScene;
        var cmd = scene._commandWindow;
        var symbol = ctx.symbol || '';
        var index = cmd.index();
        var name = index >= 0 ? cmd.tabLabel(index) : '';
        var o = {
            tag: 'SÍNTESE  ·  ' + String(name).toUpperCase(),
            counter: index >= 0 ? pad2(index + 1) + ' / ' + pad2(cmd.maxItems()) : '',
            icon: index >= 0 ? cmd.tabIcon(index) : 0,
            title: name,
            text: _commandTexts[symbol] || '',
            pills: [],
            footer: 'Confirmar'
        };
        if (isCraftSymbol(symbol)) {
            var counts = scene.dtRecipeCounts(symbol);
            o.pills.push({ text: recipeCountText(counts.total), style: counts.total > 0 ? STYLE_ACCENT : STYLE_MUTED });
            if (counts.total > 0) {
                var ready = readyText(counts.ready);
                o.pills.push({ text: ready.charAt(0).toUpperCase() + ready.slice(1), style: counts.ready > 0 ? STYLE_GOOD : STYLE_MUTED });
            }
            o.footer = counts.total > 0 ? 'Confirmar: ver as melhorias' : 'Nada para melhorar no momento.';
            if (counts.total === 0) {
                o.footerColor = UI.MUTED;
                o.dim = true;
            }
        } else if (symbol === 'cancel') {
            o.footer = 'Confirmar: sair';
            o.footerColor = UI.MUTED;
        }
        this.drawOverview(o);
    };

    //=========================================================================
    // Window_DTSynthesisNumber — popup de quantidade ao lado da receita
    //=========================================================================

    function Window_DTSynthesisNumber() {
        this.initialize.apply(this, arguments);
    }

    Window_DTSynthesisNumber.prototype = Object.create(Window_SynthesisNumber.prototype);
    Window_DTSynthesisNumber.prototype.constructor = Window_DTSynthesisNumber;

    Window_DTSynthesisNumber.prototype.initialize = function () {
        this._dtRects = {};
        this._dtWarnRow = false;
        Window_SynthesisNumber.prototype.initialize.call(this, { x: 0, y: 0, width: NUMBER_W, height: 280 });
        UI.skinWindow(this, POPUP_BG, UI.ACCENT);
    };

    Window_DTSynthesisNumber.prototype.standardPadding = function () {
        return 10;
    };

    Window_DTSynthesisNumber.prototype.processAlign = function () {
    };

    // Os botoes de toque do RPG Maker dao lugar as setas do proprio popup.
    Window_DTSynthesisNumber.prototype.placeButtons = function () {
    };

    Window_DTSynthesisNumber.prototype.updateButtonsVisiblity = function () {
        this.hideButtons();
    };

    Window_DTSynthesisNumber.prototype.updateCursor = function () {
        this.setCursorRect(0, 0, 0, 0);
    };

    // Altura conforme a receita: uma linha por ingrediente e, se a melhoria
    // tirar o Digicore de alguem, a linha do aviso.
    Window_DTSynthesisNumber.prototype.setup = function (item, max, price) {
        var lines = ingredientsOf(item).length;
        this._dtWarnRow = plannedUnequips(item, Math.max(1, Math.floor(max))).length > 0;
        var height = 116 + lines * 22 + 4 + 26 + 24 + (this._dtWarnRow ? 22 : 0) + 6 + 28 + this.standardPadding() * 2;
        if (height !== this.height) {
            this.height = height;
            this.createContents();
        }
        Window_SynthesisNumber.prototype.setup.call(this, item, max, price);
    };

    // Abre com animacao, como o popup da loja.
    Window_DTSynthesisNumber.prototype.show = function () {
        var wasVisible = this.visible;
        Window_SynthesisNumber.prototype.show.call(this);
        if (!wasVisible) {
            this.openness = 0;
            this.open();
        }
    };

    Window_DTSynthesisNumber.prototype.update = function () {
        Window_SynthesisNumber.prototype.update.call(this);
        this.updateDTTouch();
    };

    Window_DTSynthesisNumber.prototype.updateDTTouch = function () {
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

    Window_DTSynthesisNumber.prototype.drawStepButton = function (rect, dir, enabled) {
        var c = this.contents;
        UI.fillRoundRect(c, rect.x, rect.y, rect.w, rect.h, 10,
            enabled ? 'rgba(79, 216, 255, 0.16)' : 'rgba(255, 255, 255, 0.04)',
            enabled ? UI.ACCENT_SOFT : 'rgba(255, 255, 255, 0.10)', 1.5);
        drawTriangle(c, rect.x + rect.w / 2, rect.y + rect.h / 2, 7, dir, enabled ? UI.ACCENT : 'rgba(159, 179, 200, 0.45)');
    };

    Window_DTSynthesisNumber.prototype.drawLine = function (label, y, h, maxWidth) {
        var c = this.contents;
        var w = maxWidth || c.width - 16;
        fitFont(c, label, w, 14, 11);
        c.textColor = UI.MUTED;
        c.drawText(label, 8, y, w, h);
    };

    Window_DTSynthesisNumber.prototype.refresh = function () {
        var c = this.contents;
        c.clear();
        var item = this._item;
        if (!item) return;
        var n = this._number;
        var L = 8;
        var W = c.width - L * 2;
        UI.drawCorners(c, 1, 1, c.width - 2, c.height - 2, 10, UI.ACCENT);

        c.fontSize = 13;
        c.textColor = UI.ACCENT;
        c.drawText('MELHORAR', L, 2, W, 20);
        c.fontSize = 12;
        c.textColor = UI.MUTED;
        c.drawText('Máximo: ' + this._max, L, 2, W, 20, 'right');

        UI.drawIconScaled(c, item.iconIndex || 0, L, 27, 28);
        var name = displayName(item);
        fitFont(c, name, W - 38, 18, 13);
        c.textColor = '#ffffff';
        c.drawText(name, L + 38, 24, W - 38, 34);

        // Seletor: [<]  quantidade  [>]
        var btnW = 46;
        var numW = 104;
        var bh = 38;
        var sx = Math.floor((c.width - (btnW * 2 + numW + 16)) / 2);
        var sy = 64;
        var r = this._dtRects;
        r.minus = { x: sx, y: sy, w: btnW, h: bh };
        r.plus = { x: sx + btnW + numW + 16, y: sy, w: btnW, h: bh };
        this.drawStepButton(r.minus, -1, n > 1);
        this.drawStepButton(r.plus, 1, n < this._max);
        var nx = sx + btnW + 8;
        UI.fillRoundRect(c, nx, sy, numW, bh, 10, 'rgba(79, 216, 255, 0.10)', UI.ACCENT, 2);
        c.fontSize = 26;
        c.textColor = '#ffffff';
        c.drawText(String(n), nx, sy, numW, bh, 'center');

        c.fillRect(L, 110, W, 1, 'rgba(255, 255, 255, 0.14)');
        var y = 116;
        var win = this;
        ingredientsOf(item).forEach(function (row) {
            var need = row.quantity * n;
            var have = effectiveCount(row.item);
            var text = have + '/' + need;
            c.fontSize = 14;
            var tw = c.measureTextWidth(text);
            win.drawLine(row.item.name, y, 22, W - tw - 12);
            c.fontSize = 14;
            c.textColor = have >= need ? GOOD : BAD;
            c.drawText(text, L + W - tw, y, tw, 22, 'right');
            y += 22;
        });
        y += 4;

        var total = item.synthCost * n;
        var gold = $gameParty.gold();
        this.drawLine('Total', y, 26);
        drawAmountRight(c, '-' + fmt(total), L + W, y, 26, total <= gold ? UI.GOLD_TEXT : BAD, 19);
        y += 26;

        // Saldo: Bits agora > Bits depois
        c.fontSize = 15;
        var afterText = fmt(gold - total);
        var aw = c.measureTextWidth(afterText);
        c.textColor = '#ffffff';
        c.drawText(afterText, L + W - aw, y, aw, 24, 'right');
        var caretX = L + W - aw - 16;
        drawTriangle(c, caretX + 4, y + 12, 5, 1, UI.MUTED);
        var nowText = fmt(gold);
        var nowW = c.measureTextWidth(nowText);
        c.textColor = UI.MUTED;
        c.drawText(nowText, caretX - 6 - nowW, y, nowW, 24, 'right');
        this.drawLine('Saldo', y, 24, caretX - 6 - nowW - L - 8);
        y += 24;

        if (this._dtWarnRow) {
            var plan = plannedUnequips(item, n);
            if (plan.length) {
                var warn = 'Será retirado de ' + namesText(plan);
                fitFont(c, warn, W, 13, 10);
                c.textColor = UI.GOLD_TEXT;
                c.drawText(warn, L, y, W, 22, 'center');
            }
        }

        var by = c.height - 28;
        r.ok = { x: L, y: by, w: W, h: 26 };
        UI.fillRoundRect(c, L, by, W, 26, 13, 'rgba(79, 216, 255, 0.22)', UI.ACCENT, 1.5);
        c.fontSize = 14;
        c.textColor = '#ffffff';
        c.drawText('Confirmar: melhorar', L, by, W, 26, 'center');
        this.resetFontSettings();
    };

    //=========================================================================
    // Window_DTSynthesisResult — cartao "melhoria concluida" com a nova
    // versao e de quem o Digicore saiu. Fica por cima de tudo ate confirmar.
    //=========================================================================

    function Window_DTSynthesisResult() {
        this.initialize.apply(this, arguments);
    }

    Window_DTSynthesisResult.prototype = Object.create(UI.Window_DTPanel.prototype);
    Window_DTSynthesisResult.prototype.constructor = Window_DTSynthesisResult;

    Window_DTSynthesisResult.prototype.initialize = function () {
        UI.Window_DTPanel.prototype.initialize.call(this, 0, 0, RESULT_W, 260);
        this._dtData = null;
        this._dtFrame = 0;
        this._dtOnClose = null;
        this._dtBaseY = 0;
        this._dtToCenter = { x: 0, y: 0 };
        this._dtDimmer = null;
        this.createFxSprites();
        this.visible = false;
    };

    Window_DTSynthesisResult.prototype.setDimmer = function (sprite) {
        this._dtDimmer = sprite;
    };

    Window_DTSynthesisResult.prototype.createFxSprites = function () {
        // Anel que se expande a partir do novo Digicore.
        var ring = new Bitmap(220, 220);
        var ctx = ring._context;
        ctx.save();
        ctx.strokeStyle = UI.ACCENT;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(110, 110, 104, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
        ring._setDirty();
        this._dtRing = new Sprite(ring);
        this._dtRing.anchor.x = 0.5;
        this._dtRing.anchor.y = 0.5;
        this._dtRing.opacity = 0;
        this.addChild(this._dtRing);
        this._dtFlash = new Sprite();
        this._dtFlash.opacity = 0;
        this.addChild(this._dtFlash);
        this._dtHint = new Sprite(makeHintBitmap('Confirmar: continuar'));
        this._dtHint.anchor.x = 0.5;
        this._dtHint.opacity = 0;
        this.addChild(this._dtHint);
    };

    Window_DTSynthesisResult.prototype.isShowing = function () {
        return this.visible;
    };

    // data: { item, number, from, removed: [{actor, item}] }
    Window_DTSynthesisResult.prototype.start = function (data, onClose) {
        this._dtData = data;
        this._dtOnClose = onClose;
        this._dtFrame = 0;
        var pills = this.pillList(data);
        var rows = this.pillRows(pills);
        var height = 16 + 214 + Math.max(0, rows - 1) * 28 + 40;
        this.move(Math.floor((Graphics.boxWidth - RESULT_W) / 2), Math.floor((Graphics.boxHeight - height) / 2), RESULT_W, height);
        this._dtBaseY = this.y;
        this.createContents();
        this.redraw(pills);
        this.visible = true;
        this.alpha = 0;
        if (this._dtDimmer) {
            this._dtDimmer.visible = true;
            this._dtDimmer.opacity = 0;
        }
        this.updateAnimation();
    };

    Window_DTSynthesisResult.prototype.pillList = function (data) {
        var pills = [];
        if (data.number > 1) pills.push({ text: 'Criados: ' + data.number, style: STYLE_ACCENT });
        pills.push({ text: 'Na bolsa: ' + ownedCount(data.item), style: STYLE_ACCENT });
        var seen = {};
        (data.removed || []).forEach(function (entry) {
            var name = entry.actor.name();
            if (seen[name]) return;
            seen[name] = true;
            pills.push({ text: 'Retirado de ' + name, style: STYLE_GOLD });
        });
        return pills;
    };

    // Quantas linhas os selos ocupam (quebra igual a do desenho).
    Window_DTSynthesisResult.prototype.pillRows = function (pills) {
        var c = new Bitmap(4, 4);
        var maxW = RESULT_W - 16 - DETAIL_MARGIN * 2;
        var rows = 1;
        var lineW = -6;
        pills.forEach(function (pill) {
            c.fontSize = 12;
            var pw = c.measureTextWidth(pill.text) + 26;
            if (lineW > 0 && lineW + pw > maxW) {
                rows++;
                lineW = -6;
            }
            lineW += pw;
        });
        return rows;
    };

    Window_DTSynthesisResult.prototype.redraw = function (pills) {
        var data = this._dtData;
        var item = data.item;
        var from = data.from;
        var c = this.contents;
        var L = DETAIL_MARGIN;
        var W = c.width - L * 2;
        c.clear();
        this.drawPanel('rgba(8, 16, 34, 0.97)', UI.ACCENT);
        UI.drawCorners(c, 4, 4, c.width - 8, c.height - 8, 14, UI.ACCENT);
        c.fontSize = 14;
        c.textColor = UI.ACCENT;
        c.drawText('MELHORIA CONCLUÍDA', L, 12, W, 20, 'center');

        var box = 84;
        var by = 42;
        var toBox;
        if (from) {
            var arrowW = 60;
            var colW = Math.floor((W - arrowW) / 2);
            var toX = L + colW + arrowW;
            drawIconBox(c, from.iconIndex, L + Math.floor((colW - box) / 2), by, box, false, true);
            toBox = { x: toX + Math.floor((colW - box) / 2), y: by };
            drawIconBox(c, item.iconIndex, toBox.x, by, box, true, false);
            drawUpgradeArrow(c, L + colW + arrowW / 2, by + box / 2, arrowW - 10, UI.ACCENT);
            fitFont(c, from.name, colW, 15, 11);
            c.textColor = UI.MUTED;
            c.drawText(from.name, L, by + box + 8, colW, 24, 'center');
            fitFont(c, item.name, colW, 18, 12);
            c.textColor = '#ffffff';
            c.drawText(item.name, toX, by + box + 8, colW, 24, 'center');
        } else {
            toBox = { x: L + Math.floor((W - box) / 2), y: by };
            drawIconBox(c, item.iconIndex, toBox.x, by, box, true, false);
            fitFont(c, item.name, W, 18, 12);
            c.textColor = '#ffffff';
            c.drawText(item.name, L, by + box + 8, W, 24, 'center');
        }

        // Selos centralizados, com quebra de linha.
        var py = by + box + 44;
        var lines = [[]];
        var lineW = [-6];
        pills.forEach(function (pill) {
            c.fontSize = 12;
            var pw = c.measureTextWidth(pill.text) + 26;
            var last = lines.length - 1;
            if (lineW[last] > 0 && lineW[last] + pw > W) {
                lines.push([]);
                lineW.push(-6);
                last++;
            }
            lines[last].push(pill);
            lineW[last] += pw;
        });
        lines.forEach(function (line, i) {
            var px = Math.floor((c.width - lineW[i]) / 2);
            line.forEach(function (pill) {
                px += drawStyledPill(c, pill.text, px, py, 22, pill.style, 12, false) + 6;
            });
            py += 28;
        });
        this.resetFontSettings();

        // Efeitos posicionados sobre o novo Digicore.
        var flash = new Bitmap(box, box);
        UI.fillRoundRect(flash, 0, 0, box, box, Math.round(box * 0.21), 'rgba(220, 248, 255, 0.95)', null);
        this._dtFlash.bitmap = flash;
        this._dtFlash.x = this.padding + toBox.x;
        this._dtFlash.y = this.padding + toBox.y;
        this._dtToCenter = { x: this.padding + toBox.x + box / 2, y: this.padding + toBox.y + box / 2 };
        this._dtRing.x = this._dtToCenter.x;
        this._dtRing.y = this._dtToCenter.y;
        this._dtHint.x = this.width / 2;
        this._dtHint.y = this.height - 8 - 34;
    };

    Window_DTSynthesisResult.prototype.update = function () {
        UI.Window_DTPanel.prototype.update.call(this);
        if (!this.visible) return;
        this._dtFrame++;
        this.updateAnimation();
        if (this._dtFrame < RESULT_INPUT_DELAY) return;
        if (Input.isTriggered('ok') || Input.isTriggered('cancel') || TouchInput.isTriggered() || TouchInput.isCancelled()) {
            SoundManager.playOk();
            this.finish();
        }
    };

    Window_DTSynthesisResult.prototype.updateAnimation = function () {
        var f = this._dtFrame;
        var e = ease(f / RESULT_IN);
        this.alpha = e;
        this.y = this._dtBaseY + Math.round((1 - e) * 18);
        if (this._dtDimmer) this._dtDimmer.opacity = 255 * e;
        // Clarao no novo Digicore e anel saindo dele.
        var tf = Math.max(0, f - 6);
        this._dtFlash.opacity = tf < 22 ? 230 * (1 - tf / 22) : 0;
        var rt = tf / 30;
        this._dtRing.opacity = rt < 1 ? 220 * (1 - rt) : 0;
        var scale = 0.35 + ease(rt) * 1.1;
        this._dtRing.scale.x = scale;
        this._dtRing.scale.y = scale;
        // "Confirmar: continuar" pulsando quando ja aceita o botao.
        if (f < RESULT_INPUT_DELAY) {
            this._dtHint.opacity = 0;
        } else {
            this._dtHint.opacity = 150 + (Math.sin(f / 9) + 1) / 2 * 105;
        }
    };

    Window_DTSynthesisResult.prototype.finish = function () {
        this.visible = false;
        if (this._dtDimmer) this._dtDimmer.visible = false;
        var handler = this._dtOnClose;
        this._dtOnClose = null;
        this._dtData = null;
        if (handler) handler();
    };

    //=========================================================================
    // Scene_Synthesis — fundo, cabecalho, abas, lista, detalhes, popup,
    // resultado, rodape e animacoes. A logica (receitas, custos, consumo e
    // Digicores equipados) continua a do YEP_ItemSynthesis e do
    // YEP_ItemSynthesis_DigimonEquip.
    //=========================================================================

    var _Scene_Synthesis_create = Scene_Synthesis.prototype.create;
    Scene_Synthesis.prototype.create = function () {
        this._dtLayout = makeLayout();
        _Scene_Synthesis_create.call(this);
        this._dtFrame = 0;
        this._dtFade = 1;
        this._dtOutro = null;
        this._dtHeaderKey = null;
        this._dtHintKey = null;
        // Descricao e Bits ficam no painel de detalhes e no cabecalho.
        this._helpWindow.hide();
        // Popup de quantidade por cima da lista.
        this.addWindow(this._numberWindow);
        this.dtRecountRecipes();
        this._commandWindow.setBadgeSource(this.dtCommandBadge.bind(this));
        this.createDTBackground();
        this.createDTHeader();
        this.createDTFooter();
        this.createDTResult();
        this.createDTScanline();
        this._dtBase = {
            tabsY: this._commandWindow.y,
            listX: this._listWindow.x,
            detailX: this._statusWindow.x
        };
        this.updateDTState();
        this.updateDTLayout();
    };

    Scene_Synthesis.prototype.createCommandWindow = function () {
        var r = skinRect(this._dtLayout.tabs);
        this._commandWindow = new Window_DTSynthesisCommand(r.x, r.y, r.w);
        this._commandWindow.setHandler('ok', this.onCommandOk.bind(this));
        this._commandWindow.setHandler('cancel', this.onCancelOk.bind(this));
        this.addWindow(this._commandWindow);
    };

    // Detalhes: faz o papel do Window_SynthesisStatus e do
    // Window_SynthesisIngredients (mesmo objeto).
    Scene_Synthesis.prototype.createStatusWindow = function () {
        var r = panelRect(this._dtLayout.detail);
        this._statusWindow = new Window_DTSynthesisDetail(r.x, r.y, r.w, r.h);
        this._statusWindow.setSynthesisScene(this);
        this.addWindow(this._statusWindow);
    };

    Scene_Synthesis.prototype.createListWindow = function () {
        var r = skinRect(this._dtLayout.list);
        var win = new Window_DTSynthesisList(this._commandWindow, r.x, r.y, r.w, r.h);
        win.setHandler('ok', this.onListOk.bind(this));
        win.setHandler('cancel', this.onListCancel.bind(this));
        win.setHelpWindow(this._helpWindow);
        // YEP_ItemSynthesis_DigimonEquip avisa a janela de status por aqui.
        win._statusWindow = this._statusWindow;
        this._listWindow = win;
        this.addWindow(win);
    };

    // Bits no cabecalho; a janela de dinheiro so guarda o valor.
    Scene_Synthesis.prototype.createGoldWindow = function () {
        this._goldWindow = new Window_Gold(0, 0);
        this._goldWindow.hide();
    };

    Scene_Synthesis.prototype.createIngredientsWindow = function () {
        this._ingredientsWindow = this._statusWindow;
        this._listWindow._ingredients = this._statusWindow;
    };

    // Adicionado no fim do create (por cima da lista).
    Scene_Synthesis.prototype.createNumberWindow = function () {
        this._numberWindow = new Window_DTSynthesisNumber();
        this._numberWindow.hide();
        this._numberWindow.setHandler('ok', this.onNumberOk.bind(this));
        this._numberWindow.setHandler('cancel', this.onNumberCancel.bind(this));
    };

    // Popup de quantidade logo abaixo (ou acima) da receita escolhida.
    var _Scene_Synthesis_onListOk = Scene_Synthesis.prototype.onListOk;
    Scene_Synthesis.prototype.onListOk = function () {
        _Scene_Synthesis_onListOk.call(this);
        if (this._numberWindow.active) this.placeDTNumberWindow();
    };

    Scene_Synthesis.prototype.placeDTNumberWindow = function () {
        var win = this._numberWindow;
        var list = this._listWindow;
        var panel = this._dtLayout.list;
        var rect = list.itemRect(Math.max(0, list.index()));
        var rowTop = list.y + list.padding + rect.y;
        var y = rowTop + rect.height - 2;
        if (y + win.height > panel.y + panel.h + 3) y = rowTop - win.height + 2;
        var minY = panel.y - 3;
        var maxY = panel.y + panel.h + 3 - win.height;
        win.x = (this._dtBase ? this._dtBase.listX : list.x) + Math.floor((list.width - win.width) / 2);
        win.y = Math.max(minY, Math.min(maxY, y));
    };

    // O cartao de resultado ja mostra de quem o Digicore saiu: a janela de
    // aviso do YEP_ItemSynthesis_DigimonEquip nao abre.
    Scene_Synthesis.prototype.showUnequipNotice = function () {
    };

    var _Scene_Synthesis_onNumberOk = Scene_Synthesis.prototype.onNumberOk;
    Scene_Synthesis.prototype.onNumberOk = function () {
        var item = this._item;
        var number = this._numberWindow.number();
        var from = fromIngredient(item);
        this._lastUnequipDetails = [];
        _Scene_Synthesis_onNumberOk.call(this);
        if (!item) return;
        var removed = this._lastUnequipDetails || [];
        this._lastUnequipDetails = [];
        this.dtSelectAfterCraft(item);
        this._listWindow.deactivate();
        this._dtResult.start({ item: item, number: number, from: from, removed: removed }, this.onDTResultClose.bind(this));
    };

    // Continua na mesma receita se ainda der; senao, vai para a proxima
    // versao (ex.: o 3.0 que acabou de aparecer).
    Scene_Synthesis.prototype.dtSelectAfterCraft = function (item) {
        var list = this._listWindow;
        var data = list._data || [];
        var index = data.indexOf(item);
        if (index < 0) {
            for (var i = 0; i < data.length; i++) {
                if (usesIngredient(data[i], item)) {
                    index = i;
                    break;
                }
            }
        }
        if (index >= 0) list.select(index);
        else if (list.index() >= data.length) list.select(data.length - 1);
    };

    Scene_Synthesis.prototype.onDTResultClose = function () {
        this._commandWindow.refresh();
        var list = this._listWindow;
        if (list.maxItems() > 0) {
            if (list.index() < 0) list.select(0);
            list.activate();
            list.updateHelp();
        } else {
            list.select(-1);
            this._commandWindow.activate();
        }
    };

    var _Scene_Synthesis_refreshWindows = Scene_Synthesis.prototype.refreshWindows;
    Scene_Synthesis.prototype.refreshWindows = function () {
        _Scene_Synthesis_refreshWindows.call(this);
        this.dtRecountRecipes();
    };

    //-------------------------------------------------------------------------
    // Estado da tela (usado pelos detalhes, cabecalho e rodape)
    //-------------------------------------------------------------------------

    // command / list / number / result
    Scene_Synthesis.prototype.dtMode = function () {
        if (this._dtResult && this._dtResult.isShowing()) return 'result';
        if (this._numberWindow && this._numberWindow.visible) return 'number';
        if (this._listWindow && this._listWindow.active) return 'list';
        return 'command';
    };

    Scene_Synthesis.prototype.dtDetailContext = function () {
        var mode = this.dtMode();
        var list = this._listWindow;
        if (mode === 'number' && this._item) return { mode: 'recipe', item: this._item, index: list.index() };
        if (mode === 'list' || mode === 'result') {
            var item = list.item();
            if (item) return { mode: 'recipe', item: item, index: list.index() };
        }
        return { mode: 'command', symbol: this._commandWindow.currentSymbol(), cmdIndex: this._commandWindow.index() };
    };

    // Total de receitas e quantas ja podem ser feitas, por aba. Contado ao
    // abrir e depois de cada melhoria (nao a cada quadro).
    Scene_Synthesis.prototype.dtRecountRecipes = function () {
        var counts = {};
        CRAFT_SYMBOLS.forEach(function (symbol) {
            var list = recipesFor(symbol);
            counts[symbol] = {
                total: list.length,
                ready: list.filter(function (item) {
                    return canCraft(item, 1);
                }).length
            };
        });
        this._dtCounts = counts;
    };

    Scene_Synthesis.prototype.dtRecipeCounts = function (symbol) {
        if (!this._dtCounts) this.dtRecountRecipes();
        return this._dtCounts[symbol] || { total: 0, ready: 0 };
    };

    Scene_Synthesis.prototype.dtCommandBadge = function (symbol) {
        if (!isCraftSymbol(symbol)) return '';
        var n = this.dtRecipeCounts(symbol).total;
        return n > 0 ? String(n) : '';
    };

    Scene_Synthesis.prototype.dtCategorySymbol = function () {
        var symbol = this._listWindow ? this._listWindow._categorySymbol : null;
        return isCraftSymbol(symbol) ? symbol : 'armor';
    };

    //-------------------------------------------------------------------------
    // Visual
    //-------------------------------------------------------------------------

    Scene_Synthesis.prototype.createDTBackground = function () {
        this._dtDimmer = UI.createMenuBackdrop();
        this.addChildAt(this._dtDimmer, this.getChildIndex(this._windowLayer));
    };

    Scene_Synthesis.prototype.createDTHeader = function () {
        var scene = this;
        this._dtHeader = new UI.Window_DTMenuHeader(16, 12, Graphics.boxWidth - 32, HEADER_H, {
            icon: headerIcon(),
            tag: 'D-TERMINAL · SÍNTESE',
            title: _title,
            subtitle: function () {
                return scene.dtHeaderSubtitle();
            },
            right: function () {
                return scene.dtHeaderRight();
            }
        });
        this.addChildAt(this._dtHeader, this.getChildIndex(this._windowLayer));
    };

    Scene_Synthesis.prototype.dtHeaderSubtitle = function () {
        var mode = this.dtMode();
        if (mode === 'result') return 'Melhoria concluída';
        if (mode === 'number' && this._item) return 'Melhorar ' + displayName(this._item) + '  ·  quantos?';
        var counts = this.dtRecipeCounts(this.dtCategorySymbol());
        if (counts.total === 0) return 'Nada para melhorar no momento';
        return recipeCountText(counts.total) + '  ·  ' + readyText(counts.ready);
    };

    Scene_Synthesis.prototype.dtHeaderRight = function () {
        var lines = [{ text: fmt($gameParty.gold()), icon: _currencyIcon }];
        var symbol = this.dtCategorySymbol();
        var label = craftedLabel(symbol);
        var counts = craftedCounts(symbol);
        if (label && counts) lines.push({ text: label + ': ' + counts.done + '/' + counts.total });
        return lines;
    };

    Scene_Synthesis.prototype.updateDTHeader = function () {
        var key = this.dtHeaderSubtitle() + '|' + $gameParty.gold() + '|' + this.dtCategorySymbol() + '|' +
            $gameSystem.synthedArmors().length + '|' + $gameSystem.synthedItems().length + '|' + $gameSystem.synthedWeapons().length;
        if (key === this._dtHeaderKey) return;
        this._dtHeaderKey = key;
        this._dtHeader.refresh();
    };

    // Barra fina no rodape com um ponto piscando e a dica de controles.
    Scene_Synthesis.prototype.createDTFooter = function () {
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

    Scene_Synthesis.prototype.setDTHint = function (text, color) {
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

    Scene_Synthesis.prototype.dtHintText = function () {
        switch (this.dtMode()) {
        case 'list':
            return 'Cima / Baixo: escolher      Confirmar: melhorar      Cancelar: voltar';
        case 'number':
            return 'Esq./Dir.: -1/+1      Cima/Baixo: +10/-10      Confirmar: melhorar      Cancelar: voltar';
        case 'result':
            return 'Confirmar: continuar';
        default:
            return 'Esq. / Dir.: escolher      Confirmar: abrir      Cancelar: sair';
        }
    };

    // Cartao de resultado e o fundo escurecido atras dele, por cima de tudo.
    Scene_Synthesis.prototype.createDTResult = function () {
        var bmp = new Bitmap(Graphics.boxWidth, Graphics.boxHeight);
        bmp.fillAll('rgba(2, 6, 16, 0.58)');
        this._dtResultDim = new Sprite(bmp);
        this._dtResultDim.visible = false;
        this.addChild(this._dtResultDim);
        this._dtResult = new Window_DTSynthesisResult();
        this._dtResult.setDimmer(this._dtResultDim);
        this.addChild(this._dtResult);
    };

    // Linha de varredura descendo pela tela ao abrir (como no D-Terminal).
    Scene_Synthesis.prototype.createDTScanline = function () {
        var bmp = new Bitmap(Graphics.boxWidth, 24);
        bmp.gradientFillRect(0, 0, bmp.width, 12, 'rgba(79, 216, 255, 0)', 'rgba(79, 216, 255, 0.35)', true);
        bmp.gradientFillRect(0, 12, bmp.width, 12, 'rgba(79, 216, 255, 0.35)', 'rgba(79, 216, 255, 0)', true);
        this._dtScanline = new Sprite(bmp);
        this._dtScanline.opacity = 0;
        this.addChild(this._dtScanline);
    };

    var _Scene_Synthesis_update = Scene_Synthesis.prototype.update;
    Scene_Synthesis.prototype.update = function () {
        _Scene_Synthesis_update.call(this);
        if (!this._dtHeader) return;
        this._dtFrame++;
        if (this._dtOutro !== null) {
            this.updateDTOutro();
        } else {
            this.updateDTState();
            this.updateDTLayout();
        }
        this.updateDTHeader();
        this.setDTHint(this.dtHintText());
        this._dtFooterDot.opacity = (110 + (Math.sin(Graphics.frameCount / 10) + 1) / 2 * 145) * this._dtFade;
    };

    // Quem aparece em cada momento: os metodos do YEP escondem/mostram a
    // janela de ingredientes (que aqui e o painel de detalhes).
    Scene_Synthesis.prototype.updateDTState = function () {
        var mode = this.dtMode();
        this._helpWindow.visible = false;
        this._statusWindow.visible = true;
        this._listWindow.setSelectionVisible(mode !== 'command');
    };

    // Entrada: cabecalho em fade, abas descendo, lista pela esquerda e
    // detalhes pela direita.
    Scene_Synthesis.prototype.updateDTLayout = function () {
        var f = this._dtFrame;
        var base = this._dtBase;
        if (!base) return;
        var e0 = ease(f / 14);
        var e1 = ease((f - 3) / 16);
        var e2 = ease((f - 6) / 18);
        var e3 = ease((f - 9) / 18);
        this._dtHeader.alpha = e0;
        this._dtFooter.opacity = 255 * e0;
        this._dtFade = e0;
        this._commandWindow.y = base.tabsY - Math.round((1 - e1) * 20);
        this._commandWindow.alpha = e1;
        this._listWindow.x = base.listX - Math.round((1 - e2) * 40);
        this._listWindow.alpha = e2;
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
    var _Scene_Synthesis_stop = Scene_Synthesis.prototype.stop;
    Scene_Synthesis.prototype.stop = function () {
        _Scene_Synthesis_stop.call(this);
        this.startDTOutro();
    };

    var _Scene_Synthesis_isBusy = Scene_Synthesis.prototype.isBusy;
    Scene_Synthesis.prototype.isBusy = function () {
        var outro = this._dtOutro !== null && this._dtOutro !== undefined && this._dtOutro < OUTRO_FRAMES;
        return outro || _Scene_Synthesis_isBusy.call(this);
    };

    Scene_Synthesis.prototype.startDTOutro = function () {
        if (!this._dtHeader || this._dtOutro !== null) return;
        this._dtOutro = 0;
        var from = { header: this._dtHeader.alpha, windows: [] };
        this._windowLayer.children.forEach(function (win) {
            if (win.deactivate) win.deactivate();
            from.windows.push({ win: win, x: win.x, y: win.y, alpha: win.alpha });
        });
        this._dtOutroFrom = from;
    };

    // Detalhes e popup saem primeiro, depois lista e abas e por fim
    // cabecalho, rodape e fundo, com a varredura subindo pela tela.
    Scene_Synthesis.prototype.updateDTOutro = function () {
        var f = Math.min(++this._dtOutro, OUTRO_FRAMES);
        var from = this._dtOutroFrom;
        var kSide = 1 - ease(f / 10);
        var kList = 1 - ease((f - 3) / 11);
        var kAll = 1 - ease((f - 6) / (OUTRO_FRAMES - 6));
        var scene = this;
        from.windows.forEach(function (e) {
            var win = e.win;
            if (win === scene._listWindow) {
                win.x = e.x - Math.round((1 - kList) * 40);
                win.alpha = e.alpha * kList;
            } else if (win === scene._statusWindow) {
                win.x = e.x + Math.round((1 - kSide) * 40);
                win.alpha = e.alpha * kSide;
            } else if (win === scene._commandWindow) {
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

    window.Window_DTSynthesisCommand = Window_DTSynthesisCommand;
    window.Window_DTSynthesisList = Window_DTSynthesisList;
    window.Window_DTSynthesisDetail = Window_DTSynthesisDetail;
    window.Window_DTSynthesisNumber = Window_DTSynthesisNumber;
    window.Window_DTSynthesisResult = Window_DTSynthesisResult;
})();
