//=============================================================================
// DT_BattleAnnounce.js
//=============================================================================
/*:
 * @plugindesc v1.3 Avisos e mensagens do combate no Visual DigiTati: turno,
 * "Vitoria!", caixa de mensagem/escolhas e Game Over.
 * @author Walter
 *
 * @param Battle Messages
 * @text Mensagens na batalha
 * @type boolean
 * @desc Caixa de mensagem, escolhas e nome no Visual DigiTati enquanto a
 * batalha SRPG estiver ativa.
 * @default true
 *
 * @param Map Messages
 * @text Mensagens fora da batalha
 * @type boolean
 * @desc Mesma caixa de mensagem, escolhas e nome da batalha tambem fora
 * dela (mapa, cenas, D-Terminal). false = visual antigo fora da batalha.
 * @default true
 *
 * @param Face Frame
 * @text Fundo da face
 * @type boolean
 * @desc Cartao com moldura atras do rosto na caixa de mensagem (so quando
 * a caixa estiver no Visual DigiTati).
 * @default true
 *
 * @param Victory Tag
 * @text Selo do "Vitoria!"
 * @desc Texto pequeno embaixo do texto animado (MOG_AnimatedText) durante a
 * batalha. Vazio = sem selo.
 * @default
 *
 * @param Game Over Title
 * @text Titulo do Game Over
 * @default Fim de Jogo
 *
 * @param Game Over Subtitle
 * @text Subtitulo do Game Over
 * @desc Linha embaixo do titulo. Vazio = sem subtitulo.
 * @default
 *
 * @help
 * ============================================================================
 * Avisos e mensagens do combate
 * ============================================================================
 *
 * So muda o visual.
 *
 *   Turno         As imagens PlayerTurn, EnemyTurn e EndTurn (eventos
 *                 comuns 68, 69 e 9) sao desenhadas no Visual DigiTati, com
 *                 o numero do turno. O tamanho e o mesmo (400x100): o
 *                 deslize e o fade dos eventos continuam iguais.
 *   "Vitoria!"    O texto animado do MOG_AnimatedText (infotext) ganha a
 *                 cor dourada e uma faixa escura atras, so na batalha.
 *   Mensagens     A caixa de mensagem (fundo "Janela"), as escolhas e o
 *                 nome (YEP_MessageCore) usam o painel do D-Terminal, na
 *                 batalha e fora dela (cada um com o seu parametro). O
 *                 rosto ganha um cartao com moldura atras.
 *   Icone         \BICON[n] no texto da mensagem poe o icone n num selo
 *                 em cima da borda da caixa (a esquerda, depois do nome;
 *                 com a caixa no alto da tela, na borda de baixo).
 *                 Ex.: \BICON[5319]Ativar Neko Neko Punch?
 *   Game Over     A arte de img/system/GameOver.png continua no fundo, mais
 *                 escura, com o painel "Fim de Jogo" por cima.
 *
 * Deve ficar abaixo do DT_DTerminal, DT_MainMenu, YEP_MessageCore,
 * YEP_CoreEngine e MOG_AnimatedText.
 */

(function () {
    'use strict';

    var UI = window.DTUI;
    if (!UI || !UI.drawCorners || !UI.createDotSprite) {
        console.error('DT_BattleAnnounce: DT_DTerminal e DT_MainMenu precisam estar acima deste plugin.');
        return;
    }

    var params = PluginManager.parameters('DT_BattleAnnounce');
    var _battleMessages = String(params['Battle Messages'] === undefined ? 'true' : params['Battle Messages']) === 'true';
    var _mapMessages = String(params['Map Messages'] === undefined ? 'true' : params['Map Messages']) === 'true';
    var _faceFrame = String(params['Face Frame'] === undefined ? 'true' : params['Face Frame']) === 'true';
    var _victoryTag = String(params['Victory Tag'] || '');
    var _gameoverTitle = String(params['Game Over Title'] || 'Fim de Jogo');
    var _gameoverSubtitle = String(params['Game Over Subtitle'] || '');
    var _turnVarId = Number(PluginManager.parameters('SRPG_core').turnVarID || 3);

    var PANEL_BG = 'rgba(8, 16, 34, 0.94)';
    var PURPLE = '#c49bff';

    function pad2(n) {
        return (n < 10 ? '0' : '') + n;
    }

    function ease(t) {
        t = Math.max(0, Math.min(1, t));
        return 1 - Math.pow(1 - t, 3);
    }

    function isBattle() {
        return !!($gameSystem && $gameSystem.isSRPGMode && $gameSystem.isSRPGMode());
    }

    //=========================================================================
    // Avisos de turno — as imagens dos eventos comuns 68, 69 e 9
    //=========================================================================

    var BANNERS = {
        PlayerTurn: {
            tag: 'INÍCIO DO TURNO',
            title: 'VEZ DO JOGADOR',
            color: UI.ACCENT,
            soft: UI.ACCENT_SOFT,
            tint: 'rgba(79, 216, 255, 0.12)'
        },
        EnemyTurn: {
            tag: 'INÍCIO DO TURNO',
            title: 'VEZ DO OPONENTE',
            color: UI.POWER,
            soft: 'rgba(255, 122, 122, 0.40)',
            tint: 'rgba(255, 122, 122, 0.12)'
        },
        EndTurn: {
            tag: 'ENCERRAMENTO',
            title: 'FIM DE TURNO',
            color: PURPLE,
            soft: 'rgba(196, 155, 255, 0.40)',
            tint: 'rgba(196, 155, 255, 0.12)'
        }
    };
    var BANNER_W = 400;     // mesmo tamanho das imagens originais
    var BANNER_H = 100;
    var _bannerCache = {};

    function bannerBitmap(name) {
        var def = BANNERS[name];
        var turn = Number($gameVariables.value(_turnVarId)) || 0;
        var key = name + ':' + turn;
        if (_bannerCache[key]) return _bannerCache[key];
        var b = new Bitmap(BANNER_W, BANNER_H);
        var px = 8;
        var py = 14;
        var pw = BANNER_W - 16;
        var ph = BANNER_H - 28;
        UI.fillRoundRect(b, px, py, pw, ph, 14, PANEL_BG, def.soft, 2);
        UI.drawCorners(b, px + 4, py + 4, pw - 8, ph - 8, 12, def.color);
        UI.fillRoundRect(b, px + 14, py + 14, 4, ph - 28, 2, def.color, null);
        var bw = 78;
        var bx = px + pw - bw - 12;
        var by = py + 10;
        var bh = ph - 20;
        var tw = bx - (px + 30) - 10;
        b.fontSize = 13;
        b.textColor = def.color;
        b.drawText('D-TERMINAL · ' + def.tag, px + 30, py + 8, tw, 20);
        b.fontSize = 30;
        b.textColor = '#ffffff';
        b.drawText(def.title, px + 30, py + 26, tw, 38);
        UI.fillRoundRect(b, bx, by, bw, bh, 10, def.tint, def.color, 1.5);
        b.fontSize = 11;
        b.textColor = def.color;
        b.drawText('TURNO', bx, by + 3, bw, 16, 'center');
        b.fontSize = 28;
        b.textColor = '#ffffff';
        b.drawText(pad2(turn), bx, by + 17, bw, bh - 20, 'center');
        _bannerCache = {};
        _bannerCache[key] = b;
        return b;
    }

    var _Sprite_Picture_loadBitmap = Sprite_Picture.prototype.loadBitmap;
    Sprite_Picture.prototype.loadBitmap = function () {
        if (BANNERS[this._pictureName]) {
            this.bitmap = bannerBitmap(this._pictureName);
            return;
        }
        _Sprite_Picture_loadBitmap.call(this);
    };

    //=========================================================================
    // "Vitoria!" (MOG_AnimatedText) — letras douradas e faixa atras, so na
    // batalha
    //=========================================================================

    if (typeof InfoText !== 'undefined') {
        var _InfoText_refreshText = InfoText.prototype.refreshText;
        InfoText.prototype.refreshText = function () {
            _InfoText_refreshText.call(this);
            var styled = isBattle() && this._letters && this._letters.length > 0;
            if (this._dtBand) this._dtBand.visible = styled;
            if (!styled) return;
            this._letters.forEach(function (letter) {
                var bitmap = letter.bitmap;
                bitmap.clear();
                bitmap.fontSize = this.fontsz();
                bitmap.textColor = UI.GOLD_TEXT;
                bitmap.outlineColor = 'rgba(8, 16, 34, 0.95)';
                bitmap.outlineWidth = Math.max(5, Math.round(this.fontsz() / 7));
                bitmap.drawText(letter.l, 0, 0, bitmap.width, bitmap.height, 'center');
            }, this);
            this.dtCreateBand();
        };

        // Faixa escura de lado a lado, com linhas ciano, atras das letras.
        InfoText.prototype.dtCreateBand = function () {
            var size = this.fontsz();
            var h = size + (_victoryTag ? 60 : 40);
            var w = Graphics.boxWidth;
            var band = this._dtBand;
            if (!band) {
                band = new Sprite();
                this._dtBand = band;
                this.addChildAt(band, 0);
            } else if (this.children.indexOf(band) !== 0) {
                this.removeChild(band);
                this.addChildAt(band, 0);
            }
            var bitmap = new Bitmap(w, h);
            var ctx = bitmap._context;
            var fill = ctx.createLinearGradient(0, 0, w, 0);
            fill.addColorStop(0, 'rgba(8, 16, 34, 0)');
            fill.addColorStop(0.25, 'rgba(8, 16, 34, 0.86)');
            fill.addColorStop(0.75, 'rgba(8, 16, 34, 0.86)');
            fill.addColorStop(1, 'rgba(8, 16, 34, 0)');
            ctx.fillStyle = fill;
            ctx.fillRect(0, 0, w, h);
            var line = ctx.createLinearGradient(0, 0, w, 0);
            line.addColorStop(0, 'rgba(79, 216, 255, 0)');
            line.addColorStop(0.5, 'rgba(79, 216, 255, 0.9)');
            line.addColorStop(1, 'rgba(79, 216, 255, 0)');
            ctx.fillStyle = line;
            ctx.fillRect(0, 0, w, 2);
            ctx.fillRect(0, h - 2, w, 2);
            bitmap._setDirty();
            var letters = this._letters.filter(function (letter) {
                return letter.l !== ' ';
            });
            var first = letters[0] || this._letters[0];
            var last = letters[letters.length - 1] || first;
            var cx = Math.round((first.org[0] + last.org[0]) / 2);
            var cy = first.org[1];
            // Selo embaixo das letras (acentos como o de "Ó" sobem bastante).
            if (_victoryTag) {
                bitmap.fontSize = 12;
                bitmap.textColor = UI.ACCENT;
                bitmap.drawText(_victoryTag, cx - 200, h - 24, 400, 18, 'center');
            }
            band.bitmap = bitmap;
            band.x = 0;
            band.y = Math.round(cy - size / 2 - 18);
            band.opacity = 0;
            band.visible = true;
        };

        var _InfoText_update = InfoText.prototype.update;
        InfoText.prototype.update = function () {
            _InfoText_update.call(this);
            var band = this._dtBand;
            if (!band || !band.visible) return;
            var opacity = 0;
            (this._letters || []).forEach(function (letter) {
                opacity = Math.max(opacity, letter.opacity);
            });
            band.opacity = opacity;
        };

        var _InfoText_disposeLetters = InfoText.prototype.disposeLetters;
        InfoText.prototype.disposeLetters = function () {
            _InfoText_disposeLetters.call(this);
            if (this._dtBand) this._dtBand.visible = false;
        };
    }

    //=========================================================================
    // Mensagens — painel do D-Terminal na batalha e (Map Messages) fora dela
    //=========================================================================

    function messageSkinOn() {
        return isBattle() ? _battleMessages : _mapMessages;
    }

    // O DreamX_ChoiceHelp chama initMembers() no terminateMessage, o que zera
    // _background bem quando a janela comeca a fechar: o painel (so do fundo
    // "Janela") aparecia na animacao de fechar das caixas escurecidas e
    // transparentes. O fundo continua o da mensagem que esta fechando.
    var _Window_Message_terminateMessage = Window_Message.prototype.terminateMessage;
    Window_Message.prototype.terminateMessage = function () {
        var background = this._background;
        _Window_Message_terminateMessage.call(this);
        this._background = background;
    };

    function restoreBackground(win) {
        if (win._background !== undefined && win.setBackgroundType) {
            win.setBackgroundType(win._background);
        } else {
            win.opacity = 255;
        }
    }

    // Fundo da face: cartao atras do rosto (desenhado em contents em 0,0),
    // para ele nao ficar solto no painel. Acompanha o que esta desenhado:
    // newPage limpa contents, drawMessageFace desenha o rosto.
    var FACE_MARGIN = 6;

    var _Window_Message_newPage = Window_Message.prototype.newPage;
    Window_Message.prototype.newPage = function (textState) {
        this._dtFaceShown = false;
        _Window_Message_newPage.call(this, textState);
    };

    var _Window_Message_drawMessageFace = Window_Message.prototype.drawMessageFace;
    Window_Message.prototype.drawMessageFace = function () {
        this._dtFaceShown = !!$gameMessage.faceName();
        _Window_Message_drawMessageFace.call(this);
    };

    function faceFrameBitmap(w, h) {
        var bitmap = new Bitmap(w, h);
        var fill = bitmap._context.createLinearGradient(0, 0, 0, h);
        fill.addColorStop(0, 'rgba(14, 30, 58, 0.95)');
        fill.addColorStop(1, 'rgba(22, 62, 98, 0.95)');
        UI.fillRoundRect(bitmap, 1, 1, w - 2, h - 2, 10, fill, UI.ACCENT_SOFT, 2);
        for (var y = 6; y < h - 6; y += 4) {
            bitmap.fillRect(4, y, w - 8, 1, 'rgba(79, 216, 255, 0.05)');
        }
        UI.drawCorners(bitmap, 4, 4, w - 8, h - 8, 12, UI.ACCENT);
        return bitmap;
    }

    function updateFaceFrame(win, on) {
        var frame = win._dtFaceFrame;
        // contents so aparece com a janela toda aberta (Window._updateContents).
        var show = on && win._dtFaceShown && win._background === 0 && win.isOpen();
        frame.visible = show;
        if (!show) return;
        var w = Window_Base._faceWidth + FACE_MARGIN * 2;
        var h = Math.min(Window_Base._faceHeight, win.contents.height) + FACE_MARGIN * 2;
        if (!frame.bitmap || frame.bitmap.width !== w || frame.bitmap.height !== h) {
            frame.bitmap = faceFrameBitmap(w, h);
        }
        frame.x = win.padding - FACE_MARGIN;
        frame.y = win.padding - FACE_MARGIN;
    }

    function skinMessage(win) {
        if (!win || win._dtBattleSkin || !UI.skinWindow) return;
        win._dtBattleSkin = true;
        var plainUpdate = win.update;
        var plainCursor = win._refreshCursor;
        UI.skinWindow(win, PANEL_BG);
        var skinnedUpdate = win.update;
        var skinnedCursor = win._refreshCursor;
        // Entre o painel e o texto/rosto.
        if (_faceFrame && win instanceof Window_Message) {
            win._dtFaceFrame = new Sprite();
            win._dtFaceFrame.visible = false;
            win.addChildAt(win._dtFaceFrame, win.children.indexOf(win._dtPanel) + 1);
        }
        win._dtSkinOn = true;
        win.update = function () {
            var on = messageSkinOn();
            if (on !== this._dtSkinOn) {
                this._dtSkinOn = on;
                this._refreshCursor = on ? skinnedCursor : plainCursor;
                this._refreshCursor();
                if (!on) {
                    this._dtPanel.visible = false;
                    restoreBackground(this);
                }
            }
            (on ? skinnedUpdate : plainUpdate).call(this);
            if (this._dtFaceFrame) updateFaceFrame(this, on);
        };
    }

    //=========================================================================
    // Icone na borda da mensagem: \BICON[n] no texto
    //=========================================================================
    // Selo com o icone n em cima da borda de cima, a esquerda (depois da
    // caixa de nome, se houver); com a caixa no alto da tela, na borda de
    // baixo. Vale ate a proxima mensagem ou a caixa fechar.
    // Ex.: \BICON[5319]Ativar Neko Neko Punch?

    var BORDER_ICON_BOX = 44;
    var BORDER_ICON_X = 18;
    var BORDER_ICON_Y = 4;
    var BORDER_ICON_POP = 10;

    var _Window_Message_startMessage = Window_Message.prototype.startMessage;
    Window_Message.prototype.startMessage = function () {
        this._dtBorderIcon = 0;
        _Window_Message_startMessage.call(this);
    };

    var _Window_Message_processEscapeCharacter = Window_Message.prototype.processEscapeCharacter;
    Window_Message.prototype.processEscapeCharacter = function (code, textState) {
        if (code === 'BICON') {
            this._dtBorderIcon = this.obtainEscapeParam(textState) || 0;
            return;
        }
        _Window_Message_processEscapeCharacter.call(this, code, textState);
    };

    function borderIconBitmap(win, iconIndex) {
        var size = BORDER_ICON_BOX;
        var bitmap = new Bitmap(size, size);
        var theme = UI.windowTheme ? UI.windowTheme(win) : null;
        var color = theme && theme.color ? theme.color : UI.ACCENT;
        UI.fillRoundRect(bitmap, 2, 2, size - 4, size - 4, 10, 'rgba(8, 16, 34, 0.97)', color, 2);
        UI.drawCorners(bitmap, 5, 5, size - 10, size - 10, 7, color);
        UI.drawIconScaled(bitmap, iconIndex, (size - 32) / 2, (size - 32) / 2, 32);
        return bitmap;
    }

    function updateBorderIcon(win) {
        var iconIndex = win._dtBorderIcon || 0;
        var sprite = win._dtBorderIconSprite;
        if (!iconIndex && !sprite) return;
        if (!sprite) {
            sprite = new Sprite();
            sprite.anchor.x = 0.5;
            sprite.anchor.y = 0.5;
            win._dtBorderIconSprite = sprite;
            win.addChild(sprite);
        }
        if (!iconIndex || !win.visible || !win.isOpen()) {
            sprite.visible = false;
            sprite._dtPop = 0;
            return;
        }
        if (sprite._dtIcon !== iconIndex) {
            sprite._dtIcon = iconIndex;
            sprite._dtPop = 0;
            sprite.bitmap = borderIconBitmap(win, iconIndex);
        }
        sprite.visible = true;
        if (sprite._dtPop < BORDER_ICON_POP) sprite._dtPop++;
        var t = sprite._dtPop / BORDER_ICON_POP;
        var ease = 1 - Math.pow(1 - t, 3);
        sprite.scale.x = sprite.scale.y = 0.6 + 0.4 * ease;
        sprite.opacity = 255 * t;
        var half = BORDER_ICON_BOX / 2;
        var x = BORDER_ICON_X + half;
        var name = win._nameWindow;
        if (name && name.visible && name.openness > 0) {
            x = Math.max(x, name.x - win.x + name.width + 8 + half);
        }
        sprite.x = x;
        // Caixa colada no alto da tela: o selo vai para a borda de baixo.
        sprite.y = win.y < half ? win.height - BORDER_ICON_Y : BORDER_ICON_Y;
    }

    var _Window_Message_update = Window_Message.prototype.update;
    Window_Message.prototype.update = function () {
        _Window_Message_update.call(this);
        updateBorderIcon(this);
    };

    if (_battleMessages || _mapMessages) {
        var _Scene_Map_createMessageWindow = Scene_Map.prototype.createMessageWindow;
        Scene_Map.prototype.createMessageWindow = function () {
            _Scene_Map_createMessageWindow.call(this);
            var message = this._messageWindow;
            if (!message) return;
            var windows = [message].concat(message.subWindows ? message.subWindows() : []);
            if (message._nameWindow) windows.push(message._nameWindow);
            windows.forEach(skinMessage);
        };
    }

    //=========================================================================
    // Game Over — arte de fundo + painel "Fim de Jogo"
    //=========================================================================

    var GO_W = 500;
    var GO_H = 196;
    var GO_ENTER = 40;

    function drawGameoverPanel(bitmap) {
        var w = bitmap.width;
        var h = bitmap.height;
        // Opaco: o "FIM DE JOGO" desenhado na arte do fundo fica atras do painel.
        UI.fillRoundRect(bitmap, 2, 2, w - 4, h - 4, 16, 'rgb(8, 16, 34)', 'rgba(255, 122, 122, 0.45)', 2);
        UI.drawCorners(bitmap, 7, 7, w - 14, h - 14, 14, UI.POWER);
        var box = 70;
        UI.fillRoundRect(bitmap, 26, 30, box, box, 14, 'rgba(255, 122, 122, 0.10)', 'rgba(255, 122, 122, 0.45)', 2);
        UI.drawPowerSymbol(bitmap, 26 + box / 2, 30 + box / 2 + 2, 20, UI.POWER);
        var tx = 26 + box + 22;
        var tw = w - tx - 24;
        // Sem subtitulo, selo e titulo ficam centrados ao lado do icone.
        var ty = _gameoverSubtitle ? 28 : 38;
        bitmap.fontSize = 14;
        bitmap.textColor = UI.POWER;
        bitmap.drawText('D-TERMINAL · SINAL PERDIDO', tx, ty, tw, 20);
        bitmap.fontSize = 40;
        bitmap.textColor = '#ffffff';
        bitmap.drawText(_gameoverTitle.toUpperCase(), tx, ty + 18, tw, 46);
        if (_gameoverSubtitle) {
            bitmap.fontSize = 15;
            bitmap.textColor = UI.MUTED;
            bitmap.drawText(_gameoverSubtitle, tx, ty + 64, tw, 22);
        }
        bitmap.fillRect(24, h - 56, w - 48, 1, 'rgba(255, 122, 122, 0.35)');
        bitmap.fontSize = 14;
        bitmap.textColor = UI.MUTED;
        bitmap.drawText('Confirmar: voltar ao título', 0, h - 46, w, 30, 'center');
    }

    function scanlineBitmap() {
        var w = Graphics.boxWidth;
        var bitmap = new Bitmap(w, 24);
        bitmap.gradientFillRect(0, 0, w, 12, 'rgba(255, 122, 122, 0)', 'rgba(255, 122, 122, 0.30)', true);
        bitmap.gradientFillRect(0, 12, w, 12, 'rgba(255, 122, 122, 0.30)', 'rgba(255, 122, 122, 0)', true);
        return bitmap;
    }

    function dimmerBitmap() {
        var w = Graphics.boxWidth;
        var h = Graphics.boxHeight;
        var bitmap = new Bitmap(w, h);
        bitmap.fillAll('rgba(2, 6, 16, 0.55)');
        bitmap.gradientFillRect(0, h - 220, w, 220, 'rgba(60, 8, 16, 0)', 'rgba(60, 8, 16, 0.45)', true);
        for (var y = 0; y < h; y += 4) bitmap.fillRect(0, y, w, 1, 'rgba(255, 122, 122, 0.03)');
        return bitmap;
    }

    var _Scene_Gameover_create = Scene_Gameover.prototype.create;
    Scene_Gameover.prototype.create = function () {
        _Scene_Gameover_create.call(this);
        this._dtFrame = 0;
        this._dtDimmer = new Sprite(dimmerBitmap());
        this.addChild(this._dtDimmer);
        var panel = new Sprite(new Bitmap(GO_W, GO_H));
        drawGameoverPanel(panel.bitmap);
        panel.anchor.x = 0.5;
        panel.anchor.y = 0.5;
        panel.x = Graphics.boxWidth / 2;
        panel.y = Graphics.boxHeight / 2;
        panel.opacity = 0;
        this._dtPanel = panel;
        this.addChild(panel);
        this._dtHintDot = UI.createDotSprite(UI.POWER);
        this.addChild(this._dtHintDot);
        var measure = new Bitmap(1, 1);
        measure.fontSize = 14;
        this._dtHintHalf = Math.ceil(measure.measureTextWidth('Confirmar: voltar ao título') * 1.1 / 2);
        this._dtScanline = new Sprite(scanlineBitmap());
        this._dtScanline.opacity = 0;
        this.addChild(this._dtScanline);
    };

    var _Scene_Gameover_update = Scene_Gameover.prototype.update;
    Scene_Gameover.prototype.update = function () {
        _Scene_Gameover_update.call(this);
        if (!this._dtPanel) return;
        var f = ++this._dtFrame;
        var e = ease(f / GO_ENTER);
        var panel = this._dtPanel;
        panel.opacity = 255 * e;
        panel.scale.x = panel.scale.y = 0.94 + 0.06 * e;
        // Ponto pulsando ao lado da dica "Confirmar".
        var dot = this._dtHintDot;
        dot.x = Graphics.boxWidth / 2 - this._dtHintHalf - 14;
        dot.y = panel.y + GO_H / 2 - 31;
        dot.opacity = (110 + (Math.sin(Graphics.frameCount / 10) + 1) / 2 * 145) * e;
        // Linha de varredura descendo de tempos em tempos.
        var t = (f % 240) / 120;
        var line = this._dtScanline;
        line.y = -24 + t * (Graphics.boxHeight + 24);
        line.opacity = t < 1 ? 160 * (1 - t) : 0;
    };
})();
