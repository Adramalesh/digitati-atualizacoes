//=============================================================================
// MPP_EncounterEffect_Transition.js
//=============================================================================
// Requer: MPP_EncounterEffect.js carregado antes deste plugin.
//
// Adiciona o comando de plugin (MV):
//   EncEffPlay
//     Toca a fase de quebra do efeito de encontro como transição standalone.
//     O intérprete de eventos aguarda o fim da animação antes de continuar.
//
// Uso típico no evento:
//   ◆ Comando de Plugin: EncEffPlay     ← animação toca e aguarda
//   ◆ Teleportar Jogador: [mapa tático]
//   ◆ Fade-in da Tela
//=============================================================================

(() => {
    'use strict';

    let _active  = false;
    let _timer   = 0;
    // Referência ao bitmap que NÓS criamos (snap1), separado do snap do MPP (snap2).
    // O MPP substitui EncounterEffect.snap pelo snap2 em launchBattle(); por isso
    // precisamos guardar snap1 aqui para destruí-lo corretamente no cleanup.
    let _ownSnap = null;

    //-------------------------------------------------------------------------
    // triggerEffect
    //-------------------------------------------------------------------------
    function triggerEffect() {
        if (!window.EncounterEffect || !window.Sprite_EncounterEffect) return;
        if (!EncounterEffect.isValid()) return;
        if (_active || EncounterEffect.isRunning()) return;

        const scene = SceneManager._scene;

        _ownSnap = SceneManager.snap();
        EncounterEffect.setup(_ownSnap);

        scene._encTransSprite = new Sprite_EncounterEffect();
        scene.addChild(scene._encTransSprite);

        if (scene._windowLayer) scene._windowLayer.visible = false;

        _active = true;
        _timer  = 0;
    }

    //-------------------------------------------------------------------------
    // updateEffect — chamado a cada frame ANTES do update normal da cena
    //-------------------------------------------------------------------------
    function updateEffect(scene) {
        if (!_active) return;
        // O delay de 4 frames é decrementado pelo hook de SceneManager.update do MPP
        if (!EncounterEffect.isEffectReady()) return;

        _timer++;
        const n        = _timer;
        const breakEnd = EncounterEffect.breakDuration();
        const speed    = EncounterEffect.effectSpeed();

        EncounterEffect.fragments().forEach(f => f.update());

        if (n <= breakEnd) {
            const total = EncounterEffect.maxItems();
            const start = Math.floor(total * (n - 1) / breakEnd);
            const end   = Math.floor(total * n        / breakEnd);
            EncounterEffect.breakFragments(start, end, speed);
        }

        if (n === breakEnd) {
            EncounterEffect.onBreakEnd();   // preenche snap1 de preto

            // Oculta e destrói os sprites de fragmento (o modelo deles fica em
            // EncounterEffect._fragments até ser limpo em cleanupEffect).
            const frags = EncounterEffect.fragments();
            frags.forEach(f => { f.visible = false; f.destroy(); });
            EncounterEffect._fragments = null;

            _active = false;   // libera o wait mode
        }
    }

    //-------------------------------------------------------------------------
    // cleanupEffect — chamado em Scene_Map.terminate()
    //
    // A ordem importa: PRIMEIRO removemos os sprites do display tree,
    // DEPOIS destruímos os bitmaps. Destruir um bitmap com sprites ainda
    // na árvore de renderização causa "videoWidth of null" no WebGL.
    //-------------------------------------------------------------------------
    function cleanupEffect(scene) {
        if (!scene._encTransSprite) return;

        // 1. Remove nosso sprite de transição da árvore de display.
        const sprite = scene._encTransSprite;
        delete scene._encTransSprite;
        if (sprite.parent) sprite.parent.removeChild(sprite);

        // 2. Remove o _encEffSprite do MPP (criado em launchBattle) da árvore
        //    de display ANTES de destruir qualquer bitmap.
        if (scene._encEffSprite) {
            scene.removeChild(scene._encEffSprite);
            delete scene._encEffSprite;
        }

        // 3. Destrói os bitmaps com cuidado de não destruir o mesmo objeto duas vezes.
        //
        //    Cenário A — com batalha: launchBattle() substituiu EncounterEffect.snap
        //    pelo snap2 → _ownSnap ≠ EncounterEffect.snap → destroi ambos.
        //
        //    Cenário B — sem batalha (ex.: teleporte puro): nenhum launchBattle()
        //    ocorreu → EncounterEffect.snap ainda é snap1 = _ownSnap → só destroi
        //    uma vez. Destruir o mesmo bitmap duas vezes apaga __canvas no primeiro
        //    e trava em __baseTexture === null no segundo (crash no _createBaseTexture).
        const mppSnap = EncounterEffect.snap;
        if (_ownSnap) {
            _ownSnap.destroy();
            if (mppSnap && mppSnap !== _ownSnap) {
                mppSnap.destroy();
            }
            _ownSnap = null;
        }

        // 4. Reseta o estado do EncounterEffect para que o MPP não tente rodar
        //    a fase de scatter no Scene_Battle.
        EncounterEffect.clear();

        if (scene._windowLayer) scene._windowLayer.visible = true;
    }

    //-------------------------------------------------------------------------
    // Hooks
    //-------------------------------------------------------------------------

    // updateEffect ANTES do update da cena (sprites leem estado já atualizado)
    const _Scene_Map_update = Scene_Map.prototype.update;
    Scene_Map.prototype.update = function() {
        updateEffect(this);
        _Scene_Map_update.apply(this, arguments);
    };

    // Limpeza quando a Scene_Map é encerrada (ex.: após teleporte ou batalha)
    const _Scene_Map_terminate = Scene_Map.prototype.terminate;
    Scene_Map.prototype.terminate = function() {
        cleanupEffect(this);
        _Scene_Map_terminate.apply(this, arguments);
    };

    // Comando de plugin MV: EncEffPlay
    const _pluginCommand = Game_Interpreter.prototype.pluginCommand;
    Game_Interpreter.prototype.pluginCommand = function(command, args) {
        _pluginCommand.apply(this, arguments);
        if (command === 'EncEffPlay') {
            triggerEffect();
            this.setWaitMode('encTransition');
        }
    };

    // Wait mode: pausa o intérprete enquanto _active == true
    const _updateWaitMode = Game_Interpreter.prototype.updateWaitMode;
    Game_Interpreter.prototype.updateWaitMode = function() {
        if (this._waitMode === 'encTransition') {
            return _active;
        }
        return _updateWaitMode.apply(this, arguments);
    };

})();
