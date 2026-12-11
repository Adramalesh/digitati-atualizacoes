//=============================================================================
// SRPG_AuraIndicator.js
//=============================================================================
/*:
 * @plugindesc Exibe ícone flutuante sobre unidades emissoras de aura e
 * sobre unidades afetadas por aura durante batalha SRPG.
 * Múltiplas auras são exibidas com rotação de ícone.
 * Estados com <SRPGAuraState> são ocultados no SRPG_UnitMapInfo.
 * Coloque abaixo de SRPG_AuraSkill.js e SRPG_UnitMapInfo.js.
 * @author Claude
 *
 * @param Show Emitter Icon
 * @desc Exibir ícone sobre a unidade que emite uma aura.
 * @type boolean
 * @default true
 *
 * @param Emitter Icon
 * @desc Índice de ícone fallback para emissoras sem ícone definido (iconIndex 0).
 * @type number
 * @default 79
 *
 * @param Show Victim Icon
 * @desc Exibir ícone sobre unidades atualmente sob efeito de aura (<SRPGAura>).
 * @type boolean
 * @default true
 *
 * @param Float Height
 * @desc Amplitude vertical da animação de flutuação em pixels.
 * @type number
 * @default 4
 *
 * @param Cycle Wait
 * @desc Frames entre trocas de ícone quando há múltiplas auras ativas.
 * @type number
 * @default 40
 *
 * @help
 * Para cada unidade na batalha SRPG:
 * - Emissores de aura: mostra o ícone da skill ou state com <SRPGAuraState:x>.
 *   Quando há múltiplas auras, os ícones são ciclados (igual ao Sprite_StateIcon).
 * - Afetados: mostra o ícone do state com <SRPGAura>.
 * - Actors: ícone visível somente enquanto o ator estiver selecionado.
 * - Enemies: ícone sempre visível.
 * - SRPG_UnitMapInfo: estados com <SRPGAuraState> são ocultados do
 *   ícone de estado do sprite no mapa, pois já são representados pelo badge.
 * Coloque este plugin abaixo de SRPG_AuraSkill.js e SRPG_UnitMapInfo.js.
 */

(function () {
    'use strict';

    var parameters       = PluginManager.parameters('SRPG_AuraIndicator');
    var _showEmitter     = parameters['Show Emitter Icon'] !== 'false';
    var _emitterFallback = Number(parameters['Emitter Icon']) || 79;
    var _showVictim      = parameters['Show Victim Icon'] !== 'false';
    var _floatHeight     = Number(parameters['Float Height']) || 4;
    var _cycleWait       = Number(parameters['Cycle Wait']) || 40;

    var ICON_SIZE = 24; // tamanho exibido (px)

    //-------------------------------------------------------------------------
    // Aplica setFrame no sprite para exibir o ícone correto do IconSet.
    // Não cria Bitmap novo — reutiliza o bitmap do IconSet já carregado.
    //-------------------------------------------------------------------------
    function setIconFrame(sprite, iconIndex) {
        var pw = Window_Base._iconWidth;   // 32
        var ph = Window_Base._iconHeight;  // 32
        sprite.setFrame((iconIndex % 16) * pw, Math.floor(iconIndex / 16) * ph, pw, ph);
    }

    //-------------------------------------------------------------------------
    // Retorna {type, battler} ou null se não for unidade SRPG.
    //-------------------------------------------------------------------------
    function getUnit(sprite) {
        var ch = sprite._character;
        if (!ch || typeof ch.eventId !== 'function') return null;
        var unit = $gameSystem.EventToUnit(ch.eventId());
        if (!unit) return null;
        return { type: unit[0], battler: unit[1] };
    }

    //=========================================================================
    // Sprite_Character — badge de aura
    //=========================================================================

    var _SC_initialize = Sprite_Character.prototype.initialize;
    Sprite_Character.prototype.initialize = function (character) {
        _SC_initialize.call(this, character);
        this._srpgAuraSprites = [];
        this._srpgAuraIconKey = '';
        this._srpgAuraFrame   = Math.floor(Math.random() * 60); // desfasa animações
    };

    var _SC_update = Sprite_Character.prototype.update;
    Sprite_Character.prototype.update = function () {
        _SC_update.call(this);
        this._updateSrpgAura();
    };

    //-------------------------------------------------------------------------
    // Loop principal: coleta ícones, reconstrói sprite se necessário, anima.
    //-------------------------------------------------------------------------
    Sprite_Character.prototype._updateSrpgAura = function () {
        var unit = getUnit(this);
        if (!unit) {
            if (this._srpgAuraIconKey !== '') this._clearSrpgAuraSprites();
            return;
        }

        // Actors: exibir somente enquanto selecionado (activeEvent + fase ativa).
        // subPhase 'normal' = nenhum ator selecionado.
        if (unit.type === 'actor') {
            var ae       = $gameTemp.activeEvent();
            var subPhase = $gameSystem.isSubBattlePhase();
            var isSelected = subPhase !== 'normal' &&
                             ae && typeof ae.eventId === 'function' &&
                             ae.eventId() === this._character.eventId();
            if (!isSelected) {
                if (this._srpgAuraIconKey !== '') this._clearSrpgAuraSprites();
                return;
            }
        }

        var battler = unit.battler;
        this._srpgAuraFrame = (this._srpgAuraFrame + 1) % 60;

        // --- Coleta todos os ícones: emissores + vítima ---
        var icons = [];
        if (_showEmitter) {
            icons = icons.concat(this._srpgEmitterIcons(battler));
        }
        if (_showVictim) {
            // Coleta TODOS os sub-estados recebidos por aura.
            // Exclui estados que já são emissores (<SRPGAuraState>) para evitar duplicata.
            battler.states().forEach(function (s) {
                if (s && s.meta && s.meta.SRPGAura && !s.meta.SRPGAuraState && s.iconIndex > 0) {
                    icons.push(s.iconIndex);
                }
            });
        }

        // Ordena e deduplica para chave estável independente da ordem de states().
        // YEP_AutoPassiveStates pode retornar estados em ordem diferente entre frames,
        // o que causaria rebuild do sprite toda frame e impediria o ciclo de ícones.
        icons.sort(function(a, b) { return a - b; });
        icons = icons.filter(function(v, i, arr) { return i === 0 || arr[i - 1] !== v; });

        // --- Reconstrói o sprite apenas quando a lista de ícones muda ---
        var key = icons.join(',');
        if (this._srpgAuraIconKey !== key) {
            this._srpgAuraIconKey = key;
            this._clearSrpgAuraSprites();

            if (icons.length > 0) {
                var sp = new Sprite();
                sp.bitmap   = ImageManager.loadSystem('IconSet');
                sp.anchor.x = 0.5;
                sp.anchor.y = 0.5;
                // Escala para ICON_SIZE a partir do tamanho nativo do iconset
                sp.scale.x  = ICON_SIZE / Window_Base._iconWidth;
                sp.scale.y  = ICON_SIZE / Window_Base._iconHeight;
                // Posição: à direita da HP bar (borda direita = x+16) e
                // abaixo do state icon do UnitMapInfo (y=-42)
                sp._srpgXBase       = 16 + 2 + ICON_SIZE / 2;
                sp._srpgCycleIcons  = icons.slice();
                sp._srpgCycleIdx    = 0;
                sp._srpgCycleWait   = 0;
                setIconFrame(sp, icons[0]);
                this._srpgAuraSprites.push(sp);
                this.addChild(sp);
            }
        }

        // --- Anima: rotação de ícone, flutuação e opacidade ---
        if (this._srpgAuraSprites.length > 0) {
            var sp = this._srpgAuraSprites[0];

            // Rotação entre múltiplas auras (igual ao ciclo do Sprite_StateIcon)
            if (sp._srpgCycleIcons.length > 1) {
                sp._srpgCycleWait++;
                if (sp._srpgCycleWait >= _cycleWait) {
                    sp._srpgCycleWait = 0;
                    sp._srpgCycleIdx  = (sp._srpgCycleIdx + 1) % sp._srpgCycleIcons.length;
                    setIconFrame(sp, sp._srpgCycleIcons[sp._srpgCycleIdx]);
                }
            }

            var t       = this._srpgAuraFrame / 60 * 2 * Math.PI;
            var floatY  = Math.sin(t) * _floatHeight;
            var opacity = 180 + Math.floor(Math.sin(t) * 30);
            // Badge: abaixo do state icon (y=−42) e acima da HP bar (y=0..−5).
            // Base em y=−20; com float ±4 o fundo nunca toca a HP bar.
            var baseY   = -(ICON_SIZE / 2 + 8);

            sp.x       = sp._srpgXBase;
            sp.y       = baseY + floatY;
            sp.opacity = opacity;
        }
    };

    //-------------------------------------------------------------------------
    // Retorna TODOS os iconIndex de emissores (skills + states com SRPGAuraState).
    //-------------------------------------------------------------------------
    Sprite_Character.prototype._srpgEmitterIcons = function (battler) {
        var icons = [];
        if (typeof battler.skills === 'function') {
            battler.skills().forEach(function (s) {
                if (s && s.meta && s.meta.SRPGAuraState) {
                    icons.push(s.iconIndex > 0 ? s.iconIndex : _emitterFallback);
                }
            });
        }
        battler.states().forEach(function (s) {
            if (s && s.meta && s.meta.SRPGAuraState) {
                icons.push(s.iconIndex > 0 ? s.iconIndex : _emitterFallback);
            }
        });
        return icons;
    };

    //-------------------------------------------------------------------------
    // Remove o sprite de indicador e reseta o estado.
    //-------------------------------------------------------------------------
    Sprite_Character.prototype._clearSrpgAuraSprites = function () {
        this._srpgAuraSprites.forEach(function (sp) {
            this.removeChild(sp);
        }, this);
        this._srpgAuraSprites = [];
        this._srpgAuraIconKey = '';
    };

    //=========================================================================
    // Filtro: ocultar <SRPGAuraState> no Sprite_StateIcon do SRPG_UnitMapInfo
    //
    // Técnica: marcar o sprite criado pelo UnitMapInfo com _srpgFilterAuraStates.
    // Durante updateIcon() desse sprite, ativar flag global que faz stateIcons()
    // excluir estados <SRPGAuraState>. Flag é síncrona (JS single-thread), segura.
    //=========================================================================

    // Hook no createStateIconSprite do UnitMapInfo para marcar o sprite.
    if (typeof Sprite_Character.prototype.createStateIconSprite === 'function') {
        var _createStateIconSprite = Sprite_Character.prototype.createStateIconSprite;
        Sprite_Character.prototype.createStateIconSprite = function () {
            _createStateIconSprite.call(this);
            if (this._StateIconSprite) {
                this._StateIconSprite._srpgFilterAuraStates = true;
            }
        };
    }

    // Flag global ativa apenas durante updateIcon() do sprite marcado.
    var _srpgFilterActive = false;

    var _Sprite_StateIcon_updateIcon = Sprite_StateIcon.prototype.updateIcon;
    Sprite_StateIcon.prototype.updateIcon = function () {
        if (this._srpgFilterAuraStates) _srpgFilterActive = true;
        _Sprite_StateIcon_updateIcon.call(this);
        _srpgFilterActive = false;
    };

    // stateIcons() exclui <SRPGAuraState> quando chamado dentro do contexto filtrado.
    var _Game_BattlerBase_stateIcons = Game_BattlerBase.prototype.stateIcons;
    Game_BattlerBase.prototype.stateIcons = function () {
        if (!_srpgFilterActive) return _Game_BattlerBase_stateIcons.call(this);
        return this.states().filter(function (s) {
            return s && s.iconIndex > 0 && !s.meta.SRPGAuraState;
        }).map(function (s) {
            return s.iconIndex;
        });
    };

})();
