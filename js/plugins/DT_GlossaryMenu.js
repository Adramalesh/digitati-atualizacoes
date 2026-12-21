//=============================================================================
// DT_GlossaryMenu.js
//=============================================================================
/*:
 * @plugindesc v1.1 Digipedia e Colecao de cartas (SceneGlossary) no Visual
 * DigiTati, com os drops em %. Requer DT_DTerminal, DT_MainMenu e DT_CardGame.
 * @author Walter
 *
 * @param Digipedia Types
 * @text Tipos da Digipedia
 * @desc Tipos do SceneGlossary (<SGType:n>) mostrados como Digipedia,
 * separados por espaco.
 * @default 1
 *
 * @param Card Types
 * @text Tipos da colecao de cartas
 * @desc Tipos do SceneGlossary mostrados como colecao de cartas (usa o
 * desenho de cartas do DT_CardGame), separados por espaco.
 * @default 3
 *
 * @param Digipedia Icon
 * @text Icone da Digipedia
 * @type number
 * @desc Vazio = o icone do app no D-Terminal.
 * @default
 *
 * @param Card Icon
 * @text Icone da colecao de cartas
 * @type number
 * @desc Vazio = o icone do app no D-Terminal.
 * @default
 *
 * @param Ignored Drops
 * @text Drops ignorados
 * @desc Itens fora da lista de drops: parte do nome ou codigo (i19, w3,
 * a46), separados por ";" ou ",". O item com o nome do Digimon sempre fica fora.
 * @default Digikey
 *
 * @param Attribute Colors
 * @text Cores dos atributos
 * @desc atributo=cor separados por ";". O atributo vem do <srpgClass> do
 * inimigo (ex.: Child/Vacina).
 * @default Vacina=#ff8a65; Vírus=#c49bff; Data=#7dffa8; Free=#9fb3c8
 *
 * @help
 * ============================================================================
 * Digipedia e Colecao de cartas
 * ============================================================================
 *
 * So muda o visual do SceneGlossary para os tipos dos parametros. Quais
 * registros existem, quais o jogador tem, o "novo", a porcentagem completa,
 * as paginas e os comandos GLOSSARY_* continuam vindo do SceneGlossary. Os
 * outros tipos (ex.: Dicas) continuam com a tela de antes.
 *
 * Digipedia
 *   Lista     Rosto do Digimon (<faceName> do inimigo; sem rosto, a imagem
 *             de batalha), nome, nivel e atributo. NOVO = ainda nao visto.
 *   Ficha     Imagem, nome, nivel, atributo, descricao e drops.
 *   Confirmar passa o controle a ficha quando o texto nao cabe (Cima/Baixo
 *   rolam). Esquerda/Direita trocam de pagina (<SGDescription2> ...).
 *
 *   Nivel     A linha "Nivel: X." no comeco da descricao (sai do texto e
 *             vira o selo); sem ela, a parte antes da "/" do <srpgClass>.
 *   Atributo  A parte depois da "/" do <srpgClass:Child/Vacina>.
 *
 * Drops (automatico para qualquer Digimon com <SGEnemy:id>)
 *   Lidos do inimigo: os 3 drops do banco de dados (1/N vira %) e as notas
 *   <enemy drop> do HIME_MoreEnemyDrops (a formula do chance e calculada na
 *   hora, entao drops ligados a switch so aparecem com a switch ligada).
 *   Ficam de fora: o item com o mesmo nome do Digimon (o proprio registro e
 *   a carta dele), os itens do parametro "Drops ignorados" e os de 0%.
 *   O mesmo item repetido vira uma linha so (chance de vir ao menos um e a
 *   quantidade maxima).
 *   A frase "Chance de dropar ..." que estiver no texto sai da descricao (a
 *   secao de drops ja mostra o item com a %).
 *   <DT Sem Drops> no registro ou na nota do inimigo esconde a secao naquele
 *   Digimon.
 *   Escolha por item, na nota do inimigo (codigos i/w/a + ID):
 *     <DT Esconder Drops: i20, w3>   nunca mostra esses itens;
 *     <DT Mostrar Drops: i19>        mostra mesmo que caia nas regras acima
 *                                    (nome do Digimon / "Drops ignorados").
 *   Item com 0% na hora (switch desligada) continua fora.
 *
 * Colecao de cartas
 *   Grade com as cartas desenhadas pelo DT_CardGame (segue a opcao "Visual
 *   das cartas"); cartas que o jogador nunca teve aparecem viradas. A ficha
 *   e a mesma do editor de deck, com quantas o jogador tem (inventario +
 *   decks montados).
 *
 * Para acrescentar um Digimon: crie o registro como os outros (<SGDescription>,
 * <SGEnemy:id>, <SGType:1>) — nivel, atributo, imagem e drops saem sozinhos.
 * As tags de posicao/escala da imagem (<SGPictureScale> etc.) nao sao usadas
 * aqui: a imagem se ajusta ao quadro.
 *
 * Deve ficar abaixo do SceneGlossary, DT_DTerminal, DT_MainMenu e
 * DT_CardGame.
 */

(function () {
    'use strict';

    var UI = window.DTUI;
    if (!UI || !UI.Window_DTMenuHeader || !UI.createMenuBackdrop) {
        console.error('DT_GlossaryMenu: DT_DTerminal e DT_MainMenu precisam estar acima deste plugin.');
        return;
    }
    if (typeof Scene_Glossary === 'undefined' || typeof Window_Glossary === 'undefined') {
        console.error('DT_GlossaryMenu: requer o SceneGlossary.');
        return;
    }

    var params = PluginManager.parameters('DT_GlossaryMenu');

    var DEFAULT_ATTRIBUTE_COLORS = 'Vacina=#ff8a65; Vírus=#c49bff; Data=#7dffa8; Free=#9fb3c8';

    function paramText(name, fallback) {
        var value = params[name];
        return value === undefined ? fallback : String(value);
    }

    function paramNumber(name, fallback) {
        var value = params[name];
        return value === undefined || value === '' ? fallback : Number(value);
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

    // Minusculas, sem acento e com espacos simples ("Relatorio" = "Relatório").
    function looseText(text) {
        var s = String(text || '').toLowerCase();
        if (s.normalize) s = s.normalize('NFD').replace(/[̀-ͯ]/g, '');
        return s.replace(/\s+/g, ' ').trim();
    }

    function numberList(text) {
        return String(text).split(/[\s,;]+/).filter(Boolean).map(Number);
    }

    var _digimonTypes = numberList(paramText('Digipedia Types', '1'));
    var _cardTypes = numberList(paramText('Card Types', '3'));
    var _digimonIcon = paramNumber('Digipedia Icon', 0);
    var _cardIcon = paramNumber('Card Icon', 0);
    var _ignoredDrops = paramText('Ignored Drops', 'Digikey').split(/[;,]/).map(function (rule) {
        return looseText(rule);
    }).filter(Boolean);
    var _attributeColors = parsePairs(paramText('Attribute Colors', DEFAULT_ATTRIBUTE_COLORS));

    var HEADER_H = 84;      // mesmo cabecalho do menu principal
    var FOOTER_H = 30;
    var EDGE = 25;          // bordas dos paineis, alinhadas ao cabecalho
    var GAP = 8;
    var ROW_H = 54;
    var DETAIL_PAD = 12;
    var MARGIN = 6;         // texto da ficha, a partir do contents
    var TEXT_SIZE = 16;
    var IMAGE_BOX = 132;
    var CARD_CELL_MIN_W = 72;
    var CARD_CELL_MIN_H = 112;
    var INTRO_FRAMES = 32;
    var OUTRO_FRAMES = 18;
    var GOOD = '#9dffb0';
    var CHIP_FILL = 'rgba(255, 255, 255, 0.05)';
    var CHIP_STROKE = 'rgba(255, 255, 255, 0.08)';
    var CHIP_FILL_ON = 'rgba(79, 216, 255, 0.20)';

    //=========================================================================
    // Helpers de desenho
    //=========================================================================

    function ease(t) {
        t = Math.max(0, Math.min(1, t));
        return 1 - Math.pow(1 - t, 3);
    }

    function pad3(n) {
        return ('00' + n).slice(-3);
    }

    // Tira os codigos (\C[2], \I[5]...) com "\" ou ja convertidos (ESC).
    function stripCodes(text) {
        return String(text || '').replace(/[\\\x1b][A-Za-z]+\[[^\]]*\]/g, '').replace(/[\\\x1b][{}]/g, '').trim();
    }

    function hexToRgba(hex, alpha) {
        var m = /^#?([0-9a-f]{6})$/i.exec(String(hex).trim());
        if (!m) return hex;
        var n = parseInt(m[1], 16);
        return 'rgba(' + Math.floor(n / 65536) + ', ' + (Math.floor(n / 256) % 256) + ', ' + (n % 256) + ', ' + alpha + ')';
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

    // Reduz a fonte ate o texto caber (sem passar de min).
    function fitFont(bitmap, text, maxWidth, size, min) {
        bitmap.fontSize = size;
        while (size > min && bitmap.measureTextWidth(text) > maxWidth) {
            size--;
            bitmap.fontSize = size;
        }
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

    // Selo com rotulo a esquerda e valor a direita.
    function drawChip(bitmap, x, y, w, h, label, value, valueColor) {
        UI.fillRoundRect(bitmap, x, y, w, h, 8, CHIP_FILL, CHIP_STROKE, 1);
        bitmap.fontSize = 13;
        bitmap.textColor = UI.MUTED;
        bitmap.drawText(label, x + 10, y, w - 20, h);
        fitFont(bitmap, String(value), w - 90, 16, 11);
        bitmap.textColor = valueColor || '#ffffff';
        bitmap.drawText(String(value), x + 10, y, w - 20, h, 'right');
    }

    function drawStylePill(bitmap, text, x, y, h, color, fontSize, alignRight) {
        return UI.drawPill(bitmap, text, x, y, h, hexToRgba(color, 0.16), color, color, fontSize, alignRight);
    }

    // Quadro de "scanner" atras da imagem: degrade na cor do atributo e grade.
    function drawScanBox(bitmap, x, y, w, h, color) {
        var ctx = bitmap._context;
        ctx.save();
        roundRectPath(ctx, x, y, w, h, 14);
        var grad = ctx.createRadialGradient(x + w / 2, y + h * 0.55, 2, x + w / 2, y + h * 0.55, Math.max(w, h) * 0.7);
        grad.addColorStop(0, hexToRgba(color, 0.30));
        grad.addColorStop(1, 'rgba(6, 12, 26, 0.96)');
        ctx.fillStyle = grad;
        ctx.fill();
        ctx.clip();
        ctx.strokeStyle = hexToRgba(color, 0.10);
        ctx.lineWidth = 1;
        for (var gx = x + 12; gx < x + w; gx += 12) {
            ctx.beginPath();
            ctx.moveTo(gx + 0.5, y);
            ctx.lineTo(gx + 0.5, y + h);
            ctx.stroke();
        }
        for (var gy = y + 12; gy < y + h; gy += 12) {
            ctx.beginPath();
            ctx.moveTo(x, gy + 0.5);
            ctx.lineTo(x + w, gy + 0.5);
            ctx.stroke();
        }
        ctx.restore();
        bitmap._setDirty();
        UI.fillRoundRect(bitmap, x + 1, y + 1, w - 2, h - 2, 14, null, hexToRgba(color, 0.55), 2);
    }

    // "?" desenhado (registro ainda nao encontrado).
    function drawUnknownMark(bitmap, x, y, size, color) {
        bitmap.fontSize = Math.round(size * 0.6);
        bitmap.textColor = color;
        bitmap.drawText('?', x, y, size, size, 'center');
    }

    // Retangulo dos pixels visiveis (as imagens tem margem transparente). A
    // imagem e encaixada por ele, sem cortar o Digimon.
    var _boundsCache = {};

    function visibleBounds(bitmap) {
        var key = bitmap.url || bitmap._url || '';
        if (key && _boundsCache[key]) return _boundsCache[key];
        var w = bitmap.width;
        var h = bitmap.height;
        var bounds = { x: 0, y: 0, w: w, h: h };
        try {
            var pixels = bitmap._context.getImageData(0, 0, w, h).data;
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
            if (maxX >= minX && maxY >= minY) bounds = { x: minX, y: minY, w: maxX - minX + 1, h: maxY - minY + 1 };
        } catch (e) {
            // Sem acesso aos pixels: usa a imagem inteira.
        }
        if (key) _boundsCache[key] = bounds;
        return bounds;
    }

    function drawImageFit(bitmap, image, x, y, w, h) {
        if (!image || !image.isReady() || image.width <= 1) return;
        var b = visibleBounds(image);
        var scale = Math.min(w / b.w, h / b.h, 2);
        var dw = Math.round(b.w * scale);
        var dh = Math.round(b.h * scale);
        bitmap.blt(image, b.x, b.y, b.w, b.h, Math.round(x + (w - dw) / 2), Math.round(y + (h - dh) / 2), dw, dh);
    }

    function isBitmapDone(bitmap) {
        return bitmap._dtReady !== undefined ? !!bitmap._dtReady : bitmap.isReady();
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

    //=========================================================================
    // Dados do glossario (tudo pelo $gameParty do SceneGlossary)
    //=========================================================================

    function glossaryMode(type) {
        if (_cardTypes.indexOf(type) >= 0 && window.DTCardGame && window.DTCardGame.Window_DTCardDetail) return 'cards';
        if (_digimonTypes.indexOf(type) >= 0) return 'digimon';
        return '';
    }

    function sortOrder(item) {
        var raw = item.meta.SGOrder !== undefined ? item.meta.SGOrder : item.meta['SG表示順'];
        return parseFloat(raw) || item.id;
    }

    // Mesma ordem do Window_GlossaryList: tipo, <SGOrder> e id.
    function compareEntries(a, b) {
        return DataManager.getItemTypeCode(a) - DataManager.getItemTypeCode(b) ||
            sortOrder(a) - sortOrder(b) || a.id - b.id;
    }

    function allEntries() {
        return $gameParty.getAllGlossaryList(true, false, null).filter(function (item) {
            return !$gameParty.isIndependentItem(item);
        }).sort(compareEntries);
    }

    // Registros que aparecem na lista (com "VisibleItemNotYet", os que o
    // jogador ainda nao tem aparecem como ???).
    function visibleEntries() {
        var showUnknown = $gameParty.isUseGlossaryVisibleItemNotYet();
        return allEntries().filter(function (item) {
            return showUnknown || $gameParty.hasGlossary(item);
        });
    }

    function completion() {
        var has = 0;
        var all = 0;
        $gameParty.getAllGlossaryList(true, false, null).forEach(function (item) {
            if ($gameParty.isNoCollect(item)) return;
            all++;
            if ($gameParty.hasGlossary(item)) has++;
        });
        return { has: has, all: all, percent: all > 0 ? Math.floor(has / all * 100) : 0 };
    }

    // App do D-Terminal que abre este tipo ("GLOSSARY_CALL n ...").
    function terminalApp(type) {
        try {
            var apps = JSON.parse(PluginManager.parameters('DT_DTerminal').Apps || '[]');
            for (var i = 0; i < apps.length; i++) {
                var app = JSON.parse(apps[i]);
                if (app.type !== 'glossary') continue;
                if (Number(String(app.glossary || '').trim().split(/\s+/)[0] || 1) === type) return app;
            }
        } catch (e) {
            // Parametro invalido: usa os textos padrao.
        }
        return null;
    }

    //=========================================================================
    // Digimon: nivel, atributo, imagem e drops
    //=========================================================================

    function entryEnemy(item) {
        var raw = item.meta.SGEnemy !== undefined ? item.meta.SGEnemy : item.meta['SG敵キャラ'];
        if (raw === undefined) return null;
        if (raw === true) {
            return $dataEnemies.filter(function (enemy) {
                return enemy && enemy.name === item.name;
            })[0] || null;
        }
        return $dataEnemies[parseInt(raw, 10)] || null;
    }

    function enemyClass(enemy) {
        var raw = enemy && enemy.meta && typeof enemy.meta.srpgClass === 'string' ? enemy.meta.srpgClass : '';
        var parts = raw.split('/');
        return { level: (parts[0] || '').trim(), attribute: (parts[1] || '').trim() };
    }

    // "\C[2]Nivel:\C[0] Child." no comeco da descricao.
    var LEVEL_LINE = /^\s*(?:[\\\x1b]C\[\d+\])?\s*N[ií]vel\s*:\s*(?:[\\\x1b]C\[\d+\])?\s*([^\n]*)(?:\n|$)/i;
    // Frase "Chance de dropar X." (o ponto final e o seguido de codigo,
    // quebra ou fim, para nao parar no "1.0" do nome do item).
    var DROP_SENTENCE = /(?:[\\\x1b]C\[\d+\])?[ \t]*Chances? de drop[\s\S]*?\.(?=[ \t]*(?:[\\\x1b]|\n|$))(?:[ \t]*[\\\x1b]C\[\d+\])?(?:[ \t]*\.(?=\s|$))?/gi;

    function textLevel(text) {
        var m = LEVEL_LINE.exec(String(text || '').replace(/\r\n?/g, '\n'));
        return m ? stripCodes(m[1]).replace(/\.\s*$/, '').trim() : '';
    }

    function digimonInfo(item) {
        var enemy = entryEnemy(item);
        var cls = enemyClass(enemy);
        var level = textLevel(item.meta.SGDescription || item.meta['SG説明']) || cls.level;
        var attribute = cls.attribute;
        var face = enemy && typeof enemy.meta.faceName === 'string' ? enemy.meta.faceName.trim() : '';
        return {
            enemy: enemy,
            level: level,
            attribute: attribute,
            color: _attributeColors[attribute] || UI.ACCENT,
            faceName: face,
            faceIndex: enemy ? Number(enemy.meta.faceIndex) || 0 : 0
        };
    }

    // Descricao para a ficha: sem a linha do nivel nem a frase de drop; as
    // quebras de linha feitas para a janela antiga viram espacos e as linhas
    // em branco separam paragrafos.
    function cleanDescription(text) {
        text = String(text || '').replace(/\r\n?/g, '\n');
        var m = LEVEL_LINE.exec(text);
        if (m) text = text.slice(m[0].length);
        text = text.replace(DROP_SENTENCE, '');
        return text.split(/\n[ \t]*\n/).map(function (paragraph) {
            return paragraph.replace(/[ \t]*\n[ \t]*/g, ' ').trim();
        }).filter(function (paragraph) {
            return stripCodes(paragraph).replace(/[.\s]/g, '') !== '';
        }).join('<br><br>');
    }

    function battlerBitmap(enemy) {
        if (!enemy || !enemy.battlerName) return null;
        return $gameSystem.isSideView() ? ImageManager.loadSvEnemy(enemy.battlerName, enemy.battlerHue) :
            ImageManager.loadEnemy(enemy.battlerName, enemy.battlerHue);
    }

    // Nome sem acento, espaco, simbolo nem letra dobrada ("Gottsumon" e a
    // carta "Gotsumon" sao o mesmo Digimon).
    function plainName(text) {
        var s = String(text || '').toLowerCase();
        if (s.normalize) s = s.normalize('NFD').replace(/[̀-ͯ]/g, '');
        return s.replace(/[^a-z0-9]/g, '').replace(/(.)\1+/g, '$1');
    }

    function dropObject(kind, id) {
        if (kind === 1) return $dataItems[id];
        if (kind === 2) return $dataWeapons[id];
        if (kind === 3) return $dataArmors[id];
        return null;
    }

    function isIgnoredDrop(obj, kind, names) {
        var key = plainName(obj.name);
        if (!key || names.indexOf(key) >= 0) return true;
        var code = ['', 'i', 'w', 'a'][kind] + obj.id;
        var name = looseText(obj.name);
        return _ignoredDrops.some(function (rule) {
            return /^[iwa]\d+$/.test(rule) ? rule === code : name.indexOf(rule) >= 0;
        });
    }

    // Notas <enemy drop> do HIME_MoreEnemyDrops (lidas uma vez por inimigo;
    // o chance e calculado na hora). Nota invalida fica de fora.
    var EXTRA_DROP = /<enemy[-_ ]drop>([\s\S]*?)<\/enemy[-_ ]drop>/gi;
    var DROP_KINDS = { i: 1, w: 2, a: 3 };
    var _extraCache = {};
    var _formulaCache = {};

    function extraDrops(enemy) {
        if (!window.Imported || !window.Imported.MoreEnemyDrops) return [];
        var cached = _extraCache[enemy.id];
        if (cached && cached.note === enemy.note) return cached.list;
        var list = [];
        var match;
        EXTRA_DROP.lastIndex = 0;
        while ((match = EXTRA_DROP.exec(enemy.note))) {
            try {
                var data = new Function('return {' + match[1] + '}')();
                var code = String(data.item_code || '');
                var kind = DROP_KINDS[code.charAt(0).toLowerCase()];
                var id = parseInt(code.slice(1), 10);
                if (!kind || !id) continue;
                list.push({ kind: kind, id: id, formula: String(data.chance || '100'), amount: Math.max(1, Math.floor(data.amount || 1)) });
            } catch (e) {
                // Nota de drop invalida: ignorada.
            }
        }
        _extraCache[enemy.id] = { note: enemy.note, list: list };
        return list;
    }

    // Mesmas variaveis do HIME: enemy, v (variaveis) e s (switches).
    function dropChance(formula, enemyId) {
        try {
            var fn = _formulaCache[formula];
            if (!fn) fn = _formulaCache[formula] = new Function('enemy', 'v', 's', 'return (' + formula + ');');
            var enemy = /\benemy\b/.test(formula) ? new Game_Enemy(enemyId, 0, 0) : null;
            var value = Number(fn(enemy, $gameVariables, $gameSwitches));
            return isFinite(value) ? value : 0;
        } catch (e) {
            return 0;
        }
    }

    // <DT Mostrar Drops: i19, w3> / <DT Esconder Drops: ...> do inimigo.
    function dropCodeList(enemy, key) {
        var value = enemy.meta ? enemy.meta[key] : null;
        if (typeof value !== 'string') return [];
        return value.split(/[\s,;]+/).map(function (code) {
            return code.toLowerCase();
        }).filter(Boolean);
    }

    // [{ item, rate (0..1), count }] na ordem do banco de dados.
    function digimonDrops(entry, enemy) {
        if (!enemy || entry.meta['DT Sem Drops'] || (enemy.meta && enemy.meta['DT Sem Drops'])) return [];
        var names = [plainName(entry.name), plainName(enemy.name)];
        var multiplier = $gameParty.hasDropItemDouble() ? 2 : 1;
        var shown = dropCodeList(enemy, 'DT Mostrar Drops');
        var hidden = dropCodeList(enemy, 'DT Esconder Drops');
        var list = [];
        function add(kind, id, chance, amount) {
            var obj = dropObject(kind, id);
            if (!obj || !obj.name || !(chance > 0)) return;
            var code = ['', 'i', 'w', 'a'][kind] + id;
            if (hidden.indexOf(code) >= 0) return;
            if (shown.indexOf(code) < 0 && isIgnoredDrop(obj, kind, names)) return;
            var row = list.filter(function (r) {
                return r.item === obj;
            })[0];
            if (!row) {
                row = { item: obj, miss: 1, count: 0 };
                list.push(row);
            }
            row.miss *= 1 - Math.min(1, chance);
            row.count += amount;
        }
        enemy.dropItems.forEach(function (drop) {
            if (drop.kind > 0 && drop.denominator > 0) add(drop.kind, drop.dataId, multiplier / drop.denominator, 1);
        });
        extraDrops(enemy).forEach(function (drop) {
            add(drop.kind, drop.id, dropChance(drop.formula, enemy.id) * multiplier / 100, drop.amount);
        });
        return list.map(function (row) {
            return { item: row.item, rate: 1 - row.miss, count: row.count };
        });
    }

    function percentText(rate) {
        var p = Math.max(0, Math.min(100, rate * 100));
        if (p > 0 && p < 0.1) return '<0,1%';
        var r = Math.round(p * 10) / 10;
        return (r % 1 === 0 ? String(r) : r.toFixed(1).replace('.', ',')) + '%';
    }

    function rateColor(rate) {
        if (rate >= 0.5) return GOOD;
        return rate >= 0.1 ? UI.ACCENT : UI.GOLD;
    }

    //=========================================================================
    // Cartas
    //=========================================================================

    function cardApi() {
        return window.DTCardGame;
    }

    // Inventario + decks montados (o TMCard tira do inventario a carta que
    // vai para um deck).
    function ownedCardCount(item) {
        var count = $gameParty.numItems(item);
        if (typeof $gameParty.maxDeck !== 'function') return count;
        var tm = window.TMPlugin && window.TMPlugin.Card;
        for (var d = 0; d < $gameParty.maxDeck(); d++) {
            $gameParty.cards(d).forEach(function (card) {
                if (card && card.id === item.id) count++;
            });
            if (tm && tm.UseItemCard) {
                var itemCard = $gameParty.itemCard(d);
                if (itemCard && itemCard.id === item.id) count++;
            }
        }
        return count;
    }

    //=========================================================================
    // Window_DTGlossaryList — base das listas (chips com brilho no lugar do
    // cursor). A selecao confirma o registro anterior ("novo" some), como o
    // Window_GlossaryList.
    //=========================================================================

    function Window_DTGlossaryList() {
        this.initialize.apply(this, arguments);
    }

    Window_DTGlossaryList.prototype = Object.create(Window_Selectable.prototype);
    Window_DTGlossaryList.prototype.constructor = Window_DTGlossaryList;

    Window_DTGlossaryList.prototype.initialize = function (rect) {
        this._data = [];
        this._dtWaits = [];
        this._onSelect = null;
        Window_Selectable.prototype.initialize.call(this, rect.x, rect.y, rect.w, rect.h);
        UI.skinWindow(this);
        attachCorners(this);
        attachGlow(this);
    };

    Window_DTGlossaryList.prototype.standardPadding = function () {
        return 10;
    };

    Window_DTGlossaryList.prototype.spacing = function () {
        return 0;
    };

    Window_DTGlossaryList.prototype.maxItems = function () {
        return this._data.length;
    };

    Window_DTGlossaryList.prototype.item = function (index) {
        return this._data[index === undefined ? this.index() : index] || null;
    };

    Window_DTGlossaryList.prototype.setEntries = function (list) {
        this._data = list;
        this.refresh();
    };

    Window_DTGlossaryList.prototype.setSelectHandler = function (fn) {
        this._onSelect = fn;
    };

    Window_DTGlossaryList.prototype.indexOfItem = function (item) {
        return this._data.indexOf(item);
    };

    Window_DTGlossaryList.prototype.updateCursor = function () {
        this.setCursorRect(0, 0, 0, 0);
    };

    Window_DTGlossaryList.prototype.update = function () {
        Window_Selectable.prototype.update.call(this);
        updateGlow(this, 2, 3);
        this.updateWaits();
    };

    // Imagens que ainda estavam carregando: redesenha quando todas chegarem.
    Window_DTGlossaryList.prototype.waitFor = function (bitmap) {
        if (bitmap && !isBitmapDone(bitmap) && this._dtWaits.indexOf(bitmap) < 0) this._dtWaits.push(bitmap);
    };

    Window_DTGlossaryList.prototype.updateWaits = function () {
        if (this._dtWaits.length === 0 || !this._dtWaits.every(isBitmapDone)) return;
        this._dtWaits = [];
        this.refresh();
    };

    Window_DTGlossaryList.prototype.select = function (index) {
        var last = this.index();
        var prev = this.item();
        if (prev && last !== index) $gameParty.setConfirmedGlossaryItem(prev);
        Window_Selectable.prototype.select.call(this, index);
        if (last === index || !this.contents) return;
        if (last >= 0 && last < this.maxItems()) this.redrawItem(last);
        if (index >= 0 && index < this.maxItems()) this.redrawItem(index);
        if (this._onSelect) this._onSelect(this.item());
    };

    Window_DTGlossaryList.prototype.isNew = function (item) {
        return $gameParty.hasGlossary(item) && !$gameParty.isConfirmedGlossaryItem(item);
    };

    //=========================================================================
    // Window_DTDigimonList — rosto, nome, nivel e atributo
    //=========================================================================

    function Window_DTDigimonList() {
        this.initialize.apply(this, arguments);
    }

    Window_DTDigimonList.prototype = Object.create(Window_DTGlossaryList.prototype);
    Window_DTDigimonList.prototype.constructor = Window_DTDigimonList;

    Window_DTDigimonList.prototype.initialize = function (rect, detail) {
        this._detail = detail;
        Window_DTGlossaryList.prototype.initialize.call(this, rect);
    };

    Window_DTDigimonList.prototype.itemHeight = function () {
        return ROW_H;
    };

    // Esquerda/Direita: pagina da ficha (registros com <SGDescription2>...).
    Window_DTDigimonList.prototype.cursorRight = function (wrap) {
        this._detail.cursorRight(wrap);
    };

    Window_DTDigimonList.prototype.cursorLeft = function (wrap) {
        this._detail.cursorLeft(wrap);
    };

    // Confirmar so faz algo quando a ficha tem mais texto que o painel.
    Window_DTDigimonList.prototype.isCurrentItemEnabled = function () {
        return !!this.item() && this._detail.maxScrollY() > 0;
    };

    Window_DTDigimonList.prototype.drawItem = function (index) {
        var item = this.item(index);
        if (!item) return;
        var rect = this.itemRect(index);
        var c = this.contents;
        var selected = index === this.index();
        var owned = $gameParty.hasGlossary(item);
        var x = rect.x + 2;
        var y = rect.y + 3;
        var w = rect.width - 4;
        var h = rect.height - 6;
        UI.fillRoundRect(c, x, y, w, h, 10, selected ? CHIP_FILL_ON : CHIP_FILL, selected ? UI.ACCENT_SOFT : CHIP_STROKE, 1.5);
        var info = digimonInfo(item);
        var box = h - 8;
        var bx = x + 6;
        var by = y + 4;
        UI.fillRoundRect(c, bx, by, box, box, 8, hexToRgba(info.color, owned ? 0.14 : 0.06), hexToRgba(info.color, owned ? 0.45 : 0.20), 1.5);
        if (owned) {
            this.drawThumb(item, info, bx + 2, by + 2, box - 4);
        } else {
            drawUnknownMark(c, bx, by, box, UI.MUTED);
        }

        var tx = bx + box + 10;
        var right = x + w - 10;
        if (this.isNew(item)) right -= UI.drawPill(c, 'NOVO', right, y + (h - 20) / 2, 20, UI.ACCENT, null, UI.DARK_TEXT, 12, true) + 6;
        var name = owned ? item.name : stripCodes($gameParty.getTextItemNotYet());
        fitFont(c, name, right - tx, 17, 12);
        c.textColor = owned ? (selected ? '#ffffff' : '#d8e4f0') : UI.MUTED;
        c.drawText(name, tx, y + (owned ? 3 : 0), right - tx, owned ? 24 : h);
        if (owned) {
            c.fontSize = 12;
            var sx = tx;
            if (info.level) {
                c.textColor = UI.MUTED;
                c.drawText(info.level, sx, y + 25, right - sx, 18);
                sx += c.measureTextWidth(info.level) + 6;
            }
            if (info.attribute) {
                if (info.level) {
                    c.textColor = UI.MUTED;
                    c.drawText('·', sx, y + 25, 10, 18);
                    sx += 12;
                }
                c.textColor = info.color;
                c.drawText(info.attribute, sx, y + 25, right - sx, 18);
            }
        }
        this.resetFontSettings();
    };

    // Rosto do inimigo; sem rosto, a imagem de batalha (ou o <SGPicture>).
    Window_DTDigimonList.prototype.drawThumb = function (item, info, x, y, size) {
        if (info.faceName) {
            var face = ImageManager.loadFace(info.faceName);
            if (!face.isReady()) {
                this.waitFor(face);
                return;
            }
            UI.drawActorPortrait(this, {
                faceName: function () {
                    return info.faceName;
                },
                faceIndex: function () {
                    return info.faceIndex;
                }
            }, x, y, size);
            return;
        }
        var picture = item.meta.SGPicture || item.meta['SGピクチャ'];
        var image = typeof picture === 'string' && picture ? ImageManager.loadPicture(picture.trim()) : battlerBitmap(info.enemy);
        if (!image) return;
        if (!image.isReady()) {
            this.waitFor(image);
            return;
        }
        drawImageFit(this.contents, image, x, y, size, size);
    };

    //=========================================================================
    // Window_DTDigimonDetail — ficha (herda do Window_Glossary: paginas,
    // descricao com \COMMON/\DATA/\SCRIPT, inimigo e switch de leitura)
    //=========================================================================

    function Window_DTDigimonDetail() {
        this.initialize.apply(this, arguments);
    }

    Window_DTDigimonDetail.prototype = Object.create(Window_Glossary.prototype);
    Window_DTDigimonDetail.prototype.constructor = Window_DTDigimonDetail;

    Window_DTDigimonDetail.prototype.initialize = function (rect) {
        this._maxPages = 1;
        this._itemData = null;
        this._pageIndex = 0;
        this._enemy = null;
        this._listIndex = -1;
        this._dtNumber = 0;
        this._dtImage = null;
        this._dtText = '';
        this._dtDrops = [];
        this._dtContentsH = 0;
        this._dtTextY = 0;
        this._dtScrollKey = null;
        this._dtEmptyText = '';
        Window_Base.prototype.initialize.call(this, rect.x, rect.y, rect.w, rect.h);
        UI.skinWindow(this);
        attachCorners(this);
        this.createScrollbar();
        this.deactivate();
    };

    Window_DTDigimonDetail.prototype.standardPadding = function () {
        return DETAIL_PAD;
    };

    Window_DTDigimonDetail.prototype.standardFontSize = function () {
        return TEXT_SIZE;
    };

    Window_DTDigimonDetail.prototype.processAlign = function () {
    };

    Window_DTDigimonDetail.prototype.wordwrapWidth = function () {
        return this.contents.width - MARGIN;
    };

    // Sem a quebra por letra do Window_Glossary: a <WordWrap> quebra por
    // palavra.
    Window_DTDigimonDetail.prototype.processNormalCharacter = function (textState) {
        Window_Base.prototype.processNormalCharacter.call(this, textState);
    };

    // Guarda onde o texto terminou (o drawTextEx so devolve a largura).
    Window_DTDigimonDetail.prototype.processNewLine = function (textState) {
        Window_Glossary.prototype.processNewLine.call(this, textState);
        if (!this._checkWordWrapMode) this._dtTextY = Math.max(this._dtTextY, textState.y);
    };

    Window_DTDigimonDetail.prototype.dtInnerHeight = function () {
        return this.height - this.standardPadding() * 2;
    };

    // O contents cresce ate caber o texto todo; a janela mostra uma parte.
    Window_DTDigimonDetail.prototype.contentsHeight = function () {
        return Math.max(this.dtInnerHeight(), this._dtContentsH || 0);
    };

    Window_DTDigimonDetail.prototype.maxScrollY = function () {
        return this.contents ? Math.max(0, this.contents.height - this.dtInnerHeight()) : 0;
    };

    // Setas do windowskin escondidas (pagina e rolagem tem indicador proprio).
    Window_DTDigimonDetail.prototype.updateArrows = function () {
        this.downArrowVisible = false;
        this.upArrowVisible = false;
    };

    Window_DTDigimonDetail.prototype.setEmptyText = function (text) {
        this._dtEmptyText = text;
    };

    Window_DTDigimonDetail.prototype.refreshPage = function (item, index, number) {
        this._listIndex = index;
        this._itemData = item;
        this._enemy = null;
        this._dtNumber = number || 0;
        this._maxPages = item && $gameParty.hasGlossary(item) ? Math.max(1, this.calcMaxPages(0)) : 1;
        this.drawItem(0, true);
        if (item && $gameParty.hasGlossary(item)) this.applyViewingSwitch();
    };

    Window_DTDigimonDetail.prototype.clearItem = function () {
        this._listIndex = -1;
        this._itemData = null;
        this._enemy = null;
        this._maxPages = 1;
        this.drawItem(0, true);
    };

    // Texto e drops sao montados aqui, uma vez por pagina (a descricao do
    // SceneGlossary cria um Game_Enemy a cada leitura).
    Window_DTDigimonDetail.prototype.drawItem = function (pageIndex, noSound) {
        this._pageIndex = pageIndex;
        var item = this._itemData;
        var owned = !!item && $gameParty.hasGlossary(item);
        var image = owned ? this.getGlossaryBitmap(pageIndex) : null;
        this._dtImage = image;
        this._dtText = owned ? cleanDescription(this.getDescription(pageIndex)) : '';
        this._dtDrops = owned ? digimonDrops(item, this._enemy || entryEnemy(item)) : [];
        this.origin.y = 0;
        this.refreshDetail();
        if (image && !image.isReady()) {
            var self = this;
            image.addLoadListener(function () {
                if (self._dtImage === image) self.refreshDetail();
            });
        }
        if (!noSound) SoundManager.playCursor();
    };

    // Desenha uma vez; se o texto passou do contents (ou sobrou espaco),
    // ajusta a altura e desenha de novo.
    Window_DTDigimonDetail.prototype.refreshDetail = function () {
        if (!this.contents) return;
        var target = Math.max(this.dtInnerHeight(), Math.ceil(this.drawDetail()));
        if (target !== this.contents.height) {
            this._dtContentsH = target;
            this.createContents();
            this.drawDetail();
        }
        this.origin.y = Math.min(this.origin.y, this.maxScrollY());
        this.updateScrollbar(true);
    };

    Window_DTDigimonDetail.prototype.drawDetail = function () {
        this.contents.clear();
        var item = this._itemData;
        var bottom;
        if (!item) {
            bottom = this.drawEmpty();
        } else if (!$gameParty.hasGlossary(item)) {
            bottom = this.drawUnknown(item);
        } else {
            bottom = this.drawDigimon(item);
        }
        this.resetFontSettings();
        return bottom;
    };

    Window_DTDigimonDetail.prototype.drawEmpty = function () {
        var c = this.contents;
        c.fontSize = 16;
        c.textColor = UI.MUTED;
        c.drawText(this._dtEmptyText, 0, this.dtInnerHeight() / 2 - 14, c.width, 28, 'center');
        return this.dtInnerHeight();
    };

    Window_DTDigimonDetail.prototype.drawTopLine = function (y) {
        var c = this.contents;
        var w = c.width - MARGIN * 2;
        c.fontSize = 13;
        c.textColor = UI.ACCENT;
        c.drawText(this._dtNumber > 0 ? 'REGISTRO #' + pad3(this._dtNumber) : 'REGISTRO', MARGIN, y, w, 18);
        if (this._maxPages > 1) {
            drawStylePill(c, 'Página ' + (this._pageIndex + 1) + '/' + this._maxPages, MARGIN + w, y, 18, UI.ACCENT, 11, true);
        }
    };

    Window_DTDigimonDetail.prototype.drawUnknown = function (item) {
        var c = this.contents;
        var y = 2;
        this.drawTopLine(y);
        y += 22;
        drawScanBox(c, MARGIN, y, IMAGE_BOX, IMAGE_BOX, UI.MUTED);
        drawUnknownMark(c, MARGIN, y, IMAGE_BOX, UI.MUTED);
        var tx = MARGIN + IMAGE_BOX + 14;
        var tw = c.width - MARGIN - tx;
        var name = stripCodes($gameParty.getTextItemNotYet());
        fitFont(c, name, tw, 26, 16);
        c.textColor = UI.MUTED;
        c.drawText(name, tx, y + 18, tw, 34);
        var bottom = y + IMAGE_BOX + 12;
        var text = this.getMetaContents(['未入手説明', 'NoItemText']);
        if (!text) {
            c.fontSize = 15;
            c.textColor = UI.MUTED;
            c.drawText('Dados ainda não coletados.', tx, y + 56, tw, 22);
            return bottom;
        }
        bottom = this.drawDivider(bottom);
        return this.drawFlow(cleanDescription(text), MARGIN, bottom) + 4;
    };

    Window_DTDigimonDetail.prototype.drawDigimon = function (item) {
        var c = this.contents;
        var info = digimonInfo(item);
        var y = 2;
        this.drawTopLine(y);
        y += 22;

        drawScanBox(c, MARGIN, y, IMAGE_BOX, IMAGE_BOX, info.color);
        drawImageFit(c, this._dtImage, MARGIN + 8, y + 8, IMAGE_BOX - 16, IMAGE_BOX - 16);

        var tx = MARGIN + IMAGE_BOX + 14;
        var tw = c.width - MARGIN - tx;
        c.fontSize = 13;
        c.textColor = info.color;
        c.drawText(info.attribute ? 'DIGIMON ' + info.attribute.toUpperCase() : 'DIGIMON', tx, y, tw, 18);
        fitFont(c, item.name, tw, 26, 16);
        c.textColor = '#ffffff';
        c.drawText(item.name, tx, y + 16, tw, 34);
        var cy = y + 58;
        if (info.level) {
            drawChip(c, tx, cy, tw, 26, 'Nível', info.level, '#ffffff');
            cy += 30;
        }
        if (info.attribute) {
            drawChip(c, tx, cy, tw, 26, 'Atributo', info.attribute, info.color);
            cy += 30;
        }

        // Drops antes da descricao: ficam sempre visiveis; so o texto longo
        // precisa de rolagem.
        y = this.drawDivider(Math.max(y + IMAGE_BOX, cy) + 10);
        var drops = this._dtDrops || [];
        if (drops.length > 0) {
            y = this.drawSectionTitle('DROPS', y, drops.length === 1 ? '1 item' : drops.length + ' itens');
            drops.forEach(function (drop) {
                y = this.drawDropRow(drop, y);
            }, this);
            y = this.drawDivider(y + 4);
        }
        if (this._dtText) {
            y = this.drawSectionTitle('DESCRIÇÃO', y);
            y = this.drawFlow(this._dtText, MARGIN, y) + 4;
        }
        return y + 2;
    };

    // Texto com codigos e quebra automatica; devolve o y logo abaixo dele.
    Window_DTDigimonDetail.prototype.drawFlow = function (text, x, y) {
        this._dtTextY = y;
        this.resetFontSettings();
        this.drawTextEx('<WordWrap>' + text, x, y);
        return this._dtTextY + this.standardFontSize() + 12;
    };

    Window_DTDigimonDetail.prototype.drawSectionTitle = function (text, y, right) {
        var c = this.contents;
        c.fontSize = 13;
        c.textColor = UI.ACCENT;
        c.drawText(text, MARGIN, y, c.width - MARGIN * 2, 18);
        if (right) {
            c.textColor = UI.MUTED;
            c.drawText(right, MARGIN, y, c.width - MARGIN * 2, 18, 'right');
        }
        return y + 22;
    };

    Window_DTDigimonDetail.prototype.drawDivider = function (y) {
        this.contents.fillRect(MARGIN, y, this.contents.width - MARGIN * 2, 1, 'rgba(255, 255, 255, 0.14)');
        return y + 11;
    };

    // Icone, nome, quantidade (quando pode vir mais de um) e a chance.
    Window_DTDigimonDetail.prototype.drawDropRow = function (drop, y) {
        var c = this.contents;
        var w = c.width - MARGIN * 2;
        var h = 30;
        UI.fillRoundRect(c, MARGIN, y, w, h, 8, CHIP_FILL, 'rgba(255, 255, 255, 0.10)', 1);
        drawIconCrisp(c, drop.item.iconIndex, MARGIN + 5, y + 3, 24);
        var right = MARGIN + w - 6;
        right -= drawStylePill(c, percentText(drop.rate), right, y + 5, 20, rateColor(drop.rate), 12, true) + 8;
        if (drop.count > 1) {
            var qty = 'x' + drop.count;
            c.fontSize = 13;
            c.textColor = UI.MUTED;
            var qw = c.measureTextWidth(qty);
            c.drawText(qty, right - qw, y, qw, h, 'right');
            right -= qw + 8;
        }
        var nx = MARGIN + 36;
        fitFont(c, drop.item.name, right - nx, 15, 11);
        c.textColor = '#ffffff';
        c.drawText(drop.item.name, nx, y, right - nx, h);
        return y + h + 4;
    };

    Window_DTDigimonDetail.prototype.update = function () {
        Window_Glossary.prototype.update.call(this);
        this.updateScroll();
        // Borda acesa enquanto a ficha tem o controle.
        var stroke = this.active ? UI.ACCENT : UI.ACCENT_SOFT;
        if (this._dtPanel && this._dtSkinStroke !== stroke) {
            this._dtSkinStroke = stroke;
            this._dtPanel._w = -1;
        }
        this.updateScrollbar(false);
    };

    // Cima/Baixo rolam enquanto a ficha esta ativa; a roda do mouse rola
    // sempre que o ponteiro estiver sobre ela.
    Window_DTDigimonDetail.prototype.updateScroll = function () {
        var max = this.maxScrollY();
        if (max <= 0 || !this.visible) return;
        var dy = 0;
        if (this.active) {
            if (Input.isPressed('down')) dy += 6;
            if (Input.isPressed('up')) dy -= 6;
            if (Input.isTriggered('pagedown')) dy += this.dtInnerHeight() - 40;
            if (Input.isTriggered('pageup')) dy -= this.dtInnerHeight() - 40;
        }
        if (TouchInput.wheelY !== 0) {
            var tx = this.canvasToLocalX(TouchInput.x);
            var ty = this.canvasToLocalY(TouchInput.y);
            if (tx >= 0 && ty >= 0 && tx < this.width && ty < this.height) dy += TouchInput.wheelY > 0 ? 40 : -40;
        }
        if (dy !== 0) this.origin.y = Math.max(0, Math.min(max, this.origin.y + dy));
    };

    Window_DTDigimonDetail.prototype.createScrollbar = function () {
        this._dtScrollbar = new Sprite(new Bitmap(4, Math.max(1, this.height - 40)));
        this._dtScrollbar.x = this.width - 10;
        this._dtScrollbar.y = 20;
        this.addChild(this._dtScrollbar);
    };

    Window_DTDigimonDetail.prototype.updateScrollbar = function (force) {
        var bar = this._dtScrollbar;
        if (!bar) return;
        var max = this.maxScrollY();
        var key = this.origin.y + '|' + max + '|' + (this.active ? 1 : 0);
        if (!force && key === this._dtScrollKey) return;
        this._dtScrollKey = key;
        var b = bar.bitmap;
        b.clear();
        if (max <= 0) return;
        var trackH = b.height;
        var thumbH = Math.max(24, Math.round(trackH * this.dtInnerHeight() / this.contents.height));
        var thumbY = Math.round((trackH - thumbH) * Math.min(1, this.origin.y / max));
        UI.fillRoundRect(b, 0, 0, 4, trackH, 2, 'rgba(255, 255, 255, 0.10)', null);
        UI.fillRoundRect(b, 0, thumbY, 4, thumbH, 2, this.active ? UI.ACCENT : UI.ACCENT_SOFT, null);
    };

    //=========================================================================
    // Window_DTCardGrid — colecao em grade (cartas desenhadas pelo
    // DT_CardGame; as que o jogador nunca teve aparecem viradas)
    //=========================================================================

    function Window_DTCardGrid() {
        this.initialize.apply(this, arguments);
    }

    Window_DTCardGrid.prototype = Object.create(Window_DTGlossaryList.prototype);
    Window_DTCardGrid.prototype.constructor = Window_DTCardGrid;

    Window_DTCardGrid.prototype.maxCols = function () {
        var inner = this.width - this.standardPadding() * 2;
        return Math.max(1, Math.floor(inner / CARD_CELL_MIN_W));
    };

    // Linhas inteiras na altura do painel.
    Window_DTCardGrid.prototype.itemHeight = function () {
        var inner = this.height - this.standardPadding() * 2;
        return Math.floor(inner / Math.max(1, Math.floor(inner / CARD_CELL_MIN_H)));
    };

    Window_DTCardGrid.prototype.faceSize = function () {
        var rect = this.itemRect(0);
        var fw = Math.min(rect.width - 12, Math.floor((rect.height - 30) / 1.5));
        return { w: fw, h: Math.round(fw * 1.5) };
    };

    Window_DTCardGrid.prototype.drawItem = function (index) {
        var item = this.item(index);
        if (!item) return;
        var api = cardApi();
        var rect = this.itemRect(index);
        var c = this.contents;
        var selected = index === this.index();
        var owned = $gameParty.hasGlossary(item);
        if (selected) UI.fillRoundRect(c, rect.x + 2, rect.y + 2, rect.width - 4, rect.height - 4, 10, CHIP_FILL_ON, UI.ACCENT_SOFT, 1.5);
        var size = this.faceSize();
        var fx = rect.x + Math.floor((rect.width - size.w) / 2);
        var fy = rect.y + 6;
        var face = owned && api.cardData(item.id) ? api.faceBitmap(item.id, size.w, size.h) : api.backBitmap(size.w, size.h);
        if (isBitmapDone(face)) {
            c.paintOpacity = owned ? 255 : 90;
            c.blt(face, 0, 0, face.width, face.height, fx, fy);
            c.paintOpacity = 255;
        } else {
            this.waitFor(face);
        }
        // Texto escuro em fonte pequena some na fonte pixelada: branco.
        if (this.isNew(item)) UI.drawPill(c, 'NOVO', fx + size.w + 4, fy - 4, 16, 'rgba(79, 216, 255, 0.85)', UI.ACCENT, '#ffffff', 10, true);
        var label = owned ? item.name : stripCodes($gameParty.getTextItemNotYet());
        fitFont(c, label, rect.width - 6, 12, 9);
        c.textColor = owned ? (selected ? '#ffffff' : '#d8e4f0') : UI.MUTED;
        c.drawText(label, rect.x + 3, fy + size.h + 3, rect.width - 6, 18, 'center');
        this.resetFontSettings();
    };

    //=========================================================================
    // Window_DTCollectionDetail — a ficha do editor de deck (DT_CardGame) +
    // quantas o jogador tem; carta desconhecida aparece virada
    //=========================================================================

    var Window_DTCollectionDetail = null;

    function defineCollectionDetail() {
        var Base = cardApi().Window_DTCardDetail;
        Window_DTCollectionDetail = function () {
            this.initialize.apply(this, arguments);
        };
        Window_DTCollectionDetail.prototype = Object.create(Base.prototype);
        Window_DTCollectionDetail.prototype.constructor = Window_DTCollectionDetail;

        Window_DTCollectionDetail.prototype.initialize = function (x, y, width, height) {
            this._dtItem = null;
            this._dtEmptyText = '';
            Base.prototype.initialize.call(this, x, y, width, height);
        };

        Window_DTCollectionDetail.prototype.setEmptyText = function (text) {
            this._dtEmptyText = text;
        };

        Window_DTCollectionDetail.prototype.showEntry = function (item) {
            this._dtItem = item;
            var mode = 'none';
            if (item) {
                if (!$gameParty.hasGlossary(item)) mode = 'unknown';
                else mode = cardApi().cardData(item.id) ? 'card' : 'plain';
            }
            this.setCard(item ? item.id : 0, mode);
        };

        Window_DTCollectionDetail.prototype.refresh = function () {
            if (this._mode === 'card') {
                Base.prototype.refresh.call(this);
                return;
            }
            var c = this.contents;
            c.clear();
            this.drawPanel();
            UI.drawCorners(c, 4, 4, c.width - 8, c.height - 8, 14, UI.ACCENT);
            if (this._mode === 'unknown') {
                this.drawCardNotice(cardApi().backBitmap(144, 216), stripCodes($gameParty.getTextItemNotYet()),
                    'Esta carta ainda não faz parte da sua coleção.');
            } else if (this._mode === 'plain' && this._dtItem) {
                this.drawCardNotice(cardApi().emptyBitmap(144, 216, ''), this._dtItem.name, 'Carta sem dados do card game.');
            } else {
                c.fontSize = 16;
                c.textColor = UI.MUTED;
                c.drawText(this._dtEmptyText, 0, c.height / 2 - 14, c.width, 28, 'center');
            }
            this.resetFontSettings();
        };

        Window_DTCollectionDetail.prototype.drawCardNotice = function (face, title, text) {
            var c = this.contents;
            var L = 18;
            if (isBitmapDone(face)) {
                c.paintOpacity = 150;
                c.blt(face, 0, 0, face.width, face.height, L, 16);
                c.paintOpacity = 255;
            } else {
                this._dtWaitFaces = this._dtWaitFaces || [];
                if (this._dtWaitFaces.indexOf(face) < 0) this._dtWaitFaces.push(face);
            }
            var tx = L + 144 + 16;
            var tw = c.width - tx - L;
            c.fontSize = 13;
            c.textColor = UI.MUTED;
            c.drawText('CARTA', tx, 16, tw, 18);
            fitFont(c, title, tw, 24, 15);
            c.textColor = UI.MUTED;
            c.drawText(title, tx, 34, tw, 32);
            c.fontSize = 14;
            var words = text.split(' ');
            var line = '';
            var ly = 76;
            words.forEach(function (word) {
                var next = line ? line + ' ' + word : word;
                if (line && c.measureTextWidth(next) > tw) {
                    c.drawText(line, tx, ly, tw, 20);
                    ly += 20;
                    line = word;
                } else {
                    line = next;
                }
            });
            if (line) c.drawText(line, tx, ly, tw, 20);
        };

        // Quantas o jogador tem, na linha do atributo (a direita).
        Window_DTCollectionDetail.prototype.drawCardDetail = function (data) {
            Base.prototype.drawCardDetail.call(this, data);
            var c = this.contents;
            var count = ownedCardCount(data.item);
            var text = count > 0 ? 'x' + count + ' na coleção' : 'Nenhuma agora';
            c.fontSize = 13;
            c.textColor = count > 0 ? UI.ACCENT : UI.MUTED;
            c.drawText(text, 18 + 144 + 16, 16, c.width - (18 + 144 + 16) - 18, 18, 'right');
        };
    }

    //=========================================================================
    // Scene_DTGlossary — moldura comum: fundo, cabecalho, rodape com dica,
    // varredura e animacoes de entrada/saida (como no DT_QuestMenu)
    //=========================================================================

    function Scene_DTGlossary() {
        this.initialize.apply(this, arguments);
    }

    Scene_DTGlossary.prototype = Object.create(Scene_MenuBase.prototype);
    Scene_DTGlossary.prototype.constructor = Scene_DTGlossary;

    Scene_DTGlossary.prototype.create = function () {
        Scene_MenuBase.prototype.create.call(this);
        ImageManager.reserveSystem('IconSet');
        this._dtType = $gameParty.getSelectedGlossaryType();
        this._dtApp = terminalApp(this._dtType);
        this._dtFrame = 0;
        this._dtFade = 1;
        this._dtOutro = null;
        this._dtHeaderKey = null;
        this._dtHintText = null;
        this._dtSlides = [];
        this._dtCompletion = null;
        this._dtNumbers = {};
        this._dtLayout = this.makeLayout();
        this.createDTBackground();
        this.createDTHeader();
        this.createDTFooter();
        // As listas do SceneGlossary convertem codigos pela primeira janela
        // da cena: so depois de createDTWindows (a ficha entra primeiro).
        this.createDTWindows();
        this._dtCompletion = completion();
        allEntries().forEach(function (item, i) {
            this._dtNumbers[item.id] = i + 1;
        }, this);
        this.createDTScanline();
        this.selectInitialEntry();
    };

    // menuActor() quebra nas subfases do SRPG e estas telas nao usam ator.
    Scene_DTGlossary.prototype.updateActor = function () {
    };

    Scene_DTGlossary.prototype.makeLayout = function () {
        var w = Graphics.boxWidth;
        var h = Graphics.boxHeight;
        var footerY = h - FOOTER_H - 8;
        var bodyY = 12 + HEADER_H - 9 + GAP;
        var bodyH = footerY - 6 - bodyY;
        var innerW = w - EDGE * 2;
        var listW = Math.floor((innerW - GAP) * this.listRatio());
        var detailX = EDGE + listW + GAP;
        return {
            list: { x: EDGE, y: bodyY, w: listW, h: bodyH },
            detail: { x: detailX, y: bodyY, w: w - EDGE - detailX, h: bodyH },
            footer: { x: EDGE, y: footerY, w: innerW, h: FOOTER_H }
        };
    };

    Scene_DTGlossary.prototype.listRatio = function () {
        return 0.5;
    };

    // Janelas com skinWindow desenham o painel 3 px para dentro; as
    // Window_DTPanel, 9 px.
    Scene_DTGlossary.prototype.skinRect = function (p) {
        return { x: p.x - 3, y: p.y - 3, w: p.w + 6, h: p.h + 6 };
    };

    Scene_DTGlossary.prototype.panelRect = function (p) {
        return { x: p.x - 9, y: p.y - 9, w: p.w + 18, h: p.h + 18 };
    };

    Scene_DTGlossary.prototype.appName = function (fallback) {
        return this._dtApp && this._dtApp.name ? String(this._dtApp.name) : fallback;
    };

    Scene_DTGlossary.prototype.appSubtitle = function (fallback) {
        return this._dtApp && this._dtApp.subtitle ? String(this._dtApp.subtitle) : fallback;
    };

    // Icone do cabecalho = icone do app do D-Terminal que abriu a tela.
    Scene_DTGlossary.prototype.headerIcon = function (param, fallback) {
        return param || (this._dtApp ? Number(this._dtApp.icon) : 0) || fallback;
    };

    Scene_DTGlossary.prototype.createDTBackground = function () {
        this._dtDimmer = UI.createMenuBackdrop();
        this.addChildAt(this._dtDimmer, this.getChildIndex(this._windowLayer));
    };

    Scene_DTGlossary.prototype.createDTHeader = function () {
        var scene = this;
        var info = this.headerInfo();
        info.subtitle = function () {
            return scene.dtHeaderSubtitle();
        };
        info.right = function () {
            return scene.dtHeaderRight();
        };
        this._dtHeader = new UI.Window_DTMenuHeader(16, 12, Graphics.boxWidth - 32, HEADER_H, info);
        this._dtHeader.alpha = 0;
        this.addChildAt(this._dtHeader, this.getChildIndex(this._windowLayer));
    };

    // Nada entra nem sai da colecao com a tela aberta: calculado uma vez.
    Scene_DTGlossary.prototype.dtHeaderRight = function () {
        var info = this._dtCompletion;
        if (!info || info.all === 0) return [];
        return [
            { text: info.percent + '% completo' },
            { text: info.has + ' de ' + info.all + ' ' + this.countNoun(), color: UI.MUTED }
        ];
    };

    Scene_DTGlossary.prototype.updateDTHeader = function () {
        var key = this.dtHeaderSubtitle();
        if (key === this._dtHeaderKey) return;
        this._dtHeaderKey = key;
        this._dtHeader.refresh();
    };

    // Barra fina no rodape com um ponto piscando e a dica de controles.
    Scene_DTGlossary.prototype.createDTFooter = function () {
        var f = this._dtLayout.footer;
        this._dtFooter = new Sprite(new Bitmap(f.w, f.h));
        this._dtFooter.x = f.x;
        this._dtFooter.y = f.y;
        this._dtFooter.opacity = 0;
        this.addChildAt(this._dtFooter, this.getChildIndex(this._windowLayer));
        this._dtFooterDot = UI.createDotSprite(UI.ACCENT);
        this._dtFooterDot.x = f.x + 18;
        this._dtFooterDot.y = f.y + f.h / 2;
        this._dtFooterDot.opacity = 0;
        this.addChildAt(this._dtFooterDot, this.getChildIndex(this._windowLayer));
    };

    Scene_DTGlossary.prototype.setDTHint = function (text) {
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

    // Linha de varredura descendo pela tela ao abrir (como no D-Terminal).
    Scene_DTGlossary.prototype.createDTScanline = function () {
        var bmp = new Bitmap(Graphics.boxWidth, 24);
        bmp.gradientFillRect(0, 0, bmp.width, 12, 'rgba(79, 216, 255, 0)', 'rgba(79, 216, 255, 0.35)', true);
        bmp.gradientFillRect(0, 12, bmp.width, 12, 'rgba(79, 216, 255, 0.35)', 'rgba(79, 216, 255, 0)', true);
        this._dtScanline = new Sprite(bmp);
        this._dtScanline.opacity = 0;
        this.addChild(this._dtScanline);
    };

    // Janela que entra deslizando (dx) e sai para o mesmo lado.
    Scene_DTGlossary.prototype.addSlide = function (win, dx, delay) {
        win._dtOutroDir = dx < 0 ? -1 : 1;
        win.alpha = 0;
        this._dtSlides.push({ win: win, x: win.x, dx: dx, delay: delay });
    };

    // Ultimo registro visto (ate o jogo ser fechado), por tipo.
    Scene_DTGlossary.prototype.selectInitialEntry = function () {
        var list = this._listWindow;
        var memory = $gameTemp._dtGlossaryLast || {};
        var lastId = memory[this._dtType];
        var index = 0;
        for (var i = 0; i < list.maxItems(); i++) {
            if (list.item(i).id === lastId) index = i;
        }
        // A selecao avisa a ficha; lista vazia mostra o aviso de vazio.
        list.select(list.maxItems() > 0 ? index : -1);
        if (list.index() < 0) this.onEntrySelected(null);
        list.activate();
    };

    Scene_DTGlossary.prototype.rememberEntry = function () {
        var item = this._listWindow ? this._listWindow.item() : null;
        if (!item) return;
        $gameParty.setConfirmedGlossaryItem(item);
        $gameTemp._dtGlossaryLast = $gameTemp._dtGlossaryLast || {};
        $gameTemp._dtGlossaryLast[this._dtType] = item.id;
    };

    Scene_DTGlossary.prototype.update = function () {
        Scene_MenuBase.prototype.update.call(this);
        this._dtFrame++;
        if (this._dtOutro !== null) {
            this.updateDTOutro();
        } else {
            this.updateDTIntro();
        }
        this.updateDTHeader();
        this.setDTHint(this.dtHintText());
        this._dtFooterDot.opacity = (110 + (Math.sin(Graphics.frameCount / 10) + 1) / 2 * 145) * this._dtFade;
    };

    // Entrada: cabecalho em fade, lista pela esquerda e ficha pela direita,
    // com a varredura descendo pela tela.
    Scene_DTGlossary.prototype.updateDTIntro = function () {
        var f = this._dtFrame;
        if (f > INTRO_FRAMES + 20) return;
        var e0 = ease(f / 14);
        this._dtHeader.alpha = e0;
        this._dtFooter.opacity = 255 * e0;
        this._dtFade = e0;
        this._dtSlides.forEach(function (s) {
            var e = ease((f - s.delay) / 18);
            s.win.x = s.x + Math.round((1 - e) * s.dx);
            s.win.alpha = e;
        });
        var line = this._dtScanline;
        var t = f / INTRO_FRAMES;
        line.y = -24 + t * (Graphics.boxHeight + 24);
        line.opacity = t < 1 ? 255 * (1 - t) : 0;
    };

    // Saida: o inverso da entrada. O SceneManager so troca de cena quando
    // isBusy() volta a false, entao a animacao roda antes de fechar.
    Scene_DTGlossary.prototype.stop = function () {
        Scene_MenuBase.prototype.stop.call(this);
        this.rememberEntry();
        this.startDTOutro();
    };

    Scene_DTGlossary.prototype.isBusy = function () {
        var outro = this._dtOutro !== null && this._dtOutro !== undefined && this._dtOutro < OUTRO_FRAMES;
        return outro || Scene_MenuBase.prototype.isBusy.call(this);
    };

    Scene_DTGlossary.prototype.startDTOutro = function () {
        if (!this._dtHeader || this._dtOutro !== null) return;
        this._dtOutro = 0;
        var from = { header: this._dtHeader.alpha, windows: [] };
        this._windowLayer.children.forEach(function (win) {
            if (win.deactivate) win.deactivate();
            from.windows.push({ win: win, x: win.x, alpha: win.alpha, dir: win._dtOutroDir || 0 });
        });
        this._dtOutroFrom = from;
    };

    Scene_DTGlossary.prototype.updateDTOutro = function () {
        var f = Math.min(++this._dtOutro, OUTRO_FRAMES);
        var from = this._dtOutroFrom;
        var kSide = 1 - ease(f / 11);
        var kAll = 1 - ease((f - 6) / (OUTRO_FRAMES - 6));
        from.windows.forEach(function (e) {
            e.win.x = e.x + Math.round((1 - kSide) * 40 * e.dir);
            e.win.alpha = e.alpha * kSide;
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

    //=========================================================================
    // Scene_DTDigipedia
    //=========================================================================

    function Scene_DTDigipedia() {
        this.initialize.apply(this, arguments);
    }

    Scene_DTDigipedia.prototype = Object.create(Scene_DTGlossary.prototype);
    Scene_DTDigipedia.prototype.constructor = Scene_DTDigipedia;

    // Lista mais estreita: o texto fica na ficha.
    Scene_DTDigipedia.prototype.listRatio = function () {
        return 0.42;
    };

    Scene_DTDigipedia.prototype.headerInfo = function () {
        var name = this.appName('Digipédia');
        return {
            icon: this.headerIcon(_digimonIcon, 189),
            tag: 'D-TERMINAL · ' + name.toUpperCase(),
            title: name
        };
    };

    Scene_DTDigipedia.prototype.countNoun = function () {
        return 'Digimons';
    };

    Scene_DTDigipedia.prototype.dtHeaderSubtitle = function () {
        return this.appSubtitle('Banco de dados Digimon');
    };

    // A ficha entra primeiro na window layer: o SceneGlossary converte os
    // codigos (do texto e das listas) pela primeira janela da cena.
    Scene_DTDigipedia.prototype.createDTWindows = function () {
        var L = this._dtLayout;
        this._detailWindow = new Window_DTDigimonDetail(this.skinRect(L.detail));
        this._detailWindow.setEmptyText('Nenhum Digimon registrado ainda.');
        this.addWindow(this._detailWindow);
        this.addSlide(this._detailWindow, 40, 9);

        this._listWindow = new Window_DTDigimonList(this.skinRect(L.list), this._detailWindow);
        this._listWindow.setHandler('ok', this.onListOk.bind(this));
        this._listWindow.setHandler('cancel', this.popScene.bind(this));
        this._listWindow.setSelectHandler(this.onEntrySelected.bind(this));
        this._listWindow.setEntries(visibleEntries());
        this.addWindow(this._listWindow);
        this.addSlide(this._listWindow, -40, 6);
    };

    Scene_DTDigipedia.prototype.onEntrySelected = function (item) {
        var detail = this._detailWindow;
        if (item) {
            detail.refreshPage(item, this._listWindow.index(), this._dtNumbers[item.id]);
        } else {
            detail.clearItem();
        }
    };

    Scene_DTDigipedia.prototype.onListOk = function () {
        this._detailWindow.activate();
    };

    Scene_DTDigipedia.prototype.onDetailCancel = function () {
        this._detailWindow.deactivate();
        this._listWindow.activate();
    };

    // A ficha nao e Window_Selectable: o cancelar e lido aqui.
    Scene_DTDigipedia.prototype.update = function () {
        Scene_DTGlossary.prototype.update.call(this);
        var detail = this._detailWindow;
        if (detail.active && this._dtOutro === null && (Input.isTriggered('cancel') || TouchInput.isCancelled())) {
            SoundManager.playCancel();
            this.onDetailCancel();
        }
    };

    Scene_DTDigipedia.prototype.dtHintText = function () {
        var detail = this._detailWindow;
        if (detail.active) return 'Cima / Baixo: rolar      Cancelar: voltar';
        var parts = ['Cima / Baixo: escolher'];
        if (detail._maxPages > 1) parts.push('Esq. / Dir.: página');
        if (detail.maxScrollY() > 0) parts.push('Confirmar: ler tudo');
        parts.push('Cancelar: voltar');
        return parts.join('      ');
    };

    //=========================================================================
    // Scene_DTCardCollection
    //=========================================================================

    function Scene_DTCardCollection() {
        this.initialize.apply(this, arguments);
    }

    Scene_DTCardCollection.prototype = Object.create(Scene_DTGlossary.prototype);
    Scene_DTCardCollection.prototype.constructor = Scene_DTCardCollection;

    Scene_DTCardCollection.prototype.headerInfo = function () {
        var name = this.appName('Cartas');
        return {
            icon: this.headerIcon(_cardIcon, 914),
            tag: 'D-TERMINAL · ' + name.toUpperCase(),
            title: name
        };
    };

    Scene_DTCardCollection.prototype.countNoun = function () {
        return 'cartas';
    };

    Scene_DTCardCollection.prototype.dtHeaderSubtitle = function () {
        return this.appSubtitle('Coleção de cartas');
    };

    Scene_DTCardCollection.prototype.createDTWindows = function () {
        if (!Window_DTCollectionDetail) defineCollectionDetail();
        var L = this._dtLayout;
        var p = this.panelRect(L.detail);
        this._detailWindow = new Window_DTCollectionDetail(p.x, p.y, p.w, p.h);
        this._detailWindow.setEmptyText('Nenhuma carta na coleção ainda.');
        this.addWindow(this._detailWindow);
        this.addSlide(this._detailWindow, 40, 9);

        this._listWindow = new Window_DTCardGrid(this.skinRect(L.list));
        this._listWindow.setHandler('cancel', this.popScene.bind(this));
        this._listWindow.setSelectHandler(this.onEntrySelected.bind(this));
        this._listWindow.setEntries(visibleEntries());
        this.addWindow(this._listWindow);
        this.addSlide(this._listWindow, -40, 6);
        // Q/W e a roda rolam as habilidades quando nao cabem na ficha.
        if (cardApi().linkDetailScroll) cardApi().linkDetailScroll(this._listWindow, this._detailWindow);
    };

    Scene_DTCardCollection.prototype.onEntrySelected = function (item) {
        this._detailWindow.showEntry(item);
    };

    Scene_DTCardCollection.prototype.dtHintText = function () {
        return 'Setas: escolher carta      Cancelar: voltar';
    };

    //=========================================================================
    // GLOSSARY_CALL / GLOSSARY_BACK / menu: o SceneGlossary sempre faz
    // SceneManager.push(Scene_Glossary) depois de escolher o tipo; os tipos
    // dos parametros abrem as telas novas. Com categorias, fica a original.
    //=========================================================================

    var _SceneManager_push = SceneManager.push;
    SceneManager.push = function (sceneClass) {
        if (sceneClass === Scene_Glossary && $gameParty && $gameParty._glossarySetting && !$gameParty.isUseGlossaryCategory()) {
            var mode = glossaryMode($gameParty.getSelectedGlossaryType());
            if (mode === 'digimon') sceneClass = Scene_DTDigipedia;
            if (mode === 'cards') sceneClass = Scene_DTCardCollection;
        }
        _SceneManager_push.call(this, sceneClass);
    };

    window.Scene_DTDigipedia = Scene_DTDigipedia;
    window.Scene_DTCardCollection = Scene_DTCardCollection;
    window.DTGlossary = {
        digimonDrops: digimonDrops,
        digimonInfo: digimonInfo,
        percentText: percentText
    };
})();
