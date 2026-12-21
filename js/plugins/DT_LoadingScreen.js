//=============================================================================
// DT_LoadingScreen.js
//=============================================================================
/*:
 * @plugindesc v1.0 Aviso de carregamento ("Now Loading") no Visual DigiTati.
 * @author Walter
 *
 * @param Text
 * @text Texto
 * @desc Palavra grande do painel.
 * @default CARREGANDO
 *
 * @param Tag
 * @text Selo
 * @desc Linha pequena acima do texto. Vazio = sem selo.
 * @default D-TERMINAL · ACESSANDO DADOS
 *
 * @param Position
 * @text Posicao
 * @type select
 * @option Canto inferior direito
 * @value corner
 * @option Centro da tela
 * @value center
 * @default corner
 *
 * @param Delay
 * @text Atraso
 * @desc Quadros carregando antes de o painel aparecer (o MV usa 20).
 * Carregamentos curtos nao mostram nada.
 * @type number
 * @min 0
 * @default 20
 *
 * @param Dim
 * @text Escurecer fundo
 * @desc Escurece a tela congelada atras do painel, em %. 0 = nao escurece.
 * @type number
 * @min 0
 * @max 100
 * @default 35
 *
 * @help
 * ============================================================================
 * Aviso de carregamento
 * ============================================================================
 *
 * Troca a imagem "Now Loading" do MV (img/system/Loading.png) por um painel
 * do D-Terminal, desenhado na camada de cima do jogo (UpperCanvas):
 *
 *   - painel azul-escuro com borda ciano pulsando e cantoneiras;
 *   - anel girando com um nucleo piscando;
 *   - o texto decodifica de digimoji para letras, de tempos em tempos;
 *   - barra de leitura correndo e uma faixa de varredura no painel.
 *
 * Aparece nos mesmos momentos da imagem do MV: quando uma cena demora mais
 * que "Atraso" quadros para carregar (troca de mapa, batalha, menu, abertura
 * do jogo). Sem plugin de cena: funciona ate antes do titulo.
 *
 * Os digimojis vem do DT_TitleScreen (se instalado); sem ele, o texto
 * decodifica de caracteres hexadecimais.
 *
 * Pode ficar em qualquer posicao da lista; a paleta e lida do window.DTUI
 * quando existe (DT_DTerminal).
 *
 * Script (testes): DTLoading.preview(180)  mostra o painel por 180 quadros.
 */

(function () {
    'use strict';

    var params = PluginManager.parameters('DT_LoadingScreen');

    function paramText(name, fallback) {
        var value = params[name];
        return value === undefined ? fallback : String(value);
    }

    function paramNumber(name, fallback) {
        var value = params[name];
        return value === undefined || value === '' ? fallback : Number(value);
    }

    var _text = paramText('Text', 'CARREGANDO').trim() || 'CARREGANDO';
    var _tag = paramText('Tag', 'D-TERMINAL · ACESSANDO DADOS').trim();
    var _position = paramText('Position', 'corner');
    var _delay = Math.max(0, paramNumber('Delay', 20));
    var _dim = Math.max(0, Math.min(100, paramNumber('Dim', 35))) / 100;

    var ACCENT_RGB = '79, 216, 255';
    var HEX = '0123456789ABCDEF';
    var FONT = 'GameFont, sans-serif';

    // Layout (px)
    var PANEL_W = 316;
    var PANEL_H = 84;
    var MARGIN = 20;
    var RADIUS = 14;
    var RING_CX = 50;
    var RING_R = 22;
    var TEXT_X = 92;
    var PAD_R = 22;
    var TAG_SIZE = 11;
    var TEXT_SIZE = 24;
    var SPACING = 2;
    var BAR_H = 4;
    var SEG_RATE = 0.3;

    // Tempo (quadros)
    var FADE = 16;
    var DECODE_CYCLE = 150;
    var DECODE_STEP = 3;
    var SCRAMBLE_EVERY = 3;
    var SCAN_CYCLE = 110;
    var BAR_CYCLE = 70;

    function palette() {
        var UI = window.DTUI || {};
        return {
            accent: UI.ACCENT || '#4fd8ff',
            soft: UI.ACCENT_SOFT || 'rgba(79, 216, 255, 0.35)',
            muted: UI.MUTED || '#9fb3c8'
        };
    }

    function accent(alpha) {
        return 'rgba(' + ACCENT_RGB + ', ' + alpha + ')';
    }

    function easeOut(t) {
        return 1 - Math.pow(1 - t, 3);
    }

    // Numero pseudoaleatorio fixo por (a, b): o digimoji so muda a cada
    // SCRAMBLE_EVERY quadros em vez de piscar todo quadro.
    function hash(a, b) {
        var n = (Math.imul(a, 374761393) + Math.imul(b, 668265263)) | 0;
        n = Math.imul(n ^ (n >>> 13), 1274126177);
        return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
    }

    function roundRectPath(ctx, x, y, w, h, r) {
        // Estilo Digivice (DT_DTerminal): cantos cortados no lugar das curvas.
        var dtui = window.DTUI;
        if (dtui && dtui.isDigivice && dtui.isDigivice()) {
            dtui.shapePath(ctx, x, y, w, h, Math.max(0, Math.min(r, w / 2, h / 2)));
            return;
        }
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

    function digivice() {
        var dtui = window.DTUI;
        return !!(dtui && dtui.isDigivice && dtui.isDigivice());
    }

    function drawCorners(ctx, x, y, w, h, len, color) {
        if (digivice()) {
            // Diagonais nos cantos cortados + marcas curtas nos outros.
            var d = Math.round(len * 0.8);
            ctx.save();
            ctx.strokeStyle = color;
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(x, y + d); ctx.lineTo(x + d, y);
            ctx.moveTo(x + w, y + h - d); ctx.lineTo(x + w - d, y + h);
            ctx.stroke();
            ctx.fillStyle = color;
            ctx.fillRect(x + w - len / 2, y, len / 2, 2);
            ctx.fillRect(x, y + h - 2, len / 2, 2);
            ctx.restore();
            return;
        }
        ctx.save();
        ctx.strokeStyle = color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x, y + len); ctx.lineTo(x, y); ctx.lineTo(x + len, y);
        ctx.moveTo(x + w - len, y); ctx.lineTo(x + w, y); ctx.lineTo(x + w, y + len);
        ctx.moveTo(x + w, y + h - len); ctx.lineTo(x + w, y + h); ctx.lineTo(x + w - len, y + h);
        ctx.moveTo(x + len, y + h); ctx.lineTo(x, y + h); ctx.lineTo(x, y + h - len);
        ctx.stroke();
        ctx.restore();
    }

    //=========================================================================
    // Digimojis (do DT_TitleScreen, se estiver instalado)
    //=========================================================================

    var _glyphs = null;

    // Linha clara do atlas pintada de ciano, num canvas solto (a camada de
    // cima e um canvas 2D comum, fora do PIXI).
    function tintedGlyphs() {
        if (_glyphs) return _glyphs;
        var title = window.DT_TitleScreen;
        var atlas = title && title.glyphAtlas ? title.glyphAtlas() : null;
        if (!atlas || !atlas.count || !atlas.bitmap || !atlas.bitmap._canvas) return null;
        var cw = Math.floor(atlas.bitmap.width / atlas.count);
        var ch = Math.floor(atlas.bitmap.height / 3);
        var canvas = document.createElement('canvas');
        canvas.width = atlas.count * cw;
        canvas.height = ch;
        var ctx = canvas.getContext('2d');
        ctx.drawImage(atlas.bitmap._canvas, 0, ch, canvas.width, ch, 0, 0, canvas.width, ch);
        ctx.globalCompositeOperation = 'source-in';
        ctx.fillStyle = palette().accent;
        ctx.fillRect(0, 0, canvas.width, ch);
        _glyphs = { canvas: canvas, count: atlas.count, cw: cw, ch: ch };
        return _glyphs;
    }

    // O atlas pode precisar carregar uma imagem; isso nunca e pedido durante
    // um carregamento (seguraria a cena), so depois que uma cena comeca.
    var _SceneManager_onSceneStart = SceneManager.onSceneStart;
    SceneManager.onSceneStart = function () {
        _SceneManager_onSceneStart.call(this);
        if (!_glyphs) tintedGlyphs();
    };

    //=========================================================================
    // Painel
    //=========================================================================

    function panelRect(width, height) {
        if (_position === 'center') {
            return {
                x: Math.round((width - PANEL_W) / 2),
                y: Math.round((height - PANEL_H) / 2)
            };
        }
        return { x: width - PANEL_W - MARGIN, y: height - PANEL_H - MARGIN };
    }

    function paintLoading(ctx, width, height, t) {
        var pal = palette();
        var alpha = (t / FADE).clamp(0, 1);
        var enter = easeOut(alpha);
        var pos = panelRect(width, height);
        var x = pos.x + Math.round((1 - enter) * 18);
        var y = pos.y;

        ctx.save();
        if (_dim > 0) {
            ctx.globalAlpha = alpha;
            ctx.fillStyle = 'rgba(2, 6, 14, ' + _dim + ')';
            ctx.fillRect(0, 0, width, height);
        }
        ctx.globalAlpha = alpha;
        ctx.translate(x, y);

        paintFrame(ctx, pal, t);
        paintRing(ctx, pal, t);
        paintTexts(ctx, pal, t);
        paintBar(ctx, pal, t);
        paintScan(ctx, t);
        ctx.restore();
    }

    function paintFrame(ctx, pal, t) {
        roundRectPath(ctx, 1, 1, PANEL_W - 2, PANEL_H - 2, RADIUS);
        ctx.fillStyle = digivice() ? 'rgba(11, 16, 21, 0.95)' : 'rgba(8, 16, 34, 0.95)';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = pal.soft;
        ctx.stroke();

        // Borda com brilho, pulsando.
        ctx.save();
        ctx.globalAlpha *= 0.3 + 0.25 * Math.sin(t / 14);
        ctx.shadowColor = pal.accent;
        ctx.shadowBlur = 12;
        roundRectPath(ctx, 3, 3, PANEL_W - 6, PANEL_H - 6, RADIUS - 2);
        ctx.strokeStyle = pal.accent;
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.restore();

        drawCorners(ctx, 7, 7, PANEL_W - 14, PANEL_H - 14, 12, pal.accent);

        // Divisoria entre o anel e o texto.
        ctx.fillStyle = accent(0.25);
        ctx.fillRect(TEXT_X - 14, 18, 1, PANEL_H - 36);
    }

    function paintRing(ctx, pal, t) {
        var cy = PANEL_H / 2;
        var spin = t * 0.11;

        ctx.save();
        ctx.lineCap = 'round';

        ctx.strokeStyle = 'rgba(255, 255, 255, 0.10)';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(RING_CX, cy, RING_R, 0, Math.PI * 2);
        ctx.stroke();

        // Arco principal, com rastro mais fraco atras.
        ctx.strokeStyle = accent(0.35);
        ctx.beginPath();
        ctx.arc(RING_CX, cy, RING_R, spin - 1.9, spin - 0.6);
        ctx.stroke();
        ctx.shadowColor = pal.accent;
        ctx.shadowBlur = 8;
        ctx.strokeStyle = pal.accent;
        ctx.beginPath();
        ctx.arc(RING_CX, cy, RING_R, spin - 0.7, spin + 0.5);
        ctx.stroke();
        ctx.shadowBlur = 0;

        // Anel de dentro girando ao contrario, tracejado.
        ctx.strokeStyle = pal.soft;
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 5]);
        ctx.lineDashOffset = t * 0.6;
        ctx.beginPath();
        ctx.arc(RING_CX, cy, RING_R - 8, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        // Nucleo: losango piscando.
        var pulse = 0.55 + 0.45 * Math.sin(t / 9);
        var s = 4 + pulse * 2;
        ctx.globalAlpha *= 0.5 + 0.5 * pulse;
        ctx.fillStyle = pal.accent;
        ctx.shadowColor = pal.accent;
        ctx.shadowBlur = 10 * pulse;
        ctx.beginPath();
        ctx.moveTo(RING_CX, cy - s);
        ctx.lineTo(RING_CX + s, cy);
        ctx.lineTo(RING_CX, cy + s);
        ctx.lineTo(RING_CX - s, cy);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
    }

    function paintTexts(ctx, pal, t) {
        var width = PANEL_W - TEXT_X - PAD_R;
        var tagY = 15;
        var textY = 32;

        ctx.save();
        ctx.textBaseline = 'top';
        if (_tag) {
            var blink = Math.floor(t / 20) % 2 === 0;
            ctx.fillStyle = blink ? pal.accent : accent(0.3);
            ctx.fillRect(TEXT_X, tagY + 3, 5, 5);
            ctx.font = TAG_SIZE + 'px ' + FONT;
            ctx.fillStyle = pal.accent;
            ctx.fillText(_tag, TEXT_X + 11, tagY, width - 11);
        }
        paintWord(ctx, pal, t, TEXT_X, textY, width);
        ctx.restore();
    }

    // Cada letra aparece como digimoji e trava na letra certa, da esquerda
    // para a direita; a cada DECODE_CYCLE quadros a palavra embaralha de novo.
    function paintWord(ctx, pal, t, x, y, maxW) {
        var chars = _text.split('');
        var phase = t % DECODE_CYCLE;
        var round = Math.floor(t / DECODE_CYCLE);
        var glyphs = tintedGlyphs();
        ctx.font = TEXT_SIZE + 'px ' + FONT;

        var cx = x;
        for (var i = 0; i < chars.length; i++) {
            var ch = chars[i];
            var w = ctx.measureText(ch).width;
            if (cx + w > x + maxW) break;
            var locked = phase >= 4 + i * DECODE_STEP && phase < DECODE_CYCLE - 10;
            if (ch === ' ' || locked) {
                ctx.fillStyle = '#ffffff';
                ctx.fillText(ch, cx, y);
            } else {
                var r = hash(i + round * 31, Math.floor(t / SCRAMBLE_EVERY));
                if (glyphs) {
                    var g = Math.floor(r * glyphs.count);
                    var gh = TEXT_SIZE * 0.9;
                    var gw = gh * glyphs.cw / glyphs.ch;
                    ctx.drawImage(glyphs.canvas, g * glyphs.cw, 0, glyphs.cw, glyphs.ch,
                        cx + (w - gw) / 2, y + 2, gw, gh);
                } else {
                    ctx.fillStyle = pal.accent;
                    ctx.fillText(HEX.charAt(Math.floor(r * 16)), cx, y);
                }
            }
            cx += w + SPACING;
        }

        // Tres pontos acendendo em sequencia depois da palavra.
        for (var d = 0; d < 3; d++) {
            var on = Math.floor(t / 12) % 4 > d;
            ctx.fillStyle = on ? pal.accent : accent(0.18);
            ctx.fillRect(cx + 3 + d * 8, y + TEXT_SIZE - 9, 4, 4);
        }
    }

    function paintBar(ctx, pal, t) {
        var bx = TEXT_X;
        var by = PANEL_H - 18;
        var bw = PANEL_W - TEXT_X - PAD_R;
        var seg = Math.round(bw * SEG_RATE);
        var p = (t % BAR_CYCLE) / BAR_CYCLE;
        var sx = bx - seg + (bw + seg) * easeInOut(p);

        roundRectPath(ctx, bx, by, bw, BAR_H, BAR_H / 2);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
        ctx.fill();

        ctx.save();
        roundRectPath(ctx, bx, by, bw, BAR_H, BAR_H / 2);
        ctx.clip();
        var grad = ctx.createLinearGradient(sx, 0, sx + seg, 0);
        grad.addColorStop(0, accent(0));
        grad.addColorStop(0.6, '#2a7fff');
        grad.addColorStop(1, pal.accent);
        ctx.fillStyle = grad;
        ctx.fillRect(sx, by, seg, BAR_H);
        if (digivice()) {
            // Barra em blocos: frestas escuras a cada 6 px.
            ctx.fillStyle = 'rgba(11, 16, 21, 1)';
            for (var gx = bx + 5; gx < bx + bw; gx += 6) ctx.fillRect(gx, by, 1, BAR_H);
        }
        ctx.restore();

        // Ponta brilhando.
        var tip = sx + seg;
        if (tip > bx && tip < bx + bw) {
            ctx.save();
            ctx.shadowColor = pal.accent;
            ctx.shadowBlur = 8;
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(tip, by + BAR_H / 2, 2.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }
    }

    function easeInOut(p) {
        return p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
    }

    // Faixa clara descendo pelo painel.
    function paintScan(ctx, t) {
        var range = PANEL_H + 24;
        var sy = (t % SCAN_CYCLE) / SCAN_CYCLE * range - 12;
        ctx.save();
        roundRectPath(ctx, 2, 2, PANEL_W - 4, PANEL_H - 4, RADIUS);
        ctx.clip();
        ctx.globalCompositeOperation = 'lighter';
        var grad = ctx.createLinearGradient(0, sy - 8, 0, sy + 8);
        grad.addColorStop(0, accent(0));
        grad.addColorStop(0.5, accent(0.12));
        grad.addColorStop(1, accent(0));
        ctx.fillStyle = grad;
        ctx.fillRect(0, sy - 8, PANEL_W, 16);
        ctx.restore();
    }

    //=========================================================================
    // Graphics
    //=========================================================================

    Graphics._paintUpperCanvas = function () {
        this._clearUpperCanvas();
        if (this._loadingCount >= _delay) {
            var ctx = this._upperCanvas.getContext('2d');
            paintLoading(ctx, this._width, this._height, this._loadingCount - _delay);
        }
    };

    window.DTLoading = {
        // Mostra o painel por alguns quadros, sem carregar nada.
        preview: function (frames) {
            var total = (frames || 180) + _delay;
            Graphics.startLoading();
            var step = function () {
                if (Graphics._loadingCount < 0 || Graphics._loadingCount >= total) {
                    Graphics.endLoading();
                    return;
                }
                Graphics.updateLoading();
                requestAnimationFrame(step);
            };
            requestAnimationFrame(step);
        },
        paint: paintLoading
    };
})();
