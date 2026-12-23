//=============================================================================
// DT_CardGame.js
//=============================================================================
/*:
 * @plugindesc v1.0 Card game do TMCard no Visual DigiTati: editor de deck,
 * escolha de deck e duelo. Requer TMCard, DT_DTerminal e DT_MainMenu acima.
 * @author Walter
 *
 * @param Enable Deck Edit
 * @text Ativar editor de deck
 * @type boolean
 * @on Visual DigiTati
 * @off Tela original do TMCard
 * @default true
 *
 * @param Enable Deck Select
 * @text Ativar escolha de deck
 * @type boolean
 * @on Visual DigiTati
 * @off Tela original do TMCard
 * @default true
 *
 * @param Enable Duel
 * @text Ativar duelo
 * @type boolean
 * @on Visual DigiTati
 * @off Tela original do TMCard
 * @default true
 *
 * @param Default Card Style
 * @text Visual das cartas (inicial)
 * @type select
 * @option DigiTati
 * @value 0
 * @option Classico
 * @value 1
 * @desc Valor inicial da opcao "Visual das cartas". O jogador troca na
 * tela de Opcoes.
 * @default 0
 *
 * @param Option Name
 * @text Nome da opcao
 * @default Visual das cartas
 *
 * @param Style Names
 * @text Nomes dos visuais
 * @desc DigiTati|Classico, como aparecem na tela de Opcoes.
 * @default DigiTati|Clássico
 *
 * @param Deck Edit Icon
 * @text Icone do editor de deck
 * @type number
 * @desc Vazio = o icone do comando "deckEdit" no DT_MainMenu (Command Icons).
 * @default
 *
 * @param Duel Icon
 * @text Icone da escolha de deck
 * @type number
 * @default 914
 *
 * @param Rename Icon
 * @text Icone de renomear
 * @type number
 * @desc Icone da opcao "Renomear" do editor de deck.
 * @default 3078
 *
 * @param Edit Cards Icon
 * @text Icone de editar cartas
 * @type number
 * @desc Vazio = o mesmo icone do cabecalho do editor de deck.
 * @default
 *
 * @param Deck Name Max
 * @text Tamanho maximo do nome
 * @type number
 * @min 1
 * @desc Mesmo limite dos eventos que renomeiam o deck (InputForm max=16).
 * @default 16
 *
 * @param Element Names
 * @text Nomes dos atributos
 * @desc Separados por espaco, na ordem do <cardElement> (0, 1, 2...).
 * @default Vacina Vírus Data
 *
 * @param Element Colors
 * @text Cores dos atributos
 * @desc Separadas por espaco, na mesma ordem dos nomes.
 * @default #ff8a65 #c49bff #7dffa8
 *
 * @param Item Name
 * @text Nome do tipo item
 * @default Item
 *
 * @param Item Color
 * @text Cor das cartas de item
 * @default #ff8ad8
 *
 * @param Rarity Colors
 * @text Cores das raridades
 * @desc Separadas por espaco, na ordem do <cardRare> (Comum, Incomum...).
 * @default #9fb3c8 #4fd8ff #ffc440 #ff8ad8
 *
 * @param State Names
 * @text Nomes dos estados
 * @desc numero=nome separados por ";" (estados do duelo do TMCard).
 * @default 1=Passiva desativada; 2=Fúria; 3=Maldição; 4=Regeneração; 5=Veneno; 6=Frenesi; 7=Medo
 *
 * @param Grade Names
 * @text Notas da vitoria
 * @desc Valores 0..5 da variavel de nota do TMCard (vnBattleGrade).
 * @default SS S A B C D
 *
 * @param Empty Skills
 * @text Habilidades vazias
 * @desc IDs de habilidade que significam "sem habilidade", separados
 * por espaco.
 * @default 1721
 *
 * @help
 * ============================================================================
 * Card game no Visual DigiTati
 * ============================================================================
 *
 * So muda o visual. Regras, sorteio de quem comeca, habilidades e as
 * variaveis de resultado (vnResult, vitorias, derrotas, nota...) continuam
 * vindo do TMCard.
 *
 *   Editor de deck   Lista de decks com custo e prontidao. Confirmar abre
 *                    "Editar cartas" (as posicoes viram cartas e a colecao
 *                    aparece embaixo, com os detalhes a direita) e
 *                    "Renomear" (digita o nome; Enter confirma, Esc
 *                    cancela). O nome vai para a variavel do parametro
 *                    deckNames do TMCard (\v[616]...), a mesma dos eventos
 *                    com InputForm.
 *                    Filtro da colecao (faixa acima dela): Esq./Dir. trocam
 *                    o atributo (Todas / Vacina / Virus / Data); o custo
 *                    (Todos / Cabe no deck / 2, 3...) troca com o clique.
 *                    O filtro fica lembrado ate fechar o jogo.
 *   Escolha de deck  Decks a esquerda, o deck escolhido e o adversario
 *                    a direita.
 *   Duelo            Fundo escurecido, cartas com HP/ATK/estados embaixo,
 *                    turno no topo, seta de quem ataca, painel de
 *                    mensagens (OK avanca, como antes) e selo do resultado.
 *
 * Opcao "Visual das cartas" (tela de Opcoes): DigiTati (carta desenhada pelo
 * jogo, so com a arte card_<id>) ou Classico (imagens c_back/c_frame/c_rare
 * do TMCard). Vale para as tres telas e para a revelacao do DT_CardRewards.
 *
 * As classes do TMCard ficam dentro da IIFE dele. Este plugin troca as cenas
 * no SceneManager.goto (pelo nome da classe) por subclasses delas, sem editar
 * o TMCard. Se algo der errado, desligue o "Ativar ..." da tela.
 *
 * Deve ficar abaixo do TMCard, DT_DTerminal e DT_MainMenu.
 */

(function () {
    'use strict';

    var UI = window.DTUI;
    if (!UI || !UI.Window_DTMenuHeader || !UI.createMenuBackdrop) {
        console.error('DT_CardGame: DT_DTerminal e DT_MainMenu precisam estar acima deste plugin.');
        return;
    }
    if (!window.TMPlugin || !window.TMPlugin.Card) {
        console.error('DT_CardGame: o TMCard precisa estar acima deste plugin.');
        return;
    }

    var TM = window.TMPlugin.Card;
    var params = PluginManager.parameters('DT_CardGame');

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

    function splitWords(text) {
        return String(text).split(/\s+/).filter(Boolean);
    }

    var STYLE_DIGITATI = 0;
    var STYLE_CLASSIC = 1;
    var OPTION_SYMBOL = 'dtCardStyle';

    var _enableDeckEdit = paramBool('Enable Deck Edit', true);
    var _enableDeckSelect = paramBool('Enable Deck Select', true);
    var _enableDuel = paramBool('Enable Duel', true);
    var _defaultStyle = paramNumber('Default Card Style', 0) === 1 ? STYLE_CLASSIC : STYLE_DIGITATI;
    var _optionName = paramText('Option Name', 'Visual das cartas');
    var _styleNames = paramText('Style Names', 'DigiTati|Clássico').split('|');
    var _deckEditIcon = paramNumber('Deck Edit Icon', 0);
    var _duelIcon = paramNumber('Duel Icon', 914);
    var _renameIcon = paramNumber('Rename Icon', 3078);
    var _editCardsIcon = paramNumber('Edit Cards Icon', 0);
    var _deckNameMax = Math.max(1, paramNumber('Deck Name Max', 16));
    var _elementNames = splitWords(paramText('Element Names', 'Vacina Vírus Data'));
    var _elementColors = splitWords(paramText('Element Colors', '#ff8a65 #c49bff #7dffa8'));
    var _itemName = paramText('Item Name', 'Item');
    var _itemColor = paramText('Item Color', '#ff8ad8');
    var _rarityColors = splitWords(paramText('Rarity Colors', '#9fb3c8 #4fd8ff #ffc440 #ff8ad8'));
    var _stateNames = parsePairs(paramText('State Names', '1=Passiva desativada; 2=Fúria; 3=Maldição; 4=Regeneração; 5=Veneno; 6=Frenesi; 7=Medo'));
    var _gradeNames = splitWords(paramText('Grade Names', 'SS S A B C D'));
    var _emptySkills = splitWords(paramText('Empty Skills', '1721')).map(Number);
    var _menuIcons = parsePairs(PluginManager.parameters('DT_MainMenu')['Command Icons'] || '');

    var HEADER_H = 84;      // mesmo cabecalho do menu principal
    var FOOTER_H = 30;
    var EDGE = 25;
    var GAP = 8;
    var INTRO_FRAMES = 32;
    var OUTRO_FRAMES = 18;
    var GOOD = '#9dffb0';
    var SKILL_COLOR = '#c49bff';
    var CHIP_FILL = 'rgba(255, 255, 255, 0.05)';
    var CHIP_STROKE = 'rgba(255, 255, 255, 0.08)';
    var CHIP_FILL_ON = 'rgba(79, 216, 255, 0.20)';
    var POWER_SOFT = 'rgba(255, 122, 122, 0.45)';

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

    function stripCodes(text) {
        return String(text || '').replace(/\\[A-Za-z]+\[[^\]]*\]/g, '').replace(/\\[{}]/g, '').trim();
    }

    function hexToRgba(hex, alpha) {
        var m = /^#?([0-9a-f]{6})$/i.exec(String(hex).trim());
        if (!m) return hex;
        var n = parseInt(m[1], 16);
        return 'rgba(' + Math.floor(n / 65536) + ', ' + (Math.floor(n / 256) % 256) + ', ' + (n % 256) + ', ' + alpha + ')';
    }

    // Reduz a fonte ate o texto caber (sem passar de min).
    function fitFont(bitmap, text, maxWidth, size, min) {
        size = Math.round(size);
        bitmap.fontSize = size;
        while (size > min && bitmap.measureTextWidth(text) > maxWidth) {
            size--;
            bitmap.fontSize = size;
        }
    }

    // Quebra o texto em linhas que cabem em maxWidth (fonte atual do bitmap).
    // Respeita as quebras de linha que ja existem no texto.
    function wrapLines(bitmap, text, maxWidth) {
        var lines = [];
        String(text).split('\n').forEach(function (paragraph) {
            var current = '';
            paragraph.split(/\s+/).forEach(function (word) {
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
        });
        return lines;
    }

    function roundRectPath(ctx, x, y, w, h, r) {
        // Estilo Digivice (DT_DTerminal): cantos cortados no lugar das curvas.
        var dtui = window.DTUI;
        if (dtui && dtui.isDigivice && dtui.isDigivice()) {
            dtui.shapePath(ctx, x, y, w, h, Math.max(0, Math.min(r, w / 2, h / 2)));
            return;
        }
        r = Math.max(0, Math.min(r, w / 2, h / 2));
        ctx.beginPath();
        ctx.moveTo(x + r, y);
        ctx.lineTo(x + w - r, y);
        ctx.quadraticCurveTo(x + w, y, x + w, y + r);
        ctx.lineTo(x + w, y + h - r);
        ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
        ctx.lineTo(x + r, y + h);
        ctx.quadraticCurveTo(x, y + h, x, y + h - r);
        ctx.lineTo(x, y + r);
        ctx.quadraticCurveTo(x, y, x + r, y);
        ctx.closePath();
    }

    function drawDot(bitmap, cx, cy, r, fill, stroke) {
        var ctx = bitmap._context;
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        if (fill) {
            ctx.fillStyle = fill;
            ctx.fill();
        }
        if (stroke) {
            ctx.strokeStyle = stroke;
            ctx.lineWidth = 1.5;
            ctx.stroke();
        }
        ctx.restore();
        bitmap._setDirty();
    }

    function drawDashedRoundRect(bitmap, x, y, w, h, r, color, dash) {
        var ctx = bitmap._context;
        ctx.save();
        roundRectPath(ctx, x, y, w, h, r);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.03)';
        ctx.fill();
        ctx.setLineDash(dash || [6, 4]);
        ctx.strokeStyle = color;
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.restore();
        bitmap._setDirty();
    }

    function drawPlus(bitmap, cx, cy, size, color) {
        var t = Math.max(2, Math.round(size / 6));
        bitmap.fillRect(Math.round(cx - size / 2), Math.round(cy - t / 2), size, t, color);
        bitmap.fillRect(Math.round(cx - t / 2), Math.round(cy - size / 2), t, size, color);
    }

    // Seta "play" (triangulo) apontando para dir (1 = direita, -1 = esquerda).
    function drawTriangle(bitmap, cx, cy, size, dir, color) {
        var ctx = bitmap._context;
        ctx.save();
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(cx - size / 2 * dir, cy - size / 2);
        ctx.lineTo(cx + size / 2 * dir, cy);
        ctx.lineTo(cx - size / 2 * dir, cy + size / 2);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
        bitmap._setDirty();
    }

    // Selo com rotulo a esquerda e valor a direita.
    function drawChip(bitmap, x, y, w, h, label, value, valueColor) {
        UI.fillRoundRect(bitmap, x, y, w, h, 8, CHIP_FILL, CHIP_STROKE, 1);
        bitmap.fontSize = 13;
        bitmap.textColor = UI.MUTED;
        bitmap.drawText(label, x + 10, y, w - 20, h);
        bitmap.fontSize = 16;
        bitmap.textColor = valueColor || '#ffffff';
        bitmap.drawText(String(value), x + 10, y, w - 20, h, 'right');
    }

    function pillStyle(color) {
        return { fill: hexToRgba(color, 0.16), stroke: color, color: color };
    }

    function drawStylePill(bitmap, text, x, y, h, color, fontSize, alignRight) {
        var s = pillStyle(color);
        return UI.drawPill(bitmap, text, x, y, h, s.fill, s.stroke, s.color, fontSize, alignRight);
    }

    // Cantoneiras como sprite filho de uma janela (acompanham a janela).
    function attachCorners(win, color) {
        var sprite = new Sprite(new Bitmap(Math.max(1, win.width), Math.max(1, win.height)));
        UI.drawCorners(sprite.bitmap, 4, 4, win.width - 8, win.height - 8, 12, color || UI.ACCENT);
        win.addChild(sprite);
        win._dtCorners = sprite;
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

    // Nome do deck: o parametro deckNames do TMCard aponta para variaveis
    // (\v[616]...). Renomear grava nelas, como os eventos com InputForm; so
    // se o nome do parametro for texto fixo ele fica no $gameSystem.
    function deckNameVariable(index) {
        var m = /^\\v\[(\d+)\]$/i.exec(String(TM.DeckNames[index] || '').trim());
        return m ? Number(m[1]) : 0;
    }

    function defaultDeckName(index) {
        return 'Deck ' + (index + 1);
    }

    function setDeckName(index, name) {
        name = String(name || '').replace(/\\/g, '').trim().slice(0, _deckNameMax);
        if (!name) name = defaultDeckName(index);
        var varId = deckNameVariable(index);
        if (varId > 0) {
            $gameVariables.setValue(varId, name);
        } else {
            $gameSystem._dtDeckNames = $gameSystem._dtDeckNames || {};
            $gameSystem._dtDeckNames[index] = name;
        }
    }

    function deckName(index) {
        var custom = $gameSystem._dtDeckNames;
        if (custom && custom[index] && !deckNameVariable(index)) return custom[index];
        var raw = TM.DeckNames[index] || '';
        var text = String(raw).replace(/\\v\[(\d+)\]/gi, function (all, id) {
            return $gameVariables.value(Number(id));
        }).replace(/\\n\[(\d+)\]/gi, function (all, id) {
            var actor = $gameActors.actor(Number(id));
            return actor ? actor.name() : '';
        });
        text = stripCodes(text);
        return text || defaultDeckName(index);
    }

    // A fonte do jogo nao tem o "º": "Posição 1".
    function positionLabel(index) {
        return 'Posição ' + (TM.PositionNames[index] || String(index + 1));
    }

    function paramName(index, fallback) {
        return (TM.ParamNames && TM.ParamNames[index]) || fallback;
    }

    function itemParamName(index, fallback) {
        return (TM.ItemCardParamNames && TM.ItemCardParamNames[index]) || fallback;
    }

    //=========================================================================
    // Opcao "Visual das cartas" (DigiTati / Classico), gravada no config
    //=========================================================================

    ConfigManager[OPTION_SYMBOL] = _defaultStyle;

    var _ConfigManager_makeData = ConfigManager.makeData;
    ConfigManager.makeData = function () {
        var config = _ConfigManager_makeData.call(this);
        config[OPTION_SYMBOL] = this[OPTION_SYMBOL];
        return config;
    };

    var _ConfigManager_applyData = ConfigManager.applyData;
    ConfigManager.applyData = function (config) {
        _ConfigManager_applyData.call(this, config);
        var value = Number(config[OPTION_SYMBOL]);
        this[OPTION_SYMBOL] = value === STYLE_CLASSIC || value === STYLE_DIGITATI ? value : _defaultStyle;
    };

    var _Window_Options_addGeneralOptions = Window_Options.prototype.addGeneralOptions;
    Window_Options.prototype.addGeneralOptions = function () {
        _Window_Options_addGeneralOptions.call(this);
        this.addCommand(_optionName, OPTION_SYMBOL);
    };

    var _Window_Options_statusText = Window_Options.prototype.statusText;
    Window_Options.prototype.statusText = function (index) {
        if (this.commandSymbol(index) === OPTION_SYMBOL) {
            var value = this.getConfigValue(OPTION_SYMBOL) === STYLE_CLASSIC ? STYLE_CLASSIC : STYLE_DIGITATI;
            return _styleNames[value] || (value === STYLE_CLASSIC ? 'Clássico' : 'DigiTati');
        }
        return _Window_Options_statusText.call(this, index);
    };

    function toggleCardStyle(win) {
        var value = win.getConfigValue(OPTION_SYMBOL) === STYLE_CLASSIC ? STYLE_DIGITATI : STYLE_CLASSIC;
        win.changeValue(OPTION_SYMBOL, value);
    }

    ['processOk', 'cursorRight', 'cursorLeft'].forEach(function (method) {
        var base = Window_Options.prototype[method];
        Window_Options.prototype[method] = function () {
            if (this.commandSymbol(this.index()) === OPTION_SYMBOL) {
                toggleCardStyle(this);
                return;
            }
            base.apply(this, arguments);
        };
    });

    function cardStyle() {
        return ConfigManager[OPTION_SYMBOL] === STYLE_CLASSIC ? 'classic' : 'digitati';
    }

    //=========================================================================
    // Dados da carta (metas do item, como o TMCard le)
    //=========================================================================

    function metaNumber(item, key) {
        var value = item && item.meta ? item.meta[key] : undefined;
        if (value === undefined || value === true) return 0;
        return Number(value) || 0;
    }

    function isCardItem(item) {
        return !!(item && item.meta && item.meta.cardCost !== undefined);
    }

    function cardSkill(id) {
        var skill = $dataSkills[id];
        if (!skill || _emptySkills.indexOf(id) >= 0) return null;
        var name = String(skill.name || '').trim();
        if (!name || /^-+$/.test(name)) return null;
        return skill;
    }

    function cardData(id) {
        var item = $dataItems[Math.abs(Number(id) || 0)];
        if (!isCardItem(item)) return null;
        var type = metaNumber(item, 'cardType');
        var image = item.meta.cardImage && item.meta.cardImage !== true ? String(item.meta.cardImage).trim() : '';
        return {
            id: item.id,
            item: item,
            name: String(item.name || '').trim(),
            cost: metaNumber(item, 'cardCost'),
            hp: metaNumber(item, 'cardHp'),
            atk: metaNumber(item, 'cardAtk'),
            type: type,
            element: metaNumber(item, 'cardElement'),
            rare: metaNumber(item, 'cardRare'),
            isItem: type === 4,
            unitSkill: cardSkill(metaNumber(item, 'unitSkill')),
            partySkill: cardSkill(metaNumber(item, 'partySkill')),
            image: image || 'card_' + item.id
        };
    }

    function attributeName(data) {
        if (!data) return '';
        if (data.isItem) return _itemName;
        return _elementNames[data.element] || '';
    }

    function attributeColor(data) {
        if (!data) return UI.MUTED;
        if (data.isItem) return _itemColor;
        return _elementColors[data.element] || UI.ACCENT;
    }

    function attributeIcon(data) {
        if (!data) return 0;
        if (data.isItem) return TM.TypeIcons[4] || 0;
        return TM.ElementIcons[data.element] || 0;
    }

    function rarityName(rare) {
        return (TM.RareNames && TM.RareNames[rare]) || '';
    }

    function rarityColor(rare) {
        return _rarityColors[rare] || UI.MUTED;
    }

    // Triangulo de tipos do TMCard (applyTypeBonus): 0 > 1 > 2 > 0.
    function typeBeats(a, b) {
        return (a === 0 && b === 1) || (a === 1 && b === 2) || (a === 2 && b === 0);
    }

    function skillLabels(data) {
        if (data && data.isItem) return [itemParamName(1, 'Básico'), itemParamName(2, 'Especial')];
        return [paramName(7, 'Ativa'), paramName(8, 'Passiva')];
    }

    function hpLabel(data) {
        return data && data.isItem ? itemParamName(0, 'Recarga') : paramName(3, 'HP');
    }

    function atkLabel() {
        return String(paramName(4, 'ATK')).toUpperCase();
    }

    //=========================================================================
    // Renderizador de cartas — DigiTati (desenhada aqui) ou Classico (as
    // imagens do TMCard). Cada face e desenhada no tamanho final, em cache,
    // e preenchida quando as imagens terminam de carregar.
    //=========================================================================

    var _faceCache = {};
    var _boundsCache = {};

    function clearFaceCache() {
        _faceCache = {};
    }

    function loadPicture(name) {
        return ImageManager.loadPicture(name);
    }

    function whenReady(bitmaps, callback) {
        var done = false;
        function check() {
            if (done) return;
            for (var i = 0; i < bitmaps.length; i++) {
                if (!bitmaps[i].isReady()) return;
            }
            done = true;
            callback();
        }
        bitmaps.forEach(function (bitmap) {
            if (!bitmap.isReady()) bitmap.addLoadListener(check);
        });
        check();
    }

    function classicSources(data) {
        var list = [];
        if (data.isItem) {
            list.push(loadPicture('c_back_i'), loadPicture('c_frame_i'));
        } else {
            list.push(loadPicture('c_back_' + data.type), loadPicture('c_frame_' + data.element));
        }
        list.push(loadPicture('c_rare_' + data.rare));
        return list;
    }

    function faceSources(data, style) {
        var list = [loadPicture(data.image), ImageManager.loadSystem('IconSet')];
        if (style === 'classic' && TM.UseAutoText) list = list.concat(classicSources(data));
        return list;
    }

    function faceBitmap(cardId, w, h) {
        w = Math.max(8, Math.round(w));
        h = Math.max(8, Math.round(h));
        var data = cardData(cardId);
        if (!data) return emptyBitmap(w, h, '');
        var style = cardStyle();
        var key = style + ':' + data.id + ':' + w + 'x' + h;
        if (_faceCache[key]) return _faceCache[key];
        var bitmap = new Bitmap(w, h);
        bitmap.smooth = true;
        bitmap._dtReady = false;
        _faceCache[key] = bitmap;
        whenReady(faceSources(data, style), function () {
            bitmap.clear();
            if (style === 'classic') {
                drawClassicFace(bitmap, data);
            } else {
                drawDigiTatiFace(bitmap, data);
            }
            bitmap._dtReady = true;
        });
        return bitmap;
    }

    function isFaceReady(cardId, w, h) {
        return !!faceBitmap(cardId, w || 192, h || 288)._dtReady;
    }

    function reserveFace(cardId, w, h) {
        faceBitmap(cardId, w || 192, h || 288);
    }

    // Posicao vazia: contorno tracejado com "+" e o rotulo.
    function emptyBitmap(w, h, label) {
        w = Math.max(8, Math.round(w));
        h = Math.max(8, Math.round(h));
        var key = 'empty:' + w + 'x' + h + ':' + label;
        if (_faceCache[key]) return _faceCache[key];
        var bitmap = new Bitmap(w, h);
        bitmap.smooth = true;
        var r = Math.max(4, Math.round(w * 0.07));
        drawDashedRoundRect(bitmap, 1.5, 1.5, w - 3, h - 3, r, 'rgba(159, 179, 200, 0.55)', h < 70 ? [3, 3] : [6, 4]);
        var size = Math.max(6, Math.round(Math.min(w, h) * 0.22));
        var cy = label && h >= 90 ? h / 2 - 8 : h / 2;
        drawPlus(bitmap, w / 2, cy, size, 'rgba(159, 179, 200, 0.70)');
        if (label && h >= 90) {
            fitFont(bitmap, label, w - 8, Math.max(11, Math.round(w * 0.13)), 9);
            bitmap.textColor = UI.MUTED;
            bitmap.outlineWidth = 0;
            bitmap.drawText(label, 4, cy + size / 2 + 4, w - 8, 20, 'center');
        }
        bitmap._dtReady = true;
        _faceCache[key] = bitmap;
        return bitmap;
    }

    // Verso: DigiTati desenhado; Classico = card_0 do TMCard.
    function backBitmap(w, h) {
        w = Math.max(8, Math.round(w));
        h = Math.max(8, Math.round(h));
        var style = cardStyle();
        var key = 'back:' + style + ':' + w + 'x' + h;
        if (_faceCache[key]) return _faceCache[key];
        var bitmap = new Bitmap(w, h);
        bitmap.smooth = true;
        bitmap._dtReady = false;
        _faceCache[key] = bitmap;
        if (style === 'classic') {
            var source = loadPicture('card_0');
            whenReady([source], function () {
                bitmap.blt(source, 0, 0, source.width, source.height, 0, 0, w, h);
                bitmap._dtReady = true;
            });
        } else {
            drawDigiTatiBack(bitmap);
            bitmap._dtReady = true;
        }
        return bitmap;
    }

    // Retangulo dos pixels visiveis da arte (as artes tem margem
    // transparente). A arte e encaixada por ele, sem cortar o Digimon.
    function artBounds(art) {
        var key = art.url || art._url || '';
        if (key && _boundsCache[key]) return _boundsCache[key];
        var w = art.width;
        var h = art.height;
        var bounds = { x: 0, y: 0, w: w, h: h };
        try {
            var pixels = art._context.getImageData(0, 0, w, h).data;
            var minX = w;
            var minY = h;
            var maxX = -1;
            var maxY = -1;
            for (var y = 0; y < h; y++) {
                for (var x = 0; x < w; x++) {
                    if (pixels[(y * w + x) * 4 + 3] > 24) {
                        if (x < minX) minX = x;
                        if (x > maxX) maxX = x;
                        if (y < minY) minY = y;
                        if (y > maxY) maxY = y;
                    }
                }
            }
            if (maxX >= minX && maxY >= minY) {
                bounds = { x: minX, y: minY, w: maxX - minX + 1, h: maxY - minY + 1 };
            }
        } catch (e) {
            // Sem acesso aos pixels: usa a imagem inteira.
        }
        if (key) _boundsCache[key] = bounds;
        return bounds;
    }

    function drawArtFit(ctx, art, x, y, w, h) {
        if (!art || !art.isReady() || art.width <= 1) return;
        var b = artBounds(art);
        var scale = Math.min(w / b.w, h / b.h);
        var dw = b.w * scale;
        var dh = b.h * scale;
        ctx.save();
        ctx.imageSmoothingEnabled = scale < 1;
        ctx.drawImage(art._canvas, b.x, b.y, b.w, b.h, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
        ctx.restore();
    }

    function drawIconOn(bitmap, iconIndex, x, y, w, h) {
        if (!iconIndex) return;
        var icons = ImageManager.loadSystem('IconSet');
        var pw = Window_Base._iconWidth;
        var ph = Window_Base._iconHeight;
        bitmap.blt(icons, iconIndex % 16 * pw, Math.floor(iconIndex / 16) * ph, pw, ph, Math.round(x), Math.round(y), Math.round(w), Math.round(h || w));
    }

    function cardShell(bitmap, data, r, lineWidth) {
        var w = bitmap.width;
        var h = bitmap.height;
        var ctx = bitmap._context;
        var grad = ctx.createLinearGradient(0, 0, 0, h);
        grad.addColorStop(0, '#13233f');
        grad.addColorStop(1, '#070d1b');
        var inset = lineWidth / 2 + 1;
        // Lendaria: brilho extra em volta da borda.
        if (data && data.rare >= 3) {
            UI.fillRoundRect(bitmap, 1, 1, w - 2, h - 2, r + 1, null, hexToRgba(rarityColor(data.rare), 0.55), lineWidth + 2);
        }
        UI.fillRoundRect(bitmap, inset, inset, w - inset * 2, h - inset * 2, r, grad, attributeColor(data), lineWidth);
    }

    function drawArtWindow(bitmap, data, x, y, w, h, r) {
        var ctx = bitmap._context;
        var color = attributeColor(data);
        ctx.save();
        roundRectPath(ctx, x, y, w, h, r);
        var grad = ctx.createRadialGradient(x + w / 2, y + h * 0.55, 2, x + w / 2, y + h * 0.55, Math.max(w, h) * 0.7);
        grad.addColorStop(0, hexToRgba(color, 0.32));
        grad.addColorStop(1, 'rgba(6, 12, 26, 0.96)');
        ctx.fillStyle = grad;
        ctx.fill();
        ctx.clip();
        var step = Math.max(6, Math.round(w / 12));
        ctx.fillStyle = 'rgba(79, 216, 255, 0.06)';
        for (var gx = x + step; gx < x + w; gx += step) ctx.fillRect(Math.round(gx), y, 1, h);
        for (var gy = y + step; gy < y + h; gy += step) ctx.fillRect(x, Math.round(gy), w, 1);
        var inset = Math.max(2, Math.round(w * 0.03));
        drawArtFit(ctx, loadPicture(data.image), x + inset, y + inset, w - inset * 2, h - inset * 2);
        ctx.restore();
        UI.fillRoundRect(bitmap, x, y, w, h, r, null, hexToRgba(color, 0.55), 1.5);
        bitmap._setDirty();
    }

    // Selo de valor (HP / ATK / Recarga) com rotulo pequeno a esquerda.
    function drawStatBadge(bitmap, x, y, w, h, label, value, color, k) {
        UI.fillRoundRect(bitmap, x, y, w, h, h / 2, 'rgba(8, 16, 34, 0.94)', color, Math.max(1.5, 2 * k));
        bitmap.outlineWidth = 0;
        bitmap.fontSize = Math.max(9, Math.round(11 * k));
        bitmap.textColor = color;
        bitmap.drawText(label, x + 8 * k, y, w * 0.5, h, 'left');
        bitmap.fontSize = Math.max(11, Math.round(17 * k));
        bitmap.textColor = '#ffffff';
        bitmap.drawText(String(value), x, y, w - 9 * k, h, 'right');
    }

    function drawDigiTatiFace(bitmap, data) {
        var h = bitmap.height;
        if (h < 70) {
            drawMiniFace(bitmap, data);
        } else if (h < 180) {
            drawCompactFace(bitmap, data);
        } else {
            drawFullFace(bitmap, data);
        }
        bitmap.outlineWidth = 4;
        bitmap.outlineColor = 'rgba(0, 0, 0, 0.5)';
    }

    function drawFullFace(bitmap, data) {
        var w = bitmap.width;
        var h = bitmap.height;
        var k = w / 192;
        var lw = Math.max(2, 3 * k);
        var color = attributeColor(data);
        cardShell(bitmap, data, 12 * k, lw);

        // Faixa do topo: custo, nome e atributo.
        var cr = 13 * k;
        var cx = 9 * k + cr;
        var cy = 9 * k + cr;
        drawDot(bitmap, cx, cy, cr, UI.ACCENT, null);
        bitmap.outlineWidth = 0;
        bitmap.fontSize = Math.round(17 * k);
        bitmap.textColor = UI.DARK_TEXT;
        bitmap.drawText(String(data.cost), cx - cr, cy - cr, cr * 2, cr * 2, 'center');
        var iconSize = Math.round(22 * k);
        var ix = w - 10 * k - iconSize;
        drawIconOn(bitmap, attributeIcon(data), ix, cy - iconSize / 2, iconSize, iconSize);
        var nx = cx + cr + 6 * k;
        var nw = ix - nx - 4 * k;
        bitmap.outlineWidth = 3;
        bitmap.outlineColor = 'rgba(0, 0, 0, 0.6)';
        fitFont(bitmap, data.name, nw, 17 * k, Math.max(9, Math.round(11 * k)));
        bitmap.textColor = '#ffffff';
        bitmap.drawText(data.name, nx, cy - 13 * k, nw, 26 * k, 'left');

        // Arte.
        var ax = 10 * k;
        var ay = 40 * k;
        var aw = w - 20 * k;
        var ah = 150 * k;
        drawArtWindow(bitmap, data, ax, ay, aw, ah, 8 * k);

        // HP / ATK (item: so a recarga).
        var bh = Math.round(24 * k);
        var by = Math.round(ay + ah - bh / 2);
        var bw = Math.round(74 * k);
        if (data.isItem) {
            drawStatBadge(bitmap, 14 * k, by, bw + 12 * k, bh, String(hpLabel(data)).toUpperCase().slice(0, 3), data.hp, UI.ACCENT, k);
        } else {
            drawStatBadge(bitmap, 14 * k, by, bw, bh, 'HP', data.hp, GOOD, k);
            drawStatBadge(bitmap, w - 14 * k - bw, by, bw, bh, atkLabel(), data.atk, UI.POWER, k);
        }

        // Habilidades: icone + nome (detalhes ficam nas telas).
        var labels = skillLabels(data);
        var skills = [data.unitSkill, data.partySkill];
        var sy = by + bh + 6 * k;
        var rowH = 26 * k;
        bitmap.outlineWidth = 0;
        bitmap.fontSize = Math.max(8, Math.round(10 * k));
        var tagW = Math.max(bitmap.measureTextWidth(String(labels[0]).toUpperCase()),
            bitmap.measureTextWidth(String(labels[1]).toUpperCase())) + 8 * k;
        for (var i = 0; i < 2; i++) {
            var skill = skills[i];
            var ry = sy + i * rowH;
            UI.fillRoundRect(bitmap, 10 * k, ry, w - 20 * k, rowH - 4 * k, 6 * k, 'rgba(255, 255, 255, 0.05)', null);
            bitmap.fontSize = Math.max(8, Math.round(10 * k));
            bitmap.textColor = UI.ACCENT;
            bitmap.drawText(String(labels[i]).toUpperCase(), 16 * k, ry, tagW, rowH - 4 * k, 'left');
            var tx = 16 * k + tagW;
            var tw = w - 16 * k - tx;
            if (skill) {
                var name = String(skill.name).trim();
                fitFont(bitmap, name, tw, 13 * k, Math.max(8, Math.round(9 * k)));
                bitmap.textColor = '#ffffff';
                bitmap.drawText(name, tx, ry, tw, rowH - 4 * k, 'left');
            } else {
                bitmap.fontSize = Math.round(13 * k);
                bitmap.textColor = 'rgba(159, 179, 200, 0.6)';
                bitmap.drawText('—', tx, ry, tw, rowH - 4 * k, 'left');
            }
        }

        // Raridade.
        var rare = rarityName(data.rare);
        if (rare) {
            var rc = rarityColor(data.rare);
            bitmap.fontSize = Math.max(8, Math.round(11 * k));
            var pw = bitmap.measureTextWidth(rare.toUpperCase()) + 18 * k;
            var ph = Math.round(16 * k);
            var px = (w - pw) / 2;
            var py = h - 9 * k - ph;
            UI.fillRoundRect(bitmap, px, py, pw, ph, ph / 2, hexToRgba(rc, 0.18), rc, 1.2);
            bitmap.textColor = rc;
            bitmap.drawText(rare.toUpperCase(), px, py, pw, ph, 'center');
        }
        var line = hexToRgba(color, 0.25);
        bitmap.fillRect(Math.round(14 * k), Math.round(h - 34 * k), Math.round(w - 28 * k), 1, line);
    }

    function drawCompactFace(bitmap, data) {
        var w = bitmap.width;
        var h = bitmap.height;
        var k = w / 80;
        cardShell(bitmap, data, Math.max(5, 7 * k), Math.max(1.5, 2 * k));
        var band = Math.round(Math.max(16, 20 * k));
        var inset = Math.round(Math.max(3, 4 * k));
        drawArtWindow(bitmap, data, inset, inset, w - inset * 2, h - inset * 2 - band, Math.max(3, 5 * k));

        // Custo no canto.
        var cr = Math.max(7, Math.round(9 * k));
        drawDot(bitmap, inset + cr, inset + cr, cr, UI.ACCENT, 'rgba(8, 16, 34, 0.9)');
        bitmap.outlineWidth = 0;
        bitmap.fontSize = Math.max(9, Math.round(cr * 1.3));
        bitmap.textColor = UI.DARK_TEXT;
        bitmap.drawText(String(data.cost), inset, inset, cr * 2, cr * 2, 'center');

        // Raridade: pontinho no outro canto.
        if (data.rare > 0) {
            var rr = Math.max(3, Math.round(4 * k));
            drawDot(bitmap, w - inset - rr - 2, inset + rr + 2, rr, rarityColor(data.rare), 'rgba(8, 16, 34, 0.9)');
        }

        // HP e ATK na faixa de baixo.
        var by = h - inset - band + 1;
        var fs = Math.max(10, Math.round(12 * k));
        var dot = Math.max(2.5, 3 * k);
        bitmap.fontSize = fs;
        bitmap.textColor = '#ffffff';
        var half = (w - inset * 2) / 2;
        if (data.isItem) {
            drawDot(bitmap, inset + 4 + dot, by + band / 2, dot, UI.ACCENT, null);
            bitmap.drawText(String(data.hp), inset + 6 + dot * 2, by, half * 2 - dot * 2 - 8, band, 'left');
        } else {
            drawDot(bitmap, inset + 4 + dot, by + band / 2, dot, GOOD, null);
            bitmap.drawText(String(data.hp), inset + 6 + dot * 2, by, half - dot * 2 - 6, band, 'left');
            drawDot(bitmap, w - inset - 4 - dot, by + band / 2, dot, UI.POWER, null);
            bitmap.drawText(String(data.atk), w / 2, by, half - dot * 2 - 8, band, 'right');
        }
    }

    function drawMiniFace(bitmap, data) {
        var w = bitmap.width;
        var h = bitmap.height;
        cardShell(bitmap, data, Math.max(3, Math.round(w * 0.12)), 1.5);
        var inset = 3;
        drawArtWindow(bitmap, data, inset, inset, w - inset * 2, h - inset * 2, 3);
    }

    // Composicao igual ao Sprite_Card do TMCard (192x288), escalada.
    function drawClassicFace(bitmap, data) {
        var key = 'classic-base:' + data.id;
        var base = _faceCache[key];
        if (!base) {
            base = new Bitmap(192, 288);
            base.smooth = true;
            composeClassic(base, data);
            _faceCache[key] = base;
        }
        bitmap.blt(base, 0, 0, 192, 288, 0, 0, bitmap.width, bitmap.height);
    }

    function composeClassic(bitmap, data) {
        var art = loadPicture(data.image);
        if (!TM.UseAutoText) {
            bitmap.blt(art, 0, 0, 192, 288, 0, 0);
            return;
        }
        var sources = classicSources(data);
        bitmap.blt(sources[0], 0, 0, 192, 288, 0, 0);
        bitmap.blt(art, 0, 0, 192, 288, 0, 0);
        bitmap.blt(sources[1], 0, 0, 192, 288, 0, 0);
        bitmap.blt(sources[2], 0, 0, 192, 288, 0, 0);
        drawIconOn(bitmap, TM.TypeIcons[data.type] || 0, 6, 4, 32, 32);
        for (var i = 0; i < data.cost; i++) {
            drawIconOn(bitmap, TM.CostIcon, 158, i * TM.CostIconSpace + 36, 24, 24);
        }
        bitmap.fontSize = 18;
        bitmap.fontFace = TM.FontCardName;
        bitmap.textColor = '#000000';
        bitmap.outlineWidth = 2;
        bitmap.outlineColor = '#ffffff';
        bitmap.drawText(data.item.name, 40, 10, 152, 24, 'left');
        // classicSkills: habilidades ainda nao salvas (previa do DT_CardMaker).
        var classicSkills = data.classicSkills;
        var unitSkill = classicSkills ? classicSkills[0] : $dataSkills[metaNumber(data.item, 'unitSkill')];
        if (unitSkill) {
            drawIconOn(bitmap, unitSkill.iconIndex, 12, 226, 24, 24);
            bitmap.drawText(unitSkill.name, 40, 226, 152, 24, 'left');
        }
        var partySkill = classicSkills ? classicSkills[1] : $dataSkills[metaNumber(data.item, 'partySkill')];
        if (partySkill) {
            drawIconOn(bitmap, partySkill.iconIndex, 12, 254, 24, 24);
            bitmap.drawText(partySkill.name, 40, 254, 152, 24, 'left');
        }
        bitmap.fontSize = 28;
        bitmap.fontFace = TM.FontCardNumber;
        bitmap.drawText(data.hp, 10, 182, 48, 32, 'center');
        if (data.type < 4) bitmap.drawText(data.atk, 134, 182, 48, 32, 'center');
        bitmap.fontFace = 'GameFont';
    }

    function drawDigiTatiBack(bitmap) {
        var w = bitmap.width;
        var h = bitmap.height;
        var k = w / 192;
        var ctx = bitmap._context;
        var grad = ctx.createLinearGradient(0, 0, w, h);
        grad.addColorStop(0, '#0e2142');
        grad.addColorStop(1, '#050a16');
        var lw = Math.max(2, 3 * k);
        UI.fillRoundRect(bitmap, lw / 2 + 1, lw / 2 + 1, w - lw - 2, h - lw - 2, 12 * k, grad, UI.ACCENT, lw);
        ctx.save();
        roundRectPath(ctx, 10 * k, 10 * k, w - 20 * k, h - 20 * k, 8 * k);
        ctx.clip();
        ctx.fillStyle = 'rgba(79, 216, 255, 0.07)';
        var step = Math.max(6, Math.round(16 * k));
        for (var x = 10 * k; x < w; x += step) ctx.fillRect(Math.round(x), 0, 1, h);
        for (var y = 10 * k; y < h; y += step) ctx.fillRect(0, Math.round(y), w, 1);
        ctx.restore();
        UI.fillRoundRect(bitmap, 10 * k, 10 * k, w - 20 * k, h - 20 * k, 8 * k, null, UI.ACCENT_SOFT, 1.5);
        var cx = w / 2;
        var cy = h / 2;
        ctx.save();
        ctx.strokeStyle = UI.ACCENT;
        ctx.lineWidth = Math.max(1.5, 3 * k);
        ctx.beginPath();
        ctx.arc(cx, cy, 46 * k, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = UI.ACCENT_SOFT;
        ctx.lineWidth = Math.max(1, 2 * k);
        ctx.beginPath();
        ctx.arc(cx, cy, 34 * k, Math.PI * 0.15, Math.PI * 0.85);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(cx, cy, 34 * k, Math.PI * 1.15, Math.PI * 1.85);
        ctx.stroke();
        ctx.fillStyle = UI.ACCENT;
        ctx.beginPath();
        ctx.moveTo(cx, cy - 18 * k);
        ctx.lineTo(cx + 12 * k, cy);
        ctx.lineTo(cx, cy + 18 * k);
        ctx.lineTo(cx - 12 * k, cy);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
        UI.drawCorners(bitmap, 16 * k, 16 * k, w - 32 * k, h - 32 * k, 14 * k, UI.ACCENT);
        bitmap._setDirty();
    }

    // Desenha a face numa janela; se ainda estiver carregando, a janela se
    // redesenha quando ficar pronta (ver updateFaceWait).
    function blitFace(win, face, x, y) {
        if (!face._dtReady) {
            win._dtWaitFaces = win._dtWaitFaces || [];
            if (win._dtWaitFaces.indexOf(face) < 0) win._dtWaitFaces.push(face);
            return;
        }
        win.contents.blt(face, 0, 0, face.width, face.height, Math.round(x), Math.round(y));
    }

    function drawCardOn(win, cardId, x, y, w, h, emptyLabel) {
        var face = cardData(cardId) ? faceBitmap(cardId, w, h) : emptyBitmap(w, h, emptyLabel || '');
        blitFace(win, face, x, y);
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

    // Desenha a face direto no bitmap, sem cache, e chama callback quando
    // terminar (previa do DT_CardMaker). data no formato do cardData;
    // style 'digitati' ou 'classic'.
    function renderFace(bitmap, data, style, callback) {
        whenReady(faceSources(data, style), function () {
            bitmap.clear();
            if (style === 'classic') {
                var base = new Bitmap(192, 288);
                base.smooth = true;
                composeClassic(base, data);
                bitmap.blt(base, 0, 0, 192, 288, 0, 0, bitmap.width, bitmap.height);
            } else {
                drawDigiTatiFace(bitmap, data);
            }
            if (callback) callback(bitmap);
        });
    }

    var DTCardGame = window.DTCardGame = {
        battle: null,
        style: cardStyle,
        cardData: cardData,
        faceBitmap: faceBitmap,
        renderFace: renderFace,
        clearCache: clearFaceCache,
        backBitmap: backBitmap,
        emptyBitmap: emptyBitmap,
        isFaceReady: isFaceReady,
        reserve: reserveFace,
        attributeName: attributeName,
        attributeColor: attributeColor,
        rarityName: rarityName,
        rarityColor: rarityColor
    };

    //=========================================================================
    // Layout das telas de deck (mesmas medidas do DT_ItemMenu)
    //=========================================================================

    var SLOTS_PANEL_H = 172;    // painel das posicoes no editor
    var SLOT_ITEM_H = 122;
    var SLOT_FACE_W = 64;
    var SLOT_FACE_H = 96;
    var COLLECTION_ROW_H = 54;
    var FILTER_PANEL_H = 42;    // faixa do filtro acima da colecao

    // Filtro da colecao do editor: attr -1 = todos os atributos; cost 'all',
    // 'fit' (so as que cabem no deck) ou o custo exato. Lembrado ate fechar
    // o jogo.
    var _deckFilter = { attr: -1, cost: 'all' };

    function makeLayout() {
        var w = Graphics.boxWidth;
        var h = Graphics.boxHeight;
        var footerY = h - FOOTER_H - 8;
        var bodyY = 12 + HEADER_H - 9 + GAP;
        var bodyH = footerY - 6 - bodyY;
        var innerW = w - EDGE * 2;
        var listW = Math.floor((innerW - GAP) / 2);
        var detailX = EDGE + listW + GAP;
        return {
            list: { x: EDGE, y: bodyY, w: listW, h: bodyH },
            detail: { x: detailX, y: bodyY, w: w - EDGE - detailX, h: bodyH },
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

    // Posicoes do deck (cartas + item), na ordem do TMCard.
    function deckEntries(deckId) {
        var list = [];
        var cards = $gameParty.cards(deckId);
        for (var i = 0; i < $gameParty.maxCard(); i++) {
            list.push({ id: cards[i] ? cards[i].id : 0, label: positionLabel(i), empty: 'Vazio' });
        }
        if (TM.UseItemCard) {
            var item = $gameParty.itemCard(deckId);
            list.push({ id: item ? item.id : 0, label: TM.ItemCardPositionName || 'Item', empty: 'Sem item' });
        }
        return list;
    }

    function cardsCost(ids) {
        return ids.reduce(function (sum, id) {
            var data = cardData(id);
            return sum + (data ? data.cost : 0);
        }, 0);
    }

    // Fileira de cartas com a posicao e o nome embaixo (cabe na altura que
    // sobra no painel). Retorna o y final.
    function drawFaceRow(win, entries, x, y, width, nameColor) {
        var c = win.contents;
        var n = Math.max(1, entries.length);
        var gap = 10;
        var fw = Math.floor((width - gap * (n - 1)) / n);
        var fh = Math.round(fw * 1.5);
        var maxH = c.height - y - 46;
        if (fh > maxH) {
            fh = Math.max(30, maxH);
            fw = Math.round(fh / 1.5);
        }
        x += Math.floor((width - (fw * n + gap * (n - 1))) / 2);
        entries.forEach(function (entry, i) {
            var fx = x + i * (fw + gap);
            drawCardOn(win, entry.id, fx, y, fw, fh, entry.empty);
            fitFont(c, entry.label, fw + 8, 11, 9);
            c.textColor = UI.ACCENT;
            c.drawText(entry.label, fx - 4, y + fh + 3, fw + 8, 16, 'center');
            var data = cardData(entry.id);
            var name = data ? data.name : '—';
            fitFont(c, name, fw, 13, 9);
            c.textColor = data ? (nameColor || '#ffffff') : UI.MUTED;
            c.drawText(name, fx - 2, y + fh + 18, fw + 4, 18, 'center');
        });
        return y + fh + 40;
    }

    //=========================================================================
    // Window_DTDeckList — decks em "chips": nome, prontidao, cartas e custo
    //=========================================================================

    function Window_DTDeckList() {
        this.initialize.apply(this, arguments);
    }

    Window_DTDeckList.prototype = Object.create(Window_Selectable.prototype);
    Window_DTDeckList.prototype.constructor = Window_DTDeckList;

    Window_DTDeckList.prototype.initialize = function (x, y, width, height, selectMode) {
        this._selectMode = !!selectMode;
        Window_Selectable.prototype.initialize.call(this, x, y, width, height);
        UI.skinWindow(this);
        attachCorners(this);
        attachGlow(this);
        this.refresh();
        this.select(0);
    };

    Window_DTDeckList.prototype.standardPadding = function () {
        return 10;
    };

    Window_DTDeckList.prototype.maxItems = function () {
        return Math.max(0, $gameParty.maxDeck());
    };

    Window_DTDeckList.prototype.itemHeight = function () {
        var rows = Math.max(1, Math.min(this.maxItems(), 5));
        return Math.min(110, Math.floor((this.height - this.padding * 2) / rows));
    };

    Window_DTDeckList.prototype.updateCursor = function () {
        this.setCursorRect(0, 0, 0, 0);
    };

    Window_DTDeckList.prototype.update = function () {
        Window_Selectable.prototype.update.call(this);
        updateGlow(this, 2, 3);
        updateFaceWait(this);
    };

    Window_DTDeckList.prototype.select = function (index) {
        var last = this.index();
        Window_Selectable.prototype.select.call(this, index);
        redrawSelection(this, last, index);
    };

    Window_DTDeckList.prototype.isEnabled = function (index) {
        return !this._selectMode || $gameParty.isDeckValid(index);
    };

    Window_DTDeckList.prototype.isCurrentItemEnabled = function () {
        return this.index() >= 0 && this.isEnabled(this.index());
    };

    Window_DTDeckList.prototype.firstEnabledIndex = function (preferred) {
        if (preferred >= 0 && preferred < this.maxItems() && this.isEnabled(preferred)) return preferred;
        for (var i = 0; i < this.maxItems(); i++) {
            if (this.isEnabled(i)) return i;
        }
        return 0;
    };

    Window_DTDeckList.prototype.drawItem = function (index) {
        var rect = this.itemRect(index);
        var c = this.contents;
        var selected = index === this.index();
        var x = rect.x + 2;
        var y = rect.y + 3;
        var w = rect.width - 4;
        var h = rect.height - 6;
        UI.fillRoundRect(c, x, y, w, h, 10, selected ? CHIP_FILL_ON : CHIP_FILL, selected ? UI.ACCENT_SOFT : CHIP_STROKE, 1.5);
        var valid = $gameParty.isDeckValid(index);
        c.paintOpacity = this.isEnabled(index) ? 255 : 110;

        var right = x + w - 12;
        var pillW = drawStylePill(c, valid ? 'PRONTO' : 'INCOMPLETO', right, y + 9, 20, valid ? GOOD : UI.MUTED, 11, true);
        var name = deckName(index);
        var nameW = right - pillW - 10 - (x + 14);
        fitFont(c, name, nameW, 19, 14);
        c.textColor = selected ? '#ffffff' : '#d8e4f0';
        c.drawText(name, x + 14, y + 6, nameW, 26);

        var fw = 30;
        var fh = 45;
        var fy = y + h - fh - 8;
        var fx = x + 14;
        deckEntries(index).forEach(function (entry, i) {
            if (TM.UseItemCard && i === $gameParty.maxCard()) fx += 6;
            drawCardOn(this, entry.id, fx, fy, fw, fh, '');
            fx += fw + 6;
        }, this);

        var cost = $gameParty.deckCost(index);
        var max = $gameParty.maxCost();
        var bw = Math.max(60, Math.min(150, right - fx - 10));
        var bx = right - bw;
        c.fontSize = 13;
        c.textColor = UI.MUTED;
        c.drawText(paramName(2, 'Custo'), bx, fy + 2, bw, 20);
        c.fontSize = 15;
        c.textColor = cost > max ? UI.POWER : '#ffffff';
        c.drawText(cost + ' / ' + max, bx, fy + 2, bw, 20, 'right');
        UI.drawBar(c, bx, fy + 28, bw, 8, max > 0 ? cost / max : 0);
        c.paintOpacity = 255;
        this.resetFontSettings();
    };

    //=========================================================================
    // Window_DTDeckPreview — o deck escolhido: cartas, custo e resumo
    //=========================================================================

    function Window_DTDeckPreview() {
        this.initialize.apply(this, arguments);
    }

    Window_DTDeckPreview.prototype = Object.create(UI.Window_DTPanel.prototype);
    Window_DTDeckPreview.prototype.constructor = Window_DTDeckPreview;

    Window_DTDeckPreview.prototype.initialize = function (x, y, width, height, compact) {
        this._deckId = 0;
        this._compact = !!compact;
        UI.Window_DTPanel.prototype.initialize.call(this, x, y, width, height);
        this.refresh();
    };

    Window_DTDeckPreview.prototype.setDeckId = function (deckId) {
        if (this._deckId === deckId) return;
        this._deckId = deckId;
        this.refresh();
    };

    Window_DTDeckPreview.prototype.update = function () {
        UI.Window_DTPanel.prototype.update.call(this);
        updateFaceWait(this);
    };

    Window_DTDeckPreview.prototype.refresh = function () {
        var c = this.contents;
        c.clear();
        this.drawPanel();
        UI.drawCorners(c, 4, 4, c.width - 8, c.height - 8, 14, UI.ACCENT);
        var id = this._deckId;
        if (id < 0 || id >= $gameParty.maxDeck()) return;
        var L = 18;
        var cw = c.width;
        var valid = $gameParty.isDeckValid(id);
        var cost = $gameParty.deckCost(id);
        var max = $gameParty.maxCost();

        c.fontSize = 13;
        c.textColor = UI.ACCENT;
        c.drawText(this._compact ? 'SEU DECK' : 'DECK ' + (id + 1), L, 12, cw - L * 2, 18);
        var pillW = drawStylePill(c, valid ? 'PRONTO' : 'INCOMPLETO', cw - L, 14, 20, valid ? GOOD : UI.MUTED, 11, true);
        var name = deckName(id);
        var nameW = cw - L * 2 - pillW - 8;
        fitFont(c, name, nameW, 24, 16);
        c.textColor = '#ffffff';
        c.drawText(name, L, 30, nameW, 32);

        var y = 68;
        c.fontSize = 13;
        c.textColor = UI.MUTED;
        c.drawText(paramName(2, 'Custo'), L, y, 120, 20);
        c.fontSize = 15;
        c.textColor = cost > max ? UI.POWER : '#ffffff';
        c.drawText(cost + ' / ' + max, L, y, cw - L * 2, 20, 'right');
        if (!this._compact) {
            UI.drawBar(c, L, y + 24, cw - L * 2, 8, max > 0 ? cost / max : 0);
            y += 46;
        } else {
            y += 26;
        }
        var entries = deckEntries(id);
        y = drawFaceRow(this, entries, L, y, cw - L * 2);
        if (!this._compact) this.drawSummary(entries, y + 6);
        this.resetFontSettings();
    };

    // Resumo: HP e ATK somados e quantas cartas de cada atributo.
    Window_DTDeckPreview.prototype.drawSummary = function (entries, y) {
        var c = this.contents;
        var L = 18;
        var cw = c.width;
        if (y + 90 > c.height) return;
        c.fillRect(L, y, cw - L * 2, 1, 'rgba(255, 255, 255, 0.14)');
        y += 12;
        c.fontSize = 13;
        c.textColor = UI.ACCENT;
        c.drawText('RESUMO', L, y, cw - L * 2, 18);
        y += 24;
        var hp = 0;
        var atk = 0;
        var counts = {};
        entries.forEach(function (entry) {
            var data = cardData(entry.id);
            if (!data || data.isItem) return;
            hp += data.hp;
            atk += data.atk;
            counts[data.element] = (counts[data.element] || 0) + 1;
        });
        var half = Math.floor((cw - L * 2 - 8) / 2);
        drawChip(c, L, y, half, 30, paramName(3, 'HP') + ' total', hp, GOOD);
        drawChip(c, L + half + 8, y, half, 30, atkLabel() + ' total', atk, UI.POWER);
        y += 40;
        var px = L;
        Object.keys(counts).forEach(function (element) {
            var data = { element: Number(element), isItem: false };
            var text = attributeName(data) + ' ' + counts[element];
            px += drawStylePill(c, text, px, y, 22, attributeColor(data), 12, false) + 6;
        });
    };

    //=========================================================================
    // Window_DTOpponent — adversario na escolha de deck (em vermelho)
    //=========================================================================

    function Window_DTOpponent() {
        this.initialize.apply(this, arguments);
    }

    Window_DTOpponent.prototype = Object.create(UI.Window_DTPanel.prototype);
    Window_DTOpponent.prototype.constructor = Window_DTOpponent;

    Window_DTOpponent.prototype.initialize = function (x, y, width, height, name, itemCardId, cardIds) {
        this._enemyName = String(name || '').replace(/\x1b/g, '');
        this._itemCardId = Number(itemCardId) || 0;
        this._cardIds = (cardIds || []).map(Number);
        UI.Window_DTPanel.prototype.initialize.call(this, x, y, width, height);
        this.refresh();
    };

    Window_DTOpponent.prototype.update = function () {
        UI.Window_DTPanel.prototype.update.call(this);
        updateFaceWait(this);
    };

    Window_DTOpponent.prototype.entries = function () {
        var list = this._cardIds.map(function (id, i) {
            return { id: id, label: positionLabel(i), empty: 'Vazio' };
        });
        if (TM.UseItemCard || this._itemCardId) {
            list.push({ id: this._itemCardId, label: TM.ItemCardPositionName || 'Item', empty: 'Sem item' });
        }
        return list;
    };

    Window_DTOpponent.prototype.refresh = function () {
        var c = this.contents;
        c.clear();
        this.drawPanel(UI.PANEL_BG, POWER_SOFT);
        UI.drawCorners(c, 4, 4, c.width - 8, c.height - 8, 14, UI.POWER);
        var L = 18;
        var cw = c.width;
        c.fontSize = 13;
        c.textColor = UI.POWER;
        c.drawText('ADVERSÁRIO', L, 12, cw - L * 2, 18);
        fitFont(c, this._enemyName, cw - L * 2, 24, 16);
        c.textColor = '#ffffff';
        c.drawText(this._enemyName, L, 30, cw - L * 2, 32);
        var cost = cardsCost(this._cardIds.concat([this._itemCardId]));
        c.fontSize = 13;
        c.textColor = UI.MUTED;
        c.drawText(paramName(2, 'Custo'), L, 68, 120, 20);
        c.fontSize = 15;
        c.textColor = '#ffffff';
        c.drawText(String(cost), L, 68, cw - L * 2, 20, 'right');
        drawFaceRow(this, this.entries(), L, 94, cw - L * 2);
        this.resetFontSettings();
    };

    //=========================================================================
    // Window_DTDeckSlots — as posicoes do deck em edicao, como cartas
    //=========================================================================

    function Window_DTDeckSlots() {
        this.initialize.apply(this, arguments);
    }

    Window_DTDeckSlots.prototype = Object.create(Window_Selectable.prototype);
    Window_DTDeckSlots.prototype.constructor = Window_DTDeckSlots;

    Window_DTDeckSlots.prototype.initialize = function (x, y, width, height) {
        this._deckId = 0;
        Window_Selectable.prototype.initialize.call(this, x, y, width, height);
        UI.skinWindow(this);
        attachCorners(this);
        attachGlow(this);
        this.refresh();
    };

    Window_DTDeckSlots.prototype.standardPadding = function () {
        return 10;
    };

    Window_DTDeckSlots.prototype.maxItems = function () {
        return $gameParty.maxCard() + (TM.UseItemCard ? 1 : 0);
    };

    Window_DTDeckSlots.prototype.maxCols = function () {
        return Math.max(1, this.maxItems());
    };

    Window_DTDeckSlots.prototype.spacing = function () {
        return 8;
    };

    Window_DTDeckSlots.prototype.itemHeight = function () {
        return SLOT_ITEM_H;
    };

    Window_DTDeckSlots.prototype.updateCursor = function () {
        this.setCursorRect(0, 0, 0, 0);
    };

    Window_DTDeckSlots.prototype.update = function () {
        Window_Selectable.prototype.update.call(this);
        updateGlow(this, 2, 2);
        updateFaceWait(this);
    };

    Window_DTDeckSlots.prototype.select = function (index) {
        var last = this.index();
        Window_Selectable.prototype.select.call(this, index);
        redrawSelection(this, last, index);
    };

    Window_DTDeckSlots.prototype.setDeckId = function (deckId) {
        if (this._deckId === deckId) return;
        this._deckId = deckId;
        this.refresh();
    };

    Window_DTDeckSlots.prototype.isItemCardSlot = function (index) {
        return TM.UseItemCard && index === $gameParty.maxCard();
    };

    Window_DTDeckSlots.prototype.itemAt = function (index) {
        if (this._deckId < 0 || index < 0) return null;
        if (this.isItemCardSlot(index)) return $gameParty.itemCard(this._deckId) || null;
        return $gameParty.cards(this._deckId)[index] || null;
    };

    Window_DTDeckSlots.prototype.item = function () {
        return this.itemAt(this.index());
    };

    Window_DTDeckSlots.prototype.refresh = function () {
        if (!this.contents) return;
        this.contents.clear();
        this.drawAllItems();
        this.drawCost();
    };

    Window_DTDeckSlots.prototype.drawItem = function (index) {
        var rect = this.itemRect(index);
        var c = this.contents;
        var selected = index === this.index();
        UI.fillRoundRect(c, rect.x + 2, rect.y + 2, rect.width - 4, rect.height - 4, 10,
            selected ? CHIP_FILL_ON : CHIP_FILL, selected ? UI.ACCENT_SOFT : CHIP_STROKE, 1.5);
        var itemSlot = this.isItemCardSlot(index);
        c.fontSize = 12;
        c.textColor = UI.ACCENT;
        c.drawText(itemSlot ? (TM.ItemCardPositionName || 'Item') : positionLabel(index), rect.x, rect.y + 3, rect.width, 16, 'center');
        var card = this.itemAt(index);
        var fx = rect.x + (rect.width - SLOT_FACE_W) / 2;
        drawCardOn(this, card ? card.id : 0, fx, rect.y + 21, SLOT_FACE_W, SLOT_FACE_H, itemSlot ? 'Sem item' : 'Vazio');
        this.resetFontSettings();
    };

    Window_DTDeckSlots.prototype.drawCost = function () {
        var c = this.contents;
        var y = SLOT_ITEM_H + 4;
        var cost = this._deckId >= 0 ? $gameParty.deckCost(this._deckId) : 0;
        var max = $gameParty.maxCost();
        c.fontSize = 13;
        c.textColor = UI.MUTED;
        c.drawText(paramName(2, 'Custo'), 4, y, 120, 20);
        c.fontSize = 15;
        c.textColor = cost > max ? UI.POWER : '#ffffff';
        c.drawText(cost + ' / ' + max, 4, y, c.width - 8, 20, 'right');
        UI.drawBar(c, 4, y + 22, c.width - 8, 8, max > 0 ? cost / max : 0);
        this.resetFontSettings();
    };

    //=========================================================================
    // Window_DTCardCollection — cartas da colecao para a posicao escolhida
    // (mesmas regras do Window_DeckEditItem do TMCard)
    //=========================================================================

    function Window_DTCardCollection() {
        this.initialize.apply(this, arguments);
    }

    Window_DTCardCollection.prototype = Object.create(Window_Selectable.prototype);
    Window_DTCardCollection.prototype.constructor = Window_DTCardCollection;

    Window_DTCardCollection.prototype.initialize = function (x, y, width, height) {
        this._deckId = 0;
        this._slotId = -1;
        this._itemSlot = false;
        this._capacity = 0;
        this._otherIds = [];
        this._data = [];
        Window_Selectable.prototype.initialize.call(this, x, y, width, height);
        UI.skinWindow(this);
        attachCorners(this);
        attachGlow(this);
    };

    Window_DTCardCollection.prototype.standardPadding = function () {
        return 10;
    };

    Window_DTCardCollection.prototype.maxItems = function () {
        return this._data ? this._data.length : 0;
    };

    Window_DTCardCollection.prototype.itemHeight = function () {
        return COLLECTION_ROW_H;
    };

    Window_DTCardCollection.prototype.updateCursor = function () {
        this.setCursorRect(0, 0, 0, 0);
    };

    Window_DTCardCollection.prototype.update = function () {
        Window_Selectable.prototype.update.call(this);
        updateGlow(this, 2, 3);
        updateFaceWait(this);
    };

    Window_DTCardCollection.prototype.select = function (index) {
        var last = this.index();
        Window_Selectable.prototype.select.call(this, index);
        redrawSelection(this, last, index);
    };

    Window_DTCardCollection.prototype.item = function () {
        var item = this._data[this.index()];
        return item || null;
    };

    Window_DTCardCollection.prototype.setSlot = function (deckId, slotId, itemSlot) {
        this._deckId = deckId;
        this._slotId = slotId;
        this._itemSlot = !!itemSlot;
        var cards = $gameParty.cards(deckId);
        var current = itemSlot ? $gameParty.itemCard(deckId) : cards[slotId];
        this._capacity = $gameParty.maxCost() - $gameParty.deckCost(deckId) + (current ? metaNumber(current, 'cardCost') : 0);
        this._otherIds = [];
        for (var i = 0; i < $gameParty.maxCard(); i++) {
            if (slotId !== i && cards[i]) this._otherIds.push(cards[i].id);
        }
        this.refresh();
        this.resetScroll();
    };

    Window_DTCardCollection.prototype.includes = function (item) {
        if (!isCardItem(item)) return false;
        var type = metaNumber(item, 'cardType');
        return this._itemSlot ? type === 4 : type < 4;
    };

    // "Remover carta" (null) primeiro, como a opcao vazia do original. Depois
    // as cartas que passam no filtro; guarda tambem as contagens das abas.
    Window_DTCardCollection.prototype.makeItemList = function () {
        var all = $gameParty.items().filter(this.includes, this);
        this._allCount = all.length;
        this.fixCostFilter(all);
        var counts = [0];
        for (var i = 0; i < _elementNames.length; i++) counts.push(0);
        var list = [];
        for (var j = 0; j < all.length; j++) {
            var item = all[j];
            if (!this.passesCost(item)) continue;
            counts[0]++;
            var el = cardData(item.id).element;
            if (counts[el + 1] !== undefined) counts[el + 1]++;
            if (this.passesAttr(item)) list.push(item);
        }
        this._attrCounts = counts;
        this._data = [null].concat(list);
    };

    Window_DTCardCollection.prototype.passesAttr = function (item) {
        return this._itemSlot || _deckFilter.attr < 0 || cardData(item.id).element === _deckFilter.attr;
    };

    Window_DTCardCollection.prototype.passesCost = function (item) {
        var cost = _deckFilter.cost;
        if (cost === 'all') return true;
        if (cost === 'fit') return this.isEnabled(item);
        return metaNumber(item, 'cardCost') === cost;
    };

    // Opcoes de custo: Todos, Cabe no deck e os custos que existem entre as
    // cartas desta posicao (cartas normais ou de item).
    Window_DTCardCollection.prototype.costOptions = function (all) {
        all = all || $gameParty.items().filter(this.includes, this);
        var costs = [];
        for (var i = 0; i < all.length; i++) {
            var c = metaNumber(all[i], 'cardCost');
            if (costs.indexOf(c) < 0) costs.push(c);
        }
        costs.sort(function (a, b) { return a - b; });
        return ['all', 'fit'].concat(costs);
    };

    // Custo que nao existe mais nesta posicao (ex.: posicao de item) volta
    // para "Todos".
    Window_DTCardCollection.prototype.fixCostFilter = function (all) {
        if (this.costOptions(all).indexOf(_deckFilter.cost) < 0) _deckFilter.cost = 'all';
    };

    Window_DTCardCollection.prototype.attrCounts = function () {
        return this._attrCounts || [0];
    };

    Window_DTCardCollection.prototype.canFilterAttr = function () {
        return !this._itemSlot;
    };

    Window_DTCardCollection.prototype.setAttrFilter = function (attr) {
        if (!this.canFilterAttr() || _deckFilter.attr === attr) return false;
        _deckFilter.attr = attr;
        this.refilter();
        return true;
    };

    Window_DTCardCollection.prototype.cycleAttrFilter = function (dir) {
        var n = _elementNames.length + 1;
        var tab = (_deckFilter.attr + 1 + dir + n) % n;
        return this.setAttrFilter(tab - 1);
    };

    Window_DTCardCollection.prototype.cycleCostFilter = function (dir) {
        var options = this.costOptions();
        var i = options.indexOf(_deckFilter.cost);
        var next = options[(Math.max(0, i) + dir + options.length) % options.length];
        if (next === _deckFilter.cost) return false;
        _deckFilter.cost = next;
        this.refilter();
        return true;
    };

    // Refaz a lista mantendo a carta atual, se ela continuar no filtro.
    Window_DTCardCollection.prototype.refilter = function () {
        var last = this.index();
        var keep = last >= 0 ? this.item() : undefined;
        this._index = -1;
        this.refresh();
        this.resetScroll();
        if (last < 0) return;
        var index = keep ? this._data.indexOf(keep) : 0;
        if (index < 0) index = this.maxItems() > 1 ? 1 : 0;
        this.select(index);
    };

    // A lista tem uma coluna so: Esquerda/Direita trocam o atributo.
    Window_DTCardCollection.prototype.processCursorMove = function () {
        if (this.isOpenAndActive()) {
            var dir = 0;
            if (Input.isRepeated('right')) dir = 1;
            else if (Input.isRepeated('left')) dir = -1;
            if (dir !== 0) {
                if (this.cycleAttrFilter(dir)) SoundManager.playCursor();
                return;
            }
        }
        Window_Selectable.prototype.processCursorMove.call(this);
    };

    Window_DTCardCollection.prototype.isBlockedBySameCard = function (item) {
        return !TM.SameCard && !!item && this._otherIds.indexOf(item.id) >= 0;
    };

    Window_DTCardCollection.prototype.isEnabled = function (item) {
        if (!item) return true;
        if (this.isBlockedBySameCard(item)) return false;
        return this._capacity >= metaNumber(item, 'cardCost');
    };

    Window_DTCardCollection.prototype.isCurrentItemEnabled = function () {
        return this.index() >= 0 && this.isEnabled(this.item());
    };

    // O som de equipar toca na cena.
    Window_DTCardCollection.prototype.playOkSound = function () {
    };

    Window_DTCardCollection.prototype.refresh = function () {
        this.makeItemList();
        this.createContents();
        this.drawAllItems();
        if (this.maxItems() <= 1) this.drawEmpty();
        if (this.index() >= this.maxItems()) this.select(this.maxItems() - 1);
    };

    Window_DTCardCollection.prototype.drawEmpty = function () {
        var c = this.contents;
        c.fontSize = 15;
        c.textColor = UI.MUTED;
        var text = this._allCount > 0 ? 'Nenhuma carta neste filtro.' :
            (this._itemSlot ? 'Nenhuma carta de item na coleção.' : 'Nenhuma carta na coleção.');
        c.drawText(text, 0, COLLECTION_ROW_H + 20, c.width, 24, 'center');
        this.resetFontSettings();
    };

    Window_DTCardCollection.prototype.drawItem = function (index) {
        var item = this._data[index];
        var rect = this.itemRect(index);
        var c = this.contents;
        var selected = index === this.index();
        var x = rect.x + 2;
        var y = rect.y + 3;
        var w = rect.width - 4;
        var h = rect.height - 6;
        UI.fillRoundRect(c, x, y, w, h, 10, selected ? CHIP_FILL_ON : CHIP_FILL, selected ? UI.ACCENT_SOFT : CHIP_STROKE, 1.5);
        var fy = y + (h - 42) / 2;
        var tx = x + 50;
        if (!item) {
            blitFace(this, emptyBitmap(28, 42, ''), x + 10, fy);
            c.fontSize = 17;
            c.textColor = selected ? '#ffffff' : '#d8e4f0';
            c.drawText('Remover carta', tx, y + 3, w - 60, 24);
            c.fontSize = 12;
            c.textColor = UI.MUTED;
            c.drawText('Deixa a posição vazia.', tx, y + 25, w - 60, 18);
            this.resetFontSettings();
            return;
        }
        var data = cardData(item.id);
        var enabled = this.isEnabled(item);
        c.paintOpacity = enabled ? 255 : 115;
        drawCardOn(this, item.id, x + 10, fy, 28, 42);

        var right = x + w - 12;
        var qty = 'x' + $gameParty.numItems(item);
        c.fontSize = 16;
        c.textColor = UI.ACCENT;
        var qw = c.measureTextWidth(qty);
        c.drawText(qty, right - qw, y, qw, h, 'right');
        right -= qw + 10;
        if (!enabled) {
            var reason = this.isBlockedBySameCard(item) ? 'NO DECK' : 'CUSTO ALTO';
            right -= drawStylePill(c, reason, right, y + (h - 20) / 2, 20, UI.POWER, 10, true) + 8;
        }
        var nameW = Math.max(40, right - tx - 4);
        fitFont(c, data.name, nameW, 17, 12);
        c.textColor = selected ? '#ffffff' : '#d8e4f0';
        c.drawText(data.name, tx, y + 3, nameW, 24);

        var py = y + 34;
        if (data.cost > 0) {
            for (var i = 0; i < data.cost; i++) drawDot(c, tx + 4 + i * 9, py, 3, UI.ACCENT, null);
        } else {
            drawDot(c, tx + 4, py, 3, null, UI.ACCENT_SOFT);
        }
        var ax = tx + Math.max(1, data.cost) * 9 + 6;
        drawStylePill(c, attributeName(data), ax, py - 8, 16, attributeColor(data), 10, false);
        c.paintOpacity = 255;
        this.resetFontSettings();
    };

    //=========================================================================
    // Window_DTCardFilter — faixa acima da colecao: abas de atributo (com a
    // quantidade) e o custo. Quem troca e a colecao (Esq./Dir.) ou o
    // clique (a cena chama hit()).
    //=========================================================================

    function Window_DTCardFilter() {
        this.initialize.apply(this, arguments);
    }

    Window_DTCardFilter.prototype = Object.create(Window_Base.prototype);
    Window_DTCardFilter.prototype.constructor = Window_DTCardFilter;

    Window_DTCardFilter.prototype.initialize = function (x, y, width, height, collection) {
        this._collection = collection;
        this._dtKey = null;
        Window_Base.prototype.initialize.call(this, x, y, width, height);
        UI.skinWindow(this);
    };

    Window_DTCardFilter.prototype.standardPadding = function () {
        return 7;
    };

    Window_DTCardFilter.prototype.update = function () {
        Window_Base.prototype.update.call(this);
        if (!this.visible) return;
        var col = this._collection;
        var key = [col.canFilterAttr(), _deckFilter.attr, _deckFilter.cost, col.attrCounts().join(',')].join('|');
        if (key !== this._dtKey) {
            this._dtKey = key;
            this.refresh();
        }
    };

    Window_DTCardFilter.prototype.costWidth = function () {
        return Math.min(132, Math.floor(this.contentsWidth() * 0.34));
    };

    Window_DTCardFilter.prototype.tabCount = function () {
        return this._collection.canFilterAttr() ? _elementNames.length + 1 : 1;
    };

    Window_DTCardFilter.prototype.tabRect = function (index) {
        var space = 5;
        var n = this.tabCount();
        var area = this.contentsWidth() - this.costWidth() - 8;
        var w = Math.floor((area - space * (n - 1)) / n);
        return { x: index * (w + space), y: 0, w: w, h: this.contentsHeight() };
    };

    Window_DTCardFilter.prototype.costRect = function () {
        var w = this.costWidth();
        return { x: this.contentsWidth() - w, y: 0, w: w, h: this.contentsHeight() };
    };

    // O que esta sob o ponto (tela): { tab: n } (n = attr + 1), { cost: true }
    // ou null.
    Window_DTCardFilter.prototype.hit = function (x, y) {
        if (!this.visible) return null;
        var lx = x - this.x - this.padding;
        var ly = y - this.y - this.padding;
        var inside = function (r) {
            return lx >= r.x && lx < r.x + r.w && ly >= r.y && ly < r.y + r.h;
        };
        if (inside(this.costRect())) return { cost: true };
        if (!this._collection.canFilterAttr()) return null;
        for (var i = 0; i < this.tabCount(); i++) {
            if (inside(this.tabRect(i))) return { tab: i };
        }
        return null;
    };

    Window_DTCardFilter.prototype.refresh = function () {
        if (!this.contents) return;
        this.contents.clear();
        var counts = this._collection.attrCounts();
        if (this._collection.canFilterAttr()) {
            for (var i = 0; i < this.tabCount(); i++) {
                var label = i === 0 ? 'Todas' : _elementNames[i - 1];
                var color = i === 0 ? UI.ACCENT : (_elementColors[i - 1] || UI.ACCENT);
                this.drawTab(this.tabRect(i), label, counts[i] || 0, _deckFilter.attr === i - 1, color);
            }
        } else {
            this.drawTab(this.tabRect(0), 'Cartas de ' + _itemName.toLowerCase(), counts[0] || 0, true, _itemColor);
        }
        this.drawCost();
        this.resetFontSettings();
    };

    Window_DTCardFilter.prototype.drawTab = function (r, label, count, current, color) {
        var c = this.contents;
        var x = r.x + 1;
        var y = r.y + 1;
        var w = r.w - 2;
        var h = r.h - 2;
        UI.fillRoundRect(c, x, y, w, h, 9, current ? CHIP_FILL_ON : CHIP_FILL,
            current ? UI.ACCENT_SOFT : CHIP_STROKE, 1.5);
        if (current) UI.fillRoundRect(c, x + w / 2 - 14, y + h - 4, 28, 3, 1.5, color, null);
        var text = label + '  ' + count;
        fitFont(c, text, w - 8, 14, 10);
        c.textColor = current ? '#ffffff' : (count === 0 ? UI.MUTED : '#c9d6e3');
        c.drawText(text, x + 2, y - 1, w - 4, h, 'center');
    };

    Window_DTCardFilter.prototype.drawCost = function () {
        var c = this.contents;
        var r = this.costRect();
        var cost = _deckFilter.cost;
        var on = cost !== 'all';
        UI.fillRoundRect(c, r.x + 1, r.y + 1, r.w - 2, r.h - 2, 9, on ? CHIP_FILL_ON : CHIP_FILL,
            on ? UI.ACCENT_SOFT : CHIP_STROKE, 1.5);
        var name = paramName(2, 'Custo');
        var value = cost === 'all' ? 'Todos' : (cost === 'fit' ? 'Cabe' : String(cost));
        var keyW = 0;
        c.fontSize = 11;
        c.textColor = UI.MUTED;
        var nw = c.measureTextWidth(name);
        c.fontSize = 15;
        var vw = c.measureTextWidth(value);
        var total = nw + 6 + vw;
        var sx = r.x + Math.max(6, Math.floor((r.w - keyW - total) / 2));
        c.fontSize = 11;
        c.textColor = UI.MUTED;
        c.drawText(name, sx, r.y, nw + 2, r.h);
        c.fontSize = 15;
        c.textColor = on ? '#ffffff' : '#c9d6e3';
        c.drawText(value, sx + nw + 6, r.y - 1, vw + 2, r.h);
    };

    //=========================================================================
    // Window_DTCardDetail — carta em destaque: valores e habilidades
    //=========================================================================

    function Window_DTCardDetail() {
        this.initialize.apply(this, arguments);
    }

    Window_DTCardDetail.prototype = Object.create(UI.Window_DTPanel.prototype);
    Window_DTCardDetail.prototype.constructor = Window_DTCardDetail;

    Window_DTCardDetail.prototype.initialize = function (x, y, width, height) {
        this._cardId = 0;
        this._mode = 'empty';
        UI.Window_DTPanel.prototype.initialize.call(this, x, y, width, height);
        this.refresh();
    };

    Window_DTCardDetail.prototype.setCard = function (cardId, mode) {
        if (this._cardId === cardId && this._mode === mode) return;
        this._cardId = cardId;
        this._mode = mode;
        this._dtSkillScroll = 0;
        this._dtSkillMax = 0;
        this.refresh();
    };

    Window_DTCardDetail.prototype.update = function () {
        UI.Window_DTPanel.prototype.update.call(this);
        updateFaceWait(this);
        this.updateSkillWheel();
    };

    // Rolagem das habilidades (so quando nao cabem): Q/W pela lista ligada
    // (linkDetailScroll) e a roda do mouse com o ponteiro sobre a ficha.
    Window_DTCardDetail.prototype.canScrollSkills = function () {
        return this.visible && this._mode === 'card' && this._dtSkillMax > 0;
    };

    Window_DTCardDetail.prototype.skillPage = function () {
        return Math.max(40, (this._dtSkillPage || 0) - 40);
    };

    Window_DTCardDetail.prototype.scrollSkills = function (dy) {
        if (!this.canScrollSkills()) return false;
        var next = Math.max(0, Math.min(this._dtSkillMax, this._dtSkillScroll + dy));
        if (next === this._dtSkillScroll) return false;
        this._dtSkillScroll = next;
        this.refresh();
        return true;
    };

    Window_DTCardDetail.prototype.isPointerOver = function () {
        var x = this.canvasToLocalX(TouchInput.x);
        var y = this.canvasToLocalY(TouchInput.y);
        return x >= 0 && y >= 0 && x < this.width && y < this.height;
    };

    Window_DTCardDetail.prototype.updateSkillWheel = function () {
        if (!TouchInput.wheelY || !this.canScrollSkills() || !this.isPointerOver()) return;
        this.scrollSkills(TouchInput.wheelY > 0 ? 40 : -40);
    };

    Window_DTCardDetail.prototype.refresh = function () {
        var c = this.contents;
        c.clear();
        this.drawPanel();
        UI.drawCorners(c, 4, 4, c.width - 8, c.height - 8, 14, UI.ACCENT);
        var data = this._mode === 'card' ? cardData(this._cardId) : null;
        if (data) {
            this.drawCardDetail(data);
        } else if (this._mode === 'remove') {
            this.drawNotice('Remover carta', 'A posição fica vazia e a carta volta para a coleção.');
        } else {
            this.drawNotice('Posição vazia', 'Confirme para escolher uma carta da coleção.');
        }
        this.resetFontSettings();
    };

    Window_DTCardDetail.prototype.drawNotice = function (title, text) {
        var c = this.contents;
        var L = 18;
        blitFace(this, emptyBitmap(144, 216, 'Vazio'), L, 16);
        var tx = L + 144 + 16;
        var tw = c.width - tx - L;
        c.fontSize = 22;
        c.textColor = '#ffffff';
        c.drawText(title, tx, 34, tw, 30);
        c.fontSize = 14;
        c.textColor = UI.MUTED;
        wrapLines(c, text, tw).forEach(function (line, i) {
            c.drawText(line, tx, 72 + i * 20, tw, 20);
        });
    };

    Window_DTCardDetail.prototype.drawCardDetail = function (data) {
        var c = this.contents;
        var L = 18;
        var cw = c.width;
        var fw = 144;
        var fh = 216;
        drawCardOn(this, data.id, L, 16, fw, fh);

        var tx = L + fw + 16;
        var tw = cw - tx - L;
        c.fontSize = 13;
        c.textColor = attributeColor(data);
        c.drawText(attributeName(data).toUpperCase(), tx, 16, tw, 18);
        fitFont(c, data.name, tw, 24, 15);
        c.textColor = '#ffffff';
        c.drawText(data.name, tx, 34, tw, 32);
        var rare = rarityName(data.rare);
        if (rare) drawStylePill(c, rare, tx, 72, 22, rarityColor(data.rare), 12, false);

        var chips = [
            { label: paramName(2, 'Custo'), value: data.cost, color: UI.ACCENT },
            { label: hpLabel(data), value: data.hp, color: data.isItem ? UI.ACCENT : GOOD }
        ];
        if (!data.isItem) {
            chips.push({ label: atkLabel(), value: data.atk, color: UI.POWER });
            if (data.type < 3 && $gameSystem.isTypeBonusEnabled()) {
                chips.push({ label: 'Vence', value: _elementNames[(data.type + 1) % 3] || '—', color: '#ffffff' });
                chips.push({ label: 'Perde para', value: _elementNames[(data.type + 2) % 3] || '—', color: '#ffffff' });
            }
        }
        var cy = 104;
        chips.forEach(function (chip) {
            drawChip(c, tx, cy, tw, 26, chip.label, chip.value, chip.color);
            cy += 30;
        });

        var y = Math.max(16 + fh, cy) + 12;
        c.fillRect(L, y, cw - L * 2, 1, 'rgba(255, 255, 255, 0.14)');
        y += 12;
        this.drawSkillsArea(data, [data.unitSkill, data.partySkill], skillLabels(data), y, c.height - 6);
    };

    // Fonte da descricao das habilidades: a maior que faz as duas caberem;
    // se nenhuma couber, a do meio com rolagem.
    var SKILL_FONTS = [[14, 20], [13, 18], [12, 17]];
    var SKILL_SCROLL_FONT = [13, 18];
    var SKILL_BAR_W = 10;

    Window_DTCardDetail.prototype.drawSkillsArea = function (data, skills, labels, top, bottom) {
        var c = this.contents;
        var L = 18;
        var w = c.width - L * 2;
        var height = Math.max(0, bottom - top);
        var block = null;
        for (var i = 0; i < SKILL_FONTS.length; i++) {
            block = this.skillsBlock(data, skills, labels, w, SKILL_FONTS[i][0], SKILL_FONTS[i][1]);
            if (block.height <= height) break;
        }
        if (block.height > height) {
            block = this.skillsBlock(data, skills, labels, w - SKILL_BAR_W, SKILL_SCROLL_FONT[0], SKILL_SCROLL_FONT[1]);
        }
        var max = Math.max(0, block.height - height);
        this._dtSkillMax = max;
        this._dtSkillPage = height;
        this._dtSkillScroll = Math.max(0, Math.min(max, this._dtSkillScroll || 0));
        var shown = Math.min(height, block.height);
        if (shown > 0) c.blt(block.bitmap, 0, this._dtSkillScroll, block.bitmap.width, shown, L, top);
        if (max > 0) this.drawSkillScrollbar(top, height, block.height);
    };

    // Barra a direita e o aviso "Q/W rolar" no canto de cima.
    Window_DTCardDetail.prototype.drawSkillScrollbar = function (top, height, total) {
        var c = this.contents;
        var x = c.width - 18 - 4;
        UI.fillRoundRect(c, x, top, 4, height, 2, 'rgba(255, 255, 255, 0.10)', null);
        var barH = Math.max(18, Math.round(height * height / total));
        var barY = top + Math.round((height - barH) * this._dtSkillScroll / this._dtSkillMax);
        UI.fillRoundRect(c, x, barY, 4, barH, 2, UI.ACCENT, null);
        var hint = 'Q/W rolar';
        c.fontSize = 11;
        var hw = c.measureTextWidth(hint) + 14;
        UI.fillRoundRect(c, x - hw - 6, top, hw, 18, 9, 'rgba(8, 16, 34, 0.92)', UI.ACCENT_SOFT, 1);
        c.textColor = UI.MUTED;
        c.outlineWidth = 0;
        c.drawText(hint, x - hw - 6, top, hw, 18, 'center');
        c.outlineWidth = 4;
    };

    // As duas habilidades num bitmap so (em cache por carta e tamanho).
    Window_DTCardDetail.prototype.skillsBlock = function (data, skills, labels, w, size, lh) {
        var key = data.id + '|' + w + '|' + size + '|' + lh;
        if (this._dtSkillBlock && this._dtSkillBlock.key === key) return this._dtSkillBlock;
        var measure = new Bitmap(8, 8);
        measure.fontSize = size;
        var rows = skills.map(function (skill) {
            return skill ? wrapLines(measure, stripCodes(skill.description), w) : null;
        });
        var total = 0;
        rows.forEach(function (lines) {
            total += lines ? 18 + 28 + lines.length * lh + 12 : 18 + 34;
        });
        var bitmap = new Bitmap(Math.max(1, w), Math.max(1, total));
        var y = 0;
        skills.forEach(function (skill, i) {
            bitmap.fontSize = 12;
            bitmap.textColor = UI.ACCENT;
            bitmap.drawText(String(labels[i]).toUpperCase(), 0, y, w, 16);
            y += 18;
            if (!skill) {
                bitmap.fontSize = 15;
                bitmap.textColor = UI.MUTED;
                bitmap.drawText('Sem habilidade', 0, y, w, 24);
                y += 34;
                return;
            }
            var name = String(skill.name).trim();
            var nx = skill.iconIndex ? 32 : 0;
            UI.drawIconScaled(bitmap, skill.iconIndex, 0, y, 24);
            fitFont(bitmap, name, w - nx, 18, 13);
            bitmap.textColor = '#ffffff';
            bitmap.drawText(name, nx, y, w - nx, 24);
            y += 28;
            bitmap.fontSize = size;
            bitmap.textColor = '#c9d6e3';
            rows[i].forEach(function (line) {
                bitmap.drawText(line, 0, y, w, lh);
                y += lh;
            });
            y += 12;
        });
        this._dtSkillBlock = { key: key, bitmap: bitmap, height: total };
        return this._dtSkillBlock;
    };

    // Q/W da lista rolam a ficha quando as habilidades nao cabem (senao
    // continuam pulando pagina); a roda sobre a ficha nao rola a lista.
    function linkDetailScroll(list, detail) {
        var pageDown = list.cursorPagedown;
        var pageUp = list.cursorPageup;
        var wheel = list.processWheel;
        list.cursorPagedown = function () {
            if (detail.canScrollSkills()) {
                if (detail.scrollSkills(detail.skillPage())) SoundManager.playCursor();
                return;
            }
            pageDown.call(this);
        };
        list.cursorPageup = function () {
            if (detail.canScrollSkills()) {
                if (detail.scrollSkills(-detail.skillPage())) SoundManager.playCursor();
                return;
            }
            pageUp.call(this);
        };
        list.processWheel = function () {
            if (detail.canScrollSkills() && detail.isPointerOver()) return;
            wheel.call(this);
        };
    }

    // A colecao de cartas do D-Terminal (DT_GlossaryMenu) usa a mesma ficha.
    DTCardGame.Window_DTCardDetail = Window_DTCardDetail;
    DTCardGame.linkDetailScroll = linkDetailScroll;

    //=========================================================================
    // Window_DTDeckCommand — "Editar cartas" / "Renomear" ao confirmar um deck
    //=========================================================================

    var DECK_COMMAND_ROW_H = 40;

    function Window_DTDeckCommand() {
        this.initialize.apply(this, arguments);
    }

    Window_DTDeckCommand.prototype = Object.create(Window_Command.prototype);
    Window_DTDeckCommand.prototype.constructor = Window_DTDeckCommand;

    Window_DTDeckCommand.prototype.initialize = function (editIcon) {
        this._editIcon = editIcon;
        Window_Command.prototype.initialize.call(this, 0, 0);
        UI.skinWindow(this, UI.PANEL_BG, UI.ACCENT);
        attachGlow(this);
        this.openness = 0;
        this.deactivate();
    };

    Window_DTDeckCommand.prototype.windowWidth = function () {
        return 220;
    };

    Window_DTDeckCommand.prototype.standardPadding = function () {
        return 10;
    };

    Window_DTDeckCommand.prototype.lineHeight = function () {
        return DECK_COMMAND_ROW_H;
    };

    Window_DTDeckCommand.prototype.makeCommandList = function () {
        this.addCommand('Editar cartas', 'edit');
        this.addCommand('Renomear', 'rename');
    };

    Window_DTDeckCommand.prototype.processAlign = function () {
    };

    Window_DTDeckCommand.prototype.updateCursor = function () {
        this.setCursorRect(0, 0, 0, 0);
    };

    Window_DTDeckCommand.prototype.update = function () {
        Window_Command.prototype.update.call(this);
        updateGlow(this, 2, 3);
    };

    Window_DTDeckCommand.prototype.select = function (index) {
        var last = this.index();
        Window_Command.prototype.select.call(this, index);
        redrawSelection(this, last, index);
    };

    Window_DTDeckCommand.prototype.drawItem = function (index) {
        var rect = this.itemRect(index);
        var c = this.contents;
        var selected = index === this.index();
        var x = rect.x + 2;
        var y = rect.y + 3;
        var w = rect.width - 4;
        var h = rect.height - 6;
        UI.fillRoundRect(c, x, y, w, h, 10, selected ? CHIP_FILL_ON : CHIP_FILL, selected ? UI.ACCENT_SOFT : CHIP_STROKE, 1.5);
        var icon = this.commandSymbol(index) === 'rename' ? _renameIcon : this._editIcon;
        UI.drawIconScaled(c, icon, x + 8, y + (h - 26) / 2, 26);
        c.fontSize = 18;
        c.textColor = selected ? '#ffffff' : '#d8e4f0';
        c.drawText(this.commandName(index), x + 42, y, w - 52, h);
        this.resetFontSettings();
    };

    //=========================================================================
    // Window_DTDeckRename — painel para digitar o nome do deck. Um <input>
    // invisivel sobre o campo recebe o teclado (acentos, colar, setas); o
    // texto, a selecao e o cursor sao desenhados aqui. Enter confirma e Esc
    // cancela.
    //=========================================================================

    function Window_DTDeckRename() {
        this.initialize.apply(this, arguments);
    }

    Window_DTDeckRename.prototype = Object.create(UI.Window_DTPanel.prototype);
    Window_DTDeckRename.prototype.constructor = Window_DTDeckRename;

    Window_DTDeckRename.prototype.initialize = function () {
        var w = 470;
        var h = 176;
        var x = Math.round((Graphics.boxWidth - w) / 2);
        var y = Math.round((Graphics.boxHeight - h) / 2) - 20;
        UI.Window_DTPanel.prototype.initialize.call(this, x, y, w, h);
        this._input = null;
        this._deckId = -1;
        this._onDone = null;
        this._key = '';
        this.hide();
    };

    Window_DTDeckRename.prototype.isActive = function () {
        return !!this._input;
    };

    Window_DTDeckRename.prototype.fieldRect = function () {
        var c = this.contents;
        return { x: 20, y: 72, w: c.width - 40, h: 46 };
    };

    Window_DTDeckRename.prototype.start = function (deckId, onDone) {
        this._deckId = deckId;
        this._onDone = onDone;
        this.createInput(deckName(deckId));
        this._key = '';
        this.show();
        this.refresh();
    };

    Window_DTDeckRename.prototype.createInput = function (text) {
        var self = this;
        var input = document.createElement('input');
        input.type = 'text';
        input.value = String(text || '').slice(0, _deckNameMax);
        input.setAttribute('autocomplete', 'off');
        input.spellcheck = false;
        var s = input.style;
        s.position = 'absolute';
        s.zIndex = '20';
        s.opacity = '0';
        s.border = 'none';
        s.padding = '0';
        s.margin = '0';
        s.background = 'transparent';
        // O teclado fica com o campo: o RPG Maker nao ve as teclas. O keyup
        // passa (so solta teclas), para nada ficar "preso".
        input.addEventListener('keydown', function (e) {
            e.stopPropagation();
            if (e.keyCode === 13 && !e.repeat) {
                e.preventDefault();
                self.finish(true);
            } else if (e.keyCode === 27) {
                e.preventDefault();
                self.finish(false);
            }
        });
        // Limite cortado aqui, e nao com maxLength: no nw.js, colar por cima
        // de um texto selecionado nao descontava a selecao.
        function clampLength(e) {
            if ((e && e.isComposing) || input.value.length <= _deckNameMax) return;
            var pos = Math.min(input.selectionStart, _deckNameMax);
            input.value = input.value.slice(0, _deckNameMax);
            input.setSelectionRange(pos, pos);
        }
        input.addEventListener('input', clampLength);
        input.addEventListener('compositionend', clampLength);
        ['mousedown', 'touchstart'].forEach(function (type) {
            input.addEventListener(type, function (e) {
                e.stopPropagation();
            });
        });
        // Clicar fora nao tira o foco do campo.
        input.addEventListener('blur', function () {
            setTimeout(function () {
                if (self._input === input) input.focus();
            }, 0);
        });
        document.body.appendChild(input);
        this._input = input;
        Input.clear();
        TouchInput.clear();
        this.placeInput();
        input.focus();
        input.select();
    };

    Window_DTDeckRename.prototype.placeInput = function () {
        var input = this._input;
        var canvas = Graphics._canvas;
        if (!input || !canvas) return;
        var rect = canvas.getBoundingClientRect();
        var scale = Graphics._realScale || 1;
        var f = this.fieldRect();
        var gx = this.x + this.padding + f.x;
        var gy = this.y + this.padding + f.y;
        var s = input.style;
        s.left = Math.round(rect.left + window.pageXOffset + gx * scale) + 'px';
        s.top = Math.round(rect.top + window.pageYOffset + gy * scale) + 'px';
        s.width = Math.round(f.w * scale) + 'px';
        s.height = Math.round(f.h * scale) + 'px';
        s.fontSize = Math.round(22 * scale) + 'px';
    };

    Window_DTDeckRename.prototype.removeInput = function () {
        var input = this._input;
        this._input = null;
        if (input && input.parentNode) input.parentNode.removeChild(input);
    };

    Window_DTDeckRename.prototype.finish = function (accepted) {
        if (!this._input) return;
        var value = this._input.value;
        this.removeInput();
        this.hide();
        Input.clear();
        TouchInput.clear();
        var done = this._onDone;
        this._onDone = null;
        if (done) done(accepted, value);
    };

    // Saida da cena com o campo aberto: so remove o <input>.
    Window_DTDeckRename.prototype.cancelInput = function () {
        this.removeInput();
        this._onDone = null;
    };

    Window_DTDeckRename.prototype.update = function () {
        UI.Window_DTPanel.prototype.update.call(this);
        var input = this._input;
        if (!input) return;
        this.placeInput();
        var caretOn = Graphics.frameCount % 60 < 34;
        var key = [input.value, input.selectionStart, input.selectionEnd, caretOn].join('|');
        if (key === this._key) return;
        this._key = key;
        this.refresh();
    };

    Window_DTDeckRename.prototype.refresh = function () {
        var c = this.contents;
        c.clear();
        this.drawPanel(UI.PANEL_BG, UI.ACCENT);
        UI.drawCorners(c, 4, 4, c.width - 8, c.height - 8, 14, UI.ACCENT);
        if (this._deckId < 0) return;
        var L = 20;
        var cw = c.width;
        UI.fillRoundRect(c, L, 14, 44, 44, 10, 'rgba(79, 216, 255, 0.10)', UI.ACCENT_SOFT, 2);
        UI.drawIconScaled(c, _renameIcon, L + 6, 20, 32);
        var tx = L + 58;
        c.fontSize = 13;
        c.textColor = UI.ACCENT;
        c.drawText('RENOMEAR DECK', tx, 12, cw - tx - L, 18);
        var current = deckName(this._deckId);
        fitFont(c, current, cw - tx - L, 22, 15);
        c.textColor = '#ffffff';
        c.drawText(current, tx, 28, cw - tx - L, 30);

        var f = this.fieldRect();
        UI.fillRoundRect(c, f.x, f.y, f.w, f.h, 10, 'rgba(255, 255, 255, 0.06)', UI.ACCENT, 2);
        var input = this._input;
        var value = input ? input.value : '';
        var start = input ? Math.min(input.selectionStart, value.length) : value.length;
        var end = input ? Math.min(input.selectionEnd, value.length) : value.length;
        var x0 = f.x + 14;
        c.fontSize = 22;
        if (end > start) {
            var sx = x0 + c.measureTextWidth(value.slice(0, start));
            var sw = c.measureTextWidth(value.slice(start, end));
            c.fillRect(Math.round(sx), f.y + 10, Math.round(sw) + 2, f.h - 20, 'rgba(79, 216, 255, 0.35)');
        }
        if (value) {
            c.textColor = '#ffffff';
            c.drawText(value, x0, f.y, f.w - 28, f.h);
        } else {
            c.textColor = 'rgba(159, 179, 200, 0.55)';
            c.drawText(defaultDeckName(this._deckId), x0, f.y, f.w - 28, f.h);
        }
        if (input && start === end && Graphics.frameCount % 60 < 34) {
            var cx = x0 + (value ? c.measureTextWidth(value.slice(0, start)) : 0);
            c.fillRect(Math.round(cx) + 1, f.y + 11, 2, f.h - 22, UI.ACCENT);
        }

        var ly = f.y + f.h + 8;
        c.fontSize = 13;
        c.textColor = UI.MUTED;
        c.drawText('Enter: confirmar      Esc: cancelar', f.x, ly, f.w, 18);
        c.textColor = value.length >= _deckNameMax ? UI.GOLD : UI.MUTED;
        c.drawText(value.length + ' / ' + _deckNameMax, f.x, ly, f.w, 18, 'right');
        this.resetFontSettings();
    };

    //=========================================================================
    // Moldura DigiTati das telas de deck: fundo, cabecalho, rodape com dica,
    // varredura e animacoes de entrada/saida (como no DT_ItemMenu)
    //=========================================================================

    function accessIcon(symbol, fallback) {
        var access = $gameTemp._dtAccessIcon;
        $gameTemp._dtAccessIcon = null;
        if (access && access.symbol === symbol && Number(access.icon) > 0) return Number(access.icon);
        return fallback;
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
        fitFont(bmp, text, bmp.width - 170, 14, 11);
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

    // Entrada: cabecalho em fade, paineis deslizando dos lados e a
    // varredura descendo pela tela.
    function updateIntro(scene) {
        var f = scene._dtFrame;
        if (f > INTRO_FRAMES + 20) return;
        var e0 = ease(f / 14);
        scene._dtHeader.alpha = e0;
        scene._dtFooter.opacity = 255 * e0;
        scene._dtFade = e0;
        (scene._dtSlides || []).forEach(function (s) {
            if (s.win._dtPop !== undefined && scene._dtPops && scene._dtPops.indexOf(s.win) >= 0) return;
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

    function ownedCardCount() {
        var total = 0;
        $gameParty.items().forEach(function (item) {
            if (isCardItem(item)) total += $gameParty.numItems(item);
        });
        for (var d = 0; d < $gameParty.maxDeck(); d++) {
            deckEntries(d).forEach(function (entry) {
                if (entry.id) total++;
            });
        }
        return total;
    }

    function readyDeckCount() {
        var n = 0;
        for (var d = 0; d < $gameParty.maxDeck(); d++) {
            if ($gameParty.isDeckValid(d)) n++;
        }
        return n;
    }

    //=========================================================================
    // Scene_DTDeckEdit — subclasse do Scene_DeckEdit do TMCard
    //=========================================================================

    var DeckEditMethods = {
        create: function () {
            Scene_MenuBase.prototype.create.call(this);
            clearFaceCache();
            this._dtLayout = makeLayout();
            this._dtMode = 'decks';
            this._dtSlotKey = null;
            this._dtIcon = accessIcon('deckEdit', _deckEditIcon || Number(_menuIcons.deckEdit) || 914);
            this.createDTWindows();
            var scene = this;
            createChrome(this, {
                icon: this._dtIcon,
                tag: 'D-TERMINAL · CARTAS',
                title: TM.CommandDeckEdit || 'Editar Deck',
                subtitle: function () {
                    return scene.dtHeaderSubtitle();
                },
                right: function () {
                    return scene.dtHeaderRight();
                }
            });
            this.showDecksMode(true);
        },

        createDTWindows: function () {
            var L = this._dtLayout;
            var r = skinRect(L.list);
            this._deckWindow = new Window_DTDeckList(r.x, r.y, r.w, r.h, false);
            this._deckWindow.setHandler('ok', this.onDeckCommand.bind(this));
            this._deckWindow.setHandler('cancel', this.popScene.bind(this));
            this._deckWindow.activate();
            this.addWindow(this._deckWindow);
            addSlide(this, this._deckWindow, -40, 6);

            var p = panelRect(L.detail);
            this._previewWindow = new Window_DTDeckPreview(p.x, p.y, p.w, p.h, false);
            this._previewWindow.setDeckId(this._deckWindow.index());
            this.addWindow(this._previewWindow);
            addSlide(this, this._previewWindow, 40, 9);

            var sr = skinRect({ x: L.list.x, y: L.list.y, w: L.list.w, h: SLOTS_PANEL_H });
            this._slotWindow = new Window_DTDeckSlots(sr.x, sr.y, sr.w, sr.h);
            this._slotWindow.setHandler('ok', this.onSlotOk.bind(this));
            this._slotWindow.setHandler('cancel', this.onSlotCancel.bind(this));
            this.addWindow(this._slotWindow);
            addSlide(this, this._slotWindow, -40, 6);

            var filterY = L.list.y + SLOTS_PANEL_H + GAP;
            var colY = filterY + FILTER_PANEL_H + GAP;
            var cr = skinRect({ x: L.list.x, y: colY, w: L.list.w, h: L.list.y + L.list.h - colY });
            this._collectionWindow = new Window_DTCardCollection(cr.x, cr.y, cr.w, cr.h);
            this._collectionWindow.setHandler('ok', this.onItemOk.bind(this));
            this._collectionWindow.setHandler('cancel', this.onItemCancel.bind(this));
            this.addWindow(this._collectionWindow);
            addSlide(this, this._collectionWindow, -40, 8);

            var fr = skinRect({ x: L.list.x, y: filterY, w: L.list.w, h: FILTER_PANEL_H });
            this._filterWindow = new Window_DTCardFilter(fr.x, fr.y, fr.w, fr.h, this._collectionWindow);
            this.addWindow(this._filterWindow);
            addSlide(this, this._filterWindow, -40, 7);

            this._detailWindow = new Window_DTCardDetail(p.x, p.y, p.w, p.h);
            this.addWindow(this._detailWindow);
            addSlide(this, this._detailWindow, 40, 9);
            linkDetailScroll(this._slotWindow, this._detailWindow);
            linkDetailScroll(this._collectionWindow, this._detailWindow);

            this._deckCommandWindow = new Window_DTDeckCommand(_editCardsIcon || this._dtIcon);
            this._deckCommandWindow.setHandler('edit', this.onCommandEdit.bind(this));
            this._deckCommandWindow.setHandler('rename', this.onCommandRename.bind(this));
            this._deckCommandWindow.setHandler('cancel', this.onCommandCancel.bind(this));
            this.addWindow(this._deckCommandWindow);

            // Renomear: fundo escurecido + painel, acima das outras janelas.
            this._renameDim = new Sprite(new Bitmap(Graphics.boxWidth, Graphics.boxHeight));
            this._renameDim.bitmap.fillAll('rgba(2, 6, 16, 0.60)');
            this._renameDim.visible = false;
            this.addChild(this._renameDim);
            this._renameWindow = new Window_DTDeckRename();
            this.addChild(this._renameWindow);
        },

        // Popup logo abaixo (ou acima) do deck escolhido, como o "Usar" da
        // tela de itens.
        onDeckCommand: function () {
            var win = this._deckCommandWindow;
            var list = this._deckWindow;
            var panel = this._dtLayout.list;
            var rect = list.itemRect(Math.max(0, list.index()));
            var rowTop = list.y + list.padding + rect.y;
            var y = rowTop + rect.height - 2;
            if (y + win.height > panel.y + panel.h + 3) y = rowTop - win.height + 2;
            win.x = list.x + list.width - win.width - 12;
            win.y = Math.max(panel.y - 3, y);
            win.select(0);
            win.open();
            win.activate();
        },

        closeDeckCommand: function () {
            this._deckCommandWindow.deactivate();
            this._deckCommandWindow.close();
        },

        onCommandEdit: function () {
            this.closeDeckCommand();
            this.onDeckOk();
        },

        onCommandRename: function () {
            this.closeDeckCommand();
            this._renameDim.visible = true;
            this._renameWindow.start(this._deckWindow.index(), this.onRenameDone.bind(this));
        },

        onCommandCancel: function () {
            this.closeDeckCommand();
            this._deckWindow.activate();
        },

        onRenameDone: function (accepted, value) {
            this._renameDim.visible = false;
            if (accepted) {
                setDeckName(this._deckWindow.index(), value);
                SoundManager.playOk();
                this._deckWindow.refresh();
                this._previewWindow.refresh();
                this._slotWindow.refresh();
            } else {
                SoundManager.playCancel();
            }
            this._deckWindow.activate();
        },

        terminate: function () {
            Scene_MenuBase.prototype.terminate.call(this);
            if (this._renameWindow) this._renameWindow.cancelInput();
        },

        showDecksMode: function (initial) {
            this._dtMode = 'decks';
            this._deckWindow.show();
            this._previewWindow.show();
            this._slotWindow.hide();
            this._filterWindow.hide();
            this._collectionWindow.hide();
            this._detailWindow.hide();
            if (!initial) {
                popWindow(this, this._deckWindow, -24);
                popWindow(this, this._previewWindow, 24);
            }
        },

        showCardsMode: function () {
            this._dtMode = 'cards';
            this._deckWindow.hide();
            this._previewWindow.hide();
            this._slotWindow.show();
            this._filterWindow.show();
            this._collectionWindow.show();
            this._detailWindow.show();
            popWindow(this, this._slotWindow, -24);
            popWindow(this, this._filterWindow, -24);
            popWindow(this, this._collectionWindow, -24);
            popWindow(this, this._detailWindow, 24);
        },

        onDeckOk: function () {
            // A lista de decks some no modo cartas: nao pode continuar
            // ativa, senao o Confirmar abre o "Editar cartas / Renomear".
            this._deckWindow.deactivate();
            this._slotWindow.setDeckId(this._deckWindow.index());
            this._slotWindow.refresh();
            this._slotWindow.select(0);
            this._dtSlotKey = null;
            this.syncCollection(true);
            this.showCardsMode();
            this._slotWindow.activate();
        },

        onSlotOk: function () {
            var win = this._collectionWindow;
            win.activate();
            win.select(win.maxItems() > 1 ? 1 : 0);
        },

        onSlotCancel: function () {
            this._slotWindow.deselect();
            this._deckWindow.refresh();
            this._previewWindow.refresh();
            this.showDecksMode(false);
            this._deckWindow.activate();
        },

        onItemOk: function () {
            SoundManager.playEquip();
            $gameParty.changeCard(this._deckWindow.index(), this._slotWindow.index(), this._collectionWindow.item());
            this._slotWindow.refresh();
            this._slotWindow.activate();
            this._collectionWindow.deselect();
            this.syncCollection(true);
            this._detailWindow.refresh();
        },

        onItemCancel: function () {
            this._slotWindow.activate();
            this._collectionWindow.deselect();
        },

        // Mesmo papel do update do Window_DeckEditSlot original: a colecao
        // acompanha a posicao selecionada.
        syncCollection: function (force) {
            var slots = this._slotWindow;
            var index = Math.max(0, slots.index());
            var key = this._deckWindow.index() + ':' + index;
            if (!force && key === this._dtSlotKey) return;
            this._dtSlotKey = key;
            this._collectionWindow.setSlot(this._deckWindow.index(), index, slots.isItemCardSlot(index));
        },

        updateDetail: function () {
            var col = this._collectionWindow;
            if (col.active) {
                if (col.index() < 0) return;
                var item = col.item();
                this._detailWindow.setCard(item ? item.id : 0, item ? 'card' : 'remove');
            } else {
                var card = this._slotWindow.item();
                this._detailWindow.setCard(card ? card.id : 0, card ? 'card' : 'empty');
            }
        },

        update: function () {
            Scene_MenuBase.prototype.update.call(this);
            if (this._dtMode === 'cards') {
                this.syncCollection(false);
                this.updateFilterTouch();
                this.updateDetail();
            } else {
                this._previewWindow.setDeckId(this._deckWindow.index());
            }
            updateChrome(this, this.dtHint());
        },

        // Clique nas abas do filtro ou no custo (com a colecao ou as posicoes
        // ativas).
        updateFilterTouch: function () {
            if (!TouchInput.isTriggered()) return;
            if (!this._collectionWindow.active && !this._slotWindow.active) return;
            var hit = this._filterWindow.hit(TouchInput.x, TouchInput.y);
            if (!hit) return;
            var col = this._collectionWindow;
            var changed = hit.cost ? col.cycleCostFilter(1) : col.setAttrFilter(hit.tab - 1);
            if (changed) SoundManager.playCursor();
        },

        dtHint: function () {
            if (this._renameWindow.isActive()) return 'Digite o novo nome      Enter: confirmar      Esc: cancelar';
            if (this._deckCommandWindow.active) return 'Cima / Baixo: escolher      Confirmar: selecionar      Cancelar: voltar';
            if (this._collectionWindow.active) {
                if (!this._collectionWindow.canFilterAttr()) return 'Cima / Baixo: carta      Confirmar: colocar no deck      Cancelar: voltar';
                return 'Cima / Baixo: carta      Esq. / Dir.: atributo      Confirmar: colocar      Cancelar: voltar';
            }
            if (this._slotWindow.active) return 'Esq. / Dir.: posição      Confirmar: trocar carta      Cancelar: voltar';
            return 'Cima / Baixo: deck      Confirmar: opções      Cancelar: sair';
        },

        dtHeaderSubtitle: function () {
            if (this._dtMode === 'cards') {
                var id = this._deckWindow.index();
                return deckName(id) + '  ·  ' + paramName(2, 'Custo') + ' ' + $gameParty.deckCost(id) + ' / ' + $gameParty.maxCost();
            }
            var ready = readyDeckCount();
            return ready + (ready === 1 ? ' deck pronto' : ' decks prontos') + ' de ' + $gameParty.maxDeck();
        },

        dtHeaderRight: function () {
            var total = ownedCardCount();
            return [
                { text: total + (total === 1 ? ' carta' : ' cartas') },
                { text: paramName(2, 'Custo') + ' máximo ' + $gameParty.maxCost() }
            ];
        },

        dtHeaderKey: function () {
            return this.dtHeaderSubtitle() + '|' + ownedCardCount();
        },

        stop: function () {
            Scene_MenuBase.prototype.stop.call(this);
            startOutro(this);
        },

        isBusy: function () {
            return chromeBusy(this) || Scene_MenuBase.prototype.isBusy.call(this);
        }
    };

    //=========================================================================
    // Scene_DTDeckSelect — subclasse do Scene_DeckSelect do TMCard. prepare,
    // onDeckOk (vai para o duelo) e popScene (vnResult = -1) sao os dele.
    //=========================================================================

    var DeckSelectMethods = {
        create: function () {
            Scene_MenuBase.prototype.create.call(this);
            clearFaceCache();
            this._dtLayout = makeLayout();
            var L = this._dtLayout;
            var r = skinRect(L.list);
            this._deckWindow = new Window_DTDeckList(r.x, r.y, r.w, r.h, true);
            this._deckWindow.setHandler('ok', this.onDeckOk.bind(this));
            this._deckWindow.setHandler('cancel', this.popScene.bind(this));
            this._deckWindow.select(this._deckWindow.firstEnabledIndex($gameParty._activeDeck || 0));
            this._deckWindow.activate();
            this.addWindow(this._deckWindow);
            addSlide(this, this._deckWindow, -40, 6);

            var half = Math.floor((L.detail.h - GAP) / 2);
            var top = panelRect({ x: L.detail.x, y: L.detail.y, w: L.detail.w, h: half });
            this._previewWindow = new Window_DTDeckPreview(top.x, top.y, top.w, top.h, true);
            this._previewWindow.setDeckId(this._deckWindow.index());
            this.addWindow(this._previewWindow);
            addSlide(this, this._previewWindow, 40, 9);

            var by = L.detail.y + half + GAP;
            var bottom = panelRect({ x: L.detail.x, y: by, w: L.detail.w, h: L.detail.y + L.detail.h - by });
            this._opponentWindow = new Window_DTOpponent(bottom.x, bottom.y, bottom.w, bottom.h,
                this._enemyName, this._enemyItemCardId, this._enemyCardIds);
            this.addWindow(this._opponentWindow);
            addSlide(this, this._opponentWindow, 40, 12);

            var scene = this;
            createChrome(this, {
                icon: _duelIcon,
                tag: 'D-TERMINAL · DUELO DE CARTAS',
                title: 'Escolha o deck',
                subtitle: function () {
                    return 'Adversário: ' + String(scene._enemyName || '').replace(/\x1b/g, '');
                },
                right: function () {
                    return scene.dtHeaderRight();
                }
            });
        },

        dtHeaderRight: function () {
            var wins = $gameVariables.value(TM.VNWins) || 0;
            var losses = $gameVariables.value(TM.VNLose) || 0;
            return [
                { text: wins + (wins === 1 ? ' vitória' : ' vitórias') },
                { text: losses + (losses === 1 ? ' derrota' : ' derrotas') }
            ];
        },

        update: function () {
            Scene_MenuBase.prototype.update.call(this);
            this._previewWindow.setDeckId(this._deckWindow.index());
            updateChrome(this, 'Cima / Baixo: deck      Confirmar: duelar      Cancelar: desistir');
        },

        stop: function () {
            Scene_MenuBase.prototype.stop.call(this);
            startOutro(this);
        },

        isBusy: function () {
            return chromeBusy(this) || Scene_MenuBase.prototype.isBusy.call(this);
        }
    };

    //=========================================================================
    // Duelo — layout (centro calculado em runtime)
    //=========================================================================

    var STATE_COLORS = { 1: UI.MUTED, 2: '#ff9f43', 3: '#c49bff', 4: GOOD, 5: '#b7ff6a', 6: '#ff9f43', 7: '#9fb3c8' };
    var MESSAGE_COLORS = { 0: '#ffffff', 5: SKILL_COLOR, 10: UI.POWER, 13: '#c49bff', 14: UI.GOLD, 16: UI.ACCENT, 18: '#ff9f43', 20: UI.GOLD, 24: GOOD, 26: '#b7ff6a' };

    function duelLayout() {
        var W = Graphics.boxWidth;
        var H = Graphics.boxHeight;
        var cx = W / 2;
        return {
            W: W,
            H: H,
            activeW: 168,
            activeH: 252,
            benchW: 72,
            benchH: 108,
            activeBottom: 386,
            player: { activeX: cx - 194, benchX: 62 },
            enemy: { activeX: cx + 194, benchX: W - 62 },
            benchTop: 90,
            benchBottom: 330,
            itemBottom: 444,
            statsY: 392,
            centerY: 258
        };
    }

    // Retangulo (x = centro, y = base) da carta numa posicao do campo:
    // 0 = ativa, 1.. = banco, 'item' = carta de item.
    function slotTarget(L, side, slot, size) {
        var s = L[side];
        if (slot === 'item') return { x: s.benchX, y: L.itemBottom, w: L.benchW, h: L.benchH };
        if (slot === 0) return { x: s.activeX, y: L.activeBottom, w: L.activeW, h: L.activeH };
        var n = Math.max(1, size - 1);
        var slotH = Math.min(L.benchH + 10, Math.floor((L.benchBottom - L.benchTop) / n));
        var h = slotH - 10;
        return { x: s.benchX, y: L.benchTop + slot * slotH, w: Math.round(h / 1.5), h: h };
    }

    function playerName(deck) {
        var name = String(deck.userName() || '').replace(/\x1b/g, '');
        return name === 'プレイヤー' || !name ? 'Você' : name;
    }

    function uniqueStates(deck) {
        var list = [];
        (deck._states || []).forEach(function (id) {
            if (list.indexOf(id) < 0) list.push(id);
        });
        return list;
    }

    function advantageActive(b) {
        if (!b || !b.playerDeck() || !$gameSystem.isTypeBonusEnabled() || !b._typeBonus) return false;
        var attacker = b.turn ? b.playerDeck() : b.enemyDeck();
        var target = b.turn ? b.enemyDeck() : b.playerDeck();
        if (attacker.lose >= attacker.size() || target.lose >= target.size()) return false;
        return typeBeats(attacker.cardType(), target.cardType());
    }

    //=========================================================================
    // Sprite_DTDuelCard — carta no campo. Le do Game_Card do TMCard o
    // tremor, o cinza, as animacoes e se esta virada; a posicao e calculada
    // aqui (ativa / banco / item), com animacao propria.
    //=========================================================================

    function Sprite_DTDuelCard() {
        this.initialize.apply(this, arguments);
    }

    Sprite_DTDuelCard.prototype = Object.create(Sprite_Base.prototype);
    Sprite_DTDuelCard.prototype.constructor = Sprite_DTDuelCard;

    Sprite_DTDuelCard.prototype.initialize = function (deck, index, side, layout, order) {
        Sprite_Base.prototype.initialize.call(this);
        this._deck = deck;
        this._index = index;
        this._side = side;
        this._layout = layout;
        this._card = index < 0 ? deck.itemCard() : deck.card(index);
        this.anchor.x = 0.5;
        this.anchor.y = 1;
        this._toneKey = '';
        this._sizeKey = '';
        this._slotKey = '';
        this._hidden = null;
        var target = this.targetRect();
        // Entrada: as cartas vem de fora da tela, uma depois da outra.
        this._cur = { x: side === 'player' ? -140 : layout.W + 140, y: target.y, w: target.w };
        this._tween = 0;
        this._tweenLen = 24;
        this._delay = 6 + order * 4;
        this.createGlow();
        this.createKoMark();
        this.createStoredMark();
        this.updateSlot();
        this.updateSprite();
    };

    Sprite_DTDuelCard.prototype.targetRect = function () {
        var deck = this._deck;
        if (this._index < 0) return slotTarget(this._layout, this._side, 'item', deck.size());
        var size = deck.size();
        var slot = ((this._index - deck.lose) % size + size) % size;
        return slotTarget(this._layout, this._side, slot, size);
    };

    Sprite_DTDuelCard.prototype.isKnockedOut = function () {
        return this._index >= 0 && this._index < this._deck.lose;
    };

    Sprite_DTDuelCard.prototype.isAtActiveSpot = function () {
        return this._index >= 0 && this._to && this._to.w >= this._layout.activeW && this._tween >= this._tweenLen;
    };

    Sprite_DTDuelCard.prototype.updateSlot = function () {
        var target = this.targetRect();
        var key = target.x + ':' + target.y + ':' + target.w;
        if (key === this._slotKey) return;
        this._slotKey = key;
        this._from = { x: this._cur.x, y: this._cur.y, w: this._cur.w };
        this._to = target;
        this._tween = 0;
        this.refreshBitmap();
    };

    // A face e desenhada no tamanho do destino (ativa ou banco), para o
    // texto ficar nitido; durante a animacao ela so e escalada.
    Sprite_DTDuelCard.prototype.refreshBitmap = function () {
        var t = this._to;
        var hidden = this._card.isHiding();
        var key = (hidden ? 'back' : 'face') + ':' + t.w + 'x' + t.h + ':' + cardStyle();
        if (key === this._sizeKey) return;
        this._sizeKey = key;
        this._hidden = hidden;
        this.bitmap = hidden ? backBitmap(t.w, t.h) : faceBitmap(this._card.id(), t.w, t.h);
        this._bitmapW = t.w;
        this.refreshGlow(t.w, t.h);
        this.refreshKoMark(t.w, t.h);
    };

    Sprite_DTDuelCard.prototype.update = function () {
        Sprite_Base.prototype.update.call(this);
        if (this._hidden !== this._card.isHiding()) this._sizeKey = '';
        this.updateSlot();
        this.refreshBitmap();
        this.updateTween();
        this.updateSprite();
        this.updateTone();
        this.updateCardAnimations();
        this.updateGlow();
        this._koMark.visible = this.isKnockedOut();
        this.updateStoredMark();
    };

    Sprite_DTDuelCard.prototype.updateTween = function () {
        if (this._delay > 0) {
            this._delay--;
            return;
        }
        if (this._tween >= this._tweenLen) return;
        this._tween++;
        var e = ease(this._tween / this._tweenLen);
        var f = this._from;
        var t = this._to;
        this._cur.x = f.x + (t.x - f.x) * e;
        this._cur.y = f.y + (t.y - f.y) * e;
        this._cur.w = f.w + (t.w - f.w) * e;
    };

    Sprite_DTDuelCard.prototype.updateSprite = function () {
        this.x = Math.round(this._cur.x + (this._card._shiftX || 0));
        this.y = Math.round(this._cur.y);
        var s = this._cur.w / Math.max(1, this._bitmapW);
        this.scale.x = s;
        this.scale.y = s;
    };

    // Cinza do TMCard (KO, carta de item recarregando); KO tambem escurece.
    Sprite_DTDuelCard.prototype.updateTone = function () {
        var gray = this._card.colorToneGray();
        var ko = this.isKnockedOut();
        var key = gray + (ko ? 'k' : '');
        if (key === this._toneKey) return;
        this._toneKey = key;
        var dark = ko ? -70 : 0;
        this.setColorTone([dark, dark, dark, gray]);
    };

    // Mesmo tratamento do Sprite_Card do TMCard.
    Sprite_DTDuelCard.prototype.updateCardAnimations = function () {
        while (this._card.isAnimationRequested()) {
            var data = this._card.shiftAnimation();
            var animation = $dataAnimations[data.animationId];
            if (!animation) continue;
            var delay = animation.position === 3 ? 0 : data.delay;
            this.startAnimation(animation, data.mirror, delay);
        }
    };

    Sprite_DTDuelCard.prototype.sideColor = function () {
        return this._side === 'player' ? UI.ACCENT : UI.POWER;
    };

    Sprite_DTDuelCard.prototype.createGlow = function () {
        this._glow = new Sprite();
        this._glow.anchor.x = 0.5;
        this._glow.anchor.y = 1;
        this._glow.opacity = 0;
        this.addChild(this._glow);
    };

    Sprite_DTDuelCard.prototype.refreshGlow = function (w, h) {
        var pad = 6;
        var bitmap = new Bitmap(w + pad * 2, h + pad * 2);
        var color = this.sideColor();
        UI.fillRoundRect(bitmap, 3, 3, bitmap.width - 6, bitmap.height - 6, 14, null, hexToRgba(color, 0.35), 6);
        UI.fillRoundRect(bitmap, 3, 3, bitmap.width - 6, bitmap.height - 6, 14, null, color, 2.5);
        this._glow.bitmap = bitmap;
        this._glow.y = pad;
    };

    // Carta ativa de quem ataca: contorno pulsando. Item pronto: contorno
    // mais fraco.
    Sprite_DTDuelCard.prototype.updateGlow = function () {
        var b = DTCardGame.battle;
        var strength = 0;
        if (b && this.isAtActiveSpot() && this._deck.lose < this._deck.size()) {
            if ((this._side === 'player') === !!b.turn) strength = 1;
        } else if (this._index < 0 && this._card.colorToneGray() === 0) {
            strength = 0.55;
        }
        var pulse = (Math.sin(Graphics.frameCount / 9) + 1) / 2;
        this._glow.opacity = strength * (120 + pulse * 135);
    };

    Sprite_DTDuelCard.prototype.createKoMark = function () {
        this._koMark = new Sprite();
        this._koMark.anchor.x = 0.5;
        this._koMark.anchor.y = 1;
        this._koMark.visible = false;
        this.addChild(this._koMark);
    };

    Sprite_DTDuelCard.prototype.refreshKoMark = function (w, h) {
        var bitmap = new Bitmap(w, h);
        var size = Math.max(16, Math.round(w * 0.34));
        var bh = Math.round(size * 1.3);
        var by = Math.round((h - bh) / 2);
        UI.fillRoundRect(bitmap, 4, by, w - 8, bh, bh / 2, 'rgba(8, 16, 34, 0.85)', UI.POWER, 2);
        bitmap.fontSize = size;
        bitmap.textColor = UI.POWER;
        bitmap.outlineWidth = 0;
        bitmap.drawText('KO', 0, by, w, bh, 'center');
        this._koMark.bitmap = bitmap;
    };

    // Dano guardado numa carta de tras (DT_CardEffects): selo "-X HP" sobre
    // a arte, que pulsa e pisca quando aumenta. Segue as mensagens do duelo.
    Sprite_DTDuelCard.prototype.storedDamage = function () {
        if (this._index < 0 || this._index <= this._deck.lose) return 0;
        var draw = this._deck._dtBenchDraw;
        return draw ? draw[this._index] || 0 : 0;
    };

    Sprite_DTDuelCard.prototype.createStoredMark = function () {
        this._storedMark = new Sprite();
        this._storedMark.anchor.x = 0.5;
        this._storedMark.anchor.y = 0.5;
        this._storedMark.visible = false;
        this._storedValue = 0;
        this._storedKey = '';
        this._storedPulse = 0;
        this.addChild(this._storedMark);
    };

    Sprite_DTDuelCard.prototype.drawStoredMark = function (value, w) {
        var bw = Math.max(44, Math.round(w * 0.82));
        var bh = Math.max(20, Math.round(bw * 0.36));
        var bitmap = new Bitmap(bw, bh);
        UI.fillRoundRect(bitmap, 2, 2, bw - 4, bh - 4, (bh - 4) / 2, 'rgba(8, 16, 34, 0.92)', UI.POWER, 2);
        bitmap.fontSize = Math.max(11, Math.round(bh * 0.58));
        bitmap.textColor = UI.POWER;
        bitmap.outlineWidth = 0;
        bitmap.drawText('-' + value + ' HP', 0, 0, bw, bh, 'center');
        this._storedMark.bitmap = bitmap;
    };

    Sprite_DTDuelCard.prototype.updateStoredMark = function () {
        var value = this.storedDamage();
        var w = this._bitmapW || 0;
        var key = value + ':' + w;
        if (key !== this._storedKey) {
            if (value > this._storedValue) this._storedPulse = 20;
            this._storedKey = key;
            this._storedValue = value;
            if (value > 0) this.drawStoredMark(value, w);
        }
        var mark = this._storedMark;
        mark.visible = value > 0 && !this._card.isHiding();
        // So mexe na cor enquanto pulsa (as animacoes usam a mesma cor).
        if (this._storedPulse > 0) {
            this._storedPulse--;
            this.setBlendColor([255, 60, 60, this._storedPulse * 7]);
        }
        if (!mark.visible) return;
        var h = this.bitmap ? this.bitmap.height : 0;
        mark.y = -Math.round(h * 0.52);
        var k = 1 + this._storedPulse * 0.02;
        mark.scale.x = k;
        mark.scale.y = k;
    };

    //=========================================================================
    // Sprite_DTDuelStats — HP, ATK e estados da carta ativa de um lado.
    // Usa os valores "de exibicao" do TMCard (hpDraw/atkDraw), que andam
    // junto com as mensagens.
    //=========================================================================

    function Sprite_DTDuelStats() {
        this.initialize.apply(this, arguments);
    }

    Sprite_DTDuelStats.prototype = Object.create(Sprite.prototype);
    Sprite_DTDuelStats.prototype.constructor = Sprite_DTDuelStats;

    Sprite_DTDuelStats.prototype.initialize = function (deck, side, layout, spawn) {
        Sprite.prototype.initialize.call(this, new Bitmap(184, 82));
        this._deck = deck;
        this._side = side;
        this._spawn = spawn;
        this.x = layout[side].activeX - 92;
        this.y = layout.statsY;
        this._started = false;
        this._initHp = deck.hp;
        this._initAtk = deck.atk;
        this._lose = deck.lose;
        this._lastHp = deck.hp;
        this._lastAtk = deck.atk;
        this._hp = deck.hp;
        this._step = 0;
        this._key = '';
        this.opacity = 0;
    };

    Sprite_DTDuelStats.prototype.targets = function () {
        var deck = this._deck;
        if (!this._started && (deck.hpDraw > 0 || deck.atkDraw > 0)) this._started = true;
        if (!this._started) return { hp: this._initHp, atk: this._initAtk };
        return { hp: deck.hpDraw, atk: deck.atkDraw };
    };

    Sprite_DTDuelStats.prototype.update = function () {
        Sprite.prototype.update.call(this);
        if (this.opacity < 255) this.opacity += 12;
        var deck = this._deck;
        var t = this.targets();
        if (deck.lose !== this._lose) {
            // Carta nova entrou: sem contagem nem aviso de cura.
            this._lose = deck.lose;
            this._hp = t.hp;
            this._lastHp = t.hp;
            this._lastAtk = t.atk;
        } else {
            if (t.hp !== this._lastHp) {
                this._spawn(this._side, signed(t.hp - this._lastHp), t.hp < this._lastHp ? UI.POWER : GOOD, true);
                this._lastHp = t.hp;
            }
            if (t.atk !== this._lastAtk) {
                this._spawn(this._side, atkLabel() + ' ' + signed(t.atk - this._lastAtk), t.atk < this._lastAtk ? UI.MUTED : UI.GOLD, false);
                this._lastAtk = t.atk;
            }
        }
        if (this._hp !== t.hp && ++this._step >= 2) {
            this._step = 0;
            var diff = t.hp - this._hp;
            // Diferenca menor que 1 (HP quebrado) vai direto ao alvo; senao
            // o passo de 1 passava do ponto e o numero oscilava sem parar.
            if (Math.abs(diff) < 1) this._hp = t.hp;
            else this._hp += (diff > 0 ? 1 : -1) * Math.max(1, Math.floor(Math.abs(diff) / 4));
        }
        var b = DTCardGame.battle;
        var maxAtk = b ? b.maxAtk : TM.MaxAtk;
        var card = deck.card();
        var base = card ? card.hp() : 0;
        var states = uniqueStates(deck);
        var key = [this._hp, t.atk, maxAtk, base, states.join(','), deck.lose].join('|');
        if (key === this._key) return;
        this._key = key;
        this.redraw(this._hp, t.atk, maxAtk, base, states);
    };

    Sprite_DTDuelStats.prototype.redraw = function (hp, atk, maxAtk, base, states) {
        var c = this.bitmap;
        var w = c.width;
        var h = c.height;
        var color = this._side === 'player' ? UI.ACCENT : UI.POWER;
        c.clear();
        UI.fillRoundRect(c, 1, 1, w - 2, h - 2, 12, 'rgba(8, 16, 34, 0.94)', hexToRgba(color, 0.45), 1.5);
        var bx = 46;
        var bw = 84;
        var over = base > 0 && hp > base;

        c.outlineWidth = 0;
        c.fontSize = 12;
        c.textColor = GOOD;
        c.drawText(paramName(3, 'HP'), 12, 4, 34, 24);
        UI.fillRoundRect(c, bx, 12, bw, 8, 4, 'rgba(255, 255, 255, 0.12)', null);
        var rate = base > 0 ? Math.min(1, hp / base) : 0;
        if (rate > 0) {
            c.gradientFillRect(bx + 1, 13, Math.max(6, Math.floor((bw - 2) * rate)), 6, over ? UI.GOLD : '#2fbf71', over ? '#ffe28a' : GOOD);
        }
        c.fontSize = 22;
        c.textColor = over ? UI.GOLD_TEXT : (hp <= 0 ? UI.POWER : '#ffffff');
        c.drawText(String(hp), bx + bw, 1, w - bx - bw - 12, 30, 'right');

        c.fontSize = 12;
        c.textColor = UI.POWER;
        c.drawText(atkLabel(), 12, 30, 34, 22);
        var n = Math.max(1, maxAtk);
        var gap = 2;
        var pw = Math.max(2, Math.floor((bw - gap * (n - 1)) / n));
        for (var i = 0; i < n; i++) {
            UI.fillRoundRect(c, bx + i * (pw + gap), 36, pw, 9, 2, i < atk ? UI.POWER : 'rgba(255, 255, 255, 0.12)', null);
        }
        c.fontSize = 18;
        c.textColor = '#ffffff';
        c.drawText(String(atk), bx + bw, 29, w - bx - bw - 12, 24, 'right');

        var sx = 10;
        var sy = 57;
        for (var s = 0; s < states.length; s++) {
            var name = _stateNames[states[s]] || ('Estado ' + states[s]);
            c.fontSize = 10;
            var pillW = c.measureTextWidth(name) + 20;
            if (sx + pillW > w - 10) {
                drawStylePill(c, '+' + (states.length - s), sx, sy, 18, UI.MUTED, 10, false);
                break;
            }
            sx += drawStylePill(c, name, sx, sy, 18, STATE_COLORS[states[s]] || UI.MUTED, 10, false) + 4;
        }
    };

    //=========================================================================
    // Sprite_DTItemCharge — recarga da carta de item (no lugar do numero
    // azul do TMCard)
    //=========================================================================

    function Sprite_DTItemCharge() {
        this.initialize.apply(this, arguments);
    }

    Sprite_DTItemCharge.prototype = Object.create(Sprite.prototype);
    Sprite_DTItemCharge.prototype.constructor = Sprite_DTItemCharge;

    Sprite_DTItemCharge.prototype.initialize = function (deck, side, layout) {
        Sprite.prototype.initialize.call(this, new Bitmap(110, 22));
        this._deck = deck;
        this._side = side;
        this.anchor.x = 0.5;
        this.x = layout[side].benchX;
        this.y = layout.itemBottom + 4;
        this._key = '';
    };

    Sprite_DTItemCharge.prototype.update = function () {
        Sprite.prototype.update.call(this);
        var card = this._deck.itemCard();
        if (!card) return;
        var charging = card.colorToneGray() > 0;
        var text = charging ? itemParamName(0, 'Recarga') + ' ' + Math.max(0, this._deck.chargeTime - 1) : 'Pronta';
        if (text === this._key) return;
        this._key = text;
        var c = this.bitmap;
        c.clear();
        c.fontSize = 11;
        var w = Math.min(c.width, c.measureTextWidth(text) + 20);
        var color = charging ? UI.MUTED : (this._side === 'player' ? UI.ACCENT : UI.POWER);
        drawStylePill(c, text, (c.width - w) / 2, 1, 20, color, 11, false);
    };

    //=========================================================================
    // Sprite_DTDuelHud — barra do topo: jogador, turno e adversario
    //=========================================================================

    function Sprite_DTDuelHud() {
        this.initialize.apply(this, arguments);
    }

    Sprite_DTDuelHud.prototype = Object.create(Sprite.prototype);
    Sprite_DTDuelHud.prototype.constructor = Sprite_DTDuelHud;

    Sprite_DTDuelHud.prototype.initialize = function (layout) {
        Sprite.prototype.initialize.call(this, new Bitmap(layout.W - 32, 68));
        this.x = 16;
        this.y = 8;
        this._key = '';
        this.opacity = 0;
    };

    Sprite_DTDuelHud.prototype.update = function () {
        Sprite.prototype.update.call(this);
        if (this.opacity < 255) this.opacity += 15;
        var b = DTCardGame.battle;
        if (!b) return;
        var pd = b.playerDeck();
        var ed = b.enemyDeck();
        var key = [b._turnCount, !!b.turn, pd.lose, ed.lose].join('|');
        if (key === this._key) return;
        this._key = key;
        this.redraw(b, pd, ed);
    };

    Sprite_DTDuelHud.prototype.redraw = function (b, pd, ed) {
        var c = this.bitmap;
        var w = c.width;
        var h = c.height;
        c.clear();
        UI.fillRoundRect(c, 1, 1, w - 2, h - 2, 14, 'rgba(8, 16, 34, 0.94)', UI.ACCENT_SOFT, 2);
        UI.drawCorners(c, 3, 3, w - 6, h - 6, 12, UI.ACCENT);
        var mine = !!b.turn;
        var color = mine ? UI.ACCENT : UI.POWER;
        var bw = 156;
        var bx = Math.round((w - bw) / 2);
        UI.fillRoundRect(c, bx, 6, bw, h - 12, 12, hexToRgba(color, 0.12), color, 2);
        c.outlineWidth = 0;
        c.fontSize = 11;
        c.textColor = color;
        c.drawText('TURNO', bx, 8, bw, 14, 'center');
        c.fontSize = 24;
        c.textColor = '#ffffff';
        c.drawText(pad2(Math.max(1, b._turnCount || 0)) + ' / ' + pad2(TM.MaxTurn), bx, 19, bw, 28, 'center');
        c.fontSize = 11;
        c.textColor = color;
        c.drawText(mine ? 'SUA VEZ' : 'VEZ DO ADVERSÁRIO', bx, 46, bw, 14, 'center');
        this.drawPlate(pd, 18, bx - 36, 'VOCÊ', UI.ACCENT, false);
        this.drawPlate(ed, bx + bw + 18, w - 18 - (bx + bw + 18), 'ADVERSÁRIO', UI.POWER, true);
    };

    Sprite_DTDuelHud.prototype.drawPlate = function (deck, x, width, tag, color, right) {
        var c = this.bitmap;
        var align = right ? 'right' : 'left';
        c.fontSize = 12;
        c.textColor = color;
        c.drawText(tag, x, 6, width, 16, align);
        var name = playerName(deck);
        fitFont(c, name, width, 21, 14);
        c.textColor = '#ffffff';
        c.drawText(name, x, 20, width, 26, align);
        var size = deck.size();
        var alive = size - deck.lose;
        var pipsW = size * 14;
        var px = right ? x + width - pipsW + 5 : x + 5;
        for (var i = 0; i < size; i++) {
            var on = right ? i >= size - alive : i < alive;
            drawDot(c, px + i * 14, 55, 4.5, on ? color : null, on ? null : 'rgba(159, 179, 200, 0.55)');
        }
        var cost = paramName(2, 'Custo') + ' ' + deck.cost();
        c.fontSize = 13;
        c.textColor = UI.MUTED;
        if (right) {
            c.drawText(cost, x, 46, width - pipsW - 8, 18, 'right');
        } else {
            c.drawText(cost, x + pipsW + 8, 46, width - pipsW - 8, 18, 'left');
        }
    };

    //=========================================================================
    // Sprite_DTTurnArrow — seta do atacante para o defensor + "VANTAGEM"
    //=========================================================================

    function chevronBitmap(color) {
        var bitmap = new Bitmap(26, 42);
        var ctx = bitmap._context;
        ctx.save();
        ctx.strokeStyle = color;
        ctx.lineWidth = 6;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(7, 7);
        ctx.lineTo(19, 21);
        ctx.lineTo(7, 35);
        ctx.stroke();
        ctx.restore();
        bitmap._setDirty();
        return bitmap;
    }

    function Sprite_DTTurnArrow() {
        this.initialize.apply(this, arguments);
    }

    Sprite_DTTurnArrow.prototype = Object.create(Sprite.prototype);
    Sprite_DTTurnArrow.prototype.constructor = Sprite_DTTurnArrow;

    Sprite_DTTurnArrow.prototype.initialize = function (layout) {
        Sprite.prototype.initialize.call(this);
        this.x = layout.W / 2;
        this.y = layout.centerY;
        this._colors = { player: chevronBitmap(UI.ACCENT), enemy: chevronBitmap(UI.POWER) };
        this._chevrons = [];
        for (var i = 0; i < 3; i++) {
            var s = new Sprite();
            s.anchor.x = 0.5;
            s.anchor.y = 0.5;
            s.x = (i - 1) * 26;
            this._chevrons.push(s);
            this.addChild(s);
        }
        this._advantage = new Sprite(this.makeAdvantageBitmap());
        this._advantage.anchor.x = 0.5;
        this._advantage.anchor.y = 0.5;
        this._advantage.y = 44;
        this._advantage.visible = false;
        this.addChild(this._advantage);
        this._turn = null;
        this.opacity = 0;
    };

    Sprite_DTTurnArrow.prototype.makeAdvantageBitmap = function () {
        var bitmap = new Bitmap(150, 26);
        bitmap.fontSize = 12;
        var text = 'VANTAGEM +1';
        var w = bitmap.measureTextWidth(text) + 24;
        drawStylePill(bitmap, text, (150 - w) / 2, 2, 22, UI.GOLD, 12, false);
        return bitmap;
    };

    Sprite_DTTurnArrow.prototype.update = function () {
        Sprite.prototype.update.call(this);
        if (this.opacity < 255) this.opacity += 10;
        var b = DTCardGame.battle;
        if (!b) return;
        var mine = !!b.turn;
        if (this._turn !== mine) {
            this._turn = mine;
            var bitmap = mine ? this._colors.player : this._colors.enemy;
            this._chevrons.forEach(function (s, i) {
                s.bitmap = bitmap;
                // Lado do adversario: seta invertida (aponta para o jogador).
                s.scale.x = mine ? 1 : -1;
                s.x = (i - 1) * 26 * (mine ? 1 : -1);
            });
        }
        var frame = Graphics.frameCount;
        this._chevrons.forEach(function (s, i) {
            s.opacity = 60 + 195 * (Math.sin(frame / 7 - i * 1.1) + 1) / 2;
        });
        var adv = advantageActive(b);
        this._advantage.visible = adv;
        if (adv) {
            var k = 1 + Math.sin(frame / 10) * 0.04;
            this._advantage.scale.x = k;
            this._advantage.scale.y = k;
        }
    };

    //=========================================================================
    // Sprite_DTDuelPopup — numero de dano/cura/ATK subindo sobre a carta
    //=========================================================================

    function Sprite_DTDuelPopup() {
        this.initialize.apply(this, arguments);
    }

    Sprite_DTDuelPopup.prototype = Object.create(Sprite.prototype);
    Sprite_DTDuelPopup.prototype.constructor = Sprite_DTDuelPopup;

    Sprite_DTDuelPopup.prototype.initialize = function (text, color, big) {
        Sprite.prototype.initialize.call(this, new Bitmap(220, 52));
        var c = this.bitmap;
        c.fontSize = big ? 36 : 20;
        c.textColor = color;
        c.outlineWidth = big ? 6 : 4;
        c.outlineColor = 'rgba(0, 0, 0, 0.85)';
        c.drawText(text, 0, 0, c.width, c.height, 'center');
        this.anchor.x = 0.5;
        this.anchor.y = 0.5;
        this._life = 0;
        this._done = false;
    };

    Sprite_DTDuelPopup.prototype.update = function () {
        Sprite.prototype.update.call(this);
        this._life++;
        this.y -= this._life < 18 ? 1.5 : 0.35;
        var k = this._life < 8 ? 1.35 - this._life * 0.045 : 1;
        this.scale.x = k;
        this.scale.y = k;
        this.opacity = this._life > 36 ? 255 - (this._life - 36) * 18 : 255;
        if (this._life > 50) this._done = true;
    };

    //=========================================================================
    // Sprite_DTDuelResult — selo do resultado (vnResult do TMCard)
    //=========================================================================

    function Sprite_DTDuelResult() {
        this.initialize.apply(this, arguments);
    }

    Sprite_DTDuelResult.prototype = Object.create(Sprite.prototype);
    Sprite_DTDuelResult.prototype.constructor = Sprite_DTDuelResult;

    Sprite_DTDuelResult.prototype.initialize = function (result, subtitle, layout) {
        Sprite.prototype.initialize.call(this, new Bitmap(520, 150));
        this.anchor.x = 0.5;
        this.anchor.y = 0.5;
        this.x = layout.W / 2;
        this.y = layout.centerY;
        this._count = 0;
        this.opacity = 0;
        this.draw(result, subtitle);
    };

    Sprite_DTDuelResult.prototype.draw = function (result, subtitle) {
        var titles = { 0: 'Empate', 1: 'Derrota', 2: 'Vitória!', 3: 'Tempo esgotado' };
        var colors = { 0: UI.MUTED, 1: UI.POWER, 2: UI.GOLD, 3: UI.MUTED };
        var title = titles[result] || 'Fim do duelo';
        var color = colors[result] || UI.ACCENT;
        var c = this.bitmap;
        var w = c.width;
        var h = c.height;
        UI.fillRoundRect(c, 2, 2, w - 4, h - 4, 16, 'rgba(8, 16, 34, 0.96)', color, 2.5);
        UI.drawCorners(c, 7, 7, w - 14, h - 14, 16, color);
        var ty = subtitle ? 20 : 40;
        c.fontSize = 48;
        c.textColor = color;
        c.outlineWidth = 5;
        c.outlineColor = 'rgba(0, 0, 0, 0.6)';
        c.drawText(title, 0, ty, w, 64, 'center');
        var ly = ty + 72;
        c.gradientFillRect(60, ly, (w - 120) / 2, 2, hexToRgba(color, 0), color);
        c.gradientFillRect(w / 2, ly, (w - 120) / 2, 2, color, hexToRgba(color, 0));
        if (subtitle) {
            c.fontSize = 19;
            c.textColor = '#ffffff';
            c.outlineWidth = 3;
            c.drawText(subtitle, 0, ly + 8, w, 28, 'center');
        }
    };

    Sprite_DTDuelResult.prototype.update = function () {
        Sprite.prototype.update.call(this);
        if (this._count > 30) return;
        this._count++;
        var e = ease(this._count / 18);
        var k = 1.25 - 0.25 * e;
        this.scale.x = k;
        this.scale.y = k;
        this.opacity = 255 * Math.min(1, this._count / 10);
        var flash = Math.max(0, 200 * (1 - this._count / 14));
        this.setBlendColor([255, 255, 255, flash]);
    };

    //=========================================================================
    // Spriteset_DTCardBattle — fundo, cartas, HUD e efeitos do duelo
    //=========================================================================

    function Spriteset_DTCardBattle() {
        this.initialize.apply(this, arguments);
    }

    Spriteset_DTCardBattle.prototype = Object.create(Spriteset_Base.prototype);
    Spriteset_DTCardBattle.prototype.constructor = Spriteset_DTCardBattle;

    Spriteset_DTCardBattle.prototype.initialize = function () {
        this._dtLayout = duelLayout();
        this._popups = [];
        this._result = null;
        Spriteset_Base.prototype.initialize.call(this);
    };

    Spriteset_DTCardBattle.prototype.createLowerLayer = function () {
        Spriteset_Base.prototype.createLowerLayer.call(this);
        this.createDuelBackground();
        this.createParticles();
        this.createCards();
        this.createStats();
        this.createCenter();
        this.createHud();
    };

    // Mesma imagem que o TMCard escolheria (CardBattle BackImage + variavel),
    // cobrindo a tela, sob uma camada escura com grade e linhas.
    Spriteset_DTCardBattle.prototype.createDuelBackground = function () {
        var L = this._dtLayout;
        var info = (window.TMPlugin.SBI && window.TMPlugin.SBI.cardbattle) || { images: [], variableId: 0 };
        var index = info.variableId ? $gameVariables.value(info.variableId) - 1 : 0;
        var name = index >= 0 && info.images ? info.images[index] : null;
        var bitmap = ImageManager.loadPicture(name || 'cardbattle');
        var bg = new Sprite(bitmap);
        bg.anchor.x = 0.5;
        bg.anchor.y = 0.5;
        bg.x = L.W / 2;
        bg.y = L.H / 2;
        bitmap.addLoadListener(function () {
            var s = Math.max(L.W / Math.max(1, bitmap.width), L.H / Math.max(1, bitmap.height));
            bg.scale.x = s;
            bg.scale.y = s;
        });
        this._baseSprite.addChild(bg);
        this._baseSprite.addChild(new Sprite(this.makeOverlay()));
    };

    Spriteset_DTCardBattle.prototype.makeOverlay = function () {
        var L = this._dtLayout;
        var w = L.W;
        var h = L.H;
        var bmp = new Bitmap(w, h);
        bmp.fillAll('rgba(2, 6, 16, 0.80)');
        bmp.gradientFillRect(0, 0, w, 140, 'rgba(10, 40, 80, 0.45)', 'rgba(10, 40, 80, 0)', true);
        bmp.gradientFillRect(0, h - 170, w, 170, 'rgba(2, 6, 16, 0)', 'rgba(2, 6, 16, 0.65)', true);
        var ctx = bmp._context;
        [[L.player.activeX, UI.ACCENT], [L.enemy.activeX, UI.POWER]].forEach(function (glow) {
            var grad = ctx.createRadialGradient(glow[0], L.centerY, 10, glow[0], L.centerY, 230);
            grad.addColorStop(0, hexToRgba(glow[1], 0.13));
            grad.addColorStop(1, hexToRgba(glow[1], 0));
            ctx.fillStyle = grad;
            ctx.fillRect(0, 0, w, h);
        });
        var x;
        var y;
        for (x = 0; x < w; x += 32) bmp.fillRect(x, 0, 1, h, 'rgba(79, 216, 255, 0.035)');
        for (y = 0; y < h; y += 32) bmp.fillRect(0, y, w, 1, 'rgba(79, 216, 255, 0.035)');
        for (y = 0; y < h; y += 4) bmp.fillRect(0, y, w, 1, 'rgba(79, 216, 255, 0.022)');
        for (y = 96; y < 470; y += 14) bmp.fillRect(Math.round(w / 2), y, 1, 7, 'rgba(79, 216, 255, 0.14)');
        bmp._setDirty();
        return bmp;
    };

    // Particulas ciano subindo (no lugar das "Particles" do TMCard).
    Spriteset_DTCardBattle.prototype.createParticles = function () {
        var L = this._dtLayout;
        var dot = new Bitmap(12, 12);
        var ctx = dot._context;
        var grad = ctx.createRadialGradient(6, 6, 0, 6, 6, 6);
        grad.addColorStop(0, 'rgba(180, 240, 255, 1)');
        grad.addColorStop(0.4, 'rgba(79, 216, 255, 0.6)');
        grad.addColorStop(1, 'rgba(79, 216, 255, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 12, 12);
        dot._setDirty();
        this._motes = [];
        for (var i = 0; i < 18; i++) {
            var s = new Sprite(dot);
            s.anchor.x = 0.5;
            s.anchor.y = 0.5;
            s.blendMode = Graphics.BLEND_ADD;
            s.x = Math.random() * L.W;
            s.y = Math.random() * L.H;
            s._vy = -(0.2 + Math.random() * 0.55);
            s._vx = (Math.random() - 0.5) * 0.2;
            s._phase = Math.random() * Math.PI * 2;
            var k = 0.4 + Math.random() * 0.8;
            s.scale.x = k;
            s.scale.y = k;
            this._motes.push(s);
            this._baseSprite.addChild(s);
        }
    };

    Spriteset_DTCardBattle.prototype.createCards = function () {
        var b = DTCardGame.battle;
        var L = this._dtLayout;
        var order = 0;
        this._cardSprites = [];
        ['player', 'enemy'].forEach(function (side) {
            var deck = side === 'player' ? b.playerDeck() : b.enemyDeck();
            for (var i = 0; i < deck.size(); i++) {
                this.addCard(new Sprite_DTDuelCard(deck, i, side, L, order++));
            }
            if (deck.itemCard()) this.addCard(new Sprite_DTDuelCard(deck, -1, side, L, order++));
        }, this);
    };

    Spriteset_DTCardBattle.prototype.addCard = function (sprite) {
        this._cardSprites.push(sprite);
        this._baseSprite.addChild(sprite);
    };

    Spriteset_DTCardBattle.prototype.createStats = function () {
        var b = DTCardGame.battle;
        var L = this._dtLayout;
        var spawn = this.spawnPopup.bind(this);
        [['player', b.playerDeck()], ['enemy', b.enemyDeck()]].forEach(function (entry) {
            this._baseSprite.addChild(new Sprite_DTDuelStats(entry[1], entry[0], L, spawn));
            if (entry[1].itemCard()) this._baseSprite.addChild(new Sprite_DTItemCharge(entry[1], entry[0], L));
        }, this);
    };

    Spriteset_DTCardBattle.prototype.createCenter = function () {
        this._arrow = new Sprite_DTTurnArrow(this._dtLayout);
        this._baseSprite.addChild(this._arrow);
    };

    Spriteset_DTCardBattle.prototype.createHud = function () {
        this._hud = new Sprite_DTDuelHud(this._dtLayout);
        this._baseSprite.addChild(this._hud);
    };

    Spriteset_DTCardBattle.prototype.spawnPopup = function (side, text, color, big) {
        var L = this._dtLayout;
        var popup = new Sprite_DTDuelPopup(text, color, big);
        popup.x = L[side].activeX + Math.round((Math.random() - 0.5) * 24);
        popup.y = L.activeBottom - L.activeH + (big ? 70 : 112);
        this._popups.push(popup);
        this._baseSprite.addChild(popup);
    };

    Spriteset_DTCardBattle.prototype.showResult = function () {
        if (this._result) return;
        var result = $gameVariables.value(TM.VNResult);
        var subtitle = '';
        if (result === 2) {
            var grade = _gradeNames[$gameVariables.value(TM.VNBattleGrade)];
            if (grade) subtitle = 'Nota ' + grade;
        } else if (result === 3) {
            subtitle = 'Limite de ' + TM.MaxTurn + ' turnos';
        }
        this._arrow.visible = false;
        this._result = new Sprite_DTDuelResult(result, subtitle, this._dtLayout);
        this.addChild(this._result);
    };

    Spriteset_DTCardBattle.prototype.update = function () {
        Spriteset_Base.prototype.update.call(this);
        this.updateParticles();
        this.updatePopups();
    };

    Spriteset_DTCardBattle.prototype.updateParticles = function () {
        var L = this._dtLayout;
        var frame = Graphics.frameCount;
        this._motes.forEach(function (s) {
            s.x += s._vx;
            s.y += s._vy;
            s.opacity = 60 + 120 * (Math.sin(frame / 24 + s._phase) + 1) / 2;
            if (s.y < -12) {
                s.y = L.H + 12;
                s.x = Math.random() * L.W;
            }
        });
    };

    Spriteset_DTCardBattle.prototype.updatePopups = function () {
        for (var i = this._popups.length - 1; i >= 0; i--) {
            var popup = this._popups[i];
            if (popup._done) {
                this._baseSprite.removeChild(popup);
                this._popups.splice(i, 1);
            }
        }
    };

    //=========================================================================
    // Window_DTDuelMessage — mensagens do duelo. Mesma logica do
    // Window_CardBattleMessage do TMCard (consome uma mensagem por vez e
    // espera OK/toque); so muda como ela aparece.
    //=========================================================================

    function Window_DTDuelMessage() {
        this.initialize.apply(this, arguments);
    }

    Window_DTDuelMessage.prototype = Object.create(Window_Base.prototype);
    Window_DTDuelMessage.prototype.constructor = Window_DTDuelMessage;

    Window_DTDuelMessage.prototype.initialize = function () {
        var w = Graphics.boxWidth - 32;
        var h = 136;
        Window_Base.prototype.initialize.call(this, 16, Graphics.boxHeight - h - 8, w, h);
        this.opacity = 0;
        this._waitFlag = false;
        this._lines = [];
        this._current = '';
        this._resultRequest = 0;
        this.createPrompt();
        this.refresh();
    };

    Window_DTDuelMessage.prototype.standardPadding = function () {
        return 8;
    };

    Window_DTDuelMessage.prototype.processAlign = function () {
    };

    Window_DTDuelMessage.prototype.createPrompt = function () {
        var bitmap = new Bitmap(16, 12);
        var ctx = bitmap._context;
        ctx.fillStyle = UI.ACCENT;
        ctx.beginPath();
        ctx.moveTo(1, 1);
        ctx.lineTo(15, 1);
        ctx.lineTo(8, 11);
        ctx.closePath();
        ctx.fill();
        bitmap._setDirty();
        this._prompt = new Sprite(bitmap);
        this._prompt.x = this.width - 34;
        this._prompt.y = this.height - 28;
        this._prompt.opacity = 0;
        this.addChild(this._prompt);
    };

    // Duelo "ao vivo" (ex.: DT_CardOnline marca battle._dtAutoMessages): as
    // mensagens passam sozinhas, no mesmo ritmo nos dois jogos.
    Window_DTDuelMessage.prototype.isAutoMode = function () {
        var b = DTCardGame.battle;
        return !!(b && b._dtAutoMessages);
    };

    Window_DTDuelMessage.prototype.autoWaitFrames = function (text) {
        var plain = stripCodes(String(text).replace(/\\TA\[\d+\]/gi, ''));
        // Mensagem so com \TA e a pausa do fim (selo do resultado).
        if (plain === '') return 38;
        return Math.max(15, Math.min(35, Math.round(10 + plain.length / 2)));
    };

    Window_DTDuelMessage.prototype.update = function () {
        Window_Base.prototype.update.call(this);
        var auto = this.isAutoMode();
        if (auto !== this._autoShown) {
            this._autoShown = auto;
            this.refresh();
        }
        if (this._waitFlag) {
            if (auto) {
                if (--this._autoWait <= 0) this._waitFlag = false;
            } else if (Input.isRepeated('ok') || TouchInput.isRepeated()) {
                this._waitFlag = false;
            }
        } else {
            var b = DTCardGame.battle;
            if (b) {
                // Tipo 3 = ME de vitoria/derrota: e a hora do selo do resultado.
                var next = b._messages && b._messages[0];
                if (next && next.type === 3) this._resultRequest = next.value || 1;
                var message = b.getMessage();
                if (message) {
                    this.pushMessage(message);
                    this._waitFlag = true;
                    this._autoWait = this.autoWaitFrames(message);
                }
            }
        }
        var bob = Math.round((Math.sin(Graphics.frameCount / 6) + 1) * 1.5);
        this._prompt.y = this.height - 28 + bob;
        this._prompt.opacity = this._waitFlag && !auto ? 255 : 0;
    };

    // \TA[n] (RS_MessageAlign) sai daqui: o painel ja centraliza, e assim
    // o alinhamento do $gameMessage nao muda. Mensagem so com \TA e uma
    // pausa: o texto anterior fica e a seta pede OK.
    Window_DTDuelMessage.prototype.pushMessage = function (text) {
        var clean = String(text).replace(/\\TA\[\d+\]/gi, '');
        if (stripCodes(clean) === '') {
            this.refresh();
            return;
        }
        if (this._current) this._lines.push(this._current);
        while (this._lines.length > 2) this._lines.shift();
        this._current = clean;
        this.refresh();
    };

    Window_DTDuelMessage.prototype.messageColor = function (n) {
        return MESSAGE_COLORS[n] || this.textColor(n);
    };

    // Texto com \c[n] em trechos coloridos.
    function colorSegments(text) {
        var segments = [];
        var color = 0;
        var re = /\\c\[(\d+)\]/gi;
        var last = 0;
        var m;
        while ((m = re.exec(text)) !== null) {
            if (m.index > last) segments.push({ text: text.slice(last, m.index), color: color });
            color = Number(m[1]);
            last = re.lastIndex;
        }
        if (last < text.length) segments.push({ text: text.slice(last), color: color });
        segments.forEach(function (s) {
            s.text = s.text.replace(/\\[A-Za-z]+\[[^\]]*\]/g, '').replace(/\\[{}]/g, '');
        });
        return segments;
    }

    Window_DTDuelMessage.prototype.drawColored = function (text, x, y, w, h, size) {
        var c = this.contents;
        var segments = colorSegments(text);
        var total;
        c.fontSize = size;
        for (;;) {
            total = 0;
            for (var i = 0; i < segments.length; i++) total += c.measureTextWidth(segments[i].text);
            if (total <= w - 40 || c.fontSize <= 14) break;
            c.fontSize--;
        }
        var tx = x + Math.max(0, (w - total) / 2);
        segments.forEach(function (s) {
            var sw = c.measureTextWidth(s.text);
            c.textColor = this.messageColor(s.color);
            c.drawText(s.text, tx, y, sw + 4, h, 'left');
            tx += sw;
        }, this);
    };

    Window_DTDuelMessage.prototype.refresh = function () {
        var c = this.contents;
        c.clear();
        UI.fillRoundRect(c, 1, 1, c.width - 2, c.height - 2, 14, 'rgba(8, 16, 34, 0.94)', UI.ACCENT_SOFT, 2);
        UI.drawCorners(c, 4, 4, c.width - 8, c.height - 8, 12, UI.ACCENT);
        var lines = this._lines;
        c.fontSize = 15;
        c.textColor = UI.MUTED;
        lines.forEach(function (line, i) {
            var slot = 2 - lines.length + i;
            c.paintOpacity = i === lines.length - 1 ? 170 : 95;
            c.drawText(stripCodes(line), 30, 10 + slot * 24, c.width - 60, 22, 'center');
        });
        c.paintOpacity = 255;
        if (lines.length > 0) c.fillRect(60, 60, c.width - 120, 1, 'rgba(255, 255, 255, 0.10)');
        var y = lines.length > 0 ? 66 : Math.round((c.height - 40) / 2);
        if (this._current) this.drawColored(this._current, 0, y, c.width, 40, 22);
        if (this._autoShown) {
            c.fontSize = 12;
            var tag = 'AO VIVO';
            var tw = c.measureTextWidth(tag) + 22;
            UI.fillRoundRect(c, 14, 10, tw, 20, 10, 'rgba(255, 90, 90, 0.18)', UI.POWER || '#ff5a5a', 1.5);
            c.fillRect(22, 18, 5, 5, UI.POWER || '#ff5a5a');
            c.textColor = '#ffffff';
            c.drawText(tag, 30, 10, tw - 16, 20, 'left');
        }
        this.resetFontSettings();
    };

    //=========================================================================
    // Ligacao com o TMCard: troca das cenas e acesso ao $gameCardBattle
    //=========================================================================

    // O $gameCardBattle e uma variavel da IIFE do TMCard. Durante o prepare
    // do duelo, um setter temporario (nao enumeravel) em Object.prototype
    // pega o objeto no "this._playerDeck = ..." do setDecks e se desfaz.
    function captureBattle(run) {
        var KEY = '_playerDeck';
        var installed = false;
        if (!DTCardGame.battle && !Object.getOwnPropertyDescriptor(Object.prototype, KEY)) {
            Object.defineProperty(Object.prototype, KEY, {
                configurable: true,
                enumerable: false,
                get: function () {
                    return undefined;
                },
                set: function (value) {
                    delete Object.prototype[KEY];
                    DTCardGame.battle = this;
                    Object.defineProperty(this, KEY, { value: value, writable: true, configurable: true, enumerable: true });
                }
            });
            installed = true;
        }
        try {
            run();
        } finally {
            if (installed && Object.getOwnPropertyDescriptor(Object.prototype, KEY)) delete Object.prototype[KEY];
        }
    }

    function duelMethods(Orig) {
        return {
            _dtDuelScene: true,

            prepare: function () {
                var self = this;
                var args = arguments;
                captureBattle(function () {
                    Orig.prototype.prepare.apply(self, args);
                });
            },

            // Sem o $gameCardBattle capturado, fica a tela original.
            createSpriteset: function () {
                var b = DTCardGame.battle;
                this._dtActive = !!(b && b.playerDeck && b.playerDeck());
                if (!this._dtActive) {
                    Orig.prototype.createSpriteset.call(this);
                    return;
                }
                clearFaceCache();
                this._spriteset = new Spriteset_DTCardBattle();
                this.addChild(this._spriteset);
            },

            createAllWindows: function () {
                if (!this._dtActive) {
                    Orig.prototype.createAllWindows.call(this);
                    return;
                }
                this._messageWindow = new Window_DTDuelMessage();
                this.addWindow(this._messageWindow);
            },

            start: function () {
                Orig.prototype.start.call(this);
                if (this._dtActive) this.startFadeIn(this.fadeSpeed(), false);
            },

            update: function () {
                Orig.prototype.update.call(this);
                if (this._dtActive && !this._dtResultShown && this._messageWindow && this._messageWindow._resultRequest) {
                    this._dtResultShown = true;
                    this._spriteset.showResult();
                }
            },

            // O TMCard chama SceneManager.pop() a cada frame da fase final;
            // com o fade de saida a cena dura mais, entao a logica para
            // assim que a troca de cena comeca.
            updateMain: function () {
                if (SceneManager.isSceneChanging()) return;
                Orig.prototype.updateMain.call(this);
            },

            stop: function () {
                Orig.prototype.stop.call(this);
                if (!this._dtActive) return;
                this.startFadeOut(this.fadeSpeed(), false);
                $gameTemp._dtCardFadeIn = true;
            }
        };
    }

    var _dtSceneCache = {};

    function subclassScene(Orig, name, methods) {
        var cached = _dtSceneCache[name];
        if (cached && cached._dtBase === Orig) return cached;
        var Sub = function () {
            this.initialize.apply(this, arguments);
        };
        Sub.prototype = Object.create(Orig.prototype);
        Sub.prototype.constructor = Sub;
        Object.keys(methods).forEach(function (key) {
            Sub.prototype[key] = methods[key];
        });
        try {
            Object.defineProperty(Sub, 'name', { value: name, configurable: true });
        } catch (e) {
            // Sem nome customizado: so afeta a depuracao.
        }
        Sub._dtBase = Orig;
        _dtSceneCache[name] = Sub;
        return Sub;
    }

    function dtSceneFor(sceneClass) {
        if (typeof sceneClass !== 'function' || sceneClass._dtBase) return sceneClass;
        switch (sceneClass.name) {
        case 'Scene_DeckEdit':
            return _enableDeckEdit ? subclassScene(sceneClass, 'Scene_DTDeckEdit', DeckEditMethods) : sceneClass;
        case 'Scene_DeckSelect':
            return _enableDeckSelect ? subclassScene(sceneClass, 'Scene_DTDeckSelect', DeckSelectMethods) : sceneClass;
        case 'Scene_CardBattle':
            return _enableDuel ? subclassScene(sceneClass, 'Scene_DTCardBattle', duelMethods(sceneClass)) : sceneClass;
        }
        return sceneClass;
    }

    var _SceneManager_goto = SceneManager.goto;
    SceneManager.goto = function (sceneClass) {
        _SceneManager_goto.call(this, dtSceneFor(sceneClass));
    };

    // Escolha de deck -> duelo: escurece a tela junto com a saida.
    var _deckSelectStop = DeckSelectMethods.stop;
    DeckSelectMethods.stop = function () {
        _deckSelectStop.call(this);
        var next = SceneManager._nextScene;
        if (next && (next._dtDuelScene || (next.constructor && next.constructor.name === 'Scene_CardBattle'))) {
            this.startFadeOut(this.fadeSpeed(), false);
        }
    };

    // Volta do duelo ao mapa com fade (o mapa so faz fade vindo de batalha
    // ou de um save carregado).
    var _Scene_Map_needsFadeIn = Scene_Map.prototype.needsFadeIn;
    Scene_Map.prototype.needsFadeIn = function () {
        if ($gameTemp._dtCardFadeIn) {
            $gameTemp._dtCardFadeIn = false;
            return true;
        }
        return _Scene_Map_needsFadeIn.call(this);
    };
})();
