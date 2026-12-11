//=============================================================================
// DT_MapTileRules.js
//=============================================================================
/*:
 * @plugindesc v1.2 Correções por casa nos mapas de combate (teleporte e movimento), lidas da nota do mapa.
 * @author DigiTati
 *
 * @help
 * Os tiles valem para todos os mapas do tileset. Este plugin deixa corrigir
 * uma casa em UM mapa, sem mexer no tileset. A tela Mapas do Criador do Banco
 * de Dados escreve o bloco sozinha; ele fica na nota do mapa:
 *
 *   <DT Tile Rules>
 *   noland: 3,4 5,6
 *   land: 7,8
 *   block: 9,10
 *   open: 11,12
 *   jumponly: 13,14
 *   lv2block: 15,16
 *   </DT Tile Rules>
 *
 * noland  Habilidades <cellTarget> (teleporte) não pousam nesta casa.
 * land    Pousam aqui mesmo com etiqueta proibida ou etiqueta 7; a etiqueta da
 *         própria casa também deixa de bloquear a linha de visão.
 * block   Nenhuma unidade entra andando, nem as que atravessam terreno.
 * open    Toda unidade entra e sai andando, com custo 1.
 * jumponly  Só entra andando a unidade com o estado 11 ou 125 (Pulo do Macaco),
 *         com custo 1. Para as outras unidades, a casa é igual a block.
 * lv2block  A unidade com o estado 125 (Pulo do Macaco Lv2) não entra andando.
 *         Para as outras unidades, a casa continua como estava.
 *
 * Coloque abaixo de SRPG_PositionEffects, SRPG_RangeControl e
 * SRPG_ModifiedMoveTable. Mapa sem o bloco não muda nada. Nada é guardado no
 * save: as regras vêm sempre da nota do mapa.
 */

(function () {
    'use strict';

    var EMPTY = { noland: {}, land: {}, block: {}, open: {}, jumponly: {}, lv2block: {} };
    var JUMP_STATES = [11, 125];
    var JUMP_LV2_STATE = 125;
    var _source = null;
    var _rules = EMPTY;
    var _bypassX = -1;
    var _bypassY = -1;

    function parse(note) {
        var match = /<DT Tile Rules>([\s\S]*?)<\/DT Tile Rules>/i.exec(String(note || ''));
        if (!match) return EMPTY;
        var out = { noland: {}, land: {}, block: {}, open: {}, jumponly: {}, lv2block: {} };
        match[1].split(/\r?\n/).forEach(function (line) {
            var row = /^\s*(noland|land|block|open|jumponly|lv2block)\s*:\s*(.*)$/i.exec(line);
            if (!row) return;
            var bucket = out[row[1].toLowerCase()];
            (row[2].match(/\d+\s*,\s*\d+/g) || []).forEach(function (cell) {
                bucket[cell.replace(/\s/g, '')] = true;
            });
        });
        return out;
    }

    // Nunca guardar isto no Game_Map: ele vai para o save.
    function rules() {
        if (_source !== $dataMap) {
            _source = $dataMap;
            _rules = parse($dataMap && $dataMap.note);
        }
        return _rules;
    }

    function keyOf(x, y) {
        return x + ',' + y;
    }

    // null = nao e unidade (cursor, evento comum): a regra nao vale para ela.
    function unitOf(character) {
        if (!(character instanceof Game_Event)) return null;
        var unit = $gameSystem.EventToUnit(character.eventId());
        return unit && unit[1] && unit[1].isStateAffected ? unit[1] : null;
    }

    function hasJumped(unit) {
        return JUMP_STATES.some(function (id) { return unit.isStateAffected(id); });
    }

    //-------------------------------------------------------------------------
    // Movimento. isMapPassable tambem vale na hora de andar (moveStraight).
    //-------------------------------------------------------------------------
    var _isMapPassable = Game_CharacterBase.prototype.isMapPassable;
    Game_CharacterBase.prototype.isMapPassable = function (x, y, d) {
        var r = rules();
        var x2 = $gameMap.roundXWithDirection(x, d);
        var y2 = $gameMap.roundYWithDirection(y, d);
        var to = keyOf(x2, y2);
        var from = keyOf(x, y);
        if (r.block[to]) return false;
        var unit = r.jumponly[to] || r.jumponly[from] || r.lv2block[to] ? unitOf(this) : null;
        if (r.lv2block[to] && unit && unit.isStateAffected(JUMP_LV2_STATE)) return false;
        var jumped = !!unit && hasJumped(unit);
        if (r.jumponly[to] && unit) return jumped;
        if (r.open[to]) return true;
        if (r.open[from] || (r.jumponly[from] && jumped)) return $gameMap.isPassable(x2, y2, this.reverseDir(d));
        return _isMapPassable.call(this, x, y, d);
    };

    var _srpgMoveCanPass = Game_CharacterBase.prototype.srpgMoveCanPass;
    Game_CharacterBase.prototype.srpgMoveCanPass = function (x, y, d) {
        var x2 = $gameMap.roundXWithDirection(x, d);
        var y2 = $gameMap.roundYWithDirection(y, d);
        var r = rules();
        var to = keyOf(x2, y2);
        if (r.block[to] && $gameMap.isValid(x2, y2)) return false;
        if ((r.jumponly[to] || r.lv2block[to]) && $gameMap.isValid(x2, y2)) {
            var unit = unitOf(this);
            if (unit && r.jumponly[to] && !hasJumped(unit)) return false;
            if (unit && r.lv2block[to] && unit.isStateAffected(JUMP_LV2_STATE)) return false;
        }
        return _srpgMoveCanPass.apply(this, arguments);
    };

    var _srpgMoveCost = Game_Map.prototype.srpgMoveCost;
    Game_Map.prototype.srpgMoveCost = function (x, y) {
        var r = rules();
        var key = keyOf(x, y);
        if (r.open[key] || r.jumponly[key]) return 1;
        return _srpgMoveCost.apply(this, arguments);
    };

    //-------------------------------------------------------------------------
    // Teleporte. A etiqueta so some para a propria casa, durante cada teste.
    //-------------------------------------------------------------------------
    var _terrainTag = Game_Map.prototype.terrainTag;
    Game_Map.prototype.terrainTag = function (x, y) {
        if (x === _bypassX && y === _bypassY) return 0;
        return _terrainTag.call(this, x, y);
    };

    function withBypass(x, y, fn) {
        var oldX = _bypassX;
        var oldY = _bypassY;
        _bypassX = x;
        _bypassY = y;
        try {
            return fn();
        } finally {
            _bypassX = oldX;
            _bypassY = oldY;
        }
    }

    var _positionIsValidTarget = Game_System.prototype.positionIsValidTarget;
    Game_System.prototype.positionIsValidTarget = function (x, y) {
        var r = rules();
        var key = keyOf(x, y);
        if (r.noland[key]) return false;
        if (!r.land[key]) return _positionIsValidTarget.call(this, x, y);
        var self = this;
        return withBypass(x, y, function () { return _positionIsValidTarget.call(self, x, y); });
    };

    var _srpgHasLoS = Game_Map.prototype.srpgHasLoS;
    Game_Map.prototype.srpgHasLoS = function (x1, y1, x2, y2) {
        if (!rules().land[keyOf(x2, y2)]) return _srpgHasLoS.apply(this, arguments);
        var self = this;
        var args = arguments;
        return withBypass(x2, y2, function () { return _srpgHasLoS.apply(self, args); });
    };

    var _srpgRangeCanPass = Game_CharacterBase.prototype.srpgRangeCanPass;
    Game_CharacterBase.prototype.srpgRangeCanPass = function (x, y, d) {
        var x2 = $gameMap.roundXWithDirection(x, d);
        var y2 = $gameMap.roundYWithDirection(y, d);
        if ($gameMap.isValid(x2, y2) && rules().land[keyOf(x2, y2)]) return true;
        return _srpgRangeCanPass.call(this, x, y, d);
    };
})();
