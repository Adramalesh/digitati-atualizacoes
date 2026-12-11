//=============================================================================
// DT_TitleScreen.js
//=============================================================================
/*:
 * @plugindesc v1.0 Tela de titulo no Visual DigiTati, com digimojis gerados
 * aleatoriamente pela tela. Requer DT_DTerminal e DT_MainMenu acima.
 * @author Walter
 *
 * @param Background
 * @text Fundo
 * @desc Imagem de img/titles1 (preenche a tela inteira). Vazio = imagem de
 * titulo do Banco de Dados (Sistema).
 * @type file
 * @dir img/titles1/
 * @require 1
 * @default BG_F
 *
 * @param Title Text
 * @text Titulo
 * @desc Vazio = nome do jogo (Banco de Dados > Sistema). A ultima palavra
 * vai para a segunda linha, em ciano.
 * @default
 *
 * @param Version
 * @text Versao
 * @desc Texto no canto direito do rodape (ex.: v0.9). Vazio = nada.
 * @default
 *
 * @param Command Icons
 * @text Icones dos comandos
 * @desc simbolo=icone separados por ";". "play" desenha o simbolo de
 * iniciar.
 * @default newGame=play; continue=1605; options=1604; credits=0
 *
 * @param Command Descriptions
 * @text Descricoes dos comandos
 * @desc simbolo=texto separados por ";" (mostradas no rodape).
 * @default newGame=Comece uma nova jornada.; continue=Carregue um arquivo salvo.; options=Som, controles e configurações do jogo.; credits=Veja quem fez o jogo.
 *
 * @param Digimoji Intensity
 * @text Intensidade dos digimojis
 * @desc Quantidade de digimojis na tela, em %. 100 = padrao; 0 = desliga.
 * @type number
 * @min 0
 * @max 300
 * @default 100
 *
 * @param Digimoji Sheet
 * @text Folha de digimojis (opcional)
 * @desc PNG em img/system com os digimojis em grade: tracos brancos, fundo
 * transparente. Vazio = digimojis desenhados pelo plugin.
 * @type file
 * @dir img/system/
 * @require 1
 * @default
 *
 * @param Sheet Columns
 * @text Colunas da folha
 * @type number
 * @min 1
 * @default 10
 *
 * @param Sheet Rows
 * @text Linhas da folha
 * @type number
 * @min 1
 * @default 1
 *
 * @param Sheet Count
 * @text Quantidade na folha
 * @desc Total de digimojis na folha. 0 = colunas x linhas.
 * @type number
 * @min 0
 * @default 0
 *
 * @param Use SRD Window Layout
 * @text Usar layout do editor de janelas do SRD
 * @desc false = ignora o layout antigo do Scene_Title salvo em
 * data/Windows.json (SRD_SuperToolsEngine).
 * @type boolean
 * @default false
 *
 * @help
 * ============================================================================
 * Tela de titulo
 * ============================================================================
 *
 * Fundo (padrao: img/titles1/BG_F) preenchendo a tela, escurecido nas
 * bordas, com linhas de varredura. Por cima, digimojis gerados ao acaso:
 *
 *   Chuva       colunas caindo, com a ponta clara e o rastro se apagando;
 *               os digimojis do rastro trocam de forma de vez em quando.
 *   Avulsos     surgem em qualquer ponto, piscam trocando de forma e
 *               "travam" num digimoji antes de sumir subindo.
 *   Palavras    sequencias digitadas uma letra por vez nas laterais.
 *
 * O nome do jogo aparece decodificando: cada letra comeca como digimoji e
 * vira a letra de verdade. De tempos em tempos uma letra "falha" de novo.
 * Confirmar / Cancelar / clique pula a abertura. Ao voltar das Opcoes ou do
 * Carregar, a abertura nao se repete.
 *
 * Comandos (Novo Jogo, Continuar, Opcoes e os de outros plugins) no mesmo
 * estilo do menu principal; a descricao do selecionado fica no rodape. Em
 * "Continuar" o rodape mostra o ultimo arquivo salvo.
 *
 * Os digimojis padrao sao desenhados pelo plugin (formas no estilo do
 * Digi-Code). Para usar outra arte, informe a "Folha de digimojis": uma
 * imagem em grade, com os tracos brancos em fundo transparente (a cor e o
 * brilho sao aplicados pelo plugin).
 *
 * Substitui o visual do TitleCommandPosition (posicao/largura/fundo) e
 * ignora o layout do Scene_Title salvo pelo editor de janelas do SRD.
 */

(function () {
    'use strict';

    if (!window.DTUI || !window.DTUI.drawCorners) {
        console.error('DT_TitleScreen: DT_DTerminal e DT_MainMenu precisam estar acima deste plugin.');
        return;
    }

    var UI = window.DTUI;
    var params = PluginManager.parameters('DT_TitleScreen');

    var DEFAULT_ICONS = 'newGame=play; continue=1605; options=1604; credits=0';
    var DEFAULT_DESCRIPTIONS = 'newGame=Comece uma nova jornada.; continue=Carregue um arquivo salvo.; options=Som, controles e configurações do jogo.; credits=Veja quem fez o jogo.';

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

    var _background = params['Background'] === undefined ? 'BG_F' : String(params['Background']);
    var _titleText = String(params['Title Text'] || '');
    var _version = String(params['Version'] || '');
    var _commandIcons = parsePairs(params['Command Icons'] || DEFAULT_ICONS);
    var _commandDescriptions = parsePairs(params['Command Descriptions'] || DEFAULT_DESCRIPTIONS);
    var _intensity = Math.max(0, paramNumber('Digimoji Intensity', 100)) / 100;
    var _sheetName = String(params['Digimoji Sheet'] || '');
    var _sheetCols = Math.max(1, paramNumber('Sheet Columns', 10));
    var _sheetRows = Math.max(1, paramNumber('Sheet Rows', 1));
    var _sheetCount = Math.max(0, paramNumber('Sheet Count', 0));
    var _useSrdLayout = String(params['Use SRD Window Layout'] || 'false') === 'true';

    var FOOTER_H = 30;
    var CMD_W = 300;
    var ROW_H = 44;
    var LOGO_H = 210;
    var MENU_AT = 40;       // frame em que os comandos abrem (1a vez)
    var SWEEP_FRAMES = 40;

    function ease(t) {
        t = Math.max(0, Math.min(1, t));
        return 1 - Math.pow(1 - t, 3);
    }

    function randomInt(n) {
        return Math.floor(Math.random() * n);
    }

    function footerY() {
        return Graphics.boxHeight - FOOTER_H - 10;
    }

    //=========================================================================
    // Digimojis — atlas com todas as formas em 3 cores (ciano, ponta clara,
    // azul de fundo). Cada digimoji na tela e um Sprite recortando o atlas.
    //=========================================================================

    var CELL_W = 36;
    var CELL_H = 48;
    var GLYPH_U = 5.2;      // 1 unidade da grade 4 x 6 das formas
    var GLYPH_LINE = 2.4;
    var RING_R = 0.95;
    var DOT_R = 0.5;
    var ROW_NEAR = 0;
    var ROW_HEAD = 1;
    var ROW_FAR = 2;
    var GLYPH_COLORS = [UI.ACCENT, '#eafcff', '#2a7fff'];

    // Formas no estilo do Digi-Code, numa grade 4 (largura) x 6 (altura):
    //   Mx,y inicia um traco, x,y continua o traco, Ox,y anel, Dx,y ponto.
    var GLYPHS = [
        'M2,0 2,6 M0,2 2,2 D3.5,4.5',
        'M0,0 4,0 M2,0 2,6 O3.4,4.2',
        'M1,0 1,6 4,6 M1,3 3,3 D3.4,0.8',
        'M0,1.5 2,0 4,1.5 M2,0 2,6',
        'M3,0 3,6 M3,3 0,3 0,5 D0.8,0.8',
        'M0,0 0,6 M0,2 3,2 3,4 0,4',
        'M2,0 2,4 M0,4 4,4 M1,6 3,6 D0.6,1',
        'M0,0 3,0 3,6 M0,3 3,3 O1,5',
        'M1,0 1,6 M1,1 4,1 M1,4 3.5,6',
        'M0,2 2,0 2,6 M2,3 4,3',
        'M0,0 4,6 M4,0 2,3 D0.6,5.2',
        'M2,6 2,2 0,0 M2,2 4,0',
        'M0,0 4,0 4,2 M2,2 2,6 O0.8,4',
        'M1,0 3,0 M2,0 2,6 M0,6 4,6',
        'M3,0 1,2 3,4 1,6',
        'M0,3 4,3 M2,0 2,6 O3.3,1',
        'M0,0 0,4 4,4 M2,4 2,6 D2,1.6',
        'M0,0 4,0 M0,0 0,6 M0,3 3,3 O3,5',
        'M2,0 2,6 M0,1 4,1 M0,5 4,5',
        'M0,0 2,2 4,0 M2,2 2,6 O0.8,4.6',
        'M1,0 1,6 M1,2 4,4 M4,1 4,6',
        'O2,1.2 M2,2.2 2,6 M0,4 4,4',
        'M2,0 2,6 O0.7,3 O3.3,3',
        'M0,1 4,1 4,6 M0,1 0,3 M0,5 2,5 D2,3',
        'M0,6 2,2 4,6 M2,2 2,0 D3.4,0.6',
        'M3,0 1,0 1,6 M1,2 3,2 M1,6 3,4',
        'M0,2 4,2 M3,0 1,6 D3.5,5',
        'M2,0 2,1.5 M2,1.5 0,3.5 2,5.5 4,3.5 2,1.5 M2,5.5 2,6',
        'M4,0 0,0 0,6 M2,2 2,6 M2,4 4,4',
        'M2,0 2,3 4,3 4,6 M0,1.5 2,1.5 D0.6,5',
        'M2,0 2,6 M2,3 0,1.5 M2,3 4,4.5 D0.6,5',
        'M0,0 4,0 4,6 0,6 M0,3 2,3 D1.2,1.5',
        'M0,0 4,6 M4,0 0,6 M0,3 1,3',
        'M2,0 4,2 2,4 0,2 2,0 M2,4 2,6',
        'M0,0 0,2 4,2 4,0 M2,2 2,6 D0.6,5',
        'M0,6 4,6 M2,6 2,1 M0,1 4,1 M0,1 1,0',
        'M2,6 2,0 M0.6,1.5 2,0 3.4,1.5',
        'M0,3 4,3 M2.6,1.6 4,3 2.6,4.4 D1,5.4',
        'M0,0 0,6 M0,0 3,1.5 0,3 M2,4 4,6',
        'O2,3 M2,0 2,2 M2,4 2,6',
        'M0,0 2,0 2,6 4,6 M4,0 4,3',
        'M1,0 1,2 3,2 3,0 M2,2 2,6 M0,6 1,4.5'
    ];

    function parseGlyph(spec) {
        return spec.split(/\s+/).map(function (token) {
            var kind = /^[MOD]/.test(token) ? token.charAt(0) : 'L';
            var xy = (kind === 'L' ? token : token.slice(1)).split(',');
            return { kind: kind, x: Number(xy[0]), y: Number(xy[1]) };
        });
    }

    function drawGlyph(ctx, ops, ox, oy) {
        var u = GLYPH_U;
        ctx.beginPath();
        ops.forEach(function (op) {
            var x = ox + op.x * u;
            var y = oy + op.y * u;
            if (op.kind === 'M') {
                ctx.moveTo(x, y);
            } else if (op.kind === 'L') {
                ctx.lineTo(x, y);
            } else if (op.kind === 'O') {
                ctx.moveTo(x + RING_R * u, y);
                ctx.arc(x, y, RING_R * u, 0, Math.PI * 2);
            }
        });
        ctx.stroke();
        ops.forEach(function (op) {
            if (op.kind !== 'D') return;
            ctx.beginPath();
            ctx.arc(ox + op.x * u, oy + op.y * u, DOT_R * u, 0, Math.PI * 2);
            ctx.fill();
        });
    }

    function buildVectorAtlas() {
        var shapes = GLYPHS.map(parseGlyph);
        var bitmap = new Bitmap(shapes.length * CELL_W, GLYPH_COLORS.length * CELL_H);
        var ctx = bitmap._context;
        GLYPH_COLORS.forEach(function (color, row) {
            ctx.save();
            ctx.strokeStyle = color;
            ctx.fillStyle = color;
            ctx.lineWidth = GLYPH_LINE;
            ctx.lineCap = 'square';
            ctx.lineJoin = 'miter';
            ctx.shadowColor = color;
            ctx.shadowBlur = 6;
            shapes.forEach(function (ops, i) {
                var ox = i * CELL_W + (CELL_W - 4 * GLYPH_U) / 2;
                var oy = row * CELL_H + (CELL_H - 6 * GLYPH_U) / 2;
                drawGlyph(ctx, ops, ox, oy);
            });
            ctx.restore();
        });
        bitmap._setDirty();
        return { bitmap: bitmap, count: shapes.length };
    }

    // Folha do usuario: cada quadro e pintado com a cor da linha do atlas
    // (source-in) e ganha o mesmo brilho dos digimojis desenhados.
    function buildSheetAtlas(sheet) {
        var cols = _sheetCols;
        var rows = _sheetRows;
        var count = Math.min(_sheetCount > 0 ? _sheetCount : cols * rows, cols * rows);
        var fw = Math.floor(sheet.width / cols);
        var fh = Math.floor(sheet.height / rows);
        if (count <= 0 || fw <= 0 || fh <= 0) return buildVectorAtlas();
        var bitmap = new Bitmap(count * CELL_W, GLYPH_COLORS.length * CELL_H);
        var ctx = bitmap._context;
        var scale = Math.min((CELL_W - 12) / fw, (CELL_H - 12) / fh);
        var dw = fw * scale;
        var dh = fh * scale;
        var tmp = document.createElement('canvas');
        tmp.width = bitmap.width;
        tmp.height = CELL_H;
        var t = tmp.getContext('2d');
        t.imageSmoothingEnabled = true;
        GLYPH_COLORS.forEach(function (color, row) {
            t.globalCompositeOperation = 'source-over';
            t.clearRect(0, 0, tmp.width, tmp.height);
            for (var i = 0; i < count; i++) {
                t.drawImage(sheet._canvas, (i % cols) * fw, Math.floor(i / cols) * fh, fw, fh,
                    i * CELL_W + (CELL_W - dw) / 2, (CELL_H - dh) / 2, dw, dh);
            }
            t.globalCompositeOperation = 'source-in';
            t.fillStyle = color;
            t.fillRect(0, 0, tmp.width, tmp.height);
            ctx.save();
            ctx.shadowColor = color;
            ctx.shadowBlur = 6;
            ctx.drawImage(tmp, 0, row * CELL_H);
            ctx.restore();
        });
        bitmap._setDirty();
        return { bitmap: bitmap, count: count };
    }

    // Montado uma vez e reaproveitado sempre que o titulo abre de novo.
    var _atlas = null;
    var _sheet = null;

    function glyphAtlas() {
        if (_atlas) return _atlas;
        if (_sheetName) {
            if (!_sheet) _sheet = ImageManager.loadSystem(_sheetName);
            if (!_sheet.isReady()) return null;
            _atlas = buildSheetAtlas(_sheet);
        } else {
            _atlas = buildVectorAtlas();
        }
        return _atlas;
    }

    function randomGlyph(atlas) {
        return randomInt(atlas.count);
    }

    //=========================================================================
    // DigimojiField — chuva, digimojis avulsos e "palavras" digitadas.
    // Todos com blend aditivo (a ordem de desenho nao importa), entao os
    // sprites ficam sempre na camada e so sao escondidos ao voltar ao pool.
    //=========================================================================

    function DigimojiField() {
        this.initialize.apply(this, arguments);
    }

    DigimojiField.prototype = Object.create(Sprite.prototype);
    DigimojiField.prototype.constructor = DigimojiField;

    DigimojiField.prototype.initialize = function (width, height, power) {
        Sprite.prototype.initialize.call(this);
        this._fieldW = width;
        this._fieldH = height;
        this._power = power;
        this._atlas = null;
        this._pool = [];
        this._glyphs = [];
        this._streams = [];
        this._words = [];
    };

    // Os digimojis nao tem update proprio: tudo e controlado daqui.
    DigimojiField.prototype.update = function () {
        if (this._power <= 0) return;
        if (!this._atlas) {
            this._atlas = glyphAtlas();
            if (!this._atlas) return;
        }
        this.updateStreams();
        this.updateWords();
        this.spawnRandom();
        this.updateGlyphs();
    };

    // Simula alguns frames para a tela ja abrir com digimojis caindo.
    DigimojiField.prototype.prewarm = function (frames) {
        for (var i = 0; i < frames; i++) this.update();
    };

    DigimojiField.prototype.spawnGlyph = function (x, y, scale, row, opts) {
        var sprite = this._pool.pop();
        if (!sprite) {
            sprite = new Sprite(this._atlas.bitmap);
            sprite.anchor.x = 0.5;
            sprite.anchor.y = 0.5;
            sprite.blendMode = Graphics.BLEND_ADD;
            this.addChild(sprite);
        }
        var g = {
            sprite: sprite,
            row: row,
            glyph: randomGlyph(this._atlas),
            age: 0,
            life: opts.life,
            fadeIn: opts.fadeIn || 0,
            fadeOut: opts.fadeOut || 0,
            alpha: opts.alpha,
            vx: opts.vx || 0,
            vy: opts.vy || 0,
            flicker: opts.flicker || 0,
            lockAt: opts.lockAt || 0,
            settle: opts.settle || 0,
            glitch: opts.glitch || 0
        };
        sprite.visible = true;
        sprite.x = x;
        sprite.y = y;
        sprite.scale.x = scale;
        sprite.scale.y = scale;
        sprite.opacity = 0;
        this.setGlyphFrame(g);
        this._glyphs.push(g);
        return g;
    };

    DigimojiField.prototype.setGlyphFrame = function (g) {
        g.sprite.setFrame(g.glyph * CELL_W, g.row * CELL_H, CELL_W, CELL_H);
    };

    DigimojiField.prototype.mutate = function (g) {
        g.glyph = randomGlyph(this._atlas);
        this.setGlyphFrame(g);
    };

    DigimojiField.prototype.updateGlyphs = function () {
        var list = this._glyphs;
        for (var i = list.length - 1; i >= 0; i--) {
            var g = list[i];
            g.age++;
            if (g.age >= g.life) {
                g.sprite.visible = false;
                this._pool.push(g.sprite);
                list[i] = list[list.length - 1];
                list.pop();
                continue;
            }
            var sprite = g.sprite;
            sprite.x += g.vx;
            sprite.y += g.vy;
            // Pisca trocando de forma ate "travar" (lockAt), depois quase
            // nao muda mais.
            var flicker = g.lockAt > 0 && g.age > g.lockAt ? g.settle : g.flicker;
            if (flicker > 0 && Math.random() < flicker) this.mutate(g);
            var k = 1;
            if (g.fadeIn > 0 && g.age < g.fadeIn) k = g.age / g.fadeIn;
            var left = g.life - g.age;
            if (g.fadeOut > 0 && left < g.fadeOut) k = Math.min(k, left / g.fadeOut);
            if (g.age < g.glitch && Math.random() < 0.45) k *= 0.25;
            sprite.opacity = 255 * g.alpha * k;
        }
    };

    // Chuva: a ponta (clara) desce de celula em celula, deixando um rastro
    // que se apaga. Colunas "perto" sao maiores, mais rapidas e ciano;
    // "longe", menores, lentas e azuis.
    var COLUMN_W = 26;

    DigimojiField.prototype.updateStreams = function () {
        var target = Math.round(14 * this._power);
        if (this._streams.length < target && Math.random() < 0.09) this.spawnStream();
        for (var i = this._streams.length - 1; i >= 0; i--) {
            var st = this._streams[i];
            var head = st.head;
            st.acc += st.speed;
            while (st.acc >= st.step) {
                st.acc -= st.step;
                if (head.sprite.y > -CELL_H) {
                    this.spawnGlyph(head.sprite.x, head.sprite.y, st.scale, st.row, {
                        life: st.trailLife,
                        fadeOut: st.trailLife,
                        alpha: st.alpha,
                        flicker: 0.015
                    });
                }
                head.sprite.y += st.step;
                this.mutate(head);
            }
            if (head.sprite.y - st.step > this._fieldH) {
                head.life = head.age + 1;
                this._streams.splice(i, 1);
            }
        }
    };

    DigimojiField.prototype.spawnStream = function () {
        var cols = Math.max(1, Math.floor(this._fieldW / COLUMN_W));
        var col = randomInt(cols);
        var limit = this._fieldH * 0.4;
        // Duas colunas na mesma faixa, uma logo atras da outra, viram borrao.
        var busy = this._streams.some(function (st) {
            return st.col === col && st.head.sprite.y < limit;
        });
        if (busy) return;
        var near = Math.random() < 0.35;
        var scale = near ? 0.6 + Math.random() * 0.1 : 0.4 + Math.random() * 0.08;
        var step = Math.round(CELL_H * scale * 0.8);
        var speed = near ? 2.4 + Math.random() * 1.4 : 1.2 + Math.random() * 1.0;
        var length = 7 + randomInt(12);
        var st = {
            col: col,
            scale: scale,
            step: step,
            speed: speed,
            acc: 0,
            trailLife: Math.round(length * step / speed),
            alpha: near ? 0.85 : 0.6,
            row: near ? ROW_NEAR : ROW_FAR
        };
        var x = (col + 0.5) * COLUMN_W + (this._fieldW - cols * COLUMN_W) / 2;
        var y = -step * (1 + randomInt(6));
        st.head = this.spawnGlyph(x, y, scale, ROW_HEAD, { life: Infinity, alpha: near ? 1 : 0.7 });
        this._streams.push(st);
    };

    DigimojiField.prototype.spawnRandom = function () {
        if (Math.random() < 0.05 * this._power) this.spawnPopup();
        if (this._words.length < Math.ceil(2 * this._power) && Math.random() < 0.01 * this._power) {
            this.spawnWord();
        }
    };

    // Avulso: surge piscando, troca de forma algumas vezes, trava e sobe
    // devagar ate sumir. A maioria e pequena; alguns poucos sao grandes.
    DigimojiField.prototype.spawnPopup = function () {
        var size = Math.random();
        var scale = 0.5 + size * size * 0.9;
        var far = Math.random() < 0.3;
        var alpha = far ? 0.45 : 0.3 + Math.random() * 0.45;
        if (scale > 1) alpha *= 0.7;
        var life = 70 + randomInt(90);
        this.spawnGlyph(16 + Math.random() * (this._fieldW - 32), 16 + Math.random() * (this._fieldH - 60),
            scale, far ? ROW_FAR : ROW_NEAR, {
                life: life,
                fadeIn: 8,
                fadeOut: 28,
                alpha: alpha,
                vy: -(0.12 + Math.random() * 0.3),
                flicker: 0.18,
                lockAt: Math.floor(life * 0.4),
                settle: 0.005,
                glitch: 12
            });
    };

    // Palavra: uma sequencia digitada (1 digimoji a cada 3 frames) nas
    // laterais, longe do logo e dos comandos; some na mesma ordem.
    var WORD_TYPE = 3;

    DigimojiField.prototype.spawnWord = function () {
        var n = 3 + randomInt(7);
        var scale = 0.4 + Math.random() * 0.14;
        var gap = CELL_W * scale * 0.82;
        var zone = Math.min(230, this._fieldW * 0.28);
        var x0 = Math.random() < 0.5 ? 14 : this._fieldW - zone;
        var near = Math.random() < 0.6;
        this._words.push({
            x: x0 + Math.random() * Math.max(0, zone - 14 - gap * n) + gap / 2,
            y: 40 + Math.random() * (this._fieldH - 140),
            n: n,
            typed: 0,
            age: 0,
            gap: gap,
            scale: scale,
            row: near ? ROW_NEAR : ROW_FAR,
            alpha: near ? 0.7 : 0.55,
            hold: 60 + randomInt(70)
        });
    };

    DigimojiField.prototype.updateWords = function () {
        for (var i = this._words.length - 1; i >= 0; i--) {
            var w = this._words[i];
            if (w.typed < w.n && w.age % WORD_TYPE === 0) {
                this.spawnGlyph(w.x + w.typed * w.gap, w.y, w.scale, w.row, {
                    life: w.n * WORD_TYPE + w.hold,
                    fadeIn: 1,
                    fadeOut: 10,
                    alpha: w.alpha,
                    flicker: 0.5,
                    lockAt: 4,
                    settle: 0.004
                });
                w.typed++;
            }
            w.age++;
            if (w.age > w.n * WORD_TYPE * 2 + w.hold) this._words.splice(i, 1);
        }
    };

    //=========================================================================
    // Sprite_DTTitleLogo — nome do jogo decodificando de digimojis
    //=========================================================================

    function Sprite_DTTitleLogo() {
        this.initialize.apply(this, arguments);
    }

    Sprite_DTTitleLogo.prototype = Object.create(Sprite.prototype);
    Sprite_DTTitleLogo.prototype.constructor = Sprite_DTTitleLogo;

    Sprite_DTTitleLogo.prototype.initialize = function (text) {
        Sprite.prototype.initialize.call(this, new Bitmap(Graphics.boxWidth, LOGO_H));
        this.anchor.x = 0.5;
        this.anchor.y = 0.5;
        this._tick = 0;
        this._dirtyUntil = 0;
        this._nextGlitch = 0;
        this._jitterUntil = 0;
        this._baseX = 0;
        this.setupLines(text);
        // Copia aditiva do proprio logo, pulsando: brilho "neon".
        this._glow = new Sprite(this.bitmap);
        this._glow.anchor.x = 0.5;
        this._glow.anchor.y = 0.5;
        this._glow.blendMode = Graphics.BLEND_ADD;
        this._glow.opacity = 0;
        this.addChild(this._glow);
    };

    // "Digimon Tactics" -> "DIGIMON" grande + "TACTICS" em ciano, espacado.
    Sprite_DTTitleLogo.prototype.setupLines = function (text) {
        var b = this.bitmap;
        var ctx = b._context;
        text = String(text || '').trim().toUpperCase();
        var cut = text.lastIndexOf(' ');
        var lines = [];
        var main = { text: cut > 0 ? text.slice(0, cut) : text, size: 72, spacing: 4, outline: 6, blur: 18 };
        lines.push(main);
        b.fontSize = main.size;
        while (main.size > 28 && this.lineWidth(main) > b.width - 60) {
            main.size -= 2;
            b.fontSize = main.size;
        }
        main.y = 24;
        main.h = main.size + 8;
        var fill = ctx.createLinearGradient(0, main.y + 4, 0, main.y + main.h - 4);
        fill.addColorStop(0, '#ffffff');
        fill.addColorStop(0.55, '#d6f6ff');
        fill.addColorStop(1, UI.ACCENT);
        main.fill = fill;
        main.glow = 'rgba(79, 216, 255, 0.85)';
        var bottom = main.y + main.h;
        if (cut > 0) {
            var sub = { text: text.slice(cut + 1), size: 28, spacing: 12, outline: 4, blur: 10 };
            sub.y = bottom + 2;
            sub.h = sub.size + 8;
            sub.fill = UI.ACCENT;
            sub.glow = 'rgba(79, 216, 255, 0.7)';
            lines.push(sub);
            bottom = sub.y + sub.h;
            this._sub = sub;
        }
        this._decoY = bottom + 12;
        this._contentBottom = this._decoY + 8;
        this._lines = lines;

        // Cada letra comeca a aparecer (como digimoji) um pouco depois da
        // anterior e trava na letra certa num momento meio aleatorio.
        var k = 0;
        var end = 0;
        lines.forEach(function (line) {
            this.layoutLine(line);
            line.chars.forEach(function (c) {
                if (c.ch === ' ') return;
                c.startAt = 8 + k * 2;
                c.lockAt = c.startAt + 12 + randomInt(11);
                end = Math.max(end, c.lockAt);
                k++;
            });
        }, this);
        this._decoStart = 22;
        this._decoEnd = this._decoStart + 28;
        this._introEnd = Math.max(end, this._decoEnd) + 1;
        this._nextGlitch = this._introEnd + 120;
    };

    Sprite_DTTitleLogo.prototype.lineWidth = function (line) {
        var b = this.bitmap;
        var total = 0;
        line.text.split('').forEach(function (ch) {
            total += b.measureTextWidth(ch);
        });
        return total + line.spacing * Math.max(0, line.text.length - 1);
    };

    Sprite_DTTitleLogo.prototype.layoutLine = function (line) {
        var b = this.bitmap;
        b.fontSize = line.size;
        var x = (b.width - this.lineWidth(line)) / 2;
        line.left = x;
        line.chars = line.text.split('').map(function (ch) {
            var w = b.measureTextWidth(ch);
            var c = { ch: ch, x: x, w: w, startAt: 0, lockAt: 0, glitchUntil: 0, glyph: -1 };
            x += w + line.spacing;
            return c;
        });
        line.right = x - line.spacing;
    };

    Sprite_DTTitleLogo.prototype.contentBottom = function () {
        return this._contentBottom;
    };

    Sprite_DTTitleLogo.prototype.introEnd = function () {
        return this._introEnd;
    };

    Sprite_DTTitleLogo.prototype.skipIntro = function () {
        if (this._tick < this._introEnd) this._tick = this._introEnd - 1;
    };

    Sprite_DTTitleLogo.prototype.place = function (x, y) {
        this._baseX = x;
        this.x = x;
        this.y = y;
    };

    // Abertura (DT_Opening): desenha o quadro t pelo relogio dela; o logo
    // deixa de andar sozinho.
    Sprite_DTTitleLogo.prototype.drawAt = function (t) {
        this._dtFrozen = true;
        t = Math.max(0, Math.floor(t));
        if (t !== this._tick) {
            this._tick = t;
            this.redraw();
        }
        var s = 1 + 0.05 * (1 - ease(t / 40));
        this.scale.x = s;
        this.scale.y = s;
        this._glow.opacity = 30 + (Math.sin(t / 45) + 1) * 30;
    };

    Sprite_DTTitleLogo.prototype.update = function () {
        Sprite.prototype.update.call(this);
        if (this._dtFrozen) return;
        var t = ++this._tick;
        if (t > this._introEnd) this.updateGlitch();
        if (t <= this._introEnd + 1 || t <= this._dirtyUntil + 1) this.redraw();
        var s = 1 + 0.05 * (1 - ease(t / 40));
        this.scale.x = s;
        this.scale.y = s;
        this.x = this._baseX + (t < this._jitterUntil ? randomInt(7) - 3 : 0);
        this._glow.opacity = 30 + (Math.sin(t / 45) + 1) * 30;
    };

    // De tempos em tempos 1 ou 2 letras voltam a ser digimoji por alguns
    // frames e o logo treme de leve.
    Sprite_DTTitleLogo.prototype.updateGlitch = function () {
        var t = this._tick;
        if (t < this._nextGlitch) return;
        this._nextGlitch = t + 150 + randomInt(200);
        var chars = [];
        this._lines.forEach(function (line) {
            line.chars.forEach(function (c) {
                if (c.ch !== ' ') chars.push(c);
            });
        });
        if (chars.length === 0) return;
        var count = Math.random() < 0.35 ? 2 : 1;
        for (var i = 0; i < count; i++) {
            var c = chars[randomInt(chars.length)];
            c.glitchUntil = t + 6 + randomInt(6);
            this._dirtyUntil = Math.max(this._dirtyUntil, c.glitchUntil);
        }
        this._jitterUntil = t + 4;
    };

    Sprite_DTTitleLogo.prototype.redraw = function () {
        var b = this.bitmap;
        var ctx = b._context;
        var t = this._tick;
        var atlas = glyphAtlas();
        b.clear();
        this._lines.forEach(function (line) {
            b.fontSize = line.size;
            b.outlineColor = 'rgba(2, 8, 20, 0.92)';
            b.outlineWidth = line.outline;
            b.textColor = line.fill;
            line.chars.forEach(function (c) {
                if (c.ch === ' ' || t < c.startAt) return;
                if (t >= c.lockAt && t >= c.glitchUntil) {
                    ctx.shadowColor = line.glow;
                    ctx.shadowBlur = line.blur;
                    b.drawText(c.ch, c.x - 8, line.y, c.w + 16, line.h, 'center');
                    ctx.shadowBlur = 0;
                } else if (atlas) {
                    if (c.glyph < 0 || t % 3 === 0) c.glyph = randomGlyph(atlas);
                    var dh = line.size * 1.1;
                    var dw = dh * CELL_W / CELL_H;
                    b.blt(atlas.bitmap, c.glyph * CELL_W, ROW_NEAR * CELL_H, CELL_W, CELL_H,
                        c.x + (c.w - dw) / 2, line.y + (line.h - dh) / 2, dw, dh);
                }
            });
        });
        b.textColor = '#ffffff';
        this.drawDeco(ease((t - this._decoStart) / (this._decoEnd - this._decoStart)));
    };

    // Linha que se abre do centro, com um losango, e tracos ao lado da
    // segunda linha.
    Sprite_DTTitleLogo.prototype.drawDeco = function (progress) {
        if (progress <= 0) return;
        var b = this.bitmap;
        var ctx = b._context;
        var cx = b.width / 2;
        var y = this._decoY;
        var half = Math.round(Math.min(250, b.width * 0.32) * progress);
        if (half > 0) {
            var line = ctx.createLinearGradient(cx - half, 0, cx + half, 0);
            line.addColorStop(0, 'rgba(79, 216, 255, 0)');
            line.addColorStop(0.5, UI.ACCENT);
            line.addColorStop(1, 'rgba(79, 216, 255, 0)');
            ctx.save();
            ctx.fillStyle = line;
            ctx.fillRect(cx - half, y, half * 2, 2);
            ctx.fillStyle = UI.ACCENT;
            ctx.beginPath();
            ctx.moveTo(cx, y - 4);
            ctx.lineTo(cx + 5, y + 1);
            ctx.lineTo(cx, y + 6);
            ctx.lineTo(cx - 5, y + 1);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
        }
        var sub = this._sub;
        if (sub) {
            var len = Math.round(46 * progress);
            var my = Math.round(sub.y + sub.h / 2);
            b.fillRect(sub.left - 18 - len, my, len, 2, UI.ACCENT_SOFT);
            b.fillRect(sub.right + 18, my, len, 2, UI.ACCENT_SOFT);
        }
        b._setDirty();
    };

    //=========================================================================
    // Window_TitleCommand — comandos em "chips", como no menu principal
    //=========================================================================

    function commandIcon(symbol) {
        var value = _commandIcons[symbol];
        if (value === 'play') return 'play';
        return Number(value || 0);
    }

    // Simbolo de "iniciar" desenhado (anel com triangulo).
    function drawPlaySymbol(bitmap, cx, cy, r, color) {
        var ctx = bitmap._context;
        ctx.save();
        ctx.strokeStyle = color;
        ctx.fillStyle = color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(cx - r * 0.32, cy - r * 0.5);
        ctx.lineTo(cx + r * 0.52, cy);
        ctx.lineTo(cx - r * 0.32, cy + r * 0.5);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
        bitmap._setDirty();
    }

    function drawCaret(bitmap, x, cy, color) {
        var ctx = bitmap._context;
        ctx.save();
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(x, cy - 6);
        ctx.lineTo(x + 8, cy);
        ctx.lineTo(x, cy + 6);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
        bitmap._setDirty();
    }

    var _Window_TitleCommand_initialize = Window_TitleCommand.prototype.initialize;
    Window_TitleCommand.prototype.initialize = function () {
        _Window_TitleCommand_initialize.call(this);
        this._dtGlow = new Sprite();
        this._dtGlow.opacity = 0;
        this.addChild(this._dtGlow);
        this._dtCorners = new Sprite();
        this._dtCorners.visible = false;
        this.addChild(this._dtCorners);
        this._dtHold = false;
    };

    // Largura/posicao/fundo do TitleCommandPosition ficam de fora: a cena
    // posiciona a janela abaixo do logo (Scene_Title.layoutDTTitle).
    Window_TitleCommand.prototype.windowWidth = function () {
        return CMD_W;
    };

    Window_TitleCommand.prototype.updatePlacement = function () {
        this.x = Math.round((Graphics.boxWidth - this.width) / 2);
        this.y = Math.round(Graphics.boxHeight - this.height - 96);
    };

    Window_TitleCommand.prototype.standardPadding = function () {
        return 10;
    };

    Window_TitleCommand.prototype.lineHeight = function () {
        return ROW_H;
    };

    Window_TitleCommand.prototype.standardFontSize = function () {
        return 19;
    };

    Window_TitleCommand.prototype.updateCursor = function () {
        this.setCursorRect(0, 0, 0, 0);
    };

    // O RS_MessageAlign faz todo drawTextEx comecar em textPadding * 2.
    Window_TitleCommand.prototype.processAlign = function () {
    };

    // A cena segura a abertura ate o logo aparecer.
    Window_TitleCommand.prototype.open = function () {
        if (this._dtHold) return;
        Window_Command.prototype.open.call(this);
    };

    Window_TitleCommand.prototype.select = function (index) {
        var last = this.index();
        Window_Command.prototype.select.call(this, index);
        if (last === index || !this.contents) return;
        if (last >= 0 && last < this.maxItems()) this.redrawItem(last);
        if (index >= 0 && index < this.maxItems()) this.redrawItem(index);
    };

    Window_TitleCommand.prototype.update = function () {
        Window_Command.prototype.update.call(this);
        this.updateDTGlow();
        this.updateDTCorners();
    };

    Window_TitleCommand.prototype.updateDTCorners = function () {
        var sprite = this._dtCorners;
        if (!sprite) return;
        if (sprite._w !== this.width || sprite._h !== this.height) {
            sprite._w = this.width;
            sprite._h = this.height;
            var bitmap = new Bitmap(Math.max(1, this.width), Math.max(1, this.height));
            UI.drawCorners(bitmap, 4, 4, this.width - 8, this.height - 8, 12, UI.ACCENT);
            sprite.bitmap = bitmap;
        }
        sprite.visible = this.isOpen();
    };

    Window_TitleCommand.prototype.updateDTGlow = function () {
        var glow = this._dtGlow;
        if (!glow) return;
        var index = this.index();
        if (!this.active || index < 0 || !this.isOpen()) {
            glow.opacity = 0;
            return;
        }
        var w = this.contentsWidth();
        var h = this.itemHeight();
        if (!glow.bitmap || glow.bitmap.width !== w || glow.bitmap.height !== h) {
            var bitmap = new Bitmap(w, h);
            UI.fillRoundRect(bitmap, 2, 3, w - 4, h - 6, 10, null, UI.ACCENT, 2.5);
            glow.bitmap = bitmap;
        }
        var rect = this.itemRect(index);
        glow.x = this.padding + rect.x;
        glow.y = this.padding + rect.y;
        glow.opacity = 110 + (Math.sin(Graphics.frameCount / 9) + 1) / 2 * 145;
    };

    Window_TitleCommand.prototype.drawItem = function (index) {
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
            selected ? 'rgba(79, 216, 255, 0.20)' : 'rgba(255, 255, 255, 0.05)',
            selected ? UI.ACCENT_SOFT : 'rgba(255, 255, 255, 0.08)', 1.5);
        if (selected) drawCaret(c, x + w - 18, cy, UI.ACCENT);

        var icon = commandIcon(this.commandSymbol(index));
        c.paintOpacity = enabled ? 255 : 110;
        if (icon === 'play') {
            drawPlaySymbol(c, x + 22, cy, 11, UI.ACCENT);
        } else {
            UI.drawIconScaled(c, icon, x + 8, cy - 14, 28);
        }
        c.paintOpacity = 255;
        this.resetFontSettings();
        this.changePaintOpacity(enabled);
        var name = this.commandName(index);
        var tx = x + 44;
        if (/\\/.test(name)) {
            this.drawTextEx(name, tx, y + (h - this.contents.fontSize - 8) / 2);
        } else {
            c.textColor = selected ? '#ffffff' : '#d8e4f0';
            c.drawText(name, tx, y, w - 44 - (selected ? 26 : 10), h, 'left');
        }
        this.changePaintOpacity(true);
        this.resetFontSettings();
    };

    //=========================================================================
    // Scene_Title
    //=========================================================================

    // Bordas escurecidas, faixas escuras em cima/embaixo e linhas de
    // varredura finas sobre o fundo.
    function createOverlay() {
        var w = Graphics.boxWidth;
        var h = Graphics.boxHeight;
        var bmp = new Bitmap(w, h);
        var ctx = bmp._context;
        var vignette = ctx.createRadialGradient(w / 2, h * 0.42, h * 0.2, w / 2, h * 0.45, Math.max(w, h) * 0.75);
        vignette.addColorStop(0, 'rgba(2, 6, 16, 0)');
        vignette.addColorStop(1, 'rgba(2, 6, 16, 0.72)');
        ctx.fillStyle = vignette;
        ctx.fillRect(0, 0, w, h);
        bmp.gradientFillRect(0, 0, w, 110, 'rgba(2, 6, 16, 0.55)', 'rgba(2, 6, 16, 0)', true);
        bmp.gradientFillRect(0, h - 150, w, 150, 'rgba(2, 6, 16, 0)', 'rgba(2, 6, 16, 0.6)', true);
        var y;
        for (y = 0; y < h; y += 4) bmp.fillRect(0, y, w, 1, 'rgba(79, 216, 255, 0.03)');
        for (y = 2; y < h; y += 4) bmp.fillRect(0, y, w, 1, 'rgba(0, 0, 0, 0.08)');
        return bmp;
    }

    function titleText() {
        return _titleText || $dataSystem.gameTitle;
    }

    // Ultimo arquivo salvo (o DT_SaveMenu guarda o local no resumo do save).
    function continueDescription() {
        var base = _commandDescriptions['continue'] || '';
        if (!DataManager.isAnySavefileExists()) return 'Nenhum arquivo salvo ainda.';
        var id = DataManager.latestSavefileId();
        var info = DataManager.loadSavefileInfo(id);
        if (!info) return base;
        var parts = ['Arquivo ' + id];
        if (info.dtSave && info.dtSave.location) parts.push(info.dtSave.location);
        if (info.playtime) parts.push(info.playtime);
        return (base ? base + '   ' : '') + 'Último: ' + parts.join(' · ');
    }

    if (!_useSrdLayout) {
        Scene_Title.prototype.initCustomWindowPositions = function () {
        };
    }

    Scene_Title.prototype.createBackground = function () {
        var name = _background || $dataSystem.title1Name;
        this._backSprite1 = new Sprite(ImageManager.loadTitle1(name));
        this.addChild(this._backSprite1);
        this._dtOverlay = new Sprite(createOverlay());
        this.addChild(this._dtOverlay);
        glyphAtlas(); // comeca a carregar a folha opcional junto com a cena
        this._dtField = new DigimojiField(Graphics.boxWidth, Graphics.boxHeight, _intensity);
        this.addChild(this._dtField);
        this._backSprite2 = new Sprite(ImageManager.loadTitle2($dataSystem.title2Name));
        this.addChild(this._backSprite2);
    };

    Scene_Title.prototype.createForeground = function () {
        this._dtLogo = new Sprite_DTTitleLogo(titleText());
        this._dtLogo.place(Graphics.boxWidth / 2, Math.round(Graphics.boxHeight * 0.3));
        this._dtLogo.visible = !!$dataSystem.optDrawTitle;
        this._gameTitleSprite = this._dtLogo;
        this.addChild(this._dtLogo);
        this.createDTFooter();
        this.createDTSweep();
    };

    // Barra do rodape: ponto piscando, rotulo, descricao e versao.
    Scene_Title.prototype.createDTFooter = function () {
        this._dtFooter = new Sprite(new Bitmap(Graphics.boxWidth - 32, FOOTER_H));
        this._dtFooter.x = 16;
        this._dtFooter.y = footerY();
        this._dtFooter.opacity = 0;
        this.addChild(this._dtFooter);
        this._dtFooterDot = UI.createDotSprite(UI.ACCENT);
        this._dtFooterDot.x = 16 + 18;
        this._dtFooterDot.y = footerY() + FOOTER_H / 2;
        this.addChild(this._dtFooterDot);
        this._dtHintText = null;
        this._dtContinueText = continueDescription();
    };

    Scene_Title.prototype.setDTHint = function (text) {
        if (this._dtHintText === text) return;
        this._dtHintText = text;
        var bmp = this._dtFooter.bitmap;
        bmp.clear();
        UI.fillRoundRect(bmp, 1, 1, bmp.width - 2, bmp.height - 2, bmp.height / 2 - 1, 'rgba(8, 16, 34, 0.80)', UI.ACCENT_SOFT, 1.5);
        bmp.fontSize = 13;
        bmp.textColor = UI.ACCENT;
        bmp.drawText('D-TERMINAL OS', 34, 0, 160, bmp.height);
        var right = bmp.width - 20;
        if (_version) {
            var vw = bmp.measureTextWidth(_version);
            bmp.textColor = UI.MUTED;
            bmp.drawText(_version, right - vw, 0, vw, bmp.height, 'right');
            right -= vw + 16;
        }
        bmp.fontSize = 14;
        bmp.textColor = UI.MUTED;
        bmp.drawText(text, 150, 0, right - 150, bmp.height, 'center');
    };

    // Faixa de luz descendo pela tela: forte na abertura, depois fraca e
    // de tempos em tempos.
    Scene_Title.prototype.createDTSweep = function () {
        var bmp = new Bitmap(Graphics.boxWidth, 24);
        bmp.gradientFillRect(0, 0, bmp.width, 12, 'rgba(79, 216, 255, 0)', 'rgba(79, 216, 255, 0.35)', true);
        bmp.gradientFillRect(0, 12, bmp.width, 12, 'rgba(79, 216, 255, 0.35)', 'rgba(79, 216, 255, 0)', true);
        this._dtSweep = new Sprite(bmp);
        this._dtSweep.opacity = 0;
        this.addChild(this._dtSweep);
    };

    var _Scene_Title_createCommandWindow = Scene_Title.prototype.createCommandWindow;
    Scene_Title.prototype.createCommandWindow = function () {
        _Scene_Title_createCommandWindow.call(this);
        UI.skinWindow(this._commandWindow);
        this.layoutDTTitle();
    };

    // Comandos centralizados entre o logo e o rodape.
    Scene_Title.prototype.layoutDTTitle = function () {
        var win = this._commandWindow;
        var logo = this._dtLogo;
        var bottom = footerY() - 12;
        var logoBottom = logo.visible ? logo.y - LOGO_H / 2 + logo.contentBottom() : Math.round(Graphics.boxHeight * 0.3);
        var y = Math.round((logoBottom + bottom) / 2 - win.height / 2);
        y = Math.max(logoBottom + 12, Math.min(y, bottom - win.height));
        win.x = Math.round((Graphics.boxWidth - win.width) / 2);
        win.y = y;
        this._dtCmdY = y;
    };

    // O YEP_CoreEngine estica o titulo so no eixo que falta (deforma a
    // imagem); o fundo daqui cobre a tela mantendo a proporcao.
    Scene_Title.prototype.rescaleTitle = function () {
        if ($dataSystem.title2Name && this.rescaleTitleSprite) this.rescaleTitleSprite(this._backSprite2);
    };

    Scene_Title.prototype.fitDTBackground = function () {
        var sprite = this._backSprite1;
        var bmp = sprite.bitmap;
        if (!bmp || bmp.width <= 1 || bmp.height <= 1) return;
        this._dtBackScale = Math.max(Graphics.boxWidth / bmp.width, Graphics.boxHeight / bmp.height);
        sprite.anchor.x = 0.5;
        sprite.anchor.y = 0.5;
        sprite.x = Graphics.boxWidth / 2;
        sprite.y = Graphics.boxHeight / 2;
        sprite.scale.x = this._dtBackScale;
        sprite.scale.y = this._dtBackScale;
    };

    // Outros plugins acrescentam aqui as cenas abertas pelo titulo.
    var _quickReturnScenes = [Scene_Options, Scene_Load];

    var _Scene_Title_start = Scene_Title.prototype.start;
    Scene_Title.prototype.start = function () {
        _Scene_Title_start.call(this);
        this.fitDTBackground();
        // Voltando das Opcoes ou do Carregar (ou de outra cena da lista):
        // sem repetir a abertura.
        this._dtQuick = _quickReturnScenes.some(function (sceneClass) {
            return SceneManager.isPreviousScene(sceneClass);
        });
        this._dtTick = 0;
        this._dtMenuAt = this._dtQuick ? 0 : MENU_AT;
        this._commandWindow._dtHold = this._dtMenuAt > 0;
        if (this._dtQuick) this._dtLogo.skipIntro();
        this._dtField.prewarm(this._dtQuick ? 150 : 90);
    };

    var _Scene_Title_update = Scene_Title.prototype.update;
    Scene_Title.prototype.update = function () {
        if (this._dtLogo) this.updateDTTitle();
        _Scene_Title_update.call(this);
    };

    Scene_Title.prototype.updateDTTitle = function () {
        var t = ++this._dtTick;
        var win = this._commandWindow;
        // Confirmar / Cancelar / clique pulam a abertura.
        if (t < this._dtMenuAt && (Input.isTriggered('ok') || Input.isTriggered('cancel') || TouchInput.isTriggered())) {
            this._dtTick = t = this._dtMenuAt;
            this._dtLogo.skipIntro();
        }
        win._dtHold = t < this._dtMenuAt;

        // Fundo "respirando" bem devagar.
        if (this._dtBackScale) {
            var s = this._dtBackScale * (1 + 0.018 * (1 - Math.cos(t * Math.PI * 2 / 1500)) / 2);
            this._backSprite1.scale.x = s;
            this._backSprite1.scale.y = s;
        } else {
            this.fitDTBackground();
        }

        // Comandos sobem um pouco ao abrir; o rodape acompanha.
        var k = ease((t - this._dtMenuAt) / 18);
        win.y = this._dtCmdY + Math.round((1 - k) * 16);
        this._dtFooter.opacity = 255 * k;
        this._dtFooterDot.opacity = (110 + (Math.sin(t / 10) + 1) / 2 * 145) * k;
        if (win.isOpen()) {
            var symbol = win.currentSymbol();
            this.setDTHint(symbol === 'continue' ? this._dtContinueText : (_commandDescriptions[symbol] || ''));
        } else if (t < this._dtMenuAt) {
            this.setDTHint('Inicializando...');
        }

        var sweep = this._dtSweep;
        var h = Graphics.boxHeight;
        if (!this._dtQuick && t <= SWEEP_FRAMES) {
            var p = t / SWEEP_FRAMES;
            sweep.y = -24 + p * (h + 24);
            sweep.opacity = 255 * (1 - p * 0.6);
        } else {
            var c = (t % 420) / 240;
            sweep.y = -24 + Math.min(1, c) * (h + 24);
            sweep.opacity = c <= 1 ? 60 : 0;
        }
    };

    window.DT_TitleScreen = {
        glyphAtlas: glyphAtlas,
        DigimojiField: DigimojiField,
        TitleLogo: Sprite_DTTitleLogo,
        titleText: titleText,
        // simbolo -> icone / descricao (comandos de outros plugins, ex.:
        // DT_SaveImport, completam o que o parametro nao tiver).
        commandIcons: _commandIcons,
        commandDescriptions: _commandDescriptions,
        quickReturnScenes: _quickReturnScenes,
        logoY: function () {
            return Math.round(Graphics.boxHeight * 0.3);
        },
        background: function () {
            return _background || $dataSystem.title1Name;
        }
    };
})();
