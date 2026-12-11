//=============================================================================
// MPP_DigitalTransition.js
//=============================================================================
// Plugin standalone (sem dependência do MPP_EncounterEffect).
//
// Comandos de plugin (MV):
//
//   DigitalEffPlay
//     Tela se fragmenta em blocos que sobem para fora da tela, estilo
//     "upload de dados". O intérprete aguarda o fim antes de continuar.
//
//   DigitalGlitchPlay
//     Fase de glitch isolada: blocos saltam aleatoriamente com tremor de
//     tela crescente e overlay vermelho (≈70 frames).
//
//   DigitalDissolvePlay
//     Fase de dissolve isolada: blocos desaparecem em ordem aleatória
//     com fade-out suave (≈70 frames).
//
//   DigitalBossPlay
//     Combo completo: Glitch (≈70 frames) → Dissolve (≈70 frames).
//
//   Todos aguardam o fim antes de continuar o intérprete.
//=============================================================================

(() => {
    'use strict';

    // --- Parâmetros do efeito ---
    const CELL         = 32;    // tamanho de cada bloco em pixels
    const SWEEP_FRAMES = 30;    // frames para a linha de varredura cruzar a tela
    const BASE_SPEED   = 1.5;   // velocidade inicial dos blocos (px/frame)
    const SPEED_RAND   = 1.0;   // variação aleatória da velocidade inicial
    const ACCEL        = 0.18;  // aceleração por frame (blocos ficam mais rápidos)
    const TINT_CHANCE  = 0.55;  // fração dos blocos que recebem coloração digital
    const TINT_ALPHA   = 0.35;  // intensidade da coloração (composição 'screen')
    const COLORS       = ['#00FFFF', '#00FF88', '#4499FF', '#AAFFEE'];

    // --- Estado interno ---
    let _active     = false;
    let _snap       = null;
    let _sprite     = null;
    let _squares    = [];
    let _sweepFrame = 0;

    // -------------------------------------------------------------------------
    // DataSquare — modelo de cada bloco da grade
    // -------------------------------------------------------------------------
    function DataSquare(col, row, screenW, screenH) {
        // Blocos da borda direita/inferior podem ser menores que CELL
        this.srcX  = col * CELL;
        this.srcY  = row * CELL;
        this.cellW = Math.min(CELL, screenW - this.srcX);
        this.cellH = Math.min(CELL, screenH - this.srcY);
        this.drawY = this.srcY;
        this.speed = BASE_SPEED + Math.random() * SPEED_RAND;
        this.active  = false;
        this.done    = false;
        this.hasTint = Math.random() < TINT_CHANCE;
        this.tint    = COLORS[Math.floor(Math.random() * COLORS.length)];
    }

    // -------------------------------------------------------------------------
    // triggerEffect — captura tela, monta grade, cria sprite de destino
    // -------------------------------------------------------------------------
    function triggerEffect() {
        if (_active) return;

        const scene   = SceneManager._scene;
        const screenW = Graphics.width;
        const screenH = Graphics.height;

        _snap = SceneManager.snap();

        const cols = Math.ceil(screenW / CELL);
        const rows = Math.ceil(screenH / CELL);
        _squares = [];
        for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
                _squares.push(new DataSquare(c, r, screenW, screenH));
            }
        }

        const bmp = new Bitmap(screenW, screenH);
        _sprite = new Sprite(bmp);
        scene.addChild(_sprite);

        if (scene._windowLayer) scene._windowLayer.visible = false;

        _sweepFrame = 0;
        _active     = true;
    }

    // -------------------------------------------------------------------------
    // updateEffect — chamado a cada frame para atualizar e redesenhar
    // -------------------------------------------------------------------------
    function updateEffect() {
        if (!_active) return;

        const screenW  = Graphics.width;
        const screenH  = Graphics.height;
        const snapCvs  = _snap._canvas; // canvas com os pixels da captura de tela

        // Posição da linha de varredura (começa embaixo, sobe até o topo)
        _sweepFrame++;
        const progress = Math.min(_sweepFrame / SWEEP_FRAMES, 1.0);
        const sweepY   = Math.floor(screenH * (1.0 - progress));

        // Ativa blocos conforme a linha de varredura os alcança (de baixo para cima)
        for (const sq of _squares) {
            if (!sq.active && !sq.done && sweepY <= sq.srcY) {
                sq.active = true;
            }
            if (sq.active && !sq.done) {
                sq.speed += ACCEL;
                sq.drawY -= sq.speed;
                if (sq.drawY + sq.cellH < 0) sq.done = true;
            }
        }

        // --- Composição do frame ---
        const bmp = _sprite.bitmap;
        const ctx = bmp._context; // getter retorna __context (criado em new Bitmap)

        // 1. Imagem original completa (base visível acima da linha de varredura)
        ctx.drawImage(snapCvs, 0, 0, screenW, screenH);

        // 2. Zona varrida: preto cobre da linha até o fundo da tela.
        //    sweepY vai de screenH (baixo) até 0 (topo), então a área preta
        //    começa pequena no rodapé e cresce conforme a varredura sobe.
        if (sweepY < screenH) {
            ctx.fillStyle = '#000000';
            ctx.fillRect(0, sweepY, screenW, screenH - sweepY);
        }

        // 3. Blocos subindo na zona preta (pixels originais deslocados + tint digital)
        for (const sq of _squares) {
            if (!sq.active || sq.done) continue;
            ctx.drawImage(snapCvs,
                sq.srcX, sq.srcY, sq.cellW, sq.cellH,
                sq.srcX, sq.drawY, sq.cellW, sq.cellH);
            if (sq.hasTint) {
                ctx.globalCompositeOperation = 'screen';
                ctx.globalAlpha  = TINT_ALPHA;
                ctx.fillStyle    = sq.tint;
                ctx.fillRect(sq.srcX, sq.drawY, sq.cellW, sq.cellH);
                ctx.globalCompositeOperation = 'source-over';
                ctx.globalAlpha  = 1.0;
            }
        }

        // 4. Linha de varredura: núcleo branco + brilho cyan na zona preta (abaixo)
        if (sweepY > 0 && sweepY < screenH) {
            ctx.fillStyle  = '#FFFFFF';
            ctx.globalAlpha = 0.92;
            ctx.fillRect(0, sweepY, screenW, 2);
            ctx.fillStyle  = '#00FFFF';
            ctx.globalAlpha = 0.40;
            ctx.fillRect(0, sweepY + 2, screenW, 5);
            ctx.globalAlpha = 1.0;
        }

        // Notifica o WebGL para reupar os pixels que acabamos de desenhar no canvas
        bmp._setDirty();
        if (bmp.__baseTexture) bmp.__baseTexture.update();

        // Efeito termina quando todos os blocos saíram pela borda superior
        if (_sweepFrame > SWEEP_FRAMES && _squares.every(sq => sq.done)) {
            _active = false;
        }
    }

    // -------------------------------------------------------------------------
    // cleanupEffect — libera memória ao encerrar a cena
    // -------------------------------------------------------------------------
    function cleanupEffect(scene) {
        if (_sprite) {
            if (_sprite.parent) _sprite.parent.removeChild(_sprite);
            _sprite = null;
        }
        if (_snap) {
            _snap.destroy();
            _snap = null;
        }
        _squares = [];
        if (scene && scene._windowLayer) scene._windowLayer.visible = true;
    }

    // =========================================================================
    // BOSS BATTLE TRANSITION  —  DigitalBossPlay
    // =========================================================================
    // Fase 1 – Glitch/Scramble: blocos saltam para posições aleatórias com
    //   tremor de tela crescente e tint vermelho/laranja.
    // Fase 2 – Dissolve aleatório: cada bloco tem um frame de morte sorteado;
    //   pisca com sua cor antes de sumir, revelando o preto por baixo.
    // Final: flash branco para cortar para a cena de batalha.
    // =========================================================================

    // --- Parâmetros do efeito boss ---
    const BOSS_CELL           = 20;   // blocos menores = mais "partículas"
    const BOSS_GLITCH_FRAMES  = 70;   // duração da fase de scramble
    const BOSS_DISSOLVE_FRAMES = 70;  // duração da fase de dissolve aleatório
    const BOSS_SHAKE_MAX      = 5;    // tremor máx. de tela em px (fase glitch)
    const BOSS_COLORS         = ['#FF2200', '#FF6600', '#FF9900', '#FFDD00', '#FF0055'];

    // --- Estado do efeito boss ---
    let _bossActive  = false;
    let _bossSnap    = null;
    let _bossSprite  = null;
    let _bossSquares = [];
    let _bossFrame   = 0;
    let _bossMode    = 'both'; // 'glitch' | 'dissolve' | 'both'

    // -------------------------------------------------------------------------
    // BossSquare — bloco com offset de glitch e frame de morte aleatório
    // -------------------------------------------------------------------------
    function BossSquare(col, row, screenW, screenH) {
        this.srcX       = col * BOSS_CELL;
        this.srcY       = row * BOSS_CELL;
        this.cellW      = Math.min(BOSS_CELL, screenW - this.srcX);
        this.cellH      = Math.min(BOSS_CELL, screenH - this.srcY);
        this.glitchOffX = 0;
        this.glitchOffY = 0;
        this.done       = false;
        this.hasTint    = Math.random() < 0.65;
        this.tint       = BOSS_COLORS[Math.floor(Math.random() * BOSS_COLORS.length)];
        // Frame sorteado em que este bloco some (distribuição uniforme → scatter visual)
        this.deathFrame = Math.floor(Math.random() * BOSS_DISSOLVE_FRAMES);
    }

    // -------------------------------------------------------------------------
    // triggerBossEffect — captura tela, monta grade de boss squares
    // -------------------------------------------------------------------------
    function triggerBossEffect(mode) {
        if (_bossActive || _active) return;

        const scene   = SceneManager._scene;
        const screenW = Graphics.width;
        const screenH = Graphics.height;

        _bossMode = mode || 'both';
        _bossSnap = SceneManager.snap();

        const cols = Math.ceil(screenW / BOSS_CELL);
        const rows = Math.ceil(screenH / BOSS_CELL);
        _bossSquares = [];
        for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
                _bossSquares.push(new BossSquare(c, r, screenW, screenH));
            }
        }

        const bmp   = new Bitmap(screenW, screenH);
        _bossSprite = new Sprite(bmp);
        scene.addChild(_bossSprite);

        if (scene._windowLayer) scene._windowLayer.visible = false;

        // Dissolve-only: pula direto para o início da fase 2
        _bossFrame  = (_bossMode === 'dissolve') ? BOSS_GLITCH_FRAMES : 0;
        _bossActive = true;
    }

    // -------------------------------------------------------------------------
    // updateBossEffect — atualizado a cada frame
    // -------------------------------------------------------------------------
    function updateBossEffect() {
        if (!_bossActive) return;

        const screenW = Graphics.width;
        const screenH = Graphics.height;
        const snapCvs = _bossSnap._canvas;

        _bossFrame++;

        const bmp = _bossSprite.bitmap;
        const ctx = bmp._context;

        ctx.globalAlpha              = 1.0;
        ctx.globalCompositeOperation = 'source-over';

        // Fundo preto base
        ctx.fillStyle = '#000000';
        ctx.fillRect(0, 0, screenW, screenH);

        if (_bossFrame <= BOSS_GLITCH_FRAMES) {
            // ------------------------------------------------------------------
            // Fase 1: Glitch / Scramble
            // ------------------------------------------------------------------
            const glitchP = _bossFrame / BOSS_GLITCH_FRAMES; // 0 → 1

            // Blocos com saltos aleatórios cada vez maiores
            for (const sq of _bossSquares) {
                const jumpChance = 0.10 + glitchP * 0.55;
                if (Math.random() < jumpChance) {
                    const maxJump   = glitchP * screenW * 0.28;
                    sq.glitchOffX   = (Math.random() - 0.5) * maxJump;
                    sq.glitchOffY   = (Math.random() - 0.35) * maxJump * 0.4;
                } else {
                    sq.glitchOffX  *= 0.55;
                    sq.glitchOffY  *= 0.55;
                }

                const drawX = sq.srcX + sq.glitchOffX;
                const drawY = sq.srcY + sq.glitchOffY;

                ctx.globalAlpha = 1.0;
                ctx.drawImage(snapCvs,
                    sq.srcX, sq.srcY, sq.cellW, sq.cellH,
                    drawX,   drawY,   sq.cellW, sq.cellH);

                if (sq.hasTint && Math.random() < glitchP * 0.85) {
                    ctx.globalCompositeOperation = 'screen';
                    ctx.globalAlpha  = 0.18 + glitchP * 0.55;
                    ctx.fillStyle    = sq.tint;
                    ctx.fillRect(drawX, drawY, sq.cellW, sq.cellH);
                    ctx.globalCompositeOperation = 'source-over';
                    ctx.globalAlpha = 1.0;
                }
            }

            // Bandas horizontais de glitch
            const numBands = Math.floor(glitchP * 9) + 1;
            for (let i = 0; i < numBands; i++) {
                if (Math.random() < 0.45) {
                    const bandY   = Math.floor(Math.random() * screenH);
                    const bandH   = Math.floor(Math.random() * 10) + 2;
                    const bandOff = (Math.random() - 0.5) * glitchP * 45;
                    ctx.drawImage(snapCvs, 0, bandY, screenW, bandH,
                                           bandOff, bandY, screenW, bandH);
                    ctx.globalCompositeOperation = 'screen';
                    ctx.globalAlpha = 0.35 * glitchP;
                    ctx.fillStyle = BOSS_COLORS[Math.floor(Math.random() * BOSS_COLORS.length)];
                    ctx.fillRect(bandOff, bandY, screenW, bandH);
                    ctx.globalCompositeOperation = 'source-over';
                    ctx.globalAlpha = 1.0;
                }
            }

            // Overlay vermelho crescente (sensação de perigo)
            ctx.globalAlpha = glitchP * 0.22;
            ctx.fillStyle   = '#FF0000';
            ctx.fillRect(0, 0, screenW, screenH);
            ctx.globalAlpha = 1.0;

            // Tremor de tela via offset do sprite
            _bossSprite.x = (Math.random() - 0.5) * BOSS_SHAKE_MAX * glitchP * 2;
            _bossSprite.y = (Math.random() - 0.5) * BOSS_SHAKE_MAX * glitchP;

        } else {
            // ------------------------------------------------------------------
            // Fase 2: Dissolve aleatório
            // ------------------------------------------------------------------
            const dissolveF = _bossFrame - BOSS_GLITCH_FRAMES;

            _bossSprite.x = 0;
            _bossSprite.y = 0;

            for (const sq of _bossSquares) {
                if (sq.done) continue;

                if (dissolveF > sq.deathFrame) {
                    sq.done = true;
                    continue;
                }

                const timeLeft = sq.deathFrame - dissolveF;
                const alpha    = timeLeft <= 7 ? timeLeft / 7 : 1.0;

                ctx.globalAlpha = alpha;
                ctx.drawImage(snapCvs,
                    sq.srcX, sq.srcY, sq.cellW, sq.cellH,
                    sq.srcX, sq.srcY, sq.cellW, sq.cellH);
            }

            ctx.globalAlpha              = 1.0;
            ctx.globalCompositeOperation = 'source-over';
        }

        bmp._setDirty();
        if (bmp.__baseTexture) bmp.__baseTexture.update();

        const bossEnd = (_bossMode === 'glitch')
            ? BOSS_GLITCH_FRAMES
            : BOSS_GLITCH_FRAMES + BOSS_DISSOLVE_FRAMES;
        if (_bossFrame >= bossEnd) {
            _bossActive = false;
        }
    }

    // -------------------------------------------------------------------------
    // cleanupBossEffect — libera memória ao encerrar a cena
    // -------------------------------------------------------------------------
    function cleanupBossEffect(scene) {
        if (_bossSprite) {
            if (_bossSprite.parent) _bossSprite.parent.removeChild(_bossSprite);
            if (_bossSprite.x !== 0 || _bossSprite.y !== 0) {
                _bossSprite.x = 0;
                _bossSprite.y = 0;
            }
            _bossSprite = null;
        }
        if (_bossSnap) {
            _bossSnap.destroy();
            _bossSnap = null;
        }
        _bossSquares = [];
        _bossActive  = false;
        if (scene && scene._windowLayer) scene._windowLayer.visible = true;
    }

    // =========================================================================
    // Hooks
    // =========================================================================

    const _Scene_Map_update = Scene_Map.prototype.update;
    Scene_Map.prototype.update = function() {
        updateEffect();
        updateBossEffect();
        _Scene_Map_update.apply(this, arguments);
    };

    const _Scene_Map_terminate = Scene_Map.prototype.terminate;
    Scene_Map.prototype.terminate = function() {
        cleanupEffect(this);
        cleanupBossEffect(this);
        _Scene_Map_terminate.apply(this, arguments);
    };

    const _pluginCommand = Game_Interpreter.prototype.pluginCommand;
    Game_Interpreter.prototype.pluginCommand = function(command, args) {
        _pluginCommand.apply(this, arguments);
        if (command === 'DigitalEffPlay') {
            triggerEffect();
            this.setWaitMode('digitalTransition');
        }
        if (command === 'DigitalGlitchPlay') {
            triggerBossEffect('glitch');
            this.setWaitMode('digitalBossTransition');
        }
        if (command === 'DigitalDissolvePlay') {
            triggerBossEffect('dissolve');
            this.setWaitMode('digitalBossTransition');
        }
        if (command === 'DigitalBossPlay') {
            triggerBossEffect('both');
            this.setWaitMode('digitalBossTransition');
        }
    };

    const _updateWaitMode = Game_Interpreter.prototype.updateWaitMode;
    Game_Interpreter.prototype.updateWaitMode = function() {
        if (this._waitMode === 'digitalTransition') {
            return _active;
        }
        if (this._waitMode === 'digitalBossTransition') {
            return _bossActive;
        }
        return _updateWaitMode.apply(this, arguments);
    };

})();
