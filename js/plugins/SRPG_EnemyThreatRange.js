/*:
 * @plugindesc Mostra a Zona de Ameaça real dos inimigos ao abrir a janela de status.
 * @author ChatGPT (corrigido)
 *
 * Requer:
 * SRPG_core
 * SRPG_RangeControl
 * SRPG_AoE
 */

(function() {

    //=============================================================================
    // Calcula e exibe a zona de ameaça do inimigo
    //=============================================================================
    Game_System.prototype.srpgRangeListIncludes = function(x, y) {
        var rangeList = $gameTemp.rangeList();
        for (var i = 0; i < rangeList.length; i++) {
            if (rangeList[i][0] === x && rangeList[i][1] === y) {
                return true;
            }
        }
        return false;
    };

    Game_System.prototype.srpgPushRangeCell = function(x, y, flag) {
        if (!this.srpgRangeListIncludes(x, y)) {
            $gameTemp.pushRangeList([x, y, flag]);
        }
    };

    Game_System.prototype.srpgPushAoEThreat = function(skill, oriX, oriY) {
        var size = Number(skill.meta.srpgAreaRange || 0);
        if (size <= 0) return;
        var minSize = Number(skill.meta.srpgAreaMinRange || 0);
        var shape = String(skill.meta.srpgAreaType || '').toLowerCase() || 'circle';

        var directions = ['circle', 'square', 'checker', 'star'].includes(shape) ? [5] : [2, 4, 6, 8];
        for (var dx = -size; dx <= size; dx++) {
            for (var dy = -size; dy <= size; dy++) {
                var x = oriX + dx;
                var y = oriY + dy;
                if (!$gameMap.isValid(x, y)) continue;
                for (var i = 0; i < directions.length; i++) {
                    if ($gameMap.inArea(dx, dy, size, minSize, shape, directions[i])) {
                        this.srpgPushRangeCell(x, y, true);
                        break;
                    }
                }
            }
        }
    };

    Game_System.prototype.srpgDedupRangeList = function() {
        var list = $gameTemp.rangeList();
        var seen = {};
        var newList = [];
        for (var i = 0; i < list.length; i++) {
            var cell = list[i];
            var key = cell[0] + ',' + cell[1];
            if (!seen[key]) {
                seen[key] = true;
                newList.push(cell);
            }
        }
        $gameTemp._RangeList = newList;
    };

    Game_System.prototype.srpgDedupMoveList = function() {
        var list = $gameTemp.moveList();
        var seen = {};
        var newList = [];
        for (var i = 0; i < list.length; i++) {
            var cell = list[i];
            var key = cell[0] + ',' + cell[1];
            if (!seen[key]) {
                seen[key] = true;
                newList.push(cell);
            }
        }
        $gameTemp._MoveList = newList;
    };

    Game_System.prototype.srpgEventByBattler = function(battlerArray) {
        if (!battlerArray) return null;
        var type = battlerArray[0];
        var battler = battlerArray[1];
        if (type === 'actor') {
            var eventId = this.ActorToEvent(battler.actorId());
            return eventId ? $gameMap.event(eventId) : null;
        }
        if (type === 'enemy') {
            var events = $gameMap.events();
            for (var i = 0; i < events.length; i++) {
                var event = events[i];
                var unit = this.EventToUnit(event.eventId());
                if (unit && unit[0] === 'enemy' && unit[1] === battler) {
                    return event;
                }
            }
        }
        return null;
    };

    Game_System.prototype.srpgMakeThreatTable = function(event) {
        var self = this;
        var battlerArray = this.EventToUnit(event.eventId());
        if (!battlerArray) return;
        var battler = battlerArray[1];
        // Limpa tabelas anteriores (clearMoveTable já zera o MoveTable e RangeTable)
        $gameTemp.clearMoveTable();

        // Calcula a tabela de movimento
        $gameTemp.initialMoveTable(
            event.posX(),
            event.posY(),
            battler.srpgMove()
        );

        event.makeMoveTable(
            event.posX(),
            event.posY(),
            battler.srpgMove(),
            [0],
            battler.srpgThroughTag()
        );

        var moveList = $gameTemp.moveList();

        // Coleta todas as skills usáveis
        var skills = [];

        var attackSkill = $dataSkills[battler.attackSkillId()];
        if (attackSkill) skills.push(attackSkill);

        if (typeof battler.skills === 'function') {
            battler.skills().forEach(function(skill) {
                if (skill && skills.indexOf(skill) < 0) skills.push(skill);
            });
        } else if (!battler.isActor() && battler.enemy()) {
            battler.enemy().actions.forEach(function(action) {
                var skill = $dataSkills[action.skillId];
                if (skill && skills.indexOf(skill) < 0) skills.push(skill);
            });
        }

        console.log('SRPG EnemyThreatRange: collected skills', skills.map(function(skill) {
            return skill ? skill.name : null;
        }));

        var hasAoE = false;

        // Inicializa a tabela de AoE para que makeAoETable funcione corretamente
        if (typeof $gameTemp.makeSearchedAoETable === 'function') {
            $gameTemp.makeSearchedAoETable();
        }

        // Para cada posição alcançável, calcula o range de cada skill
        moveList.forEach(function(pos) {
            var x = pos[0];
            var y = pos[1];

            skills.forEach(function(skill) {
                if (!skill) return;
                if (skill.id !== battler.attackSkillId() && battler.isActor() && !battler.canUse(skill)) return;

                var range = battler.srpgSkillRange(skill);
                var areaRange = Number(skill.meta.srpgAreaRange) || 0;
                var areaMinRange = Number(skill.meta.srpgAreaMinRange) || 0;
                var shape = String(skill.meta.srpgAreaType || 'circle').toLowerCase();
                var canAoE = areaRange > 0 && event.canDrawAoE && event.canDrawAoE(areaRange);

                console.log('SRPG EnemyThreatRange: adding range', {
                    skill: skill.name,
                    x: x,
                    y: y,
                    range: range,
                    areaRange: areaRange,
                    shape: shape,
                    aoe: canAoE
                });

                if (canAoE && typeof event.makeAoETable === 'function') {
                    hasAoE = true;
                    event.makeAoETable(x, y, range, null, skill, areaRange, areaMinRange, shape, battler);
                } else {
                    event.makeRangeTable(x, y, range, null, x, y, skill);
                    if (areaRange > 0) {
                        self.srpgPushAoEThreat(skill, x, y);
                    }
                }
            });
        });

        if (hasAoE && typeof $gameTemp.convertRangeList === 'function') {
            $gameTemp.convertRangeList($gameMap.width(), $gameMap.height());
        }

        // CORREÇÃO PRINCIPAL: deduplica e transfere o rangeList para o moveList
        // antes de redesenhar o tilemap SRPG
        this.srpgDedupRangeList();
        $gameTemp.pushRangeListToMoveList();
        this.srpgDedupMoveList();
        $gameTemp.setResetMoveList(true);
    };

    //=============================================================================
    // CORREÇÃO: Hook na abertura da janela de status do inimigo
    //=============================================================================
    var _Game_System_setSrpgStatusWindowNeedRefresh = Game_System.prototype.setSrpgStatusWindowNeedRefresh;
    Game_System.prototype.setSrpgStatusWindowNeedRefresh = function(battlerArray) {
        _Game_System_setSrpgStatusWindowNeedRefresh.call(this, battlerArray);
        if (!battlerArray || !battlerArray[1] || battlerArray[1].isActor()) return;
        console.log('SRPG EnemyThreatRange: setSrpgStatusWindowNeedRefresh', battlerArray);
        var event = this.srpgEventByBattler(battlerArray);
        if (!event) {
            console.log('SRPG EnemyThreatRange: event not found for battlerArray', battlerArray);
        }
        if (event) {
            this.srpgMakeThreatTable(event);
        }
    };

    // Substitui o método que exibe range ao mover cursor sobre evento, se existir
    var _Game_System_srpgShowEnemyRange = Game_System.prototype.srpgShowEnemyRange;
    if (typeof _Game_System_srpgShowEnemyRange === 'function') {
        Game_System.prototype.srpgShowEnemyRange = function(event) {
            _Game_System_srpgShowEnemyRange.call(this, event);
            this.srpgMakeThreatTable(event);
        };
    }

    //=============================================================================
    // CORREÇÃO: Intercepta o método que constrói range de inimigo, se existir
    //=============================================================================
    var _srpgMakeEnemyRangeTable = Game_System.prototype.srpgMakeEnemyRangeTable;
    if (typeof _srpgMakeEnemyRangeTable === 'function') {
        Game_System.prototype.srpgMakeEnemyRangeTable = function(event) {
            _srpgMakeEnemyRangeTable.call(this, event);
            this.srpgMakeThreatTable(event);
        };
    } else {
        Game_System.prototype.srpgMakeEnemyRangeTable = function(event) {
            this.srpgMakeThreatTable(event);
        };
    }

})();