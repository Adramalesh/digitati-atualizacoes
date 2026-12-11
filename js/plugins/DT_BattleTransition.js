//=============================================================================
// DT_BattleTransition.js
//=============================================================================
/*:
 * @plugindesc v1.2 Transicoes de entrada e saida do mapa de batalha no
 * Visual DigiTati, com efeito de chegada no mapa seguinte, e onda de blocos
 * nas trocas de mapa comuns.
 * @author Walter
 *
 * @param Style
 * @text Estilo
 * @type select
 * @option DigiTati
 * @option Clássico
 * @desc DigiTati = animacoes novas. Classico = animacoes antigas do
 * MPP_DigitalTransition.
 * @default DigiTati
 *
 * @param Arrival Effect
 * @text Efeito de chegada
 * @type boolean
 * @desc Varredura que "materializa" o mapa de batalha no primeiro fade-in
 * depois da transicao.
 * @default true
 *
 * @param Arrival Tag
 * @text Selo da chegada
 * @desc Texto do selo no topo da tela durante a chegada. Vazio = sem selo.
 * @default CAMPO DE BATALHA SINCRONIZADO
 *
 * @param Digimoji Intensity
 * @text Intensidade dos digimojis
 * @desc Digimojis caindo atras do painel, em %. 0 = desliga. Usa os
 * digimojis do DT_TitleScreen.
 * @type number
 * @min 0
 * @max 300
 * @default 60
 *
 * @param Start SE
 * @text SE ao iniciar
 * @desc Som tocado quando a transicao comeca. Vazio = nenhum (os eventos ja
 * tocam o som de batalha antes do comando).
 * @type file
 * @dir audio/se/
 * @require 1
 * @default
 *
 * @param Encounter Tag
 * @text Comum: selo
 * @desc Linha pequena acima do titulo (DigitalDissolvePlay).
 * @default D-TERMINAL · SINAL DE COMBATE
 *
 * @param Encounter Title
 * @text Comum: titulo
 * @default BATALHA
 *
 * @param Encounter Bar
 * @text Comum: barra
 * @default Sincronizando campo de batalha
 *
 * @param Encounter Duration
 * @text Comum: duracao
 * @desc Quadros ate o evento continuar (60 = 1 segundo, como o Esperar
 * dos eventos). Minimo 52.
 * @type number
 * @min 52
 * @default 70
 *
 * @param Threat Tag
 * @text Ameaca: selo
 * @desc Linha pequena acima do titulo (DigitalGlitchPlay).
 * @default D-TERMINAL · SINAL HOSTIL
 *
 * @param Threat Title
 * @text Ameaca: titulo
 * @default AMEAÇA DETECTADA
 *
 * @param Threat Bar
 * @text Ameaca: barra
 * @default Analisando ameaça
 *
 * @param Threat Stripe
 * @text Ameaca: faixas
 * @desc Texto repetido nas faixas listradas do topo e da base.
 * @default ALERTA · SINAL HOSTIL
 *
 * @param Threat Duration
 * @text Ameaca: duracao
 * @desc Quadros ate o evento continuar (60 = 1 segundo). Minimo 72.
 * @type number
 * @min 72
 * @default 96
 *
 * @param Finish Effect
 * @text Fim: ligado
 * @type boolean
 * @desc Saida do mapa de batalha (o Apagar Tela antes do "SRPGBattle End"
 * que leva a uma transferencia) com a onda de blocos.
 * @default true
 *
 * @param Finish Duration
 * @text Fim: duracao
 * @desc Quadros ate o Apagar Tela continuar (60 = 1 segundo). Minimo 45
 * (a onda inteira).
 * @type number
 * @min 45
 * @default 46
 *
 * @param Finish Arrival Tag
 * @text Fim: selo da chegada
 * @desc Selo no topo ao chegar no mapa depois da batalha. %1 = nome do
 * mapa (mapa sem nome = sem selo). Vazio = sem selo.
 * @default
 *
 * @param Map Effect
 * @text Troca de mapa: blocos
 * @type boolean
 * @desc Transferencias comuns (fade preto ou branco) com a onda de blocos
 * no lugar do fade, na saida e na chegada. false = fade padrao.
 * @default true
 *
 * @param Map Wave Origin
 * @text Troca de mapa: origem
 * @type select
 * @option Jogador
 * @option Bordas
 * @desc Jogador = a onda sai do jogador (como a entrada na batalha).
 * Bordas = fecha das bordas para o centro (como a saida da batalha).
 * @default Jogador
 *
 * @param Map Wave Frames
 * @text Troca de mapa: onda
 * @desc Quadros da onda de blocos, na saida e na chegada (60 = 1 segundo).
 * A batalha usa 26.
 * @type number
 * @min 8
 * @max 60
 * @default 20
 *
 * @param Map Disable Switch
 * @text Troca de mapa: switch que desliga
 * @desc Com esta switch ligada as transferencias usam o fade padrao. 0 =
 * nenhuma.
 * @type switch
 * @default 0
 *
 * @param Map SE
 * @text Troca de mapa: SE
 * @desc Som tocado quando a saida comeca. Vazio = nenhum.
 * @type file
 * @dir audio/se/
 * @require 1
 * @default
 *
 * @help
 * ============================================================================
 * Transicao de batalha
 * ============================================================================
 *
 * Troca as animacoes dos comandos de plugin que os eventos ja usam antes de
 * ir para o mapa de batalha. Nenhum evento precisa ser editado.
 *
 *   DigitalDissolvePlay   Batalha comum (ciano). Tambem: DigitalEffPlay.
 *   DigitalGlitchPlay     Chefe / batalha especial (vermelho), com uma fase
 *                         de glitch antes. Tambem: DigitalBossPlay.
 *
 * O evento espera a animacao acabar, como antes:
 *
 *   1. Um flash e o mapa se desfaz em blocos de dados numa onda que parte
 *      do jogador. Atras, a grade azul-escura e digimojis caindo.
 *   2. Entra o painel do D-Terminal: selo, titulo decodificando de
 *      digimoji para letras, o local atual, a barra de sincronizacao e o
 *      radar.
 *   3. O evento continua: o Fade-out (Apagar Tela) do evento apaga o
 *      painel junto e a transferencia leva ao mapa de batalha.
 *
 * Chegada: no primeiro fade-in do mapa seguinte (o evento "Inicio da
 * Batalha"), uma linha de varredura desce pela tela e o mapa aparece com a
 * grade dos tiles se apagando.
 *
 * ============================================================================
 * Fim da batalha
 * ============================================================================
 *
 * Tambem sem editar eventos: o Apagar Tela que vem logo antes do comando
 * "SRPGBattle End" e que termina numa transferencia (o fim de batalha com
 * vitoria) toca so a onda de blocos, fechando das bordas para o centro, sem
 * painel. Depois o Apagar Tela continua normalmente. Na derrota (Fim de Jogo
 * depois do "SRPGBattle End") nada muda.
 *
 * No mapa seguinte toca a mesma varredura de chegada. Se houver outra
 * transferencia antes de a tela clarear, a chegada passa para o mapa
 * seguinte.
 *
 * ============================================================================
 * Troca de mapa comum
 * ============================================================================
 *
 * Transferir Jogador com fade preto ou branco, com a tela clara: no lugar do
 * fade, o mapa se desfaz na mesma onda de blocos da batalha (sem painel) e,
 * no mapa seguinte, os blocos se abrem na mesma onda revelando o mapa.
 * Transferencias sem fade, ou com a tela ja apagada (Apagar Tela antes),
 * continuam como antes. Nenhum evento precisa ser editado.
 *
 * Estilo "Classico" devolve as animacoes antigas do MPP_DigitalTransition
 * (que precisa continuar ligado para isso).
 *
 * Deve ficar abaixo do DT_DTerminal, DT_MainMenu, DT_TitleScreen e
 * MPP_DigitalTransition.
 *
 * Script (testes): DTBattleTransition.play('encounter' | 'threat' | 'finish')
 */

(function () {
    'use strict';

    if (!window.DTUI || !window.DTUI.drawCorners) {
        console.error('DT_BattleTransition: DT_DTerminal e DT_MainMenu precisam estar acima deste plugin.');
        return;
    }

    var UI = window.DTUI;
    var params = PluginManager.parameters('DT_BattleTransition');

    function paramText(name, fallback) {
        var value = params[name];
        return value === undefined ? fallback : String(value);
    }

    function paramNumber(name, fallback) {
        var value = params[name];
        return value === undefined || value === '' ? fallback : Number(value);
    }

    var _classic = /^cl/i.test(paramText('Style', 'DigiTati'));
    var _arrivalOn = paramText('Arrival Effect', 'true') === 'true';
    var _arrivalTag = paramText('Arrival Tag', 'CAMPO DE BATALHA SINCRONIZADO');
    var _digimojiPower = Math.max(0, paramNumber('Digimoji Intensity', 60)) / 100;
    var _startSe = paramText('Start SE', '');
    var _threatStripe = paramText('Threat Stripe', 'ALERTA · SINAL HOSTIL');
    var _finishOn = paramText('Finish Effect', 'true') === 'true';
    var _mapOn = paramText('Map Effect', 'true') === 'true';
    var _mapSwitch = paramNumber('Map Disable Switch', 0);
    var _mapSe = paramText('Map SE', '');

    // encounter = batalha comum; threat = chefe/batalha especial, com a fase
    // de glitch (quadros em "glitch") antes da onda de blocos; finish = saida
    // do mapa de batalha (so a onda, fechando para o centro, sem painel).
    var VARIANTS = {
        encounter: {
            color: UI.ACCENT,
            soft: UI.ACCENT_SOFT,
            rgb: '79, 216, 255',
            deep: '#2a7fff',
            glow: 'rgba(79, 216, 255, 0.85)',
            flash: '#bff0ff',
            hue: 0,
            glitch: 0,
            tag: paramText('Encounter Tag', 'D-TERMINAL · SINAL DE COMBATE'),
            title: paramText('Encounter Title', 'BATALHA'),
            bar: paramText('Encounter Bar', 'Sincronizando campo de batalha'),
            duration: paramNumber('Encounter Duration', 70),
            arrivalTag: _arrivalTag
        },
        threat: {
            color: UI.POWER,
            soft: 'rgba(255, 122, 122, 0.40)',
            rgb: '255, 122, 122',
            deep: '#c0304a',
            glow: 'rgba(255, 122, 122, 0.85)',
            flash: '#ffb0b0',
            hue: 160,
            glitch: 24,
            tag: paramText('Threat Tag', 'D-TERMINAL · SINAL HOSTIL'),
            title: paramText('Threat Title', 'AMEAÇA DETECTADA'),
            bar: paramText('Threat Bar', 'Analisando ameaça'),
            duration: paramNumber('Threat Duration', 96),
            arrivalTag: _arrivalTag
        },
        finish: {
            color: UI.ACCENT,
            soft: UI.ACCENT_SOFT,
            rgb: '79, 216, 255',
            deep: '#2a7fff',
            glow: 'rgba(79, 216, 255, 0.85)',
            flash: '#bff0ff',
            hue: 0,
            glitch: 0,
            panel: false,
            converge: true,
            duration: paramNumber('Finish Duration', 46),
            arrivalTag: paramText('Finish Arrival Tag', '')
        },
        // Troca de mapa comum: so a onda, alinhada aos tiles, e um flash
        // fraco; a chegada (Sprite_DTMapArrival) usa a mesma onda.
        map: {
            color: UI.ACCENT,
            soft: UI.ACCENT_SOFT,
            rgb: '79, 216, 255',
            deep: '#2a7fff',
            glow: 'rgba(79, 216, 255, 0.85)',
            flash: '#bff0ff',
            flashPower: 0.45,
            hue: 0,
            glitch: 0,
            panel: false,
            converge: /^b/i.test(paramText('Map Wave Origin', 'Jogador')),
            tileAlign: true,
            waveAt: 2,
            wave: Math.max(8, paramNumber('Map Wave Frames', 20)),
            duration: 0,
            arrivalTag: ''
        }
    };

    var COMMANDS = {
        DigitalDissolvePlay: 'encounter',
        DigitalEffPlay: 'encounter',
        DigitalGlitchPlay: 'threat',
        DigitalBossPlay: 'threat'
    };

    var CELL = 48;              // blocos do mapa (1 tile)
    var CELL_LIFE = 9;          // quadros de cada bloco sumindo
    var WAVE_FRAMES = 26;       // onda do jogador ate o canto mais longe
    var PANEL_ENTER = 14;
    var SLICES = 12;            // faixas do glitch (variante ameaca)
    var RELEASE_FRAMES = 12;
    var HOLD_LIMIT = 180;       // quadros esperando o Apagar Tela do evento
    var ARRIVAL_SWEEP = 30;
    var ARRIVAL_END = 72;
    var MAP_ARRIVAL_AT = 3;     // quadros cobertos antes de a onda abrir
    var HEX = '0123456789ABCDEF';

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

    function rgba(def, alpha) {
        return 'rgba(' + def.rgb + ', ' + alpha + ')';
    }

    // O MPP_EncounterEffect define Bitmap#destroy, que quebra se chamado duas
    // vezes no mesmo bitmap; so destroi enquanto o canvas ainda existe.
    function destroyBitmap(bitmap) {
        if (bitmap && bitmap.__canvas && typeof bitmap.destroy === 'function') bitmap.destroy();
    }

    // Cor lisa 8x8 esticada pela tela (flash e preto do fade).
    function solidSprite(color, width, height) {
        var bitmap = new Bitmap(8, 8);
        bitmap.fillAll(color);
        var sprite = new Sprite(bitmap);
        sprite.scale.x = width / 8;
        sprite.scale.y = height / 8;
        return sprite;
    }

    function plainText(text) {
        return String(text || '').replace(/\\[A-Za-z]+\[[^\]]*\]/g, '').replace(/\\./g, '').trim();
    }

    // Selo da chegada; %1 = nome do mapa (sem nome, sem selo).
    function arrivalText(def) {
        var tag = def.arrivalTag || '';
        if (tag.indexOf('%1') < 0) return tag;
        var name = plainText($gameMap.displayName());
        return name ? tag.replace('%1', name) : '';
    }

    function drawCaret(bitmap, x, cy, color) {
        var ctx = bitmap._context;
        ctx.save();
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(x, cy - 5);
        ctx.lineTo(x + 7, cy);
        ctx.lineTo(x, cy + 5);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
        bitmap._setDirty();
    }

    //=========================================================================
    // Digimojis (do DT_TitleScreen, se estiver instalado)
    //=========================================================================

    var _glyphCache = {};

    // Linha clara do atlas pintada com a cor da variante: usada no titulo
    // decodificando.
    function tintedGlyphs(color) {
        if (_glyphCache[color]) return _glyphCache[color];
        var title = window.DT_TitleScreen;
        var atlas = title && title.glyphAtlas ? title.glyphAtlas() : null;
        if (!atlas || !atlas.count) return null;
        var cw = Math.floor(atlas.bitmap.width / atlas.count);
        var ch = Math.floor(atlas.bitmap.height / 3);
        var bitmap = new Bitmap(atlas.count * cw, ch);
        var ctx = bitmap._context;
        ctx.drawImage(atlas.bitmap._canvas, 0, ch, bitmap.width, ch, 0, 0, bitmap.width, ch);
        ctx.globalCompositeOperation = 'source-in';
        ctx.fillStyle = color;
        ctx.fillRect(0, 0, bitmap.width, ch);
        ctx.globalCompositeOperation = 'source-over';
        bitmap._setDirty();
        _glyphCache[color] = { bitmap: bitmap, count: atlas.count, cw: cw, ch: ch };
        return _glyphCache[color];
    }

    function createDigimojiField(width, height, def) {
        var title = window.DT_TitleScreen;
        if (_digimojiPower <= 0 || !title || !title.DigimojiField) return null;
        var field = new title.DigimojiField(width, height, _digimojiPower);
        // Os digimojis sao ciano; na ameaca o filtro gira o matiz para o
        // vermelho (mantendo o brilho aditivo).
        if (def.hue && Graphics.isWebGL() && PIXI.filters && PIXI.filters.ColorMatrixFilter) {
            var filter = new PIXI.filters.ColorMatrixFilter();
            filter.hue(def.hue, false);
            filter.blendMode = PIXI.BLEND_MODES.ADD;
            field.filters = [filter];
        }
        field.prewarm(24);
        return field;
    }

    //=========================================================================
    // Bitmaps desenhados uma vez por transicao
    //=========================================================================

    // (ox, oy) = canto da grade, <= 0 (troca de mapa: alinhada aos tiles).
    function drawBackdrop(bitmap, def, ox, oy) {
        var w = bitmap.width;
        var h = bitmap.height;
        var ctx = bitmap._context;
        bitmap.fillAll('rgb(4, 9, 20)');
        var glow = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, Math.max(w, h) * 0.65);
        glow.addColorStop(0, rgba(def, 0.16));
        glow.addColorStop(1, rgba(def, 0));
        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, w, h);
        var x;
        var y;
        for (x = ox || 0; x < w; x += CELL) bitmap.fillRect(x, 0, 1, h, rgba(def, 0.07));
        for (y = oy || 0; y < h; y += CELL) bitmap.fillRect(0, y, w, 1, rgba(def, 0.07));
        for (y = 0; y < h; y += 4) bitmap.fillRect(0, y, w, 1, rgba(def, 0.025));
        bitmap.gradientFillRect(0, 0, w, 90, 'rgba(0, 0, 0, 0.45)', 'rgba(0, 0, 0, 0)', true);
        bitmap.gradientFillRect(0, h - 90, w, 90, 'rgba(0, 0, 0, 0)', 'rgba(0, 0, 0, 0.45)', true);
    }

    function cellFrameBitmap(def) {
        var bitmap = new Bitmap(CELL, CELL);
        UI.fillRoundRect(bitmap, 2, 2, CELL - 4, CELL - 4, 6, rgba(def, 0.2), def.color, 2);
        return bitmap;
    }

    // Canto da grade de blocos: (0, 0) na batalha; na troca de mapa, alinhado
    // aos tiles da tela.
    function gridOrigin(def) {
        if (!def.tileAlign) return { x: 0, y: 0 };
        var dx = $gameMap.displayX();
        var dy = $gameMap.displayY();
        return {
            x: -Math.round((dx - Math.floor(dx)) * $gameMap.tileWidth()),
            y: -Math.round((dy - Math.floor(dy)) * $gameMap.tileHeight())
        };
    }

    // Origem da onda: o jogador, ou o centro da tela (converge).
    function waveOrigin(def, w, h) {
        if (def.converge) return { x: w / 2, y: h / 2 };
        return {
            x: Math.max(0, Math.min(w, $gamePlayer.screenX())),
            y: Math.max(0, Math.min(h, $gamePlayer.screenY() - 24))
        };
    }

    // Blocos de CELL px, recortados de "bitmap" a partir do canto "grid". O
    // atraso de cada um e a distancia ate a origem; invert = das bordas para
    // a origem.
    function createCellGrid(bitmap, frameBitmap, w, h, grid, origin, invert, waveAt, wave) {
        var layer = new Sprite();
        var frames = new Sprite();
        var ox = origin.x;
        var oy = origin.y;
        var far = Math.max(Math.sqrt(Math.max(ox, w - ox) * Math.max(ox, w - ox) +
            Math.max(oy, h - oy) * Math.max(oy, h - oy)), 1);
        var cells = [];
        for (var y = grid.y; y < h; y += CELL) {
            for (var x = grid.x; x < w; x += CELL) {
                var x0 = Math.max(0, x);
                var y0 = Math.max(0, y);
                var cw = Math.min(w, x + CELL) - x0;
                var ch = Math.min(h, y + CELL) - y0;
                if (cw <= 0 || ch <= 0) continue;
                var cx = x0 + cw / 2;
                var cy = y0 + ch / 2;
                var cell = new Sprite(bitmap);
                cell.setFrame(x0, y0, cw, ch);
                cell.anchor.x = 0.5;
                cell.anchor.y = 0.5;
                cell.x = cx;
                cell.y = cy;
                layer.addChild(cell);
                var frame = new Sprite(frameBitmap);
                frame.anchor.x = 0.5;
                frame.anchor.y = 0.5;
                frame.x = cx;
                frame.y = cy;
                frame.blendMode = Graphics.BLEND_ADD;
                frame.visible = false;
                frames.addChild(frame);
                var dist = Math.sqrt((cx - ox) * (cx - ox) + (cy - oy) * (cy - oy)) / far;
                if (invert) dist = 1 - dist;
                cells.push({
                    cell: cell,
                    frame: frame,
                    baseY: cy,
                    sx: cw / CELL,
                    sy: ch / CELL,
                    at: waveAt + dist * wave + Math.random() * 4,
                    done: false
                });
            }
        }
        layer.addChild(frames);
        return { layer: layer, cells: cells };
    }

    // Cada bloco encolhe, sobe e some, com a moldura acendendo. Devolve
    // quantos ainda nao terminaram.
    function updateCellGrid(cells, t) {
        var pending = 0;
        for (var i = 0; i < cells.length; i++) {
            var c = cells[i];
            if (c.done) continue;
            var k = (t - c.at) / CELL_LIFE;
            if (k < 0) {
                pending++;
                continue;
            }
            if (k >= 1) {
                c.done = true;
                c.cell.visible = false;
                c.frame.visible = false;
                continue;
            }
            pending++;
            var e = ease(k);
            c.cell.opacity = 255 * (1 - e);
            c.cell.scale.x = c.cell.scale.y = 1 - 0.3 * e;
            c.cell.y = c.baseY - 14 * e;
            c.frame.visible = true;
            c.frame.opacity = 255 * (k < 0.25 ? k / 0.25 : 1 - (k - 0.25) / 0.75);
            c.frame.scale.x = c.sx * (1 - 0.15 * e);
            c.frame.scale.y = c.sy * (1 - 0.15 * e);
            c.frame.y = c.cell.y;
        }
        return pending;
    }

    // O Apagar Tela escurece o spriteset, que fica abaixo dos efeitos: a
    // camada preta deles acompanha o brilho.
    function blackOpacity() {
        var scene = SceneManager._scene;
        var sceneFade = scene && scene._fadeSprite ? scene._fadeSprite.opacity : 0;
        return Math.max(255 - $gameScreen.brightness(), sceneFade);
    }

    // Copia do snapshot so com um canal de cor (multiply): somada com deslocamento
    // vira a separacao RGB do glitch.
    function tintedCopy(snap, color) {
        var bitmap = new Bitmap(snap.width, snap.height);
        var ctx = bitmap._context;
        ctx.drawImage(snap._canvas, 0, 0);
        ctx.globalCompositeOperation = 'multiply';
        ctx.fillStyle = color;
        ctx.fillRect(0, 0, bitmap.width, bitmap.height);
        ctx.globalCompositeOperation = 'source-over';
        bitmap._setDirty();
        return bitmap;
    }

    // Faixa de alerta: texto + listras repetidos; o sprite desliza pelo
    // periodo para parecer infinita.
    function stripeBitmap(width, def) {
        var height = 30;
        var measure = new Bitmap(1, 1);
        measure.fontSize = 14;
        var textW = Math.ceil(measure.measureTextWidth(_threatStripe));
        destroyBitmap(measure);
        var period = textW + 70;
        var count = Math.ceil(width / period) + 2;
        var bitmap = new Bitmap(count * period, height);
        var ctx = bitmap._context;
        bitmap.fillAll('rgba(30, 6, 12, 0.94)');
        bitmap.fillRect(0, 0, bitmap.width, 2, def.color);
        bitmap.fillRect(0, height - 2, bitmap.width, 2, def.color);
        bitmap.fontSize = 14;
        bitmap.textColor = def.color;
        for (var i = 0; i < count; i++) {
            var x = i * period;
            if (_threatStripe) bitmap.drawText(_threatStripe, x + 14, 0, textW + 4, height);
            ctx.save();
            ctx.fillStyle = rgba(def, 0.6);
            for (var k = 0; k < 3; k++) {
                var sx = x + textW + 26 + k * 14;
                ctx.beginPath();
                ctx.moveTo(sx, height - 8);
                ctx.lineTo(sx + 8, 8);
                ctx.lineTo(sx + 14, 8);
                ctx.lineTo(sx + 6, height - 8);
                ctx.closePath();
                ctx.fill();
            }
            ctx.restore();
        }
        bitmap._setDirty();
        return { bitmap: bitmap, period: period, height: height };
    }

    function drawRadar(bitmap, x, y, size, def) {
        UI.fillRoundRect(bitmap, x, y, size, size, 12, rgba(def, 0.06), rgba(def, 0.45), 1.5);
        var ctx = bitmap._context;
        var cx = x + size / 2;
        var cy = y + size / 2;
        var r = size / 2 - 8;
        ctx.save();
        ctx.lineWidth = 1;
        ctx.strokeStyle = rgba(def, 0.32);
        [1, 0.66, 0.33].forEach(function (k) {
            ctx.beginPath();
            ctx.arc(cx, cy, r * k, 0, Math.PI * 2);
            ctx.stroke();
        });
        ctx.strokeStyle = rgba(def, 0.18);
        ctx.beginPath();
        ctx.moveTo(cx - r, cy);
        ctx.lineTo(cx + r, cy);
        ctx.moveTo(cx, cy - r);
        ctx.lineTo(cx, cy + r);
        ctx.stroke();
        ctx.restore();
        bitmap._setDirty();
    }

    // Ponteiro do radar: borda em angulo 0 e rastro nos angulos negativos
    // (fica atras quando o sprite gira no sentido horario).
    function sweepBitmap(size, def) {
        var bitmap = new Bitmap(size, size);
        var ctx = bitmap._context;
        var c = size / 2;
        var r = size / 2 - 8;
        for (var i = 0; i < 14; i++) {
            ctx.beginPath();
            ctx.moveTo(c, c);
            ctx.arc(c, c, r, -(i + 1) * 0.08, -i * 0.08);
            ctx.closePath();
            ctx.fillStyle = rgba(def, (0.34 * (1 - i / 14)).toFixed(3));
            ctx.fill();
        }
        ctx.strokeStyle = def.color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(c, c);
        ctx.lineTo(c + r, c);
        ctx.stroke();
        bitmap._setDirty();
        return bitmap;
    }

    //=========================================================================
    // Sprite_DTBattleTransition — saida do mapa (painel de alerta)
    //=========================================================================

    function Sprite_DTBattleTransition() {
        this.initialize.apply(this, arguments);
    }

    Sprite_DTBattleTransition.prototype = Object.create(Sprite.prototype);
    Sprite_DTBattleTransition.prototype.constructor = Sprite_DTBattleTransition;

    Sprite_DTBattleTransition.prototype.initialize = function (def, snap) {
        Sprite.prototype.initialize.call(this);
        this._dtDef = def;
        this._dtSnap = snap;
        this._dtBitmaps = [snap];
        this._dtW = snap.width;
        this._dtH = snap.height;
        this._dtTick = 0;
        this._dtBroken = false;
        this._dtSawBlack = false;
        this._dtIdle = 0;
        this._dtHold = 0;
        this._dtRelease = 0;
        this._dtPct = -1;
        this._dtWaveAt = def.glitch > 0 ? def.glitch : (def.waveAt === undefined ? 4 : def.waveAt);
        this._dtWave = def.wave || WAVE_FRAMES;
        this._dtCorner = gridOrigin(def);
        this._dtPanelAt = this._dtWaveAt + 18;
        // Sem painel (fim da batalha, troca de mapa) basta a onda inteira
        // acabar.
        var hasPanel = def.panel !== false;
        var minDuration = hasPanel ? this._dtPanelAt + PANEL_ENTER + 16 :
            this._dtWaveAt + this._dtWave + 4 + CELL_LIFE + 2;
        this._dtDuration = Math.max(Number(def.duration) || 0, minDuration);
        this._dtBarFrom = this._dtPanelAt + 8;
        this._dtBarTo = this._dtDuration - 8;
        this._dtPanel = null;
        this.createBackdrop();
        if (hasPanel) this.createField();
        this.createCells();
        if (def.glitch > 0) {
            this.createGlitch();
            this.createStripes();
        }
        if (hasPanel) this.createPanel();
        this._dtFlash = this.addSolid(def.flash);
        this._dtFlash.blendMode = Graphics.BLEND_ADD;
        this._dtFlash.opacity = 0;
        this._dtBlack = this.addSolid('#000000');
        this._dtBlack.opacity = 0;
    };

    Sprite_DTBattleTransition.prototype.own = function (bitmap) {
        this._dtBitmaps.push(bitmap);
        return bitmap;
    };

    Sprite_DTBattleTransition.prototype.addSolid = function (color) {
        var sprite = solidSprite(color, this._dtW, this._dtH);
        this.own(sprite.bitmap);
        this.addChild(sprite);
        return sprite;
    };

    Sprite_DTBattleTransition.prototype.createBackdrop = function () {
        var bitmap = this.own(new Bitmap(this._dtW, this._dtH));
        drawBackdrop(bitmap, this._dtDef, this._dtCorner.x, this._dtCorner.y);
        this.addChild(new Sprite(bitmap));
    };

    Sprite_DTBattleTransition.prototype.createField = function () {
        this._dtField = createDigimojiField(this._dtW, this._dtH, this._dtDef);
        if (this._dtField) this.addChild(this._dtField);
    };

    // Blocos do snapshot. O atraso de cada um e a distancia ate o jogador:
    // a onda sai dele e vai ate os cantos. No fim da batalha (converge) ela
    // faz o caminho inverso: das bordas para o centro da tela.
    Sprite_DTBattleTransition.prototype.createCells = function () {
        var def = this._dtDef;
        var w = this._dtW;
        var h = this._dtH;
        // Sem zoom na camada: em escala fracionaria aparecem emendas de 1 px
        // entre os blocos.
        var frameBitmap = this.own(cellFrameBitmap(def));
        var grid = createCellGrid(this._dtSnap, frameBitmap, w, h, this._dtCorner,
            waveOrigin(def, w, h), !!def.converge, this._dtWaveAt, this._dtWave);
        this._dtCells = grid.cells;
        this._dtCellsDone = false;
        this._dtMapLayer = grid.layer;
        this.addChild(grid.layer);
    };

    // Ameaca: o snapshot em faixas que tremem + separacao RGB. Os blocos so
    // aparecem quando o glitch acaba.
    Sprite_DTBattleTransition.prototype.createGlitch = function () {
        var w = this._dtW;
        var h = this._dtH;
        var layer = new Sprite();
        var sliceH = Math.ceil(h / SLICES);
        this._dtSlices = [];
        for (var i = 0; i < SLICES; i++) {
            var top = i * sliceH;
            if (top >= h) break;
            var slice = new Sprite(this._dtSnap);
            slice.setFrame(0, top, w, Math.min(sliceH, h - top));
            slice.y = top;
            layer.addChild(slice);
            this._dtSlices.push(slice);
        }
        this._dtSplitA = new Sprite(this.own(tintedCopy(this._dtSnap, '#ff2040')));
        this._dtSplitB = new Sprite(this.own(tintedCopy(this._dtSnap, '#20e0ff')));
        [this._dtSplitA, this._dtSplitB].forEach(function (sprite) {
            sprite.blendMode = Graphics.BLEND_ADD;
            sprite.opacity = 0;
            layer.addChild(sprite);
        });
        this._dtGlitchLayer = layer;
        this._dtMapLayer.visible = false;
        this.addChild(layer);
    };

    Sprite_DTBattleTransition.prototype.createStripes = function () {
        var info = stripeBitmap(this._dtW, this._dtDef);
        this.own(info.bitmap);
        this._dtStripe = info;
        this._dtStripeTop = new Sprite(info.bitmap);
        this._dtStripeTop.y = -info.height;
        this._dtStripeBottom = new Sprite(info.bitmap);
        this._dtStripeBottom.y = this._dtH;
        this.addChild(this._dtStripeTop);
        this.addChild(this._dtStripeBottom);
    };

    Sprite_DTBattleTransition.prototype.createPanel = function () {
        var def = this._dtDef;
        var loc = plainText($gameMap.displayName());
        var pw = Math.min(560, this._dtW - 48);
        var x0 = 40;
        var tagY = 20;
        var titleY = 42;
        var titleH = 54;
        var locY = 98;
        var labelY = loc ? 122 : 100;
        var barY = labelY + 22;
        var ph = barY + 6 + 22;
        var rb = Math.min(104, ph - 48);
        var rx = pw - 24 - rb;
        var ry = Math.round((ph - rb) / 2);
        var tw = rx - 18 - x0;

        var b = this.own(new Bitmap(pw, ph));
        UI.fillRoundRect(b, 2, 2, pw - 4, ph - 4, 16, 'rgba(8, 16, 34, 0.96)', def.soft, 2);
        UI.drawCorners(b, 7, 7, pw - 14, ph - 14, 14, def.color);
        UI.fillRoundRect(b, 20, 24, 4, ph - 48, 2, def.color, null);
        b.fontSize = 14;
        b.textColor = def.color;
        b.drawText(def.tag, x0 + 14, tagY, tw - 14, 20);
        if (loc) {
            drawCaret(b, x0 + 1, locY + 11, def.color);
            b.fontSize = 15;
            b.textColor = UI.MUTED;
            b.drawText(loc, x0 + 14, locY, tw - 14, 22);
        }
        b.fontSize = 13;
        b.textColor = UI.MUTED;
        b.drawText(def.bar, x0, labelY, tw - 64, 18);
        UI.fillRoundRect(b, x0, barY, tw, 6, 3, 'rgba(255, 255, 255, 0.12)', null);
        drawRadar(b, rx, ry, rb, def);

        var panel = new Sprite(b);
        panel.anchor.x = 0.5;
        panel.anchor.y = 0.5;
        panel.x = this._dtW / 2;
        panel.y = this._dtH / 2;
        panel.opacity = 0;
        var left = -pw / 2;
        var top = -ph / 2;

        // Borda com brilho, pulsando por cima do painel.
        var gb = this.own(new Bitmap(pw, ph));
        gb._context.shadowColor = def.color;
        gb._context.shadowBlur = 14;
        UI.fillRoundRect(gb, 4, 4, pw - 8, ph - 8, 16, null, def.color, 2);
        gb._context.shadowBlur = 0;
        var glow = new Sprite(gb);
        glow.anchor.x = 0.5;
        glow.anchor.y = 0.5;
        glow.blendMode = Graphics.BLEND_ADD;
        panel.addChild(glow);

        var dot = UI.createDotSprite(def.color);
        this.own(dot.bitmap);
        dot.x = left + x0 + 5;
        dot.y = top + tagY + 10;
        panel.addChild(dot);

        var title = new Sprite(this.own(new Bitmap(tw, titleH)));
        title.x = left + x0;
        title.y = top + titleY;
        panel.addChild(title);

        var pct = new Sprite(this.own(new Bitmap(64, 18)));
        pct.x = left + x0 + tw - 64;
        pct.y = top + labelY;
        panel.addChild(pct);

        var fb = this.own(new Bitmap(tw, 6));
        fb.gradientFillRect(0, 0, tw, 6, def.deep, def.color);
        var fill = new Sprite(fb);
        fill.x = left + x0;
        fill.y = top + barY;
        fill.visible = false;
        panel.addChild(fill);

        var tip = UI.createDotSprite('#ffffff');
        this.own(tip.bitmap);
        tip.blendMode = Graphics.BLEND_ADD;
        tip.y = top + barY + 3;
        tip.visible = false;
        panel.addChild(tip);

        var sb = this.own(new Bitmap(pw - 16, 16));
        sb.gradientFillRect(0, 0, sb.width, 8, rgba(def, 0), rgba(def, 0.14), true);
        sb.gradientFillRect(0, 8, sb.width, 8, rgba(def, 0.14), rgba(def, 0), true);
        var scan = new Sprite(sb);
        scan.x = left + 8;
        scan.blendMode = Graphics.BLEND_ADD;
        panel.addChild(scan);

        var sweep = new Sprite(this.own(sweepBitmap(rb, def)));
        sweep.anchor.x = 0.5;
        sweep.anchor.y = 0.5;
        sweep.x = left + rx + rb / 2;
        sweep.y = top + ry + rb / 2;
        sweep.blendMode = Graphics.BLEND_ADD;
        panel.addChild(sweep);

        this._dtBlips = [];
        var blipCount = def.glitch > 0 ? 3 : 2;
        for (var i = 0; i < blipCount; i++) {
            var blip = UI.createDotSprite(def.color);
            this.own(blip.bitmap);
            var angle = Math.random() * Math.PI * 2;
            var radius = (0.3 + Math.random() * 0.5) * (rb / 2 - 8);
            blip.x = sweep.x + Math.cos(angle) * radius;
            blip.y = sweep.y + Math.sin(angle) * radius;
            blip.scale.x = blip.scale.y = def.glitch > 0 ? 1.4 : 1;
            blip.blendMode = Graphics.BLEND_ADD;
            blip.opacity = 0;
            panel.addChild(blip);
            this._dtBlips.push({ sprite: blip, angle: angle });
        }

        this._dtPanel = panel;
        this._dtGlow = glow;
        this._dtDot = dot;
        this._dtTitleSprite = title;
        this._dtPctSprite = pct;
        this._dtFill = fill;
        this._dtTip = tip;
        this._dtBarW = tw;
        this._dtScan = scan;
        this._dtScanTop = top + 6;
        this._dtScanRange = ph - 28;
        this._dtSweep = sweep;
        this.setupTitle(def.title);
        this.addChild(panel);
    };

    // Cada letra aparece como digimoji (uma depois da outra) e trava na letra
    // certa; o espacamento se ajusta para tudo travar antes do fim.
    Sprite_DTBattleTransition.prototype.setupTitle = function (text) {
        var b = this._dtTitleSprite.bitmap;
        var spacing = 5;
        var size = 42;
        var chars = String(text || '').split('');
        var widthAt = function () {
            var total = 0;
            chars.forEach(function (ch) {
                total += b.measureTextWidth(ch);
            });
            return total + spacing * Math.max(0, chars.length - 1);
        };
        b.fontSize = size;
        while (size > 22 && widthAt() > b.width - 4) {
            size -= 2;
            b.fontSize = size;
        }
        var letters = chars.filter(function (ch) {
            return ch !== ' ';
        }).length;
        var step = Math.max(0.6, Math.min(2, (this._dtDuration - 16 - this._dtPanelAt) / Math.max(1, letters)));
        var start = this._dtPanelAt + 4;
        var x = 0;
        var k = 0;
        var end = 0;
        var list = chars.map(function (ch) {
            var w = b.measureTextWidth(ch);
            var c = { ch: ch, x: x, w: w, startAt: 0, lockAt: 0, glyph: -1 };
            x += w + spacing;
            if (ch !== ' ') {
                c.startAt = start + k * step;
                c.lockAt = c.startAt + 6 + randomInt(6);
                end = Math.max(end, c.lockAt);
                k++;
            }
            return c;
        });
        this._dtTitle = { chars: list, size: size, end: end + 4 };
    };

    Sprite_DTBattleTransition.prototype.redrawTitle = function () {
        var def = this._dtDef;
        var t = this._dtTick;
        var info = this._dtTitle;
        var b = this._dtTitleSprite.bitmap;
        var ctx = b._context;
        var h = b.height;
        var glyphs = tintedGlyphs(def.color);
        b.clear();
        b.fontSize = info.size;
        b.outlineColor = 'rgba(2, 8, 20, 0.92)';
        b.outlineWidth = 5;
        info.chars.forEach(function (c) {
            if (c.ch === ' ' || t < c.startAt) return;
            if (t >= c.lockAt) {
                // Acabou de travar: um instante na cor da variante.
                b.textColor = t < c.lockAt + 3 ? def.color : '#ffffff';
                ctx.shadowColor = def.glow;
                ctx.shadowBlur = 14;
                b.drawText(c.ch, c.x - 6, 0, c.w + 12, h, 'center');
                ctx.shadowBlur = 0;
            } else if (glyphs) {
                if (c.glyph < 0 || t % 2 === 0) c.glyph = randomInt(glyphs.count);
                var dh = info.size * 1.05;
                var dw = dh * glyphs.cw / glyphs.ch;
                b.blt(glyphs.bitmap, c.glyph * glyphs.cw, 0, glyphs.cw, glyphs.ch,
                    c.x + (c.w - dw) / 2, (h - dh) / 2, dw, dh);
            } else {
                b.textColor = def.color;
                b.drawText(HEX.charAt(randomInt(HEX.length)), c.x - 6, 0, c.w + 12, h, 'center');
            }
        });
    };

    Sprite_DTBattleTransition.prototype.isBusy = function () {
        return !this._dtBroken && this._dtTick < this._dtDuration;
    };

    Sprite_DTBattleTransition.prototype.isFinished = function () {
        return this._dtRelease >= RELEASE_FRAMES;
    };

    Sprite_DTBattleTransition.prototype.update = function () {
        try {
            if (!this._dtBroken) {
                Sprite.prototype.update.call(this);
                this._dtTick++;
                this.updateGlitch();
                this.updateCells();
                this.updatePanel();
                this.updateFlash();
                this.updateBlack();
            }
            this.updateRelease();
        } catch (e) {
            console.error('DT_BattleTransition: efeito interrompido.', e);
            this.breakDown();
        }
    };

    // Falha no meio: tela preta e o evento segue (o fade e a transferencia
    // acontecem por baixo como sempre).
    Sprite_DTBattleTransition.prototype.breakDown = function () {
        this._dtBroken = true;
        this.children.forEach(function (child) {
            child.visible = false;
        });
        this._dtBlack.visible = true;
        this._dtBlack.opacity = 255;
    };

    Sprite_DTBattleTransition.prototype.updateGlitch = function () {
        var g = this._dtDef.glitch;
        if (!g) return;
        var t = this._dtTick;
        if (t < g) {
            var p = t / g;
            var amp = 3 + 34 * p;
            this._dtSlices.forEach(function (slice) {
                if (Math.random() < 0.25 + 0.5 * p) {
                    slice.x = (Math.random() - 0.5) * amp * (Math.random() < 0.15 ? 2.5 : 1);
                } else {
                    slice.x *= 0.5;
                }
            });
            var split = 2 + 6 * p;
            // Fracas: as duas copias somadas clareiam a imagem inteira.
            this._dtSplitA.opacity = 25 + 55 * p;
            this._dtSplitA.x = -split + (Math.random() - 0.5) * 3;
            this._dtSplitB.opacity = 15 + 30 * p;
            this._dtSplitB.x = split + (Math.random() - 0.5) * 3;
            this._dtGlitchLayer.y = (Math.random() - 0.5) * 6 * p;
        } else if (this._dtGlitchLayer.visible) {
            this._dtGlitchLayer.visible = false;
            this._dtMapLayer.visible = true;
        }
        var info = this._dtStripe;
        var e = ease((t - 2) / 12);
        var shift = (t * 2) % info.period;
        this._dtStripeTop.y = -info.height * (1 - e);
        this._dtStripeTop.x = -shift;
        this._dtStripeBottom.y = this._dtH - info.height * e;
        this._dtStripeBottom.x = shift - info.period;
    };

    Sprite_DTBattleTransition.prototype.updateCells = function () {
        if (this._dtCellsDone) return;
        if (updateCellGrid(this._dtCells, this._dtTick) === 0) this._dtCellsDone = true;
    };

    Sprite_DTBattleTransition.prototype.updatePanel = function () {
        var def = this._dtDef;
        var t = this._dtTick;
        if (!this._dtPanel || t < this._dtPanelAt) return;
        var panel = this._dtPanel;
        var e = ease((t - this._dtPanelAt) / PANEL_ENTER);
        panel.opacity = 255 * e;
        panel.scale.x = panel.scale.y = 0.94 + 0.06 * e;
        panel.y = this._dtH / 2 + 14 * (1 - e);
        panel.x = this._dtW / 2 + (def.glitch > 0 && t % 23 < 2 ? randomInt(7) - 3 : 0);
        var pulse = def.glitch > 0 ? Math.abs(Math.sin(t / 5)) : (Math.sin(t / 10) + 1) / 2;
        this._dtGlow.opacity = 40 + 120 * pulse;
        this._dtDot.opacity = 110 + (Math.sin(t / 4) + 1) / 2 * 145;
        if (t <= this._dtTitle.end) this.redrawTitle();
        this.updateBar();
        var c = ((t - this._dtPanelAt) % 50) / 50;
        this._dtScan.y = this._dtScanTop + c * this._dtScanRange;
        this._dtScan.opacity = 255 * Math.sin(c * Math.PI);
        this.updateRadar();
    };

    Sprite_DTBattleTransition.prototype.updateBar = function () {
        var t = this._dtTick;
        var p = easeInOut((t - this._dtBarFrom) / (this._dtBarTo - this._dtBarFrom));
        var fw = Math.round(this._dtBarW * p);
        var fill = this._dtFill;
        fill.visible = fw >= 2;
        if (fill.visible) fill.setFrame(0, 0, fw, 6);
        var tip = this._dtTip;
        tip.visible = fw >= 2 && p < 1;
        tip.x = fill.x + fw;
        tip.opacity = 160 + (Math.sin(t / 3) + 1) / 2 * 95;
        var pct = Math.round(p * 100);
        if (pct === this._dtPct) return;
        this._dtPct = pct;
        var b = this._dtPctSprite.bitmap;
        b.clear();
        b.fontSize = 13;
        b.textColor = this._dtDef.color;
        b.drawText(pct + '%', 0, 0, b.width, b.height, 'right');
    };

    // O ponteiro gira; um ponto acende quando o ponteiro passa por ele.
    Sprite_DTBattleTransition.prototype.updateRadar = function () {
        var sweep = this._dtSweep;
        var full = Math.PI * 2;
        sweep.rotation = (sweep.rotation + 0.14) % full;
        this._dtBlips.forEach(function (blip) {
            var diff = (sweep.rotation - blip.angle + full * 2) % full;
            if (diff < 0.15) {
                blip.sprite.opacity = 255;
            } else {
                blip.sprite.opacity -= 10;
            }
        });
    };

    Sprite_DTBattleTransition.prototype.updateFlash = function () {
        var t = this._dtTick;
        var g = this._dtDef.glitch;
        var k = t <= 8 ? 1 - t / 8 : 0;
        if (g > 0 && t >= g && t <= g + 8) k = Math.max(k, 1 - (t - g) / 8);
        var power = this._dtDef.flashPower === undefined ? 1 : this._dtDef.flashPower;
        this._dtFlash.opacity = 150 * k * power;
    };

    // A camada preta acompanha o brilho para o painel apagar junto com o
    // Apagar Tela do evento.
    Sprite_DTBattleTransition.prototype.updateBlack = function () {
        this._dtBlack.opacity = blackOpacity();
    };

    // Os eventos sempre apagam a tela e transferem (no maximo com um Esperar
    // antes do Apagar Tela). Se a tela voltar a clarear no mesmo mapa, o
    // evento acabar ou a tela nao comecar a escurecer em 3 s, o efeito sai.
    Sprite_DTBattleTransition.prototype.updateRelease = function () {
        // Troca de mapa: a cena termina logo depois, com a tela coberta.
        if (this.isBusy() || this._dtDef === VARIANTS.map) return;
        if (this._dtRelease > 0) {
            this._dtRelease++;
            this.opacity = 255 * (1 - this._dtRelease / RELEASE_FRAMES);
            return;
        }
        var brightness = $gameScreen.brightness();
        if (brightness <= 0) this._dtSawBlack = true;
        this._dtIdle = $gameMap.isEventRunning() ? 0 : this._dtIdle + 1;
        this._dtHold = brightness < 255 ? 0 : this._dtHold + 1;
        if ((this._dtSawBlack && brightness > 0) || this._dtIdle > 30 || this._dtHold > HOLD_LIMIT) {
            this._dtRelease = 1;
        }
    };

    Sprite_DTBattleTransition.prototype.destroyBitmaps = function () {
        this._dtBitmaps.forEach(destroyBitmap);
        this._dtBitmaps = [];
        this._dtSnap = null;
    };

    //=========================================================================
    // Sprite_DTBattleArrival — chegada no mapa de batalha
    //=========================================================================

    function Sprite_DTBattleArrival() {
        this.initialize.apply(this, arguments);
    }

    Sprite_DTBattleArrival.prototype = Object.create(Sprite.prototype);
    Sprite_DTBattleArrival.prototype.constructor = Sprite_DTBattleArrival;

    Sprite_DTBattleArrival.prototype.initialize = function (variant) {
        Sprite.prototype.initialize.call(this);
        this._dtVariant = VARIANTS[variant] ? variant : 'encounter';
        this._dtDef = VARIANTS[this._dtVariant];
        this._dtBitmaps = [];
        this._dtTick = 0;
        this._dtStarted = false;
        this.visible = false;
    };

    Sprite_DTBattleArrival.prototype.own = function (bitmap) {
        this._dtBitmaps.push(bitmap);
        return bitmap;
    };

    // Montado so quando o fade-in comeca, com a camera ja na posicao final
    // (a grade fica alinhada aos tiles).
    Sprite_DTBattleArrival.prototype.build = function () {
        var def = this._dtDef;
        var w = Graphics.width;
        var h = Graphics.height;
        var tw = $gameMap.tileWidth();
        var th = $gameMap.tileHeight();
        var ox = -Math.round(($gameMap.displayX() % 1) * tw);
        var oy = -Math.round(($gameMap.displayY() % 1) * th);
        var x;
        var y;
        this._dtW = w;
        this._dtH = h;

        var cb = this.own(new Bitmap(w, h));
        cb.fillAll('rgb(4, 9, 20)');
        for (x = ox; x < w; x += tw) cb.fillRect(x, 0, 1, h, rgba(def, 0.16));
        for (y = oy; y < h; y += th) cb.fillRect(0, y, w, 1, rgba(def, 0.16));
        for (y = 0; y < h; y += 4) cb.fillRect(0, y, w, 1, rgba(def, 0.03));
        this._dtCover = new Sprite(cb);

        var gb = this.own(new Bitmap(w, h));
        for (x = ox; x < w; x += tw) gb.fillRect(x, 0, 1, h, rgba(def, 0.5));
        for (y = oy; y < h; y += th) gb.fillRect(0, y, w, 1, rgba(def, 0.5));
        for (x = ox; x < w; x += tw) {
            for (y = oy; y < h; y += th) gb.fillRect(x - 1, y - 1, 3, 3, def.color);
        }
        this._dtGrid = new Sprite(gb);
        this._dtGrid.visible = false;

        var bb = this.own(new Bitmap(w, 40));
        bb.gradientFillRect(0, 0, w, 34, rgba(def, 0), rgba(def, 0.3), true);
        bb.fillRect(0, 34, w, 2, def.color);
        bb.gradientFillRect(0, 36, w, 4, rgba(def, 0.5), rgba(def, 0), true);
        this._dtBand = new Sprite(bb);
        this._dtBand.blendMode = Graphics.BLEND_ADD;

        this.addChild(this._dtCover);
        this.addChild(this._dtGrid);
        this.addChild(this._dtBand);
        this.createChip();
    };

    Sprite_DTBattleArrival.prototype.createChip = function () {
        var def = this._dtDef;
        var text = arrivalText(def);
        if (!text) return;
        var measure = new Bitmap(1, 1);
        measure.fontSize = 14;
        var cw = Math.min(Math.ceil(measure.measureTextWidth(text)) + 46, this._dtW - 32);
        destroyBitmap(measure);
        var chh = 30;
        var b = this.own(new Bitmap(cw, chh));
        UI.fillRoundRect(b, 1, 1, cw - 2, chh - 2, 14, 'rgba(8, 16, 34, 0.94)', def.soft, 1.5);
        b.fontSize = 14;
        b.textColor = def.color;
        b.drawText(text, 30, 0, cw - 40, chh);
        var chip = new Sprite(b);
        chip.x = Math.round((this._dtW - cw) / 2);
        chip.opacity = 0;
        var dot = UI.createDotSprite(def.color);
        this.own(dot.bitmap);
        dot.x = 17;
        dot.y = chh / 2;
        chip.addChild(dot);
        this._dtChip = chip;
        this._dtChipDot = dot;
        this.addChild(chip);
    };

    Sprite_DTBattleArrival.prototype.isFinished = function () {
        return this._dtTick >= ARRIVAL_END;
    };

    Sprite_DTBattleArrival.prototype.update = function () {
        if (this.isFinished()) return;
        try {
            if (!this._dtStarted) {
                if ($gameScreen.brightness() <= 0) return;
                this.build();
                this._dtStarted = true;
                this.visible = true;
            }
            Sprite.prototype.update.call(this);
            this._dtTick++;
            this.updateSweep();
            this.updateChip();
        } catch (e) {
            console.error('DT_BattleTransition: chegada interrompida.', e);
            this.visible = false;
            this._dtTick = ARRIVAL_END;
        }
    };

    Sprite_DTBattleArrival.prototype.updateSweep = function () {
        var t = this._dtTick;
        var w = this._dtW;
        var h = this._dtH;
        var bandY = Math.round(h * easeInOut(t / ARRIVAL_SWEEP));
        var cover = this._dtCover;
        cover.visible = bandY < h;
        if (cover.visible) {
            cover.setFrame(0, bandY, w, h - bandY);
            cover.y = bandY;
        }
        var grid = this._dtGrid;
        grid.visible = bandY > 0;
        if (grid.visible) grid.setFrame(0, 0, w, bandY);
        grid.opacity = 200 * (1 - clamp01((t - 4) / (ARRIVAL_SWEEP + 12)));
        this._dtBand.y = bandY - 36;
        this._dtBand.opacity = t <= ARRIVAL_SWEEP ? 255 : 255 * (1 - (t - ARRIVAL_SWEEP) / 8);
    };

    Sprite_DTBattleArrival.prototype.updateChip = function () {
        var chip = this._dtChip;
        if (!chip) return;
        var t = this._dtTick;
        var fadeIn = ease((t - 4) / 10);
        var fadeOut = 1 - clamp01((t - 52) / 16);
        chip.opacity = 255 * Math.min(fadeIn, fadeOut);
        chip.y = 14 - 10 * (1 - fadeIn);
        this._dtChipDot.opacity = 110 + (Math.sin(t / 4) + 1) / 2 * 145;
    };

    Sprite_DTBattleArrival.prototype.destroyBitmaps = function () {
        this._dtBitmaps.forEach(destroyBitmap);
        this._dtBitmaps = [];
    };

    //=========================================================================
    // Sprite_DTMapArrival — chegada da troca de mapa comum
    //=========================================================================

    // Nasce cobrindo a tela com o mesmo fundo do fim da saida, em blocos
    // alinhados aos tiles; a onda abre os blocos e revela o mapa (ao vivo).
    function Sprite_DTMapArrival() {
        this.initialize.apply(this, arguments);
    }

    Sprite_DTMapArrival.prototype = Object.create(Sprite.prototype);
    Sprite_DTMapArrival.prototype.constructor = Sprite_DTMapArrival;

    Sprite_DTMapArrival.prototype.initialize = function (def) {
        Sprite.prototype.initialize.call(this);
        this._dtDef = def;
        this._dtBitmaps = [];
        this._dtTick = 0;
        this._dtDone = false;
        this._dtW = Graphics.width;
        this._dtH = Graphics.height;
        this._dtWave = def.wave || WAVE_FRAMES;
        var corner = gridOrigin(def);
        var back = this.own(new Bitmap(this._dtW, this._dtH));
        drawBackdrop(back, def, corner.x, corner.y);
        var frameBitmap = this.own(cellFrameBitmap(def));
        // Na saida das bordas para o centro, a chegada abre do centro para
        // as bordas; senao, do jogador para fora, como a saida.
        var grid = createCellGrid(back, frameBitmap, this._dtW, this._dtH, corner,
            waveOrigin(def, this._dtW, this._dtH), false, MAP_ARRIVAL_AT, this._dtWave);
        this._dtCells = grid.cells;
        this.addChild(grid.layer);
        var black = solidSprite('#000000', this._dtW, this._dtH);
        this.own(black.bitmap);
        this._dtBlack = black;
        this.addChild(black);
        this._dtBlack.opacity = blackOpacity();
    };

    Sprite_DTMapArrival.prototype.own = function (bitmap) {
        this._dtBitmaps.push(bitmap);
        return bitmap;
    };

    Sprite_DTMapArrival.prototype.isFinished = function () {
        return this._dtDone;
    };

    // Enquanto true, o nome do mapa (DT_MapName) espera.
    Sprite_DTMapArrival.prototype.isCovering = function () {
        return !this._dtDone && this._dtTick < MAP_ARRIVAL_AT + this._dtWave * 0.7;
    };

    Sprite_DTMapArrival.prototype.update = function () {
        if (this._dtDone) return;
        try {
            Sprite.prototype.update.call(this);
            this._dtTick++;
            if (updateCellGrid(this._dtCells, this._dtTick) === 0) this._dtDone = true;
            this._dtBlack.opacity = blackOpacity();
        } catch (e) {
            console.error('DT_BattleTransition: chegada da troca de mapa interrompida.', e);
            this.visible = false;
            this._dtDone = true;
        }
    };

    Sprite_DTMapArrival.prototype.destroyBitmaps = function () {
        this._dtBitmaps.forEach(destroyBitmap);
        this._dtBitmaps = [];
    };

    //=========================================================================
    // Comandos de plugin e espera do evento
    //=========================================================================

    var _current = null;

    function isBusy() {
        if (!_current || _current.parent !== SceneManager._scene) return false;
        return _current.isBusy();
    }

    function startDeparture(variantKey) {
        var scene = SceneManager._scene;
        var def = VARIANTS[variantKey];
        if (!def || !(scene instanceof Scene_Map) || scene._dtTransition) return false;
        var layer = scene._windowLayer;
        try {
            // Sem janelas no snapshot (a caixa de mensagem pode estar fechando).
            if (layer) layer.visible = false;
            var sprite = new Sprite_DTBattleTransition(def, SceneManager.snap());
            scene._dtTransition = sprite;
            scene.addChild(sprite);
            _current = sprite;
        } catch (e) {
            console.error('DT_BattleTransition: nao foi possivel iniciar a transicao.', e);
            if (layer) layer.visible = true;
            return false;
        }
        if (_startSe) AudioManager.playSe({ name: _startSe, volume: 90, pitch: 100, pan: 0 });
        $gameTemp._dtArrival = { mapId: $gameMap.mapId(), variant: variantKey };
        return true;
    }

    function disposeDeparture(scene) {
        var sprite = scene._dtTransition;
        if (!sprite) return;
        scene._dtTransition = null;
        if (_current === sprite) _current = null;
        // Primeiro sai da arvore, depois os bitmaps sao destruidos.
        if (sprite.parent) sprite.parent.removeChild(sprite);
        sprite.destroyBitmaps();
        if (scene._windowLayer) scene._windowLayer.visible = true;
    }

    function disposeArrival(scene) {
        var sprite = scene._dtArrival;
        if (!sprite) return;
        scene._dtArrival = null;
        if (sprite.parent) sprite.parent.removeChild(sprite);
        sprite.destroyBitmaps();
    }

    //=========================================================================
    // Troca de mapa comum
    //=========================================================================

    function isMapFade() {
        var type = $gamePlayer.fadeType();
        return type === 0 || type === 1;
    }

    // Fade preto/branco com a tela clara e nenhuma outra animacao cobrindo
    // (batalha, Digiwarp). Com a tela apagada antes, o fade nem aparece.
    function canPlayMapDeparture(scene) {
        if (!_mapOn || !isMapFade() || $gameScreen.brightness() <= 0) return false;
        if (_mapSwitch > 0 && $gameSwitches.value(_mapSwitch)) return false;
        if (scene._dtTransition || scene._dtWarpFx || scene._dtLoadArrival) return false;
        return !scene._fadeSprite || scene._fadeSprite.opacity <= 0;
    }

    function startMapDeparture(scene) {
        var layer = scene._windowLayer;
        try {
            if (layer) layer.visible = false;
            var sprite = new Sprite_DTBattleTransition(VARIANTS.map, SceneManager.snap());
            scene._dtTransition = sprite;
            scene.addChild(sprite);
        } catch (e) {
            console.error('DT_BattleTransition: nao foi possivel iniciar a troca de mapa.', e);
            if (layer) layer.visible = true;
            return false;
        }
        if (_mapSe) AudioManager.playSe({ name: _mapSe, volume: 90, pitch: 100, pan: 0 });
        $gameTemp._dtMapArrival = true;
        return true;
    }

    function startMapArrival(scene) {
        try {
            scene._dtMapArrival = new Sprite_DTMapArrival(VARIANTS.map);
            scene.addChild(scene._dtMapArrival);
            return true;
        } catch (e) {
            console.error('DT_BattleTransition: nao foi possivel iniciar a chegada da troca de mapa.', e);
            scene._dtMapArrival = null;
            return false;
        }
    }

    function disposeMapArrival(scene) {
        var sprite = scene._dtMapArrival;
        if (!sprite) return;
        scene._dtMapArrival = null;
        if (sprite.parent) sprite.parent.removeChild(sprite);
        sprite.destroyBitmaps();
    }

    // A saida no lugar do fade-out: a cena fica ocupada (isBusy) ate a onda
    // cobrir a tela.
    var _Scene_Map_fadeOutForTransfer = Scene_Map.prototype.fadeOutForTransfer;
    Scene_Map.prototype.fadeOutForTransfer = function () {
        if (canPlayMapDeparture(this) && startMapDeparture(this)) return;
        _Scene_Map_fadeOutForTransfer.call(this);
    };

    // A chegada no lugar do fade-in, so depois de uma saida com blocos (o
    // load e as outras transicoes continuam como estao).
    var _Scene_Map_fadeInForTransfer = Scene_Map.prototype.fadeInForTransfer;
    Scene_Map.prototype.fadeInForTransfer = function () {
        var pending = $gameTemp._dtMapArrival;
        $gameTemp._dtMapArrival = false;
        if (pending && isMapFade() && $gameScreen.brightness() > 0 && !$gameTemp._dtArrival &&
            startMapArrival(this)) {
            return;
        }
        _Scene_Map_fadeInForTransfer.call(this);
    };

    var _Scene_Map_isBusy = Scene_Map.prototype.isBusy;
    Scene_Map.prototype.isBusy = function () {
        var fx = this._dtTransition;
        if (fx && fx._dtDef === VARIANTS.map && fx.isBusy()) return true;
        return _Scene_Map_isBusy.call(this);
    };

    var _Game_Interpreter_pluginCommand = Game_Interpreter.prototype.pluginCommand;
    Game_Interpreter.prototype.pluginCommand = function (command, args) {
        var variant = COMMANDS[command];
        if (variant && !_classic) {
            if (startDeparture(variant)) this.setWaitMode('dtBattleTransition');
            return;
        }
        _Game_Interpreter_pluginCommand.call(this, command, args);
    };

    // Fim de batalha: Apagar Tela seguido (ate alguns comandos depois) de
    // "SRPGBattle End" e depois de uma transferencia. Na derrota vem o Fim de
    // Jogo (353) no lugar da transferencia.
    function isBattleEndFade(list, index) {
        if (!list || !$gameSystem.isSRPGMode || !$gameSystem.isSRPGMode()) return false;
        var indent = list[index].indent;
        var ended = false;
        for (var i = index + 1; i < list.length && i <= index + 30; i++) {
            var cmd = list[i];
            if (cmd.indent < indent) return false;
            if (cmd.indent > indent) continue;
            if (cmd.code === 0 || cmd.code === 222 || cmd.code === 353) return false;
            if (!ended) {
                if (cmd.code === 356 && /^SRPGBattle\s+End\b/i.test(cmd.parameters[0])) {
                    ended = true;
                } else if (cmd.code === 201 || cmd.code === 101 || i > index + 8) {
                    return false;
                }
            } else if (cmd.code === 201) {
                return true;
            }
        }
        return false;
    }

    // A animacao toca no lugar do Apagar Tela; quando acaba, o mesmo comando
    // roda de novo (marcado) e apaga a tela como sempre.
    var _Game_Interpreter_command221 = Game_Interpreter.prototype.command221;
    Game_Interpreter.prototype.command221 = function () {
        if (!$gameMessage.isBusy()) {
            if (this._dtFinishList === this._list && this._dtFinishIndex === this._index) {
                this._dtFinishList = null;
                this._dtFinishIndex = -1;
            } else if (_finishOn && !_classic && isBattleEndFade(this._list, this._index) &&
                startDeparture('finish')) {
                this._dtFinishList = this._list;
                this._dtFinishIndex = this._index;
                this.setWaitMode('dtBattleTransition');
                return false;
            }
        }
        return _Game_Interpreter_command221.call(this);
    };

    var _Game_Interpreter_updateWaitMode = Game_Interpreter.prototype.updateWaitMode;
    Game_Interpreter.prototype.updateWaitMode = function () {
        if (this._waitMode === 'dtBattleTransition') {
            if (isBusy()) return true;
            this._waitMode = '';
            return false;
        }
        return _Game_Interpreter_updateWaitMode.call(this);
    };

    //=========================================================================
    // Scene_Map
    //=========================================================================

    var _Scene_Map_start = Scene_Map.prototype.start;
    Scene_Map.prototype.start = function () {
        _Scene_Map_start.call(this);
        var pending = $gameTemp._dtArrival;
        if (!pending) return;
        $gameTemp._dtArrival = null;
        if (!_arrivalOn) return;
        // O fim da batalha pode voltar para o proprio mapa: basta ter havido
        // transferencia.
        if (pending.variant === 'finish' ? !this._transfer : pending.mapId === $gameMap.mapId()) return;
        this._dtArrival = new Sprite_DTBattleArrival(pending.variant);
        this.addChild(this._dtArrival);
    };

    // Os efeitos terminados saem aqui, fora do updateChildren da cena (tirar
    // um filho durante aquele forEach pularia o update do proximo).
    var _Scene_Map_update = Scene_Map.prototype.update;
    Scene_Map.prototype.update = function () {
        _Scene_Map_update.call(this);
        if (this._dtTransition && this._dtTransition.isFinished()) disposeDeparture(this);
        if (this._dtArrival && this._dtArrival.isFinished()) disposeArrival(this);
        var mapArrival = this._dtMapArrival;
        if (mapArrival) {
            if (mapArrival.isFinished()) {
                disposeMapArrival(this);
            } else if (!mapArrival._dtRaised) {
                // Por cima do que outros plugins criaram depois do fade-in.
                mapArrival._dtRaised = true;
                this.removeChild(mapArrival);
                this.addChild(mapArrival);
            }
        }
    };

    var _Scene_Map_terminate = Scene_Map.prototype.terminate;
    Scene_Map.prototype.terminate = function () {
        // Outra transferencia com a tela ainda escura: a chegada vai junto.
        var arrival = this._dtArrival;
        if (arrival && !arrival._dtStarted && $gamePlayer.isTransferring()) {
            $gameTemp._dtArrival = { mapId: -1, variant: arrival._dtVariant };
        }
        disposeDeparture(this);
        disposeArrival(this);
        disposeMapArrival(this);
        _Scene_Map_terminate.call(this);
    };

    window.DTBattleTransition = {
        play: function (variant) {
            return startDeparture(VARIANTS[variant] ? variant : 'encounter');
        },
        isBusy: isBusy,
        // Chegada da troca de mapa cobrindo a tela (o DT_MapName espera).
        isCovering: function () {
            var scene = SceneManager._scene;
            var fx = scene instanceof Scene_Map ? scene._dtMapArrival : null;
            return !!fx && fx.isCovering();
        },
        variants: VARIANTS
    };
})();
