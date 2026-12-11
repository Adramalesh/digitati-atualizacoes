//=============================================================================
// DT_JumpMarkers.js
//=============================================================================
/*:
 * @plugindesc v1.2 Pulo do Macaco: indicadores no mapa no Visual DigiTati.
 * Requer DT_DTerminal e DT_JumpLanding.
 * @author DigiTati
 *
 * @param Ready Color
 * @text Cor do pulo disponível
 * @desc Cor CSS do ponto que a unidade alcança neste turno.
 * @default #ffc440
 *
 * @param Blocked Color
 * @text Cor do pulo bloqueado
 * @desc Cor CSS do ponto com a chegada ocupada.
 * @default #ff3d5e
 *
 * @param Far Color
 * @text Cor do ponto fora de alcance
 * @desc Cor CSS do ponto que a unidade não alcança neste turno.
 * @default #c8d6e5
 *
 * @help
 * Substitui o ícone do macaco (MOG_EventIndicators) por indicadores que dizem
 * onde a unidade pode pular. Os eventos comuns 19, 36, 7 e 45 continuam como
 * estão; só o ícone "Pulo_Macaco" deixa de ser desenhado.
 *
 * Tela de preparo: mostra os pontos de Subir que alguém da equipe pode usar.
 * Com uma unidade selecionada no preparo, mostra só os pontos dela.
 *
 * Unidade selecionada (movimento): valem as mesmas regras do comando no menu
 * de ações (condição do evento, switches e casa de chegada livre).
 *   Dourado  a unidade alcança neste turno; o arco mostra a chegada.
 *   Vermelho a unidade alcança, mas a chegada está ocupada.
 *   Cinza    fora do alcance deste turno.
 *
 * Com o cursor sobre um ponto, um rótulo diz o que ele faz. Ponto com uma
 * unidade em cima não mostra selo nem rótulo, e o menu de ações não mostra
 * indicadores: lá o comando já diz que dá para pular.
 *
 * Coloque abaixo de DT_DTerminal, MOG_EventIndicators e DT_JumpLanding.
 *
 * Script (testes): DTJumpMarkers.scan()
 */

(function () {
    'use strict';

    if (!window.DTUI || !window.DTJumpLanding) {
        console.error('DT_JumpMarkers: DT_DTerminal e DT_JumpLanding precisam estar acima deste plugin.');
        return;
    }

    var UI = window.DTUI;
    var params = PluginManager.parameters('DT_JumpMarkers');

    function paramText(name, fallback) {
        var value = params[name];
        return value === undefined || String(value).trim() === '' ? fallback : String(value).trim();
    }

    var READY = 'ready';
    var FAR = 'far';
    var BLOCKED = 'blocked';
    var COLORS = {};
    COLORS[READY] = paramText('Ready Color', UI.GOLD);
    COLORS[FAR] = paramText('Far Color', '#c8d6e5');
    COLORS[BLOCKED] = paramText('Blocked Color', '#ff3d5e');

    var KINDS = { Subir: 'up', Descer: 'down' };
    var MOG_ICON = 'Pulo_Macaco';
    // O CE 45 desliga esta switch quando o par de regiões está ocupado.
    var GATE_SWITCH = 289;
    var ON_TOP_STATES = [11, 125];

    var SHADE = 'rgba(8, 16, 34, 0.75)';
    var PANEL = 'rgba(8, 16, 34, 0.94)';
    var RESCAN_FRAMES = 15;
    var FADE_FRAMES = 10;
    var FLOOR_Z = 0.6;
    var BADGE_WIDTH = 30;
    var BADGE_HEIGHT = 36;
    var BADGE_LIFT = 8;
    var ARC_START_GAP = 12;
    var ARC_END_GAP = 26;
    var RUNNER_SPEED = 0.014;

    //=========================================================================
    // Ícone antigo
    //=========================================================================

    if (window.EventIndicators) {
        var _isVisible = EventIndicators.prototype.isVisible;
        EventIndicators.prototype.isVisible = function () {
            return this.data().fileName !== MOG_ICON && _isVisible.call(this);
        };
    }

    //=========================================================================
    // Quais pontos mostrar
    //=========================================================================

    var _conditions = {};

    function compiledCondition(code) {
        if (!_conditions[code]) {
            // Mesmas variáveis que o SRPG_AdvancedInteraction usa no eval.
            _conditions[code] = new Function('a', 's', 'v', 'ea', 'eb', 'return (' + code + ');');
        }
        return _conditions[code];
    }

    function conditionCode(list) {
        var first = list[0];
        if (!first || first.code !== 108) return null;
        var match = /\s*<condition:(.+)>/.exec(first.parameters[0]);
        return match ? match[1] : null;
    }

    function canUse(list, event, battler, activeEvent) {
        var code = conditionCode(list);
        if (!code) return true;
        try {
            return !!compiledCondition(code)(battler, $gameSwitches._data, $gameVariables._data, activeEvent, event);
        } catch (e) {
            return false;
        }
    }

    function meetsWithoutGate(event, page) {
        var conditions = Object.create(page.conditions);
        if (conditions.switch1Id === GATE_SWITCH) conditions.switch1Valid = false;
        if (conditions.switch2Id === GATE_SWITCH) conditions.switch2Valid = false;
        return event.meetsConditions({ conditions: conditions, list: page.list });
    }

    // live = o comando existe agora. Sem página só por causa da switch 289, o
    // ponto continua na tela como bloqueado.
    function pointPage(event) {
        var page = event.page();
        if (page) return { list: page.list, live: true };
        var pages = event.event().pages;
        for (var i = pages.length - 1; i >= 0; i--) {
            if (meetsWithoutGate(event, pages[i])) return { list: pages[i].list, live: false };
        }
        return null;
    }

    function readPoints() {
        var points = [];
        $gameMap.events().forEach(function (event) {
            var kind = KINDS[event.getInteractionName()];
            if (!kind || event.isErased() || event.isType() !== 'unitEvent') return;
            var page = pointPage(event);
            var jump = page ? window.DTJumpLanding.jumpOf(page.list) : null;
            if (!jump) return;
            points.push({
                event: event,
                list: page.list,
                live: page.live,
                kind: kind,
                x: event.posX(),
                y: event.posY(),
                landX: event.posX() + jump.x,
                landY: event.posY() + jump.y
            });
        });
        return points;
    }

    function isAt(event, x, y) {
        return !!event && event.posX() === x && event.posY() === y;
    }

    function tileIsOpen(x, y, self) {
        return isAt(self, x, y) || $gameMap.positionIsOpen(x, y);
    }

    function landingIsOpen(point, self) {
        return point.live && tileIsOpen(point.landX, point.landY, self);
    }

    function selectedActor() {
        var event = $gameTemp.activeEvent();
        if (!event || !event.eventId) return null;
        var unit = $gameSystem.EventToUnit(event.eventId());
        return unit && unit[0] === 'actor' ? { event: event, battler: unit[1] } : null;
    }

    function fieldActors() {
        var actors = $gameParty.allMembers().slice();
        $gameMap.events().forEach(function (event) {
            var unit = $gameSystem.EventToUnit(event.eventId());
            if (unit && unit[0] === 'actor' && actors.indexOf(unit[1]) < 0) actors.push(unit[1]);
        });
        return actors;
    }

    function pointName(point) {
        return point.kind === 'up' ? 'Subir' : 'Descer';
    }

    function markerFrom(point, status, label) {
        return {
            id: point.event.eventId(),
            x: point.x,
            y: point.y,
            landX: point.landX,
            landY: point.landY,
            kind: point.kind,
            status: status,
            label: label
        };
    }

    function reachableTiles(selected) {
        var tiles = {};
        tiles[selected.event.posX() + ',' + selected.event.posY()] = true;
        $gameTemp.moveList().forEach(function (pos) {
            if (pos[2] === false) tiles[pos[0] + ',' + pos[1]] = true;
        });
        return tiles;
    }

    function isOnTop(battler) {
        return ON_TOP_STATES.some(function (stateId) {
            return battler.isStateAffected(stateId);
        });
    }

    function unitMarker(point, selected, reach, onTop) {
        var isOwnTile = isAt(selected.event, point.x, point.y);
        var canStand = isOwnTile || (!!reach[point.x + ',' + point.y] && $gameMap.positionIsOpen(point.x, point.y));
        if (!canStand) {
            // Longe, só interessa a direção útil: do chão sobe, do alto desce.
            if ((point.kind === 'up') !== onTop) {
                return markerFrom(point, FAR, pointName(point) + ' · fora do alcance');
            }
            return null;
        }
        if (landingIsOpen(point, selected.event)) return markerFrom(point, READY, pointName(point));
        return markerFrom(point, BLOCKED, 'Chegada ocupada');
    }

    function unitMarkers(points, selected) {
        var reach = reachableTiles(selected);
        var onTop = isOnTop(selected.battler);
        var markers = [];
        points.forEach(function (point) {
            if (!canUse(point.list, point.event, selected.battler, selected.event)) return;
            var marker = unitMarker(point, selected, reach, onTop);
            if (marker) markers.push(marker);
        });
        return markers;
    }

    function placementMarkers(points, selected) {
        var markers = [];
        points.forEach(function (point) {
            if (point.kind !== 'up' || !canUse(point.list, point.event, selected.battler, selected.event)) return;
            var open = landingIsOpen(point, selected.event);
            markers.push(markerFrom(point, open ? READY : BLOCKED, open ? 'Subir' : 'Chegada ocupada'));
        });
        return markers;
    }

    function overviewMarkers(points) {
        var actors = fieldActors();
        var markers = [];
        points.forEach(function (point) {
            if (point.kind !== 'up') return;
            var names = actors.filter(function (actor) {
                return canUse(point.list, point.event, actor, null);
            }).map(function (actor) {
                return actor.name();
            });
            if (names.length === 0) return;
            var open = landingIsOpen(point, null);
            var label = open ? 'Subir · ' + names.join(', ') : 'Chegada ocupada';
            markers.push(markerFrom(point, open ? READY : BLOCKED, label));
        });
        return markers;
    }

    function prepareMarkers(points, sub) {
        if (sub !== 'normal') {
            var selected = selectedActor();
            var own = selected ? placementMarkers(points, selected) : [];
            if (own.length > 0) return own;
        }
        return overviewMarkers(points);
    }

    function scan() {
        if (!$gameSystem.isSRPGMode() || $gameMap.isEventRunning()) return [];
        var phase = $gameSystem.isBattlePhase();
        var sub = $gameSystem.isSubBattlePhase();
        if (phase === 'battle_prepare' && ['normal', 'prepare_command', 'exchange_position'].indexOf(sub) >= 0) {
            return prepareMarkers(readPoints(), sub);
        }
        if (phase === 'actor_phase' && sub === 'actor_move') {
            var selected = selectedActor();
            return selected ? unitMarkers(readPoints(), selected) : [];
        }
        return [];
    }

    //=========================================================================
    // Desenho (bitmaps compartilhados)
    //=========================================================================

    var _bitmaps = {};

    function cachedBitmap(key, build) {
        if (!_bitmaps[key]) _bitmaps[key] = build();
        return _bitmaps[key];
    }

    function strokeTwice(ctx, width, color) {
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.strokeStyle = SHADE;
        ctx.lineWidth = width + 3;
        ctx.stroke();
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        ctx.stroke();
    }

    function drawBrackets(ctx, size, length, inset, width, color) {
        var far = size - inset;
        ctx.beginPath();
        [[inset, inset, 1, 1], [far, inset, -1, 1], [far, far, -1, -1], [inset, far, 1, -1]].forEach(function (c) {
            ctx.moveTo(c[0], c[1] + c[3] * length);
            ctx.lineTo(c[0], c[1]);
            ctx.lineTo(c[0] + c[2] * length, c[1]);
        });
        strokeTwice(ctx, width, color);
    }

    function floorBitmap(status) {
        return cachedBitmap('floor|' + status, function () {
            var size = $gameMap.tileWidth();
            var bitmap = new Bitmap(size, size);
            var color = COLORS[status];
            if (status !== FAR) {
                UI.fillRoundRect(bitmap, 3, 3, size - 6, size - 6, 7, 'rgba(8, 16, 34, 0.25)');
                bitmap._context.globalAlpha = 0.3;
                UI.fillRoundRect(bitmap, 3, 3, size - 6, size - 6, 7, color);
                bitmap._context.globalAlpha = 1;
            }
            drawBrackets(bitmap._context, size, status === FAR ? 8 : 12, 5, status === FAR ? 2 : 3, color);
            bitmap._setDirty();
            return bitmap;
        });
    }

    function landingBitmap(status) {
        return cachedBitmap('landing|' + status, function () {
            var size = $gameMap.tileWidth();
            var bitmap = new Bitmap(size, size);
            var ctx = bitmap._context;
            var center = size / 2;
            var radius = size * 0.3;
            var color = COLORS[status];
            ctx.beginPath();
            ctx.arc(center, center, radius, 0, Math.PI * 2);
            strokeTwice(ctx, 3, color);
            if (status === BLOCKED) {
                var arm = radius * 0.55;
                ctx.beginPath();
                ctx.moveTo(center - arm, center - arm);
                ctx.lineTo(center + arm, center + arm);
                ctx.moveTo(center + arm, center - arm);
                ctx.lineTo(center - arm, center + arm);
                strokeTwice(ctx, 3, color);
            } else {
                ctx.beginPath();
                ctx.arc(center, center, 4, 0, Math.PI * 2);
                ctx.fillStyle = color;
                ctx.fill();
            }
            bitmap._setDirty();
            return bitmap;
        });
    }

    function badgePath(ctx) {
        var w = BADGE_WIDTH - 4;
        var h = BADGE_HEIGHT - 12;
        var r = 8;
        ctx.beginPath();
        ctx.moveTo(2 + r, 2);
        ctx.arcTo(2 + w, 2, 2 + w, 2 + h, r);
        ctx.arcTo(2 + w, 2 + h, 2, 2 + h, r);
        ctx.lineTo(BADGE_WIDTH / 2 + 6, 2 + h);
        ctx.lineTo(BADGE_WIDTH / 2, BADGE_HEIGHT - 2);
        ctx.lineTo(BADGE_WIDTH / 2 - 6, 2 + h);
        ctx.arcTo(2, 2 + h, 2, 2, r);
        ctx.arcTo(2, 2, 2 + w, 2, r);
        ctx.closePath();
    }

    function drawChevrons(ctx, kind, color) {
        var center = BADGE_WIDTH / 2;
        var dir = kind === 'up' ? 1 : -1;
        var middle = 14;
        ctx.beginPath();
        [-5, 3].forEach(function (offset) {
            var y = middle + offset * dir;
            ctx.moveTo(center - 7, y + 4 * dir);
            ctx.lineTo(center, y - 3 * dir);
            ctx.lineTo(center + 7, y + 4 * dir);
        });
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.strokeStyle = color;
        ctx.lineWidth = 3;
        ctx.stroke();
    }

    function drawCross(ctx, color) {
        var center = BADGE_WIDTH / 2;
        var middle = 14;
        var arm = 6;
        ctx.beginPath();
        ctx.moveTo(center - arm, middle - arm);
        ctx.lineTo(center + arm, middle + arm);
        ctx.moveTo(center + arm, middle - arm);
        ctx.lineTo(center - arm, middle + arm);
        ctx.lineCap = 'round';
        ctx.strokeStyle = color;
        ctx.lineWidth = 3;
        ctx.stroke();
    }

    function badgeBitmap(kind, status) {
        return cachedBitmap('badge|' + kind + '|' + status, function () {
            var bitmap = new Bitmap(BADGE_WIDTH, BADGE_HEIGHT);
            var ctx = bitmap._context;
            var color = COLORS[status];
            badgePath(ctx);
            ctx.fillStyle = PANEL;
            ctx.fill();
            ctx.strokeStyle = color;
            ctx.lineWidth = 2;
            ctx.stroke();
            if (status === BLOCKED) {
                drawCross(ctx, color);
            } else {
                drawChevrons(ctx, kind, color);
            }
            bitmap._setDirty();
            return bitmap;
        });
    }

    // Curva do salto, em pixels, com a origem no centro do ponto. Reta vertical
    // ganha uma barriga para o lado; as outras sobem.
    function arcCurve(dx, dy) {
        var endX = dx * $gameMap.tileWidth();
        var endY = dy * $gameMap.tileHeight();
        var length = Math.sqrt(endX * endX + endY * endY) || 1;
        var normalX = -endY / length;
        var normalY = endX / length;
        if (normalY > 0 || (normalY === 0 && normalX < 0)) {
            normalX = -normalX;
            normalY = -normalY;
        }
        var bulge = 14 + length * 0.2;
        var ctrlX = endX / 2 + normalX * bulge;
        var ctrlY = endY / 2 + normalY * bulge;
        // Aproximação do comprimento: a seta para antes do anel de chegada.
        var span = Math.sqrt(ctrlX * ctrlX + ctrlY * ctrlY) +
            Math.sqrt((endX - ctrlX) * (endX - ctrlX) + (endY - ctrlY) * (endY - ctrlY));
        return {
            endX: endX,
            endY: endY,
            ctrlX: ctrlX,
            ctrlY: ctrlY,
            from: ARC_START_GAP / span,
            to: Math.max(0.55, 1 - ARC_END_GAP / span)
        };
    }

    function curvePoint(curve, t) {
        var u = 1 - t;
        return {
            x: 2 * u * t * curve.ctrlX + t * t * curve.endX,
            y: 2 * u * t * curve.ctrlY + t * t * curve.endY
        };
    }

    function traceCurve(ctx, curve, ox, oy) {
        var first = curvePoint(curve, curve.from);
        ctx.beginPath();
        ctx.moveTo(first.x + ox, first.y + oy);
        for (var t = curve.from + 0.04; t < curve.to; t += 0.04) {
            var p = curvePoint(curve, t);
            ctx.lineTo(p.x + ox, p.y + oy);
        }
    }

    function drawArrowHead(ctx, curve, ox, oy, color) {
        var tip = curvePoint(curve, curve.to);
        var back = curvePoint(curve, curve.to - 0.05);
        var angle = Math.atan2(tip.y - back.y, tip.x - back.x);
        ctx.save();
        ctx.translate(tip.x + ox, tip.y + oy);
        ctx.rotate(angle);
        ctx.beginPath();
        ctx.moveTo(9, 0);
        ctx.lineTo(-6, -7);
        ctx.lineTo(-6, 7);
        ctx.closePath();
        ctx.lineJoin = 'round';
        ctx.lineWidth = 3;
        ctx.strokeStyle = SHADE;
        ctx.stroke();
        ctx.fillStyle = color;
        ctx.fill();
        ctx.restore();
    }

    function arcBitmap(dx, dy, status) {
        return cachedBitmap('arc|' + dx + '|' + dy + '|' + status, function () {
            var curve = arcCurve(dx, dy);
            var pad = 14;
            var minX = Math.min(0, curve.endX, curve.ctrlX) - pad;
            var minY = Math.min(0, curve.endY, curve.ctrlY) - pad;
            var maxX = Math.max(0, curve.endX, curve.ctrlX) + pad;
            var maxY = Math.max(0, curve.endY, curve.ctrlY) + pad;
            var bitmap = new Bitmap(Math.ceil(maxX - minX), Math.ceil(maxY - minY));
            var ctx = bitmap._context;
            var color = COLORS[status];
            bitmap.dtOriginX = -minX / bitmap.width;
            bitmap.dtOriginY = -minY / bitmap.height;
            traceCurve(ctx, curve, -minX, -minY);
            ctx.setLineDash([8, 7]);
            strokeTwice(ctx, 3, color);
            ctx.setLineDash([]);
            drawArrowHead(ctx, curve, -minX, -minY, color);
            bitmap._setDirty();
            return bitmap;
        });
    }

    function runnerBitmap(status) {
        return cachedBitmap('runner|' + status, function () {
            var bitmap = new Bitmap(12, 12);
            var ctx = bitmap._context;
            ctx.beginPath();
            ctx.arc(6, 6, 4, 0, Math.PI * 2);
            ctx.fillStyle = '#ffffff';
            ctx.fill();
            ctx.lineWidth = 2;
            ctx.strokeStyle = COLORS[status];
            ctx.stroke();
            bitmap._setDirty();
            return bitmap;
        });
    }

    function labelBitmap(text, status) {
        return cachedBitmap('label|' + status + '|' + text, function () {
            var probe = new Bitmap(4, 4);
            probe.fontSize = 16;
            var width = Math.ceil(probe.measureTextWidth(text)) + 20;
            var bitmap = new Bitmap(width, 26);
            bitmap.fontSize = 16;
            bitmap.outlineWidth = 0;
            UI.fillRoundRect(bitmap, 1, 1, width - 2, 24, 7, PANEL, COLORS[status], 2);
            bitmap.drawText(text, 0, 0, width, 26, 'center');
            return bitmap;
        });
    }

    //=========================================================================
    // Sprites
    //=========================================================================

    function newSprite(parent, anchorX, anchorY, z) {
        var sprite = new Sprite();
        sprite.anchor.x = anchorX;
        sprite.anchor.y = anchorY;
        sprite.visible = false;
        if (z !== undefined) sprite.z = z;
        parent.addChild(sprite);
        return sprite;
    }

    function Sprite_DTJumpLayer() {
        this.initialize.apply(this, arguments);
    }

    Sprite_DTJumpLayer.prototype = Object.create(Sprite.prototype);
    Sprite_DTJumpLayer.prototype.constructor = Sprite_DTJumpLayer;

    Sprite_DTJumpLayer.prototype.initialize = function (tilemap) {
        Sprite.prototype.initialize.call(this);
        this._dtTilemap = tilemap;
        this._dtClock = 0;
        this._dtMarkers = [];
        this._dtSlots = [];
        this._dtKey = '';
        this._dtHover = '';
        this._dtPhaseKey = '';
        this._dtArcLayer = new Sprite();
        this._dtBadgeLayer = new Sprite();
        this.addChild(this._dtArcLayer);
        this.addChild(this._dtBadgeLayer);
        this._dtLabel = newSprite(this, 0.5, 1);
    };

    Sprite_DTJumpLayer.prototype.dtSlot = function (index) {
        if (!this._dtSlots[index]) {
            this._dtSlots[index] = {
                floor: newSprite(this._dtTilemap, 0.5, 0.5, FLOOR_Z),
                landing: newSprite(this._dtTilemap, 0.5, 0.5, FLOOR_Z),
                arc: newSprite(this._dtArcLayer, 0, 0),
                runner: newSprite(this._dtArcLayer, 0.5, 0.5),
                badge: newSprite(this._dtBadgeLayer, 0.5, 1),
                id: 0,
                age: 0,
                marker: null,
                curve: null
            };
        }
        return this._dtSlots[index];
    };

    function phaseKey() {
        if (!$gameSystem.isSRPGMode()) return '';
        var active = $gameTemp.activeEvent();
        return [
            $gameSystem.isBattlePhase(),
            $gameSystem.isSubBattlePhase(),
            active ? active.eventId() : 0,
            $gameTemp.moveList().length,
            $gameMap.isEventRunning()
        ].join('|');
    }

    Sprite_DTJumpLayer.prototype.update = function () {
        Sprite.prototype.update.call(this);
        this._dtClock++;
        var key = phaseKey();
        if (key !== this._dtPhaseKey || this._dtClock % RESCAN_FRAMES === 0) {
            this._dtPhaseKey = key;
            this.dtRefresh(key ? scan() : []);
        }
        this.dtUpdateHover();
        this.dtAnimate();
    };

    Sprite_DTJumpLayer.prototype.dtRefresh = function (markers) {
        var key = markers.map(function (m) {
            return [m.id, m.status, m.x, m.y, m.landX, m.landY, m.label].join(':');
        }).join('/');
        if (key === this._dtKey) return;
        this._dtKey = key;
        this._dtMarkers = markers;
        markers.forEach(function (marker, index) {
            this.dtBindSlot(this.dtSlot(index), marker);
        }, this);
        for (var i = markers.length; i < this._dtSlots.length; i++) this.dtHideSlot(this._dtSlots[i]);
        // null (e não '') obriga o rótulo a ser refeito ou escondido. Com '',
        // a lista vazia depois do pulo parecia "sem mudança" e o rótulo ficava.
        this._dtHover = null;
    };

    Sprite_DTJumpLayer.prototype.dtHideSlot = function (slot) {
        slot.id = 0;
        slot.marker = null;
        ['floor', 'landing', 'arc', 'runner', 'badge'].forEach(function (part) {
            slot[part].visible = false;
        });
    };

    Sprite_DTJumpLayer.prototype.dtBindSlot = function (slot, marker) {
        var dx = marker.landX - marker.x;
        var dy = marker.landY - marker.y;
        if (slot.id !== marker.id) slot.age = 0;
        slot.id = marker.id;
        slot.marker = marker;
        slot.curve = arcCurve(dx, dy);
        slot.floor.bitmap = floorBitmap(marker.status);
        slot.landing.bitmap = landingBitmap(marker.status);
        slot.badge.bitmap = badgeBitmap(marker.kind, marker.status);
        slot.runner.bitmap = runnerBitmap(marker.status);
        var arc = arcBitmap(dx, dy, marker.status);
        slot.arc.bitmap = arc;
        slot.arc.anchor.x = arc.dtOriginX;
        slot.arc.anchor.y = arc.dtOriginY;
    };

    Sprite_DTJumpLayer.prototype.dtHoverMarker = function () {
        var markers = this._dtMarkers;
        for (var i = 0; i < markers.length; i++) {
            if (markers[i].x === $gamePlayer.x && markers[i].y === $gamePlayer.y) {
                return hasUnit(markers[i]) ? null : markers[i];
            }
        }
        return null;
    };

    Sprite_DTJumpLayer.prototype.dtUpdateHover = function () {
        var marker = this.dtHoverMarker();
        var key = marker ? marker.label + '|' + marker.status : '';
        if (key !== this._dtHover) {
            this._dtHover = key;
            if (marker) this._dtLabel.bitmap = labelBitmap(marker.label, marker.status);
        }
        this._dtLabel.visible = !!marker;
        if (marker) this.dtPlaceLabel(marker);
    };

    function screenX(x) {
        return ($gameMap.adjustX(x) + 0.5) * $gameMap.tileWidth();
    }

    function screenY(y) {
        return ($gameMap.adjustY(y) + 0.5) * $gameMap.tileHeight();
    }

    function hasUnit(marker) {
        return $gameMap.eventsXy(marker.x, marker.y).some(function (event) {
            return !event.isErased() && !!$gameSystem.EventToUnit(event.eventId());
        });
    }

    // Sem subir além do topo da tela, o selo não some no ponto da primeira linha.
    function badgeBaseY(marker) {
        return Math.max(BADGE_HEIGHT, screenY(marker.y) - BADGE_LIFT);
    }

    Sprite_DTJumpLayer.prototype.dtPlaceLabel = function (marker) {
        var label = this._dtLabel;
        var half = label.bitmap.width / 2 + 4;
        label.x = Math.max(half, Math.min(Graphics.boxWidth - half, screenX(marker.x)));
        label.y = Math.max(label.bitmap.height + 2, badgeBaseY(marker) - BADGE_HEIGHT - 6);
    };

    Sprite_DTJumpLayer.prototype.dtShowsArc = function (marker) {
        if (marker.status !== FAR) return true;
        return marker.x === $gamePlayer.x && marker.y === $gamePlayer.y;
    };

    Sprite_DTJumpLayer.prototype.dtAnimate = function () {
        for (var i = 0; i < this._dtSlots.length; i++) {
            if (this._dtSlots[i].marker) this.dtAnimateSlot(this._dtSlots[i]);
        }
    };

    function showAt(sprite, x, y, opacity) {
        sprite.x = x;
        sprite.y = y;
        sprite.opacity = opacity;
        sprite.visible = true;
    }

    Sprite_DTJumpLayer.prototype.dtAnimateSlot = function (slot) {
        var marker = slot.marker;
        slot.age = Math.min(FADE_FRAMES, slot.age + 1);
        var fade = slot.age / FADE_FRAMES;
        var isFar = marker.status === FAR;
        var wave = Math.sin(this._dtClock * 0.08);
        var x = screenX(marker.x);
        var y = screenY(marker.y);
        var floorPulse = isFar ? 0.8 : 0.82 + 0.18 * wave;
        var bob = isFar ? 0 : Math.round(2 * wave);
        showAt(slot.floor, x, y, 255 * fade * floorPulse);
        showAt(slot.badge, x, badgeBaseY(marker) + bob, 255 * fade * (isFar ? 0.72 : 1));
        slot.badge.visible = !hasUnit(marker);
        var hasArc = this.dtShowsArc(marker);
        slot.arc.visible = hasArc;
        slot.landing.visible = hasArc;
        slot.runner.visible = hasArc;
        if (hasArc) this.dtAnimateArc(slot, x, y, fade, floorPulse);
    };

    Sprite_DTJumpLayer.prototype.dtAnimateArc = function (slot, x, y, fade, pulse) {
        var marker = slot.marker;
        showAt(slot.arc, x, y, 255 * fade);
        showAt(slot.landing, screenX(marker.landX), screenY(marker.landY), 255 * fade * pulse);
        var curve = slot.curve;
        var t = curve.from + (curve.to - curve.from) * ((this._dtClock * RUNNER_SPEED + marker.id * 0.17) % 1);
        var p = curvePoint(curve, t);
        showAt(slot.runner, x + p.x, y + p.y, 255 * fade);
    };

    //=========================================================================
    // Spriteset_Map
    //=========================================================================

    var _createLowerLayer = Spriteset_Map.prototype.createLowerLayer;
    Spriteset_Map.prototype.createLowerLayer = function () {
        _createLowerLayer.call(this);
        this._dtJumpLayer = new Sprite_DTJumpLayer(this._tilemap);
        this._baseSprite.addChild(this._dtJumpLayer);
    };

    //=========================================================================
    // Testes
    //=========================================================================

    window.DTJumpMarkers = { scan: scan };
})();
