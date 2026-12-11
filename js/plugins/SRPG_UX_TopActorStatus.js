//=============================================================================
// SRPG_UX_TopActorStatus.js
//=============================================================================
// Carregar DEPOIS de: SRPG_core.js, SRPG_UX_Windows.js,
// SRPG_BattlePrepare_DeployWidget.js
//
// Cria uma segunda Window_SrpgActorCommandStatus fixa no topo da tela,
// espelhando exatamente os mesmos dados (face, nome, nível, HP/MP,
// ATK/AGI/CRT, DEF/MOV/EVA) que a janela original mostra na base ao
// selecionar a própria unidade no mapa SRPG. A janela de baixo continua
// funcionando exatamente como antes, sem ser movida, removida ou alterada.
//
// A janela do topo atualiza em duas situações:
//   1. Seleção da própria unidade no mapa (mesmo gatilho da janela de baixo).
//   2. Hover na faixa de retratos de implantação (Window_SrpgDeployStrip),
//      durante a fase de preparo de batalha.
//
// Também trava a janela de baixo na base, desativando a lógica do core que
// a movia para o topo quando a unidade selecionada estava perto da borda
// inferior da tela.
//=============================================================================

(() => {
    'use strict';

    // -------------------------------------------------------------------------
    // Cria a janela do topo junto com as demais janelas do mapa
    // -------------------------------------------------------------------------
    const _createSrpgActorCommandStatusWindow = Scene_Map.prototype.createSrpgActorCommandStatusWindow;
    Scene_Map.prototype.createSrpgActorCommandStatusWindow = function() {
        _createSrpgActorCommandStatusWindow.call(this);

        this._mapSrpgActorCommandStatusWindowTop = new Window_SrpgActorCommandStatus(0, 0);
        // O initialize de SRPG_UX_Windows.js força a posição para a base na
        // construção; reposiciona para o topo depois de criada.
        this._mapSrpgActorCommandStatusWindowTop.x = 0;
        this._mapSrpgActorCommandStatusWindowTop.y = 0;
        this._mapSrpgActorCommandStatusWindowTop.openness = 0;
        this.addWindow(this._mapSrpgActorCommandStatusWindowTop);
    };

    // -------------------------------------------------------------------------
    // Espelha o gatilho de seleção no mapa (sem afetar a janela de baixo)
    // -------------------------------------------------------------------------
    const _updateMapSrpgStatusWindow = Scene_Map.prototype.updateMapSrpgStatusWindow;
    Scene_Map.prototype.updateMapSrpgStatusWindow = function() {
        _updateMapSrpgStatusWindow.call(this);

        const topWindow = this._mapSrpgActorCommandStatusWindowTop;
        if (!topWindow) return;

        const flag = $gameSystem.srpgActorCommandStatusWindowNeedRefresh();
        if (flag[0]) {
            if (!topWindow.isOpen() && !topWindow.isOpening()) {
                topWindow.setBattler(flag[1][1]);
            }
        } else {
            if (topWindow.isOpen() && !topWindow.isClosing()) {
                topWindow.clearBattler();
            }
        }
    };

    // -------------------------------------------------------------------------
    // Trava a janela de baixo na base — remove o "flip" para o topo
    // -------------------------------------------------------------------------
    Scene_Map.prototype.adjustActorCommandStatusWindowPosition = function() {
        this._mapSrpgActorCommandStatusWindow.x = Graphics.boxWidth / 4;
        this._mapSrpgActorCommandStatusWindow.y = Graphics.boxHeight - this._mapSrpgActorCommandStatusWindow.windowHeight();
        $gameSwitches.setValue(70, false);
    };

    // -------------------------------------------------------------------------
    // Espelha o hover na faixa de retratos de implantação
    // -------------------------------------------------------------------------
    Window_SrpgDeployStrip.prototype.updateStatusPreview = function() {
        const actorId = this.currentActorId();
        const topWindow = SceneManager._scene._mapSrpgActorCommandStatusWindowTop;
        if (!topWindow) return;
        if (!actorId) {
            topWindow.clearBattler();
            return;
        }
        topWindow.setBattler($gameActors.actor(actorId));
    };

    // -------------------------------------------------------------------------
    // Fecha a janela do topo junto ao sair da faixa de implantação
    // -------------------------------------------------------------------------
    const _hideDeployStrip = Scene_Map.prototype.hideDeployStrip;
    Scene_Map.prototype.hideDeployStrip = function() {
        _hideDeployStrip.call(this);
        if (this._mapSrpgActorCommandStatusWindowTop) {
            this._mapSrpgActorCommandStatusWindowTop.clearBattler();
        }
    };

})();
