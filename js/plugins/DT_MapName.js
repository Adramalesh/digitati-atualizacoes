//=============================================================================
// DT_MapName.js
//=============================================================================
/*:
 * @plugindesc v1.0 Nome do mapa no Visual DigiTati ao chegar num local.
 * Nao aparece nos mapas de batalha.
 * @author Walter
 *
 * @param X
 * @text Posicao X
 * @type number
 * @min 0
 * @default 16
 *
 * @param Y
 * @text Posicao Y
 * @type number
 * @min 0
 * @default 16
 *
 * @param Duration
 * @text Duracao
 * @desc Quadros com o nome na tela antes de sair (60 = 1 segundo).
 * O nome padrao do MV ficava uns 150.
 * @type number
 * @min 60
 * @default 200
 *
 * @param Separator
 * @text Separador
 * @desc Com espaco dos dois lados, divide o nome em duas linhas:
 * "DUFTY CITY - AREA DO QUARTEL". Vazio = sempre uma linha.
 * @default -
 *
 * @param Tag
 * @text Selo
 * @desc Linha pequena acima do nome (ex.: LOCALIZAÇÃO). Vazio = sem selo.
 * @default
 *
 * @param Repeat Same Name
 * @text Repetir o mesmo nome
 * @type boolean
 * @desc Mostrar de novo quando o mapa tem o mesmo nome do anterior
 * (transferencia no mesmo lugar, mapa copiado, volta da batalha).
 * @default false
 *
 * @help
 * ============================================================================
 * Nome do mapa
 * ============================================================================
 *
 * Troca a faixa do nome do mapa do MV (canto superior esquerdo) por um
 * painel do D-Terminal:
 *
 *   1. Uma linha ciano abre o painel da esquerda para a direita.
 *   2. O localizador acende e o nome decodifica de digimoji para letras.
 *   3. O que vem depois do separador ("DUFTY CITY - AREA DO QUARTEL")
 *      e digitado na linha de baixo.
 *   4. Um brilho passa pelo painel; depois de "Duracao" quadros o texto
 *      apaga e o painel fecha da direita para a esquerda.
 *
 * Continua usando o "Nome de exibicao" de cada mapa e o comando de evento
 * "Mudar exibicao do nome do mapa". Com a tela escura (Apagar Tela antes da
 * transferencia) o painel espera a tela clarear.
 *
 * ============================================================================
 * Batalhas
 * ============================================================================
 *
 * O painel nao aparece:
 *   - durante a batalha SRPG;
 *   - em mapas com unidades do SRPG (eventos <type:actor> / <type:enemy>),
 *     que sao os mapas de batalha;
 *   - quando o evento que trouxe o jogador ainda vai rodar o
 *     "SRPGBattle Start" (sem outra transferencia antes);
 *   - na chegada da transicao de batalha (DT_BattleTransition).
 *
 * Nota do mapa para forcar:
 *   <DT MapName: on>    mostra mesmo que pareca mapa de batalha
 *                       (nunca durante a batalha SRPG)
 *   <DT MapName: off>   nunca mostra neste mapa
 *
 * Deve ficar abaixo do DT_DTerminal, DT_MainMenu, DT_TitleScreen e
 * DT_BattleTransition.
 *
 * Script (testes): DTMapName.preview('NOME - SUBTITULO')
 */

(function () {
    'use strict';

    if (!window.DTUI || !window.DTUI.drawCorners) {
        console.error('DT_MapName: DT_DTerminal e DT_MainMenu precisam estar acima deste plugin.');
        return;
    }

    var UI = window.DTUI;
    var params = PluginManager.parameters('DT_MapName');

    function paramText(name, fallback) {
        var value = params[name];
        return value === undefined ? fallback : String(value);
    }

    function paramNumber(name, fallback) {
        var value = params[name];
        return value === undefined || value === '' ? fallback : Number(value);
    }

    var _posX = paramNumber('X', 16);
    var _posY = paramNumber('Y', 16);
    var _duration = Math.max(60, paramNumber('Duration', 200));
    var _separator = paramText('Separator', '-').trim();
    var _tag = paramText('Tag', '').trim();
    var _repeatSame = paramText('Repeat Same Name', 'false') === 'true';

    var ACCENT_RGB = '79, 216, 255';
    var HEX = '0123456789ABCDEF';
    var UNIT_NOTE = /<type:\s*(actor|enemy)\b/i;

    // Layout (px)
    var TITLE_SIZE = 26;
    var SUB_SIZE = 15;
    var TAG_SIZE = 12;
    var PAD_Y = 12;
    var TAG_H = 18;
    var TITLE_H = 32;
    var SUB_H = 20;
    var ICON_CX = 31;
    var DIVIDER_X = 58;
    var TEXT_X = 70;
    var PAD_R = 24;
    var MIN_W = 240;
    var SPACING = 1;
    var SUB_INDENT = 13;
    var CURSOR_W = 7;
    var SHEEN_W = 72;

    // Tempo (quadros; a logica roda a 60 por segundo)
    var WIPE = 16;
    var ICON_AT = 4;
    var TITLE_AT = 10;
    var SUB_STEP = 1.2;
    var CURSOR_HOLD = 40;
    var SHEEN_LEN = 36;
    var PING_PERIOD = 72;
    var EXIT_FADE = 8;
    var EXIT_WIPE_AT = 5;
    var EXIT_WIPE = 14;
    var WAIT_LIMIT = 1200;      // 20 s esperando a tela clarear

    function ease(t) {
        t = Math.max(0, Math.min(1, t));
        return 1 - Math.pow(1 - t, 3);
    }

    function easeInOut(t) {
        t = Math.max(0, Math.min(1, t));
        return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    }

    function clamp01(t) {
        return Math.max(0, Math.min(1, t));
    }

    function randomInt(n) {
        return Math.floor(Math.random() * n);
    }

    function accent(alpha) {
        return 'rgba(' + ACCENT_RGB + ', ' + alpha + ')';
    }

    // O MPP_EncounterEffect define Bitmap#destroy, que quebra se chamado duas
    // vezes no mesmo bitmap; so destroi enquanto o canvas ainda existe.
    function destroyBitmap(bitmap) {
        if (bitmap && bitmap.__canvas && typeof bitmap.destroy === 'function') bitmap.destroy();
    }

    function plainText(text) {
        return String(text || '').replace(/\\[A-Za-z]+\[[^\]]*\]/g, '').replace(/\\./g, '').trim();
    }

    function sameName(a, b) {
        return String(a).toUpperCase() === String(b).toUpperCase();
    }

    var _splitter = _separator ?
        new RegExp('\\s+' + _separator.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s+') : null;

    function splitName(name) {
        var match = _splitter ? _splitter.exec(name) : null;
        if (match && match.index > 0) {
            var title = name.slice(0, match.index).trim();
            var sub = name.slice(match.index + match[0].length).trim();
            if (title && sub) return { title: title, sub: sub };
        }
        return { title: name, sub: '' };
    }

    var _measure = null;

    function measureBitmap() {
        if (!_measure) _measure = new Bitmap(1, 1);
        return _measure;
    }

    function lettersWidth(bitmap, text) {
        var total = 0;
        var chars = String(text).split('');
        chars.forEach(function (ch) {
            total += bitmap.measureTextWidth(ch);
        });
        return total + SPACING * Math.max(0, chars.length - 1);
    }

    function drawCaret(bitmap, x, cy, color) {
        var ctx = bitmap._context;
        ctx.save();
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(x, cy - 4);
        ctx.lineTo(x + 6, cy);
        ctx.lineTo(x, cy + 4);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
        bitmap._setDirty();
    }

    function strokeRing(bitmap, r, color, width, dash) {
        var ctx = bitmap._context;
        var c = bitmap.width / 2;
        ctx.save();
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        if (dash) ctx.setLineDash(dash);
        ctx.beginPath();
        ctx.arc(c, c, r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
        bitmap._setDirty();
    }

    //=========================================================================
    // Digimojis (do DT_TitleScreen, se estiver instalado)
    //=========================================================================

    var _glyphs = null;

    // Linha clara do atlas pintada de ciano: as letras ainda nao decodificadas.
    function tintedGlyphs() {
        if (_glyphs) return _glyphs;
        var title = window.DT_TitleScreen;
        var atlas = title && title.glyphAtlas ? title.glyphAtlas() : null;
        if (!atlas || !atlas.count) return null;
        var cw = Math.floor(atlas.bitmap.width / atlas.count);
        var ch = Math.floor(atlas.bitmap.height / 3);
        var bitmap = new Bitmap(atlas.count * cw, ch);
        var ctx = bitmap._context;
        ctx.drawImage(atlas.bitmap._canvas, 0, ch, bitmap.width, ch, 0, 0, bitmap.width, ch);
        ctx.globalCompositeOperation = 'source-in';
        ctx.fillStyle = UI.ACCENT;
        ctx.fillRect(0, 0, bitmap.width, ch);
        ctx.globalCompositeOperation = 'source-over';
        bitmap._setDirty();
        _glyphs = { bitmap: bitmap, count: atlas.count, cw: cw, ch: ch };
        return _glyphs;
    }

    //=========================================================================
    // Quando mostrar
    //=========================================================================

    function isSrpgMode() {
        return !!($gameSystem && $gameSystem.isSRPGMode && $gameSystem.isSRPGMode());
    }

    // Mapas de batalha tem eventos de unidade do SRPG; os de exploracao nao.
    function hasUnitEvents() {
        var events = $dataMap && $dataMap.events;
        if (!events) return false;
        return events.some(function (ev) {
            return !!(ev && UNIT_NOTE.test(ev.note || ''));
        });
    }

    // O evento que trouxe o jogador ainda vai iniciar a batalha neste mapa
    // (nenhuma outra transferencia antes do "SRPGBattle Start").
    function battleAhead() {
        var interpreter = $gameMap ? $gameMap._interpreter : null;
        while (interpreter) {
            var list = interpreter._list;
            if (list) {
                for (var i = Math.max(0, interpreter._index); i < list.length; i++) {
                    var cmd = list[i];
                    if (cmd.code === 201) break;
                    if (cmd.code === 356 && /^\s*SRPGBattle\s+Start\b/i.test(cmd.parameters[0])) return true;
                }
            }
            interpreter = interpreter._childInterpreter;
        }
        return false;
    }

    // Chegada da transicao para a batalha (DT_BattleTransition). A variante
    // "finish" e a volta da batalha, que pode mostrar o nome.
    function battleArrival() {
        var arrival = $gameTemp ? $gameTemp._dtArrival : null;
        return !!(arrival && arrival.variant !== 'finish');
    }

    function noteSetting() {
        var meta = $dataMap && $dataMap.meta;
        var value = meta ? meta['DT MapName'] : undefined;
        return value === undefined || value === true ? '' : String(value).trim().toLowerCase();
    }

    function isBattlePlace() {
        if (isSrpgMode()) return true;
        if (noteSetting() === 'on') return false;
        return battleArrival() || hasUnitEvents() || battleAhead();
    }

    // A varredura de chegada do DT_BattleTransition cobre a tela: o painel
    // entra quando ela termina de descer.
    function arrivalCovering() {
        // Chegada do Digiwarp (DT_WarpMenu): entra quando o jogador se forma.
        if (window.DTWarp && window.DTWarp.isCovering && window.DTWarp.isCovering()) return true;
        // Blocos da troca de mapa comum (DT_BattleTransition): entra quando a
        // onda passa da maior parte da tela.
        var bt = window.DTBattleTransition;
        if (bt && bt.isCovering && bt.isCovering()) return true;
        var scene = SceneManager._scene;
        var arrival = scene ? scene._dtArrival : null;
        if (!arrival || (arrival.isFinished && arrival.isFinished())) return false;
        return !arrival._dtStarted || arrival._dtTick < 30;
    }

    //=========================================================================
    // Sprite_DTMapName — fica no lugar do Window_MapName
    // (mesmos metodos: open, close, hide, show)
    //=========================================================================

    function Sprite_DTMapName() {
        this.initialize.apply(this, arguments);
    }

    Sprite_DTMapName.prototype = Object.create(Sprite.prototype);
    Sprite_DTMapName.prototype.constructor = Sprite_DTMapName;

    Sprite_DTMapName.prototype.initialize = function () {
        Sprite.prototype.initialize.call(this);
        this.x = _posX;
        this.y = _posY;
        this._dtBitmaps = [];
        this._dtState = 'idle';     // idle | wait | show | exit
        this._dtName = '';
        this._dtWait = 0;
        this._dtTick = 0;
        this._dtExit = 0;
        this._dtExitFrom = 1;
        this._dtReveal = 0;
    };

    Sprite_DTMapName.prototype.open = function () {
        this.clearParts();
        this._dtState = 'idle';
        var name = plainText($gameMap.displayName());
        if (isBattlePlace()) return;
        var last = $gameTemp._dtMapNameLast || '';
        $gameTemp._dtMapNameLast = name;
        if (!name || noteSetting() === 'off') return;
        if (!_repeatSame && last && sameName(last, name)) return;
        this.queue(name);
    };

    Sprite_DTMapName.prototype.queue = function (name) {
        this.clearParts();
        this._dtName = name;
        this._dtWait = 0;
        this._dtState = 'wait';
    };

    Sprite_DTMapName.prototype.close = function () {
        if (this._dtState === 'wait') {
            this._dtState = 'idle';
        } else if (this._dtState === 'show') {
            this.startExit();
        }
    };

    Sprite_DTMapName.prototype.hide = function () {
        this.visible = false;
    };

    Sprite_DTMapName.prototype.show = function () {
        this.visible = true;
    };

    Sprite_DTMapName.prototype.isOpen = function () {
        return this._dtState === 'show';
    };

    Sprite_DTMapName.prototype.isClosed = function () {
        return this._dtState === 'idle';
    };

    Sprite_DTMapName.prototype.own = function (bitmap) {
        this._dtBitmaps.push(bitmap);
        return bitmap;
    };

    Sprite_DTMapName.prototype.clearParts = function () {
        // Primeiro sai da arvore, depois os bitmaps sao destruidos.
        this.removeChildren();
        this._dtBitmaps.forEach(destroyBitmap);
        this._dtBitmaps = [];
        this._dtParts = null;
    };

    Sprite_DTMapName.prototype.destroyBitmaps = function () {
        this.clearParts();
        this._dtState = 'idle';
    };

    Sprite_DTMapName.prototype.update = function () {
        Sprite.prototype.update.call(this);
        if (this._dtState === 'idle') return;
        try {
            if (this._dtState === 'wait') this.updateWait();
            if (this._dtState === 'show' || this._dtState === 'exit') this.updateShow();
        } catch (e) {
            console.error('DT_MapName: animacao interrompida.', e);
            this.destroyBitmaps();
        }
    };

    Sprite_DTMapName.prototype.updateWait = function () {
        if (isSrpgMode() || $gamePlayer.isTransferring() || ++this._dtWait > WAIT_LIMIT) {
            this._dtState = 'idle';
            return;
        }
        if ($gameScreen.brightness() <= 0 || !$gameMap.isNameDisplayEnabled() || arrivalCovering()) return;
        this.build(this._dtName);
        this._dtTick = 0;
        this._dtExit = 0;
        this._dtState = 'show';
    };

    //-------------------------------------------------------------------------
    // Montagem
    //-------------------------------------------------------------------------

    Sprite_DTMapName.prototype.build = function (name) {
        this.clearParts();
        var parts = splitName(name);
        var m = measureBitmap();
        var maxText = Math.max(160, Graphics.width - this.x - 16 - TEXT_X - PAD_R);
        var size = TITLE_SIZE;
        m.fontSize = size;
        while (size > 18 && lettersWidth(m, parts.title) > maxText) {
            size -= 2;
            m.fontSize = size;
        }
        var titleW = lettersWidth(m, parts.title);
        m.fontSize = SUB_SIZE;
        var subW = parts.sub ? m.measureTextWidth(parts.sub) + SUB_INDENT + CURSOR_W + 6 : 0;
        m.fontSize = TAG_SIZE;
        var tagW = _tag ? m.measureTextWidth(_tag) + 4 : 0;
        var textW = Math.min(maxText, Math.ceil(Math.max(titleW, subW, tagW)) + 8);
        var w = Math.max(MIN_W, TEXT_X + textW + PAD_R);
        var titleY = PAD_Y + (_tag ? TAG_H : 0);
        var subY = titleY + TITLE_H - 2;
        var h = (parts.sub ? subY + SUB_H : titleY + TITLE_H) + PAD_Y;

        var p = { w: w, h: h, textW: textW, title: parts.title, sub: parts.sub, size: size };
        this._dtParts = p;

        p.bg = this.addPart(this.panelBitmap(w, h));
        p.glow = this.addPart(this.glowBitmap(w, h));
        p.glow.blendMode = Graphics.BLEND_ADD;
        p.glow.opacity = 0;

        p.sheen = this.addPart(this.sheenBitmap(h));
        p.sheen.blendMode = Graphics.BLEND_ADD;
        p.sheen.y = 8;
        p.sheen.visible = false;

        this.createLocator(p);

        if (_tag) {
            var tb = this.own(new Bitmap(textW, TAG_H));
            tb.fontSize = TAG_SIZE;
            tb.textColor = UI.ACCENT;
            tb.drawText(_tag, 0, 0, textW, TAG_H - 2);
            p.tag = this.addPart(tb);
            p.tag.x = TEXT_X;
            p.tag.y = PAD_Y - 2;
            p.tag.opacity = 0;
        }

        p.titleSprite = this.addPart(this.own(new Bitmap(textW, TITLE_H)));
        p.titleSprite.x = TEXT_X;
        p.titleSprite.y = titleY;
        this.setupTitle(p);

        if (parts.sub) {
            p.subSprite = this.addPart(this.own(new Bitmap(textW, SUB_H)));
            p.subSprite.x = TEXT_X;
            p.subSprite.y = subY;
            p.subAt = TITLE_AT + Math.min(18, p.titleEnd - TITLE_AT - 4);
            p.subEnd = p.subAt + parts.sub.length * SUB_STEP;
            p.subKey = '';
        } else {
            p.subEnd = p.titleEnd;
        }
        p.sheenAt = Math.max(p.titleEnd, p.subEnd) + 4;

        p.edge = this.addPart(this.edgeBitmap(h));
        p.edge.anchor.x = 0.5;
        p.edge.y = 6;
        p.edge.blendMode = Graphics.BLEND_ADD;
        p.edge.visible = false;

        this.applyReveal(0);
    };

    Sprite_DTMapName.prototype.addPart = function (bitmap) {
        var sprite = new Sprite(bitmap);
        this.addChild(sprite);
        return sprite;
    };

    Sprite_DTMapName.prototype.panelBitmap = function (w, h) {
        var b = this.own(new Bitmap(w, h));
        UI.fillRoundRect(b, 2, 2, w - 4, h - 4, 12, 'rgba(8, 16, 34, 0.9)', UI.ACCENT_SOFT, 1.5);
        UI.fillRoundRect(b, 8, 8, DIVIDER_X - 12, h - 16, 8, accent(0.07), null);
        for (var y = 6; y < h - 6; y += 4) b.fillRect(DIVIDER_X + 2, y, w - DIVIDER_X - 10, 1, accent(0.03));
        b.fillRect(DIVIDER_X, 12, 1, h - 24, UI.ACCENT_SOFT);
        UI.drawCorners(b, 6, 6, w - 12, h - 12, 10, UI.ACCENT);
        return b;
    };

    Sprite_DTMapName.prototype.glowBitmap = function (w, h) {
        var b = this.own(new Bitmap(w, h));
        b._context.shadowColor = UI.ACCENT;
        b._context.shadowBlur = 10;
        UI.fillRoundRect(b, 3, 3, w - 6, h - 6, 12, null, UI.ACCENT, 1.5);
        b._context.shadowBlur = 0;
        return b;
    };

    Sprite_DTMapName.prototype.sheenBitmap = function (h) {
        var b = this.own(new Bitmap(SHEEN_W, h - 16));
        var half = SHEEN_W / 2;
        b.gradientFillRect(0, 0, half, b.height, accent(0), accent(0.16));
        b.gradientFillRect(half, 0, half, b.height, accent(0.16), accent(0));
        return b;
    };

    Sprite_DTMapName.prototype.edgeBitmap = function (h) {
        var b = this.own(new Bitmap(16, h - 12));
        b.gradientFillRect(0, 0, 7, b.height, accent(0), accent(0.55));
        b.gradientFillRect(9, 0, 7, b.height, accent(0.55), accent(0));
        b.fillRect(7, 0, 2, b.height, '#e8fbff');
        return b;
    };

    // Localizador: anel com marcas, anel tracejado girando, pulso saindo do
    // centro e o ponto piscando.
    Sprite_DTMapName.prototype.createLocator = function (p) {
        var cy = Math.round(p.h / 2);
        var size = 48;
        var c = size / 2;

        var rb = this.own(new Bitmap(size, size));
        strokeRing(rb, 10, UI.ACCENT, 2);
        var ctx = rb._context;
        ctx.save();
        ctx.strokeStyle = UI.ACCENT;
        ctx.lineWidth = 2;
        ctx.beginPath();
        [[0, -1], [1, 0], [0, 1], [-1, 0]].forEach(function (d) {
            ctx.moveTo(c + d[0] * 13, c + d[1] * 13);
            ctx.lineTo(c + d[0] * 19, c + d[1] * 19);
        });
        ctx.stroke();
        ctx.restore();
        rb._setDirty();

        var ob = this.own(new Bitmap(size, size));
        strokeRing(ob, 16, accent(0.5), 1.5, [4, 5]);

        var pb = this.own(new Bitmap(size, size));
        strokeRing(pb, 10, UI.ACCENT, 2);

        var icon = new Sprite();
        icon.x = ICON_CX;
        icon.y = cy;
        icon.opacity = 0;
        var orbit = new Sprite(ob);
        var ring = new Sprite(rb);
        var ping = new Sprite(pb);
        [orbit, ring, ping].forEach(function (sprite) {
            sprite.anchor.x = 0.5;
            sprite.anchor.y = 0.5;
            icon.addChild(sprite);
        });
        ping.blendMode = Graphics.BLEND_ADD;
        ping.opacity = 0;
        var dot = UI.createDotSprite(UI.ACCENT);
        this.own(dot.bitmap);
        dot.blendMode = Graphics.BLEND_ADD;
        icon.addChild(dot);
        this.addChild(icon);

        p.icon = icon;
        p.orbit = orbit;
        p.ping = ping;
        p.dot = dot;
    };

    //-------------------------------------------------------------------------
    // Titulo: cada letra aparece como digimoji e trava na letra certa
    //-------------------------------------------------------------------------

    Sprite_DTMapName.prototype.setupTitle = function (p) {
        var b = p.titleSprite.bitmap;
        b.fontSize = p.size;
        var chars = String(p.title).split('');
        var letters = chars.filter(function (ch) {
            return ch !== ' ';
        }).length;
        var step = Math.max(0.7, Math.min(1.6, 26 / Math.max(1, letters)));
        var x = 0;
        var k = 0;
        var end = TITLE_AT;
        p.chars = chars.map(function (ch) {
            var w = b.measureTextWidth(ch);
            var c = { ch: ch, x: x, w: w, startAt: 0, lockAt: 0, glyph: -1 };
            x += w + SPACING;
            if (ch !== ' ') {
                c.startAt = TITLE_AT + k * step;
                c.lockAt = c.startAt + 6 + randomInt(6);
                end = Math.max(end, c.lockAt);
                k++;
            }
            return c;
        });
        p.titleEnd = Math.ceil(end) + 4;
    };

    Sprite_DTMapName.prototype.redrawTitle = function () {
        var p = this._dtParts;
        var t = this._dtTick;
        var b = p.titleSprite.bitmap;
        var ctx = b._context;
        var h = b.height;
        var glyphs = tintedGlyphs();
        b.clear();
        b.fontSize = p.size;
        b.outlineColor = 'rgba(2, 8, 20, 0.9)';
        b.outlineWidth = 4;
        p.chars.forEach(function (c) {
            if (c.ch === ' ' || t < c.startAt) return;
            if (t >= c.lockAt) {
                // Acabou de travar: um instante em ciano com brilho.
                var fresh = t < c.lockAt + 4;
                b.textColor = fresh ? UI.ACCENT : '#ffffff';
                ctx.shadowColor = fresh ? accent(0.9) : accent(0.45);
                ctx.shadowBlur = fresh ? 12 : 8;
                b.drawText(c.ch, c.x - 4, 0, c.w + 8, h, 'center');
                ctx.shadowBlur = 0;
            } else if (glyphs) {
                if (c.glyph < 0 || t % 2 === 0) c.glyph = randomInt(glyphs.count);
                var dh = p.size * 1.05;
                var dw = dh * glyphs.cw / glyphs.ch;
                b.blt(glyphs.bitmap, c.glyph * glyphs.cw, 0, glyphs.cw, glyphs.ch,
                    c.x + (c.w - dw) / 2, (h - dh) / 2, dw, dh);
            } else {
                b.textColor = UI.ACCENT;
                b.drawText(HEX.charAt(randomInt(HEX.length)), c.x - 4, 0, c.w + 8, h, 'center');
            }
        });
    };

    // Subtitulo digitado, com cursor piscando por um tempo depois.
    Sprite_DTMapName.prototype.redrawSub = function () {
        var p = this._dtParts;
        var t = this._dtTick;
        if (!p.subSprite || t < p.subAt) return;
        var count = Math.min(p.sub.length, Math.floor((t - p.subAt) / SUB_STEP) + 1);
        var typing = count < p.sub.length;
        var cursor = typing || (t < p.subEnd + CURSOR_HOLD && Math.floor(t / 8) % 2 === 0);
        var key = count + (cursor ? '|' : '');
        if (key === p.subKey) return;
        p.subKey = key;
        var b = p.subSprite.bitmap;
        var h = b.height;
        var text = p.sub.slice(0, count);
        b.clear();
        drawCaret(b, 1, h / 2, UI.ACCENT);
        b.fontSize = SUB_SIZE;
        b.textColor = UI.MUTED;
        b.outlineColor = 'rgba(2, 8, 20, 0.8)';
        b.outlineWidth = 3;
        b.drawText(text, SUB_INDENT, 0, b.width - SUB_INDENT, h);
        if (cursor) {
            var cx = SUB_INDENT + Math.ceil(b.measureTextWidth(text)) + 2;
            b.fillRect(Math.min(cx, b.width - CURSOR_W), 4, CURSOR_W, h - 8, UI.ACCENT);
        }
    };

    //-------------------------------------------------------------------------
    // Animacao
    //-------------------------------------------------------------------------

    Sprite_DTMapName.prototype.startExit = function () {
        if (this._dtState !== 'show') return;
        this._dtState = 'exit';
        this._dtExit = 0;
        this._dtExitFrom = this._dtReveal;
    };

    // Painel, brilho da borda e linha da frente cortados na largura aberta.
    Sprite_DTMapName.prototype.applyReveal = function (r) {
        var p = this._dtParts;
        this._dtReveal = r;
        var bw = Math.round(p.w * r);
        [p.bg, p.glow].forEach(function (sprite) {
            sprite.visible = bw > 0;
            if (bw > 0) sprite.setFrame(0, 0, bw, p.h);
        });
        p.edge.x = Math.max(4, Math.min(p.w - 4, bw));
    };

    Sprite_DTMapName.prototype.updateShow = function () {
        var p = this._dtParts;
        if (!p) {
            this._dtState = 'idle';
            return;
        }
        this._dtTick++;
        var t = this._dtTick;
        if (this._dtState === 'show' && (t >= _duration || isSrpgMode() ||
            !$gameMap.isNameDisplayEnabled())) {
            this.startExit();
        }
        var content;
        if (this._dtState === 'exit') {
            this._dtExit++;
            var x = this._dtExit;
            content = 1 - clamp01(x / EXIT_FADE);
            var close = easeInOut((x - EXIT_WIPE_AT) / EXIT_WIPE);
            this.applyReveal(this._dtExitFrom * (1 - close));
            p.edge.visible = x >= EXIT_WIPE_AT && this._dtReveal > 0;
            p.edge.opacity = 255;
            if (x >= EXIT_WIPE_AT + EXIT_WIPE) {
                this.clearParts();
                this._dtState = 'idle';
                return;
            }
        } else {
            content = 1;
            var open = ease(t / WIPE);
            this.applyReveal(open);
            p.edge.visible = t <= WIPE + 8;
            p.edge.opacity = t <= WIPE ? 255 : 255 * (1 - (t - WIPE) / 8);
        }
        this.updateLocator(t, content);
        this.updateText(t, content);
        this.updateSheen(t);
        var pulse = (Math.sin(t / 14) + 1) / 2;
        p.glow.opacity = (t <= WIPE ? 200 * (t / WIPE) : 40 + 70 * pulse) * Math.max(content, this._dtReveal * 0.6);
    };

    Sprite_DTMapName.prototype.updateLocator = function (t, content) {
        var p = this._dtParts;
        var e = ease((t - ICON_AT) / 10);
        p.icon.opacity = 255 * e * content;
        p.icon.scale.x = p.icon.scale.y = 0.6 + 0.4 * e;
        p.orbit.rotation = t * 0.035;
        p.dot.opacity = 120 + (Math.sin(t / 5) + 1) / 2 * 135;
        var k = t - ICON_AT - 6;
        if (k < 0) {
            p.ping.opacity = 0;
            return;
        }
        var c = (k % PING_PERIOD) / 36;
        p.ping.opacity = c < 1 ? 220 * (1 - c) : 0;
        p.ping.scale.x = p.ping.scale.y = 1 + 0.8 * ease(c);
    };

    Sprite_DTMapName.prototype.updateText = function (t, content) {
        var p = this._dtParts;
        if (t <= p.titleEnd) this.redrawTitle();
        this.redrawSub();
        var alpha = 255 * content;
        p.titleSprite.opacity = alpha;
        if (p.subSprite) p.subSprite.opacity = alpha;
        if (p.tag) p.tag.opacity = alpha * ease((t - TITLE_AT + 4) / 10);
    };

    // Um brilho atravessa o painel quando o texto termina.
    Sprite_DTMapName.prototype.updateSheen = function (t) {
        var p = this._dtParts;
        var k = (t - p.sheenAt) / SHEEN_LEN;
        if (k < 0 || k > 1 || this._dtState === 'exit') {
            p.sheen.visible = false;
            return;
        }
        var x = Math.round(-SHEEN_W + (p.w + SHEEN_W) * easeInOut(k));
        var left = Math.max(x, 6);
        var right = Math.min(x + SHEEN_W, p.w - 6);
        p.sheen.visible = right > left;
        if (!p.sheen.visible) return;
        p.sheen.setFrame(left - x, 0, right - left, p.sheen.bitmap.height);
        p.sheen.x = left;
    };

    //=========================================================================
    // Scene_Map
    //=========================================================================

    Scene_Map.prototype.createMapNameWindow = function () {
        this._mapNameWindow = new Sprite_DTMapName();
        this.addChild(this._mapNameWindow);
    };

    var _Scene_Map_terminate = Scene_Map.prototype.terminate;
    Scene_Map.prototype.terminate = function () {
        _Scene_Map_terminate.call(this);
        var sprite = this._mapNameWindow;
        if (sprite instanceof Sprite_DTMapName) {
            if (sprite.parent) sprite.parent.removeChild(sprite);
            sprite.destroyBitmaps();
        }
    };

    window.Sprite_DTMapName = Sprite_DTMapName;
    window.DTMapName = {
        // Mostra o painel agora, sem as regras de batalha/nome repetido.
        preview: function (name) {
            var scene = SceneManager._scene;
            var sprite = scene ? scene._mapNameWindow : null;
            if (!(sprite instanceof Sprite_DTMapName)) return false;
            var text = plainText(name === undefined ? $gameMap.displayName() : name);
            if (!text) return false;
            sprite.show();
            sprite.queue(text);
            return true;
        },
        isBattlePlace: isBattlePlace
    };
})();
