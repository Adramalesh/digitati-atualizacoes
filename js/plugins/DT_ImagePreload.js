//=============================================================================
// DT_ImagePreload.js
//=============================================================================
/*:
 * @plugindesc v1.0 Pre-carga de faces e sprites por equipe/batalha e
 * sprites que nao somem ao trocar de grafico. Substitui o Galv_ImageCache.
 * @author Walter
 *
 * @param Hold Sprites
 * @text Segurar sprite na troca
 * @type boolean
 * @desc Mantem o grafico antigo do evento ate o novo carregar
 * (digivolucao, setImage, unidades SRPG). Evita o sprite piscar.
 * @default true
 *
 * @param Redraw Faces
 * @text Redesenhar faces
 * @type boolean
 * @desc Quando uma janela desenha uma face que ainda nao carregou,
 * a janela e redesenhada assim que a imagem chega.
 * @default true
 *
 * @param Preload Party
 * @text Pre-carregar equipe
 * @type boolean
 * @desc Reserva face e character de todos os membros da equipe.
 * @default true
 *
 * @param Preload Battle
 * @text Pre-carregar batalha
 * @type boolean
 * @desc Na batalha SRPG, reserva face e character de todas as unidades
 * do mapa e das unidades do mapa de invocacao/spawn. Libera no fim.
 * @default true
 *
 * @param Extra Faces
 * @text Faces fixas
 * @desc Faces que ficam na memoria o jogo inteiro, separadas por virgula.
 * Vazio = nenhuma (o resto e carregado sob demanda).
 * @default
 *
 * @help
 * ============================================================================
 * Pre-carga de imagens
 * ============================================================================
 *
 * O Galv_ImageCache reservava uma lista fixa de faces no boot. Elas nunca
 * saiam da memoria (cerca de 1/3 do cache de 30 Mpx do MVP_Basic) e as faces
 * fora da lista continuavam aparecendo em branco. Ele tambem nao fazia nada
 * pelos sprites. Este plugin troca a lista por tres coisas:
 *
 *   1. Sprite na troca de grafico: quando o characterName de um evento
 *      muda, o MV troca na hora para uma imagem que ainda nao carregou e o
 *      sprite fica invisivel por alguns quadros. Aqui o grafico antigo fica
 *      na tela ate o novo estar pronto.
 *
 *   2. Face em branco: as janelas (inclusive as do SRPG, que desenham a
 *      face sem esperar) sao redesenhadas no quadro seguinte ao
 *      carregamento da face.
 *
 *   3. Pre-carga por contexto:
 *      - equipe: faces e characters de $gameParty, refeitos a cada mapa;
 *      - batalha SRPG: unidades do mapa + unidades do mapa de invocacao
 *        (SRPG_Summon) e de spawn (GALV_EventSpawner). A reserva e
 *        liberada no fim da batalha.
 *
 * Desligue o Galv_ImageCache no Plugin Manager. Se ele continuar ligado,
 * os dois funcionam juntos, mas as faces dele continuam presas na memoria.
 *
 * Deve ficar abaixo do SRPG_core, SRPG_Summon e GALV_EventSpawner.
 *
 * Script:
 *   Galv.CACHE.load('pasta', 'imagem')  reserva fixa (compatibilidade)
 *   DTImagePreload.report()             resumo do cache no console (F8)
 */

window.Imported = window.Imported || {};
Imported.DT_ImagePreload = true;

(function () {
    'use strict';

    var params = PluginManager.parameters('DT_ImagePreload');

    function paramBool(name, fallback) {
        var value = params[name];
        return value === undefined || value === '' ? fallback : String(value) === 'true';
    }

    var _holdSprites = paramBool('Hold Sprites', true);
    var _redrawFaces = paramBool('Redraw Faces', true);
    var _preloadParty = paramBool('Preload Party', true);
    var _preloadBattle = paramBool('Preload Battle', true);
    var _extraFaces = String(params['Extra Faces'] || '').split(',')
        .map(function (name) { return name.trim(); })
        .filter(function (name) { return name; });

    var _partyReservationId = Utils.generateRuntimeId();
    var _battleReservationId = Utils.generateRuntimeId();

    var TYPE_NOTE = /<type:\s*(actor|enemy)\s*>/i;
    var ID_NOTE = /<id:\s*(\d+)\s*>/i;

    //=========================================================================
    // Reservas
    //=========================================================================

    function reserveFace(name, reservationId) {
        if (name) ImageManager.reserveFace(name, 0, reservationId);
    }

    function reserveCharacter(name, reservationId) {
        if (name) ImageManager.reserveCharacter(name, 0, reservationId);
    }

    function reserveActor(actor, reservationId) {
        if (!actor) return;
        reserveFace(actor.faceName(), reservationId);
        reserveCharacter(actor.characterName(), reservationId);
    }

    // $dataActors/$dataEnemies (inimigo usa <faceName> e <characterName>)
    function reserveData(type, data, reservationId) {
        if (!data) return;
        if (type === 'actor') {
            reserveFace(data.faceName, reservationId);
            reserveCharacter(data.characterName, reservationId);
        } else {
            var meta = data.meta || {};
            reserveFace(meta.faceName, reservationId);
            reserveCharacter(meta.characterName, reservationId);
        }
    }

    function reserveParty() {
        ImageManager.releaseReservation(_partyReservationId);
        $gameParty.allMembers().forEach(function (actor) {
            reserveActor(actor, _partyReservationId);
        });
    }

    // O DataManager so extrai meta do $dataMap, entao a nota e lida direto
    function reserveUnitMap(map) {
        if (!map || !map.events) return;
        map.events.forEach(function (event) {
            if (!event || !event.note) return;
            var type = TYPE_NOTE.exec(event.note);
            var id = ID_NOTE.exec(event.note);
            if (!type || !id) return;
            type = type[1].toLowerCase();
            var table = type === 'actor' ? $dataActors : $dataEnemies;
            reserveData(type, table[Number(id[1])], _battleReservationId);
        });
    }

    function reserveBattle() {
        ImageManager.releaseReservation(_battleReservationId);
        $gameMap.events().forEach(function (event) {
            var unit = $gameSystem.EventToUnit(event.eventId());
            if (!unit || !unit[1]) return;
            if (unit[0] === 'actor') {
                reserveActor(unit[1], _battleReservationId);
            } else if (unit[0] === 'enemy') {
                reserveData('enemy', unit[1].enemy(), _battleReservationId);
            }
        });
        reserveUnitMap(window.$dataSummon);
        reserveUnitMap(window.$dataSpawnMap);
    }

    var _Scene_Boot_loadSystemImages = Scene_Boot.loadSystemImages;
    Scene_Boot.loadSystemImages = function () {
        _Scene_Boot_loadSystemImages.call(this);
        _extraFaces.forEach(function (name) {
            ImageManager.reserveFace(name, 0, ImageManager._systemReservationId);
        });
    };

    var _Scene_Map_onMapLoaded = Scene_Map.prototype.onMapLoaded;
    Scene_Map.prototype.onMapLoaded = function () {
        _Scene_Map_onMapLoaded.call(this);
        if (_preloadParty) reserveParty();
        // Save carregado no meio da batalha: a reserva nao vem no save
        if (_preloadBattle && $gameSystem.isSRPGMode && $gameSystem.isSRPGMode()) {
            reserveBattle();
        }
    };

    var _Game_Party_addActor = Game_Party.prototype.addActor;
    Game_Party.prototype.addActor = function (actorId) {
        _Game_Party_addActor.call(this, actorId);
        if (_preloadParty && this === $gameParty) {
            reserveActor($gameActors.actor(actorId), _partyReservationId);
        }
    };

    if (Game_System.prototype.startSRPG) {
        var _Game_System_startSRPG = Game_System.prototype.startSRPG;
        Game_System.prototype.startSRPG = function () {
            _Game_System_startSRPG.apply(this, arguments);
            if (_preloadBattle) reserveBattle();
        };
    }

    if (Game_System.prototype.endSRPG) {
        var _Game_System_endSRPG = Game_System.prototype.endSRPG;
        Game_System.prototype.endSRPG = function () {
            _Game_System_endSRPG.apply(this, arguments);
            ImageManager.releaseReservation(_battleReservationId);
        };
    }

    //=========================================================================
    // Sprite: segura o grafico antigo ate o novo carregar
    //=========================================================================

    Sprite_Character.prototype.dtShouldHoldBitmap = function () {
        var current = this.bitmap;
        if (!this._character || !current || !current.isReady() || current.width <= 0) return false;
        if (!this.isImageChanged() || this._character.tileId() > 0) return false;
        var name = this._character.characterName();
        if (!name) return false;
        var next = ImageManager.loadCharacter(name);
        return !next.isReady() && !next.isError();
    };

    if (_holdSprites) {
        var _Sprite_Character_updateBitmap = Sprite_Character.prototype.updateBitmap;
        Sprite_Character.prototype.updateBitmap = function () {
            if (this.dtShouldHoldBitmap()) return;
            _Sprite_Character_updateBitmap.call(this);
        };
    }

    //=========================================================================
    // Janelas: redesenha quando a face chega
    //=========================================================================

    // Marca para o update; refresh fora do loop do jogo nao teria try/catch
    Window_Base.prototype.dtWatchFace = function (faceName) {
        if (!faceName || typeof this.refresh !== 'function') return;
        var bitmap = ImageManager.loadFace(faceName);
        if (bitmap.isReady() || bitmap.isError()) return;
        this._dtFacePending = this._dtFacePending || {};
        if (this._dtFacePending[faceName]) return;
        this._dtFacePending[faceName] = true;
        var self = this;
        bitmap.addLoadListener(function () {
            delete self._dtFacePending[faceName];
            self._dtFaceRefresh = true;
        });
    };

    function wrapDrawFace(proto) {
        var original = proto.drawFace;
        if (typeof original !== 'function' || original._dtFaceWrapped) return;
        var wrapped = function (faceName) {
            this.dtWatchFace(faceName);
            return original.apply(this, arguments);
        };
        wrapped._dtFaceWrapped = true;
        proto.drawFace = wrapped;
    }

    // Cobre tambem classes locais de IIFE (ex.: Window_SrpgDeployStatus)
    function wrapPrototypeChain(win) {
        var proto = Object.getPrototypeOf(win);
        while (proto && proto !== Window_Base.prototype) {
            if (Object.prototype.hasOwnProperty.call(proto, 'drawFace')) wrapDrawFace(proto);
            proto = Object.getPrototypeOf(proto);
        }
    }

    if (_redrawFaces) {
        wrapDrawFace(Window_Base.prototype);

        var _Window_Base_initialize = Window_Base.prototype.initialize;
        Window_Base.prototype.initialize = function () {
            wrapPrototypeChain(this);
            _Window_Base_initialize.apply(this, arguments);
        };

        var _Window_Base_update = Window_Base.prototype.update;
        Window_Base.prototype.update = function () {
            _Window_Base_update.call(this);
            if (this._dtFaceRefresh) {
                this._dtFaceRefresh = false;
                if (this.contents) this.refresh();
            }
        };
    }

    //=========================================================================
    // Compatibilidade e diagnostico
    //=========================================================================

    if (!Imported.Galv_ImageCache) {
        window.Galv = window.Galv || {};
        Galv.CACHE = Galv.CACHE || {};
        Galv.CACHE.load = function (folder, img) {
            var path = folder ? folder + '/' : '';
            ImageManager.reserveBitmap('img/' + path, img, 0, false, ImageManager._systemReservationId);
        };
    }

    window.DTImagePreload = {
        reserveParty: reserveParty,
        reserveBattle: reserveBattle,

        report: function () {
            var items = ImageManager._imageCache._items;
            var groups = {};
            var total = 0;
            Object.keys(items).forEach(function (key) {
                var item = items[key];
                var px = item.bitmap.width * item.bitmap.height;
                var group = item.reservationId === _partyReservationId ? 'equipe'
                    : item.reservationId === _battleReservationId ? 'batalha'
                    : item.reservationId === ImageManager._systemReservationId ? 'sistema'
                    : item.reservationId ? 'cena' : 'livre';
                groups[group] = groups[group] || { count: 0, mpx: 0 };
                groups[group].count += 1;
                groups[group].mpx += px / 1e6;
                total += px;
            });
            Object.keys(groups).forEach(function (group) {
                groups[group].mpx = Math.round(groups[group].mpx * 100) / 100;
            });
            groups.total = { mpx: Math.round(total / 1e4) / 100, limite: ImageCache.limit / 1e6 };
            console.table(groups);
            return groups;
        }
    };
})();
