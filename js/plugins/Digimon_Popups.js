//=============================================================================
// Digimon_Popups.js
//=============================================================================

/*:
 * @plugindesc v1.1 Sistema de popups de batalha para Digimon Tactics SRPG.
 * @author Digimon Tactics
 *
 * @help
 * Posicione este plugin DEPOIS de todos os plugins SRPG_ no Plugin Manager.
 * Substitui completamente o TSR_Popups (desative-o antes de usar este).
 *
 * Recursos:
 *  - Popups de HP e MP aparecem simultaneamente sem sobrescrever
 *  - WEAK / RESIST / IMMUNE elemental (via sprite sheet)
 *  - CRITICAL com flash de tela
 *  - MISS e ESQUIVOU distintos
 *  - NO EFFECT para skills de estado com alvo verdadeiramente imune
 *  - Ícone de estado aplicado / removido  (Feature A)
 *  - COUNTER! ao contra-atacar               (Feature C)
 *  - Texto de buff / debuff de stat          (Feature F)
 *
 * =============================================================================
 *
 * @param --- Sheet ---
 *
 * @param Sheet Columns
 * @parent --- Sheet ---
 * @desc Número de colunas da TSR_Damage.png
 * @type number
 * @min 1
 * @default 15
 *
 * @param Sheet Rows
 * @parent --- Sheet ---
 * @desc Número de linhas da TSR_Damage.png
 * @type number
 * @min 1
 * @default 8
 *
 * @param --- Evade ---
 *
 * @param Evade Row
 * @parent --- Evade ---
 * @desc Linha do frame ESQUIVOU (0 = primeira linha)
 * @type number
 * @min 0
 * @default 6
 *
 * @param Evade Col
 * @parent --- Evade ---
 * @desc Coluna inicial do frame ESQUIVOU
 * @type number
 * @min 0
 * @default 0
 *
 * @param Evade Width
 * @parent --- Evade ---
 * @desc Largura do frame ESQUIVOU em células
 * @type number
 * @min 1
 * @default 10
 *
 * @param --- Popup ---
 *
 * @param Popup Duration
 * @parent --- Popup ---
 * @desc Duração em frames (60 = 1 segundo)
 * @type number
 * @min 10
 * @default 90
 *
 * @param Popup Drop
 * @parent --- Popup ---
 * @desc Pixels de queda inicial dos sprites
 * @type number
 * @min 0
 * @default 40
 *
 * @param MP Offset X
 * @parent --- Popup ---
 * @desc Deslocamento horizontal do popup de MP em relação ao HP
 * @type number
 * @default 52
 *
 * @param --- Effects ---
 *
 * @param Crit Flash Color
 * @parent --- Effects ---
 * @desc Cor do flash de tela para crítico: R,G,B,A
 * @default 255,0,0,160
 *
 * @param Crit Flash Duration
 * @parent --- Effects ---
 * @desc Duração do flash de crítico em frames
 * @type number
 * @min 0
 * @default 30
 *
 * @param Immune Flash Color
 * @parent --- Effects ---
 * @desc Cor do flash de tela para imune: R,G,B,A
 * @default 100,200,255,160
 *
 * @param Immune Flash Duration
 * @parent --- Effects ---
 * @desc Duração do flash de imune em frames
 * @type number
 * @min 0
 * @default 30
 *
 * @param --- Features ---
 *
 * @param Show State Popup
 * @parent --- Features ---
 * @desc Mostrar ícone ao aplicar/remover estados
 * @type boolean
 * @default true
 *
 * @param Show Counter Popup
 * @parent --- Features ---
 * @desc Mostrar COUNTER! ao contra-atacar
 * @type boolean
 * @default true
 *
 * @param Show Buff Popup
 * @parent --- Features ---
 * @desc Mostrar texto ao aplicar buff/debuff de stat
 * @type boolean
 * @default true
 *
 * @param Show State Counter Popup
 * @parent --- Features ---
 * @desc Mostrar "+X ícone" / "-X ícone" ao modificar contador de estado (YEP_BuffsStatesCore)
 * @type boolean
 * @default true
 *
 */

Imported = Imported || {};
Imported.Digimon_Popups = true;

var DigimonPopups = DigimonPopups || {};
DigimonPopups.version = 1.1;

(function ($) {
    'use strict';

    //=========================================================================
    // Parameters
    //=========================================================================

    var params = PluginManager.parameters('Digimon_Popups');

    function toInt(val, def)     { return parseInt(val !== undefined ? val : def, 10); }
    function toBool(val, def)    { return val !== undefined ? String(val) !== 'false' : def; }
    function toColor(str, def) {
        var src   = str || def;
        var parts = src.split(',').map(function (s) { return parseInt(s, 10); });
        return parts.length === 4 ? parts : def.split(',').map(function (s) { return parseInt(s, 10); });
    }

    $.SheetCols = toInt(params['Sheet Columns'], 15);
    $.SheetRows = toInt(params['Sheet Rows'],    8);

    $.P = {
        duration:       toInt(params['Popup Duration'],      90),
        drop:           toInt(params['Popup Drop'],          40),
        mpOffsetX:      toInt(params['MP Offset X'],         52),
        evadeRow:       toInt(params['Evade Row'],            6),
        evadeCol:       toInt(params['Evade Col'],            0),
        evadeWid:       toInt(params['Evade Width'],         10),
        critFlashDur:   toInt(params['Crit Flash Duration'], 30),
        immuFlashDur:   toInt(params['Immune Flash Duration'],30),
        critFlashColor: toColor(params['Crit Flash Color'],  '255,0,0,160'),
        immuFlashColor: toColor(params['Immune Flash Color'],'100,200,255,160'),
        showState:        toBool(params['Show State Popup'],         true),
        showCounter:      toBool(params['Show Counter Popup'],     true),
        showBuff:         toBool(params['Show Buff Popup'],        true),
        showStateCounter: toBool(params['Show State Counter Popup'], true)
    };

    //=========================================================================
    // Sprite sheet layout — TSR_Damage.png (15 cols x 8 rows)
    //=========================================================================

    // Posições dos frames de efeito: { row, col, wid }
    $.Effects = {
        miss:         { row: 4, col: 0,          wid: 4 },
        evade:        { row: $.P.evadeRow, col: $.P.evadeCol, wid: $.P.evadeWid },
        resist:       { row: 0, col: 10,          wid: 4 },
        weak:         { row: 1, col: 10,          wid: 3 },
        immune:       { row: 4, col: 10,          wid: 5 },  // imunidade elemental
        state_immune: { row: 4, col: 4,           wid: 6 },  // NO EFFECT (estado)
        critical:     { row: 7, col: 0,           wid: 9 }
    };

    // Linha de cada tipo de dígito
    $.DigitRows = {
        hp_damage:   0,
        hp_recovery: 1,
        mp_damage:   2,
        mp_recovery: 3
    };

    // Nomes curtos dos parâmetros de stat para textos de buff/debuff
    $.ParamNames = ['MHP', 'MMP', 'ATK', 'DEF', 'MAT', 'MDF', 'AGI', 'LUK'];

    //=========================================================================
    // Scene_Boot — pré-carrega TSR_Damage.png na inicialização do jogo
    // Garante que dw()/dh() retornem valores corretos no primeiro popup
    //=========================================================================

    var _Scene_Boot_loadSystemImages = Scene_Boot.prototype.loadSystemImages;
    Scene_Boot.prototype.loadSystemImages = function () {
        _Scene_Boot_loadSystemImages.call(this);
        // reserveSystem (não loadSystem): impede que o ImageCache descarte
        // o bitmap ao carregar tilesets/charsets do Novo Jogo
        ImageManager.reserveSystem('TSR_Damage');
    };

    //=========================================================================
    // Game_ActionResult — flags customizados
    //=========================================================================

    var _GAR_clear = Game_ActionResult.prototype.clear;
    Game_ActionResult.prototype.clear = function () {
        _GAR_clear.call(this);
        this._elementEffect  = null;   // 'weak' | 'resist' | 'immune' | null
        this._stateImmune    = false;
        this._popupSignature = null;   // o que já foi para a fila de popups
    };

    // Resumo do que o result mostraria; igual = mesmo resultado lido de novo
    function resultSignature(result) {
        return [
            result.missed, result.evaded, result.critical,
            result.hpAffected, result.hpDamage, result.mpDamage,
            result._elementEffect, result._stateImmune,
            result.addedStates.join(','), result.removedStates.join(','),
            result.addedBuffs.join(','), result.addedDebuffs.join(',')
        ].join('|');
    }

    //=========================================================================
    // Game_Action — detecção de resposta elemental e imunidade a estado
    //=========================================================================

    // Marca o alvo de um contra-ataque para o popup COUNTER!
    // O contra-atacante tem _srpgActionTiming === 1 (SRPG_StatBasedCounter).
    // O alvo é o atacante original que recebe o dano do contra-golpe.
    var _GA_apply = Game_Action.prototype.apply;
    Game_Action.prototype.apply = function (target) {
        _GA_apply.call(this, target);
        if ($gameSystem.isSRPGMode() &&
                this.subject()._srpgActionTiming === 1 &&
                target.result().used) {
            target._isCounter = true;
        }
    };

    var _GA_executeDamage = Game_Action.prototype.executeDamage;
    Game_Action.prototype.executeDamage = function (target, value) {
        if (value > 0 && this.isHpEffect()) {
            var rate   = this.calcElementRate(target);
            var result = target.result();
            if (rate === 0)     { result._elementEffect = 'immune'; }
            else if (rate < 1)  { result._elementEffect = 'resist'; }
            else if (rate > 1)  { result._elementEffect = 'weak';   }
        }
        _GA_executeDamage.call(this, target, value);
    };

    // Detecta imunidade verdadeira a estado (stateRate = 0)
    // — diferente de falha aleatória na chance de aplicação
    var _GA_itemEffectAddNormalState = Game_Action.prototype.itemEffectAddNormalState;
    Game_Action.prototype.itemEffectAddNormalState = function (target, effect) {
        if (!this.isCertainHit()) {
            var chance = effect.value1
                       * target.stateRate(effect.dataId)
                       * this.lukEffectRate(target);
            if (chance <= 0) {
                target.result()._stateImmune = true;
            }
        }
        _GA_itemEffectAddNormalState.call(this, target, effect);
    };

    // Mesma detecção para estados de ataque (attack states)
    var _GA_itemEffectAddAttackState = Game_Action.prototype.itemEffectAddAttackState;
    Game_Action.prototype.itemEffectAddAttackState = function (target, effect) {
        if (!this.isCertainHit()) {
            var immune = this.subject().attackStates().some(function (stateId) {
                return target.stateRate(stateId) <= 0;
            });
            if (immune) { target.result()._stateImmune = true; }
        }
        _GA_itemEffectAddAttackState.call(this, target, effect);
    };

    //=========================================================================
    // Game_Battler — fila tipada de descritores de popup
    //=========================================================================

    var _GB_initMembers = Game_Battler.prototype.initMembers;
    Game_Battler.prototype.initMembers = function () {
        _GB_initMembers.call(this);
        this._popupQueue = [];
        this._isCounter  = false;
        // Inicializa _damagePopup como array para evitar erros em código YEP
        // que ainda referencia essa propriedade diretamente.
        this._damagePopup = [];
    };

    Game_Battler.prototype.startDamagePopup = function () {
        this._ensurePopupQueue();
        var result = this.result();
        var hasResult = result.used || result.hpAffected || result.mpDamage !== 0 ||
            result.addedStates.length > 0 || result.removedStates.length > 0 ||
            result.addedBuffs.length > 0 || result.addedDebuffs.length > 0;
        if (!hasResult) { return; }

        // O mesmo result pode chegar aqui duas vezes antes do clearResult do
        // próximo quadro: srpgShowResults do usuário e do alvo quando são o
        // mesmo battler (skills com alvo "Usuário" ou área que inclui quem usou),
        // ou startDamagePopup seguido de srpgShowResults (SRPG_FieldZones).
        // Sem isto cada ícone de estado entrava duas vezes na fila e o
        // DT_UnitOverlay os arrumava lado a lado.
        var signature = resultSignature(result);
        if (result._popupSignature === signature) { return; }
        result._popupSignature = signature;

        var isCounter   = this._isCounter;
        this._isCounter = false;

        // Miss e Evade são exclusivos — nenhum outro popup aparece junto
        if (result.missed) {
            this._popupQueue.push({ type: 'miss',  offsetX: 0, offsetY: 0 });
            return;
        }
        if (result.evaded) {
            this._popupQueue.push({ type: 'evade', offsetX: 0, offsetY: 0 });
            return;
        }

        // COUNTER! aparece acima da unidade, antes dos dígitos de dano
        if (isCounter && $.P.showCounter) {
            this._popupQueue.push({ type: 'counter', offsetX: 0, offsetY: -36 });
        }

        // Dano / cura de HP (posição central da unidade)
        if (result.hpAffected) {
            this._popupQueue.push({
                type:     result.hpDamage >= 0 ? 'hp_damage' : 'hp_recovery',
                value:    result.hpDamage,
                critical: result.critical,
                // Crítico suprime o label elemental para não poluir a tela
                element:  result.critical ? null : result._elementEffect,
                offsetX:  0,
                offsetY:  0
            });
        }

        // Dano / cura de MP — simultâneo ao HP, deslocado horizontalmente
        if (result.mpDamage !== 0) {
            this._popupQueue.push({
                type:    result.mpDamage > 0 ? 'mp_damage' : 'mp_recovery',
                value:   result.mpDamage,
                offsetX: $.P.mpOffsetX,
                offsetY: 0
            });
        }

        // NO EFFECT — skill de estado puro onde o alvo é verdadeiramente imune
        if (result._stateImmune && !result.hpAffected) {
            this._popupQueue.push({ type: 'state_immune', offsetX: 0, offsetY: 0 });
        }

        // Feature A — ícone de estado aplicado / removido (ignora estado de morte)
        if ($.P.showState) {
            var addedStates   = result.addedStates.filter(function (id) { return id !== 1; });
            var removedStates = result.removedStates.filter(function (id) { return id !== 1; });
            var totalIcons    = addedStates.length + removedStates.length;
            var iconSpacing   = 24;
            var xStart = -Math.floor((totalIcons - 1) * iconSpacing / 2);
            var xOff   = xStart;

            addedStates.forEach(function (id) {
                this._popupQueue.push({
                    type:    'state_added',
                    stateId: id,
                    offsetX: xOff,
                    offsetY: -28
                });
                xOff += iconSpacing;
            }, this);

            removedStates.forEach(function (id) {
                this._popupQueue.push({
                    type:    'state_removed',
                    stateId: id,
                    offsetX: xOff,
                    offsetY: -28
                });
                xOff += iconSpacing;
            }, this);
        }

        // Feature F — texto de buff / debuff de stat (distribuídos horizontalmente)
        if ($.P.showBuff) {
            var buffList = result.addedBuffs.map(function (id) { return { type: 'buff',   paramId: id }; })
                .concat(result.addedDebuffs.map(function (id) { return { type: 'debuff', paramId: id }; }));
            var buffSpacing = 40;
            var buffXStart  = -Math.floor((buffList.length - 1) * buffSpacing / 2);
            buffList.forEach(function (item, i) {
                this._popupQueue.push({
                    type:    item.type,
                    paramId: item.paramId,
                    offsetX: buffXStart + i * buffSpacing,
                    offsetY: -50
                });
            }, this);
        }
    };

    // Garante que _popupQueue existe mesmo em battlers restaurados de save
    // (JsonEx reconstrói objetos sem chamar initMembers, então novas propriedades
    // adicionadas por plugins ficam ausentes em saves criados antes do plugin)
    Game_Battler.prototype._ensurePopupQueue = function () {
        if (!this._popupQueue) {
            this._popupQueue  = [];
            this._isCounter   = false;
            this._damagePopup = this._damagePopup || [];
        }
    };

    Game_Battler.prototype.isDamagePopupRequested = function () {
        this._ensurePopupQueue();
        return this._popupQueue.length > 0;
    };

    // Retira e devolve o próximo descritor da fila
    Game_Battler.prototype.shiftPopup = function () {
        this._ensurePopupQueue();
        return this._popupQueue.shift();
    };

    Game_Battler.prototype.clearDamagePopup = function () {
        this._popupQueue  = [];
        this._damagePopup = [];
    };

    // Captura buffs/debuffs aplicados fora do fluxo normal de action
    // (ex.: Common Events, scripts, plugins que chamam addBuff diretamente)
    // Quando result.used é true, o popup já será criado via startDamagePopup.
    var _GBB_addBuff = Game_BattlerBase.prototype.addBuff;
    Game_BattlerBase.prototype.addBuff = function (paramId, turns) {
        _GBB_addBuff.call(this, paramId, turns);
        if ($gameSystem.isSRPGMode() && $.P.showBuff && !this.result().used) {
            this._ensurePopupQueue();
            this._popupQueue.push({ type: 'buff', paramId: paramId, offsetX: 0, offsetY: -50 });
        }
    };

    var _GBB_addDebuff = Game_BattlerBase.prototype.addDebuff;
    Game_BattlerBase.prototype.addDebuff = function (paramId, turns) {
        _GBB_addDebuff.call(this, paramId, turns);
        if ($gameSystem.isSRPGMode() && $.P.showBuff && !this.result().used) {
            this._ensurePopupQueue();
            this._popupQueue.push({ type: 'debuff', paramId: paramId, offsetX: 0, offsetY: -50 });
        }
    };

    // --- State Counter Popups (YEP_BuffsStatesCore) ---

    // Guard: evita popup duplo quando addStateCounter chama setStateCounter internamente
    var _addingStateCounter = false;

    if (typeof Game_BattlerBase.prototype.addStateCounter === 'function') {
        var _GBB_addStateCounter = Game_BattlerBase.prototype.addStateCounter;
        Game_BattlerBase.prototype.addStateCounter = function (stateId, value) {
            _addingStateCounter = true;
            _GBB_addStateCounter.call(this, stateId, value);
            _addingStateCounter = false;
            if ($gameSystem.isSRPGMode() && $.P.showStateCounter &&
                    typeof value === 'number' && value !== 0 && this.isStateAffected(stateId)) {
                this._ensurePopupQueue();
                var type = value > 0 ? 'state_counter_add' : 'state_counter_remove';
                this._popupQueue.push({ type: type, stateId: stateId, value: value, offsetX: 0, offsetY: -28 });
            }
        };
    }

    if (typeof Game_BattlerBase.prototype.setStateCounter === 'function') {
        var _GBB_setStateCounter = Game_BattlerBase.prototype.setStateCounter;
        Game_BattlerBase.prototype.setStateCounter = function (stateId, value) {
            if (!_addingStateCounter && $gameSystem.isSRPGMode() && $.P.showStateCounter &&
                    typeof value === 'number' && this.isStateAffected(stateId)) {
                var old   = (this.getStateCounter(stateId)) || 0;
                var delta = value - old;
                if (delta !== 0) {
                    this._ensurePopupQueue();
                    var type = delta > 0 ? 'state_counter_add' : 'state_counter_remove';
                    this._popupQueue.push({ type: type, stateId: stateId, value: delta, offsetX: 0, offsetY: -28 });
                }
            }
            _GBB_setStateCounter.call(this, stateId, value);
        };
    }

    //=========================================================================
    // Sprite_Popup — renderizador de popup independente de Sprite_Damage
    //=========================================================================

    function Sprite_Popup() {
        this.initialize.apply(this, arguments);
    }

    Sprite_Popup.prototype             = Object.create(Sprite.prototype);
    Sprite_Popup.prototype.constructor = Sprite_Popup;

    Sprite_Popup.prototype.initialize = function () {
        Sprite.prototype.initialize.call(this);
        this._duration      = $.P.duration;
        this._flashColor    = [0, 0, 0, 0];
        this._flashDuration = 0;
        this._damageBitmap  = ImageManager.loadSystem('TSR_Damage');
    };

    // Largura de uma célula da sprite sheet em pixels
    Sprite_Popup.prototype.dw = function () {
        return this._damageBitmap ? this._damageBitmap.width  / $.SheetCols : 0;
    };

    // Altura de uma célula da sprite sheet em pixels
    Sprite_Popup.prototype.dh = function () {
        return this._damageBitmap ? this._damageBitmap.height / $.SheetRows : 0;
    };

    // Se a sheet ainda não carregou, dw()/dh() seriam 0 e os frames ficariam
    // vazios para sempre — adia a montagem até o bitmap estar pronto.
    Sprite_Popup.prototype.setup = function (desc) {
        if (!this._damageBitmap.isReady()) {
            this._pendingDesc = desc;
            return;
        }
        this._applySetup(desc);
    };

    Sprite_Popup.prototype._applySetup = function (desc) {
        switch (desc.type) {

        case 'miss':
        case 'evade':
        case 'state_immune':
            this._createSheetSprite(desc.type);
            break;

        case 'hp_damage':
        case 'hp_recovery':
            // Label estático posicionado abaixo dos dígitos animados (noAnim=true)
            if (desc.critical) {
                this._createSheetSprite('critical', true);
                this._applyFlash($.P.critFlashColor, $.P.critFlashDur);
            } else if (desc.element) {
                this._createSheetSprite(desc.element, true);
                if (desc.element === 'immune') {
                    this._applyFlash($.P.immuFlashColor, $.P.immuFlashDur);
                }
            }
            this._createDigits(desc);
            break;

        case 'mp_damage':
        case 'mp_recovery':
            this._createDigits(desc);
            break;

        case 'counter':
            this._createText('COUNTER!', '#ffee44');
            break;

        case 'state_added':
            this._createStateIcon(desc.stateId, false);
            break;

        case 'state_removed':
            this._createStateIcon(desc.stateId, true);
            break;

        case 'state_counter_add':
        case 'state_counter_remove':
            this._createStateCounterPopup(desc);
            break;

        case 'buff':
            this._createText(($.ParamNames[desc.paramId] || '?') + '↑', '#88ff88');
            break;

        case 'debuff':
            this._createText(($.ParamNames[desc.paramId] || '?') + '↓', '#ff8888');
            break;
        }
    };

    // Cria sprites dos dígitos do valor de dano/cura
    Sprite_Popup.prototype._createDigits = function (desc) {
        var string = String(Math.abs(desc.value));
        var row    = $.DigitRows[desc.type];
        var w      = this.dw();
        var h      = this.dh();
        for (var i = 0; i < string.length; i++) {
            var sp = this._createChild(this._damageBitmap);
            sp.setFrame(Number(string[i]) * w, row * h, w, h);
            sp.x  = (i - (string.length - 1) / 2) * w;
            sp.dy = -i; // cascade: cada dígito sai com velocidade diferente
        }
    };

    // Cria um sprite a partir de um frame da sprite sheet (MISS, WEAK, etc.)
    // isStatic=true: label fixo em y=-drop/2, sem animação (para labels ao lado de dígitos)
    Sprite_Popup.prototype._createSheetSprite = function (type, isStatic) {
        var info = $.Effects[type];
        if (!info) { return; }
        var w  = this.dw();
        var h  = this.dh();
        var sp = this._createChild(this._damageBitmap);
        sp.setFrame(info.col * w, info.row * h, info.wid * w, h);
        if (isStatic) {
            sp.y      = -Math.floor($.P.drop / 2);
            sp.ry     = sp.y;
            sp.noAnim = true;
        }
    };

    // Cria um sprite de texto renderizado em bitmap
    Sprite_Popup.prototype._createText = function (text, color) {
        var fontSize = 18;
        var width    = Math.max(text.length * (fontSize - 2), 60);
        var height   = fontSize + 10;
        var bmp      = new Bitmap(width, height);
        bmp.fontSize     = fontSize;
        bmp.fontBold     = true;
        bmp.textColor    = color || '#ffffff';
        bmp.outlineColor = 'rgba(0,0,0,0.85)';
        bmp.outlineWidth = 4;
        bmp.drawText(text, 0, 0, width, height, 'center');
        var sp     = this._createChild(bmp);
        sp.noFlash = true;
        sp.dy      = 0;
    };

    // Cria um sprite com o ícone do estado, lido do IconSet.png
    Sprite_Popup.prototype._createStateIcon = function (stateId, isRemoved) {
        var state = $dataStates[stateId];
        if (!state || state.iconIndex === 0) { return; }
        var pw  = Window_Base._iconWidth;
        var ph  = Window_Base._iconHeight;
        var idx = state.iconIndex;
        var sp  = this._createChild(ImageManager.loadSystem('IconSet'));
        sp.setFrame(idx % 16 * pw, Math.floor(idx / 16) * ph, pw, ph);
        sp.noFlash = true;
        sp.opacity = isRemoved ? 140 : 255;
        sp.dy      = -1; // leve flutuação ascendente
    };

    // Cria popup de contador de estado: "[+X] [ícone]" ou "[-X] [ícone]"
    Sprite_Popup.prototype._createStateCounterPopup = function (desc) {
        var state = $dataStates[desc.stateId];
        if (!state || state.iconIndex === 0) { return; }

        var sign     = desc.value > 0 ? '+' : '';
        var text     = sign + String(desc.value);
        var color    = desc.value > 0 ? '#88ff88' : '#ff8888';
        var fontSize = 16;
        var textW    = Math.max(text.length * (fontSize - 2), 30);
        var textH    = fontSize + 8;

        var bmp          = new Bitmap(textW, textH);
        bmp.fontSize     = fontSize;
        bmp.fontBold     = true;
        bmp.textColor    = color;
        bmp.outlineColor = 'rgba(0,0,0,0.85)';
        bmp.outlineWidth = 3;
        bmp.drawText(text, 0, 0, textW, textH, 'center');
        var spText     = this._createChild(bmp);
        spText.noFlash = true;
        spText.dy      = -1;
        spText.x       = -12;

        var pw     = Window_Base._iconWidth;
        var ph     = Window_Base._iconHeight;
        var idx    = state.iconIndex;
        var spIcon = this._createChild(ImageManager.loadSystem('IconSet'));
        spIcon.setFrame(idx % 16 * pw, Math.floor(idx / 16) * ph, pw, ph);
        spIcon.noFlash = true;
        spIcon.dy      = -1;
        spIcon.x       = textW / 2 + 2;
    };

    // Factory base de sprite filho: posiciona, âncora e inicializa física
    Sprite_Popup.prototype._createChild = function (bmp) {
        var sp      = new Sprite(bmp);
        sp.anchor.x = 0.5;
        sp.anchor.y = 1;
        sp.y        = -$.P.drop;
        sp.ry       = sp.y;
        sp.dy       = 0;
        sp.noFlash  = false;
        sp.noAnim   = false;
        this.addChild(sp);
        return sp;
    };

    // Aplica flash de tela e tint no sprite
    Sprite_Popup.prototype._applyFlash = function (color, duration) {
        this._flashColor    = color.slice();
        this._flashDuration = duration;
        $gameScreen.startFlash(color, duration);
    };

    Sprite_Popup.prototype.update = function () {
        Sprite.prototype.update.call(this);
        if (this._pendingDesc) {
            if (!this._damageBitmap.isReady()) { return; }
            var desc = this._pendingDesc;
            this._pendingDesc = null;
            this._applySetup(desc);
        }
        if (this._duration > 0) {
            this._duration--;
            var ch = this.children;
            for (var i = 0; i < ch.length; i++) {
                this._updateChild(ch[i]);
            }
        }
        this._updateFlash();
        this._updateOpacity();
    };

    Sprite_Popup.prototype._updateChild = function (sp) {
        if (sp.noAnim) { return; }
        sp.dy += 0.5;
        sp.ry += sp.dy;
        if (sp.ry >= 0) {
            sp.ry  = 0;
            sp.dy *= -0.6;
        }
        sp.y = Math.round(sp.ry);
        if (!sp.noFlash) { sp.setBlendColor(this._flashColor); }
    };

    Sprite_Popup.prototype._updateFlash = function () {
        if (this._flashDuration > 0) {
            var d = this._flashDuration--;
            this._flashColor[3] *= (d - 1) / d;
        }
    };

    Sprite_Popup.prototype._updateOpacity = function () {
        if (this._duration < 10) {
            this.opacity = 255 * this._duration / 10;
        }
    };

    Sprite_Popup.prototype.isPlaying = function () {
        return this._duration > 0;
    };

    //=========================================================================
    // Sprite_Character — loop SRPG que drena a fila completa de uma vez
    // Substitui a versão do SRPG_core que criava apenas um sprite por chamada
    //=========================================================================

    Sprite_Character.prototype.setupDamagePopup_MB = function () {
        var array = $gameSystem.EventToUnit(this._character.eventId());
        if (!$gameSystem.isSRPGMode() || !array || !array[1]) { return; }

        var battler = array[1];
        while (battler.isDamagePopupRequested()) {
            var desc   = battler.shiftPopup();
            var sprite = new Sprite_Popup();
            sprite.x = this.x + (desc.offsetX || 0);
            sprite.y = this.y + (desc.offsetY || 0);
            sprite.z = 9;
            sprite.setup(desc);
            this._damages.push(sprite);
            this.parent.addChild(sprite);
        }
        battler.clearResult();
    };

    // Exposto para o DT_UnitOverlay (visual dos popups de texto).
    $.Sprite_Popup = Sprite_Popup;

})(DigimonPopups);
