//-----------------------------------------------------------------------------
// SRPG_SpecialRangeEx.js
// Copyright (c) 2024 Digimon Tactics Team. All rights reserved.
// Released under the MIT license.
// http://opensource.org/licenses/mit-license.php
//=============================================================================

/*:
 * @plugindesc Extends SRPG specialRange with new targeting shapes.
 * Load AFTER SRPG_RangeControl.js.
 * @author Digimon Tactics
 *
 * @help
 * Adds new values for the <specialRange:X> note tag on skills and items.
 *
 * NEW RANGES
 * ----------
 * forward
 *   A fixed cross (4 cardinal arms) centered on the unit's own position —
 *   does not depend on facing. Functionally equivalent to the existing
 *   'rook'/'luke' range, kept as its own name for note-tag clarity.
 *   The arm length is controlled by <srpgRange:N>.
 *
 * cone
 *   A triangle that widens in the facing direction (45° half-angle).
 *   At range 1 → 1 tile, range 2 → 3 tiles, range 3 → 5 tiles, etc.
 *   Use for breath attacks, shotgun blasts, fan-shaped sweeps.
 *
 * knightL
 *   Only the eight exact L-positions of a chess-knight jump:
 *   (±2, ±1) and (±1, ±2) relative to the user.
 *   Different from the existing 'knight' range (which rejects lines/diagonals
 *   but still covers many more tiles). Use <srpgRange:3> or higher so BFS
 *   can reach the L positions.
 *   Use for lightning-speed strikes or teleport attacks.
 *
 * checker
 *   Alternating checkerboard tiles — only tiles whose (x+y) parity matches
 *   the user's (x+y) parity.
 *   Requires <srpgRange:2> or higher (range 1 adjacent tiles are all
 *   opposite-parity and would yield zero valid targets).
 *   Use for magical zone effects, Geo-symbol-style debuffs.
 *
 * fronthalf
 *   A 270° arc: everything in front and to the flanks, excluding only the
 *   direct rear half-plane.
 *   Use for sweeping semi-circle attacks, guard-break charges.
 *
 * COMBINATIONS
 * ------------
 * specialRange and srpgAreaRange/srpgAreaType are independent and can be
 * combined freely:
 *
 *   <srpgRange:4>
 *   <specialRange:cone>
 *   <srpgAreaRange:1>
 *   <srpgAreaType:cross>
 *   → selects one tile in the facing cone; the cross around that tile is hit.
 *
 * Both <srpgLoS> (from SRPG_RangeControl) and all new ranges work together —
 * LoS is checked after the shape filter, so blocked tiles are still rejected.
 */

(function () {
    'use strict';

    var _srpgRangeExtentionEx = Game_CharacterBase.prototype.srpgRangeExtention;

    Game_CharacterBase.prototype.srpgRangeExtention = function (x, y, oriX, oriY, skill, range) {
        var specialRange = skill && skill.meta.specialRange;
        var shapeResult;

        switch (specialRange) {
        case 'forward':
            shapeResult = this._srpgRangeForward(x, y, oriX, oriY);
            break;
        case 'cone':
            shapeResult = this._srpgRangeCone(x, y, oriX, oriY);
            break;
        case 'knightL':
            shapeResult = this._srpgRangeKnightL(x, y, oriX, oriY);
            break;
        case 'checker':
            shapeResult = this._srpgRangeChecker(x, y, oriX, oriY);
            break;
        case 'fronthalf':
            shapeResult = this._srpgRangeFronthalf(x, y, oriX, oriY);
            break;
        default:
            return _srpgRangeExtentionEx.apply(this, arguments);
        }

        if (!shapeResult) return false;
        // Continue the chain so LoS (SRPG_RangeControl) is still applied.
        return _srpgRangeExtentionEx.apply(this, arguments);
    };

    // forward — fixed cross (4 cardinal arms), centered on the unit
    Game_CharacterBase.prototype._srpgRangeForward = function (x, y, oriX, oriY) {
        return x === oriX || y === oriY;
    };

    // cone — expanding triangle in facing direction (45° half-angle per side)
    Game_CharacterBase.prototype._srpgRangeCone = function (x, y, oriX, oriY) {
        var dx = x - oriX;
        var dy = y - oriY;
        switch (this.direction()) {
        case 6: return dx > 0 && Math.abs(dy) <= dx;
        case 4: return dx < 0 && Math.abs(dy) <= -dx;
        case 2: return dy > 0 && Math.abs(dx) <= dy;
        case 8: return dy < 0 && Math.abs(dx) <= -dy;
        }
        return false;
    };

    // knightL — only the eight exact chess-knight L positions
    Game_CharacterBase.prototype._srpgRangeKnightL = function (x, y, oriX, oriY) {
        var dx = Math.abs(x - oriX);
        var dy = Math.abs(y - oriY);
        return (dx === 2 && dy === 1) || (dx === 1 && dy === 2);
    };

    // checker — alternating checkerboard (same (x+y) parity as origin)
    Game_CharacterBase.prototype._srpgRangeChecker = function (x, y, oriX, oriY) {
        return (x + y) % 2 === (oriX + oriY) % 2;
    };

    // fronthalf — 270° arc; excludes only the direct rear half-plane
    Game_CharacterBase.prototype._srpgRangeFronthalf = function (x, y, oriX, oriY) {
        switch (this.direction()) {
        case 6: return x >= oriX;
        case 4: return x <= oriX;
        case 2: return y >= oriY;
        case 8: return y <= oriY;
        }
        return false;
    };

})();
