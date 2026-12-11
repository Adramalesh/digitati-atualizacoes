//=============================================================================
// SRPG_HUDMakerEnemyFace.js
//=============================================================================
/*:
 * @plugindesc Adds SRPG enemy face support to SRD_HUDMaker's Actor Face element.
 * Set "Actor ID" to -1 in a Face element to display the prediction target's face.
 * @author custom
 *
 * @help
 * Load order: after SRPG_core.js and SRD_HUDMaker.js
 *
 * In SRD_HUDMaker, create an "Actor Face" element and set its
 * "Actor ID" expression to: -1
 *
 * The element will show the current SRPG prediction target's face.
 * Reads <faceName:X> / <faceIndex:X> meta tags from the enemy database.
 * Falls back to the battler sprite if no faceName is defined.
 *
 * IMPLEMENTATION NOTE:
 * Sprite_HUDFace lives inside SRD_HUDMaker's IIFE. Prototype patching is
 * bypassed entirely; instead we intercept HUDManager.getRebuildSprite and
 * inject instance-level overrides after safe construction.
 */

(function() {

    function _rgbaFromHex(hex, alpha) {
        hex = String(hex).replace('#', '');
        if (hex.length === 3) hex = hex[0]+hex[0]+hex[1]+hex[1]+hex[2]+hex[2];
        var r = parseInt(hex.substring(0, 2), 16) || 0;
        var g = parseInt(hex.substring(2, 4), 16) || 0;
        var b = parseInt(hex.substring(4, 6), 16) || 0;
        return 'rgba('+r+','+g+','+b+','+(alpha/255).toFixed(3)+')';
    }

    //--------------------------------------------------------------------------
    // 1. Armazena dados de face do inimigo-alvo quando a prediction muda
    //--------------------------------------------------------------------------
    if (typeof Window_SrpgPrediction !== 'undefined') {
        var _alias_setBattler = Window_SrpgPrediction.prototype.setBattler;
        Window_SrpgPrediction.prototype.setBattler = function(data1, data2) {
            _alias_setBattler.call(this, data1, data2);
            if (data2[0] === 'enemy') {
                var enemy = data2[1];
                var meta  = enemy.enemy().meta;
                $gameTemp._srpgEnemyFaceHUD = {
                    isActor:     false,
                    faceName:    meta.faceName    || null,
                    faceIndex:   Number(meta.faceIndex) || 0,
                    battlerName: enemy.battlerName(),
                    battlerHue:  enemy.battlerHue()
                };
            } else if (data2[0] === 'actor') {
                var actor = data2[1];
                $gameTemp._srpgEnemyFaceHUD = {
                    isActor:   true,
                    faceName:  actor.faceName(),
                    faceIndex: actor.faceIndex()
                };
            } else {
                $gameTemp._srpgEnemyFaceHUD = null;
            }
        };
    }

    //--------------------------------------------------------------------------
    // Guard
    //--------------------------------------------------------------------------
    if (typeof HUDManager === 'undefined' ||
        !HUDManager.types ||
        !HUDManager.types['Actor Face']) {
        console.warn('SRPG_HUDMakerEnemyFace: HUDManager ou tipo "Actor Face" não encontrado.');
        return;
    }

    //--------------------------------------------------------------------------
    // 2. Intercepta a criação do sprite antes do construtor chamar initialize
    //    Cria com actorId seguro e depois injeta métodos na instância.
    //--------------------------------------------------------------------------
    var _alias_getRebuildSprite = HUDManager.getRebuildSprite;
    HUDManager.getRebuildSprite = function(data) {
        if (data.type === 'Actor Face') {
            var id;
            try { id = Number(eval(data['Actor ID'])); } catch(e) { id = 1; }
            if (id < 0) {
                var leader  = $gameParty.leader();
                var safeId  = leader ? leader.actorId() : 1;
                // Constrói com actor válido para não travar no initialize original
                var safeData = Object.assign({}, data, {'Actor ID': String(safeId)});
                var sprite   = _alias_getRebuildSprite.call(this, safeData);
                _installEnemyFace(sprite, data['Actor ID']);
                return sprite;
            }
        }
        return _alias_getRebuildSprite.call(this, data);
    };

    //--------------------------------------------------------------------------
    // Injeta comportamento de face de inimigo diretamente na instância
    //--------------------------------------------------------------------------
    function _installEnemyFace(sprite, actorIdExpr) {
        // Sobe dois níveis do prototype: Sprite_HUDFace.prototype → Sprite_HUDObject.prototype
        var sfProto = Object.getPrototypeOf(sprite);        // Sprite_HUDFace.prototype
        var soProto = Object.getPrototypeOf(sfProto);       // Sprite_HUDObject.prototype

        // Estado inicial para modo inimigo
        sprite['Actor ID']     = actorIdExpr;  // restaura '-1'
        sprite._value          = -1;
        sprite._curFace        = '';
        sprite._actor          = { faceName: function(){ return ''; }, faceIndex: function(){ return 0; } };
        sprite._srpgEnemyKey   = '';

        // ── update ────────────────────────────────────────────────────────────
        sprite.update = function() {
            soProto.update.call(this);
            if (!this._isActive) return;
            var faceData = $gameTemp._srpgEnemyFaceHUD;
            var key = faceData ? (faceData.faceName || faceData.battlerName || '') + (faceData.faceIndex || 0) : '';
            if (this._srpgEnemyKey !== key) {
                this._srpgEnemyKey = key;
                this._value = -1;
                this.refresh(true);
            }
        };

        // ── refreshProperties ────────────────────────────────────────────────
        sprite.refreshProperties = function() {
            var faceData = $gameTemp._srpgEnemyFaceHUD;
            var width    = parseInt(this['Width']);
            var height   = parseInt(this['Height']);
            this.resizeBitmap(this.bitmap, width, height);
            this.z      = parseInt(this['Layer']);
            this._value = -1;
            if (faceData && faceData.faceName) {
                // Ator-alvo ou inimigo com faceName: carrega do sheet de faces
                this._oBitmap = ImageManager.loadFace(faceData.faceName);
            } else if (faceData && !faceData.isActor) {
                // Inimigo sem faceName: usa battler sprite como fallback
                this._oBitmap = $gameSystem.isSideView()
                    ? ImageManager.loadSvEnemy(faceData.battlerName, faceData.battlerHue)
                    : ImageManager.loadEnemy(faceData.battlerName, faceData.battlerHue);
            } else {
                this._oBitmap = new Bitmap(width, height);
            }
            this.refreshMask(width, height);
        };

        // ── refreshBitmap ────────────────────────────────────────────────────
        sprite.refreshBitmap = function() {
            var faceData = $gameTemp._srpgEnemyFaceHUD;
            var width    = parseInt(this['Width']);
            var height   = parseInt(this['Height']);
            this.bitmap.clear();
            var color = _rgbaFromHex(this['Background Color'], parseInt(this['Background Alpha']));
            this.bitmap.fillRect(0, 0, width, height, color);
            if (faceData && this._oBitmap) {
                if (faceData.faceName) {
                    // Ator ou inimigo com face sheet: recorta pelo faceIndex
                    var pw  = Window_Base._faceWidth;
                    var ph  = Window_Base._faceHeight;
                    var sx  = faceData.faceIndex % 4 * pw;
                    var sy  = Math.floor(faceData.faceIndex / 4) * ph;
                    this.bitmap.blt(this._oBitmap, sx, sy, pw, ph, 0, 0, width, height);
                } else {
                    // Fallback battler (inimigo sem faceName): recorta do centro
                    var bm  = this._oBitmap;
                    var sw  = Math.min(width, bm.width);
                    var sh  = Math.min(height, bm.height);
                    var bsx = Math.floor(Math.max(bm.width  / 2 - width  / 2, 0));
                    var bsy = Math.floor(Math.max(bm.height / 2 - height / 2, 0));
                    this.bitmap.blt(bm, bsx, bsy, sw, sh, 0, 0, width, height);
                }
            }
            this.setupSnaps();
        };
    }

})();
