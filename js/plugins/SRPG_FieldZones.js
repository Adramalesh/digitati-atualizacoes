//=============================================================================
// SRPG_FieldZones.js
//=============================================================================
/*:
 * @plugindesc v1.2 Zonas de campo persistentes criadas por skills em batalhas SRPG.
 * Requer SRPG_core.js e GALV_EventSpawner.js.
 * Ordem: após SRPG_core, GALV_EventSpawner; antes de SRPG_AIControl.
 * @author DigimonTactics
 *
 * @param maxActiveZones
 * @desc Número máximo de zonas ativas simultaneamente. A mais antiga é removida ao atingir o limite.
 * @default 20
 *
 * @param zoneTemplateEventId
 * @desc ID do evento template no mapa spawn (Map044) usado para criar o sprite da zona.
 * @default 16
 *
 * @param defaultZoneOpacity
 * @desc Opacidade dos sprites de zona (0-255). 160 ≈ 63% transparente.
 * @default 160
 *
 * @param firewall_char
 * @desc Spritesheet para Firewall Zone (deixe vazio = invisível).
 * @default
 *
 * @param firewall_charIndex
 * @desc Índice do personagem (0-7) no spritesheet da Firewall Zone.
 * @default 0
 *
 * @param firewall_duration
 * @desc Duração padrão (turnos) da Firewall Zone.
 * @default 3
 *
 * @param corrupt_char
 * @desc Spritesheet para Corrupt Zone.
 * @default
 *
 * @param corrupt_charIndex
 * @desc Índice do personagem (0-7) para Corrupt Zone.
 * @default 0
 *
 * @param corrupt_duration
 * @desc Duração padrão (turnos) da Corrupt Zone.
 * @default 5
 *
 * @param datastream_char
 * @desc Spritesheet para Data Stream Zone.
 * @default
 *
 * @param datastream_charIndex
 * @desc Índice do personagem (0-7) para Data Stream Zone.
 * @default 0
 *
 * @param datastream_duration
 * @desc Duração padrão (turnos) da Data Stream Zone.
 * @default 2
 *
 * @param null_char
 * @desc Spritesheet para Null Zone.
 * @default
 *
 * @param null_charIndex
 * @desc Índice do personagem (0-7) para Null Zone.
 * @default 0
 *
 * @param null_duration
 * @desc Duração padrão (turnos) da Null Zone.
 * @default 4
 *
 * @param overdrive_char
 * @desc Spritesheet para Overdrive Zone.
 * @default
 *
 * @param overdrive_charIndex
 * @desc Índice do personagem (0-7) para Overdrive Zone.
 * @default 0
 *
 * @param overdrive_duration
 * @desc Duração padrão (turnos) da Overdrive Zone.
 * @default 3
 *
 * @param firewall_enterStateAlly
 * @desc ID do state aplicado ao aliado que entra em Firewall Zone (0 = nenhum).
 * @default 0
 *
 * @param firewall_enterStateEnemy
 * @desc ID do state aplicado ao inimigo que entra em Firewall Zone (0 = nenhum).
 * @default 0
 *
 * @param firewall_enterHealAlly
 * @desc % do HP máximo recuperado pelo aliado ao entrar em Firewall Zone (0 = nenhum).
 * @default 0
 *
 * @param firewall_enterDmgAlly
 * @desc % do HP máximo de dano ao aliado que entra em Firewall Zone (0 = nenhum).
 * @default 0
 *
 * @param firewall_enterDmgEnemy
 * @desc % do HP máximo de dano ao inimigo que entra em Firewall Zone (0 = nenhum).
 * @default 0
 *
 * @param firewall_stayDmgAlly
 * @desc % do HP máximo drenado por turno de aliados em Firewall Zone (0 = nenhum).
 * @default 0
 *
 * @param firewall_stayDmgEnemy
 * @desc % do HP máximo drenado por turno de inimigos em Firewall Zone (0 = nenhum).
 * @default 0
 *
 * @param firewall_stayHealAlly
 * @desc % do HP máximo curado por turno de aliados em Firewall Zone (0 = nenhum).
 * @default 0
 *
 * @param firewall_stayHealEnemy
 * @desc % do HP máximo curado por turno de inimigos em Firewall Zone (0 = nenhum).
 * @default 0
 *
 * @param firewall_stayAnimId
 * @desc ID da animação exibida na unidade a cada turno em Firewall Zone (0 = nenhuma).
 * @default 0
 *
 * @param corrupt_enterStateAlly
 * @desc ID do state aplicado ao aliado que entra em Corrupt Zone (0 = nenhum).
 * @default 0
 *
 * @param corrupt_enterStateEnemy
 * @desc ID do state aplicado ao inimigo que entra em Corrupt Zone (0 = nenhum).
 * @default 0
 *
 * @param corrupt_enterHealAlly
 * @desc % do HP máximo recuperado pelo aliado ao entrar em Corrupt Zone (0 = nenhum).
 * @default 0
 *
 * @param corrupt_enterDmgAlly
 * @desc % do HP máximo de dano ao aliado que entra em Corrupt Zone (0 = nenhum).
 * @default 0
 *
 * @param corrupt_enterDmgEnemy
 * @desc % do HP máximo de dano ao inimigo que entra em Corrupt Zone (0 = nenhum).
 * @default 0
 *
 * @param corrupt_stayDmgAlly
 * @desc % do HP máximo drenado por turno de aliados em Corrupt Zone (0 = nenhum).
 * @default 0
 *
 * @param corrupt_stayDmgEnemy
 * @desc % do HP máximo drenado por turno de inimigos em Corrupt Zone (0 = nenhum).
 * @default 0
 *
 * @param corrupt_stayHealAlly
 * @desc % do HP máximo curado por turno de aliados em Corrupt Zone (0 = nenhum).
 * @default 0
 *
 * @param corrupt_stayHealEnemy
 * @desc % do HP máximo curado por turno de inimigos em Corrupt Zone (0 = nenhum).
 * @default 0
 *
 * @param corrupt_stayAnimId
 * @desc ID da animação exibida na unidade a cada turno em Corrupt Zone (0 = nenhuma).
 * @default 0
 *
 * @param datastream_enterStateAlly
 * @desc ID do state aplicado ao aliado que entra em Data Stream Zone (0 = nenhum).
 * @default 0
 *
 * @param datastream_enterStateEnemy
 * @desc ID do state aplicado ao inimigo que entra em Data Stream Zone (0 = nenhum).
 * @default 0
 *
 * @param datastream_enterHealAlly
 * @desc % do HP máximo recuperado pelo aliado ao entrar em Data Stream Zone (0 = nenhum).
 * @default 10
 *
 * @param datastream_enterDmgAlly
 * @desc % do HP máximo de dano ao aliado que entra em Data Stream Zone (0 = nenhum).
 * @default 0
 *
 * @param datastream_enterDmgEnemy
 * @desc % do HP máximo de dano ao inimigo que entra em Data Stream Zone (0 = nenhum).
 * @default 0
 *
 * @param datastream_stayDmgAlly
 * @desc % do HP máximo drenado por turno de aliados em Data Stream Zone (0 = nenhum).
 * @default 0
 *
 * @param datastream_stayDmgEnemy
 * @desc % do HP máximo drenado por turno de inimigos em Data Stream Zone (0 = nenhum).
 * @default 0
 *
 * @param datastream_stayHealAlly
 * @desc % do HP máximo curado por turno de aliados em Data Stream Zone (0 = nenhum).
 * @default 0
 *
 * @param datastream_stayHealEnemy
 * @desc % do HP máximo curado por turno de inimigos em Data Stream Zone (0 = nenhum).
 * @default 0
 *
 * @param datastream_stayAnimId
 * @desc ID da animação exibida na unidade a cada turno em Data Stream Zone (0 = nenhuma).
 * @default 0
 *
 * @param null_enterStateAlly
 * @desc ID do state aplicado ao aliado que entra em Null Zone (0 = nenhum).
 * @default 0
 *
 * @param null_enterStateEnemy
 * @desc ID do state aplicado ao inimigo que entra em Null Zone (0 = nenhum).
 * @default 0
 *
 * @param null_enterHealAlly
 * @desc % do HP máximo recuperado pelo aliado ao entrar em Null Zone (0 = nenhum).
 * @default 0
 *
 * @param null_enterDmgAlly
 * @desc % do HP máximo de dano ao aliado que entra em Null Zone (0 = nenhum).
 * @default 0
 *
 * @param null_enterDmgEnemy
 * @desc % do HP máximo de dano ao inimigo que entra em Null Zone (0 = nenhum).
 * @default 0
 *
 * @param null_stayDmgAlly
 * @desc % do HP máximo drenado por turno de aliados em Null Zone (0 = nenhum).
 * @default 0
 *
 * @param null_stayDmgEnemy
 * @desc % do HP máximo drenado por turno de inimigos em Null Zone (0 = nenhum).
 * @default 0
 *
 * @param null_stayHealAlly
 * @desc % do HP máximo curado por turno de aliados em Null Zone (0 = nenhum).
 * @default 0
 *
 * @param null_stayHealEnemy
 * @desc % do HP máximo curado por turno de inimigos em Null Zone (0 = nenhum).
 * @default 0
 *
 * @param null_stayAnimId
 * @desc ID da animação exibida na unidade a cada turno em Null Zone (0 = nenhuma).
 * @default 0
 *
 * @param overdrive_enterStateAlly
 * @desc ID do state aplicado ao aliado que entra em Overdrive Zone (0 = nenhum).
 * @default 0
 *
 * @param overdrive_enterStateEnemy
 * @desc ID do state aplicado ao inimigo que entra em Overdrive Zone (0 = nenhum).
 * @default 0
 *
 * @param overdrive_enterHealAlly
 * @desc % do HP máximo recuperado pelo aliado ao entrar em Overdrive Zone (0 = nenhum).
 * @default 0
 *
 * @param overdrive_enterDmgAlly
 * @desc % do HP máximo de dano ao aliado que entra em Overdrive Zone (0 = nenhum).
 * @default 0
 *
 * @param overdrive_enterDmgEnemy
 * @desc % do HP máximo de dano ao inimigo que entra em Overdrive Zone (0 = nenhum).
 * @default 0
 *
 * @param overdrive_stayDmgAlly
 * @desc % do HP máximo drenado por turno de aliados em Overdrive Zone (0 = nenhum).
 * @default 5
 *
 * @param overdrive_stayDmgEnemy
 * @desc % do HP máximo drenado por turno de inimigos em Overdrive Zone (0 = nenhum).
 * @default 5
 *
 * @param overdrive_stayHealAlly
 * @desc % do HP máximo curado por turno de aliados em Overdrive Zone (0 = nenhum).
 * @default 0
 *
 * @param overdrive_stayHealEnemy
 * @desc % do HP máximo curado por turno de inimigos em Overdrive Zone (0 = nenhum).
 * @default 0
 *
 * @param overdrive_stayAnimId
 * @desc ID da animação exibida na unidade a cada turno em Overdrive Zone (0 = nenhuma).
 * @default 0
 *
 * @param firewall_name
 * @desc Nome exibido na janela de info da Firewall Zone.
 * @default Firewall Zone
 *
 * @param firewall_desc
 * @desc Descrição da Firewall Zone exibida na janela de info (deixe vazio para ocultar).
 * @default
 *
 * @param corrupt_name
 * @desc Nome exibido na janela de info da Corrupt Zone.
 * @default Corrupt Zone
 *
 * @param corrupt_desc
 * @desc Descrição da Corrupt Zone exibida na janela de info (deixe vazio para ocultar).
 * @default
 *
 * @param datastream_name
 * @desc Nome exibido na janela de info da Data Stream Zone.
 * @default Data Stream Zone
 *
 * @param datastream_desc
 * @desc Descrição da Data Stream Zone exibida na janela de info (deixe vazio para ocultar).
 * @default
 *
 * @param null_name
 * @desc Nome exibido na janela de info da Null Zone.
 * @default Null Zone
 *
 * @param null_desc
 * @desc Descrição da Null Zone exibida na janela de info (deixe vazio para ocultar).
 * @default
 *
 * @param overdrive_name
 * @desc Nome exibido na janela de info da Overdrive Zone.
 * @default Overdrive Zone
 *
 * @param overdrive_desc
 * @desc Descrição da Overdrive Zone exibida na janela de info (deixe vazio para ocultar).
 * @default
 *
 * @param infoFontSizeName
 * @desc Tamanho da fonte do nome da zone na janela de info.
 * @default 22
 *
 * @param infoFontSizeTurns
 * @desc Tamanho da fonte dos turnos restantes na janela de info.
 * @default 20
 *
 * @param infoFontSizeDesc
 * @desc Tamanho da fonte da descrição na janela de info.
 * @default 18
 *
 * @help
 * ============================================================================
 * SRPG_FieldZones.js — Efeitos de Campo Persistentes (v1.2)
 * ============================================================================
 *
 * Notetags de Skill:
 *   <srpgCreateZone: firewall>             cria Firewall Zone no tile alvo
 *   <srpgCreateZone: corrupt, 5>           cria Corrupt Zone por 5 turnos
 *   <srpgCreateZone: datastream, self>     cria Data Stream Zone no tile do criador
 *   <srpgCreateZone: null, self, 3>        cria Null Zone no tile do criador por 3 turnos
 *   <srpgCreateZone: overdrive, 2>         cria Overdrive Zone por 2 turnos
 *   <srpgDestroyZone: firewall>            destrói todas as Firewall Zones no tile alvo
 *   <srpgDestroyZone: all>                 destrói todas as zonas no tile alvo
 *
 * Tipos disponíveis: firewall, corrupt, datastream, null, overdrive
 *
 * Comportamento:
 *   - Zona do mesmo tipo no mesmo tile: renova a duração em vez de criar nova
 *   - Turnos decrementados via srpgTurnEnd (fim da fase inimiga)
 *   - Zonas são removidas automaticamente ao fim do modo SRPG (endSRPG)
 *   - Dados persistem em $gameSystem (sobrevivem a save/load)
 *   - Sprites são re-spawados automaticamente após save/load mid-battle
 *
 * Efeitos de entrada (disparam quando a unidade se MOVE para o tile):
 *   - {tipo}_enterStateAlly/Enemy:  state aplicado ao entrar
 *   - {tipo}_enterHealAlly:         % HP curado ao entrar (aliados)
 *   - {tipo}_enterDmgAlly/Enemy:    % HP de dano ao entrar  [v1.1]
 *
 * Efeitos de estadia (sequenciados um por vez ao fim da fase inimiga):
 *   - {tipo}_stayDmgAlly/Enemy:     % HP drenado por turno
 *   - {tipo}_stayHealAlly/Enemy:    % HP curado por turno   [v1.1]
 *   - {tipo}_stayAnimId:            ID de animação na unidade [v1.2]
 *
 * Sequenciamento (v1.2):
 *   - Câmera centraliza em cada unidade afetada
 *   - HP é aplicado e popup flutua sobre a unidade
 *   - Animação toca (se configurada) antes de passar para a próxima
 *   - Próxima unidade só é processada após a anterior completar
 *
 * Verificação via console:
 *   $gameSystem._fieldZones          array de zonas ativas
 *   $gameSystem._fieldZoneNextId     próximo ID de zona
 *
 * ============================================================================
 * Fase 1: criação/visualização/expiração.
 * Fase 2: efeitos de entrada e estadia.
 * v1.1: enterDmg, stayHeal, srpgDestroyZone, keyword 'self', fixes de bugs.
 * v1.2: sequenciamento visual (state machine) para efeitos de estadia.
 * Fases futuras: custo de movimento (3), interações (4), stack (5),
 * zonas avançadas (7).
 * ============================================================================
 */

var SRPG_FieldZones = SRPG_FieldZones || {};

(function () {
    'use strict';

    var params = PluginManager.parameters('SRPG_FieldZones');

    var _maxZones   = Number(params['maxActiveZones']      || 20);
    var _templateId = Number(params['zoneTemplateEventId'] || 16);
    var _defOpacity = Number(params['defaultZoneOpacity']  || 160);

    var _infoFontSizeName  = Number(params['infoFontSizeName']  || 22);
    var _infoFontSizeTurns = Number(params['infoFontSizeTurns'] || 20);
    var _infoFontSizeDesc  = Number(params['infoFontSizeDesc']  || 18);

    var _cfg = {
        firewall: {
            name: String(params['firewall_name'] || 'Firewall Zone'),
            desc: String(params['firewall_desc'] || ''),
            char: String(params['firewall_char'] || ''), idx: Number(params['firewall_charIndex'] || 0), dur: Number(params['firewall_duration'] || 3),
            enterStateAlly:  _parseStates(params['firewall_enterStateAlly']),  enterStateEnemy: _parseStates(params['firewall_enterStateEnemy']),
            enterHealAlly:   Number(params['firewall_enterHealAlly']   || 0),
            enterDmgAlly:    Number(params['firewall_enterDmgAlly']    || 0),   enterDmgEnemy:   Number(params['firewall_enterDmgEnemy']   || 0),
            stayDmgAlly:     Number(params['firewall_stayDmgAlly']     || 0),   stayDmgEnemy:    Number(params['firewall_stayDmgEnemy']    || 0),
            stayHealAlly:    Number(params['firewall_stayHealAlly']    || 0),   stayHealEnemy:   Number(params['firewall_stayHealEnemy']   || 0),
            stayAnimId:      Number(params['firewall_stayAnimId']      || 0)
        },
        corrupt: {
            name: String(params['corrupt_name'] || 'Corrupt Zone'),
            desc: String(params['corrupt_desc'] || ''),
            char: String(params['corrupt_char'] || ''), idx: Number(params['corrupt_charIndex'] || 0), dur: Number(params['corrupt_duration'] || 5),
            enterStateAlly:  _parseStates(params['corrupt_enterStateAlly']),    enterStateEnemy: _parseStates(params['corrupt_enterStateEnemy']),
            enterHealAlly:   Number(params['corrupt_enterHealAlly']    || 0),
            enterDmgAlly:    Number(params['corrupt_enterDmgAlly']     || 0),   enterDmgEnemy:   Number(params['corrupt_enterDmgEnemy']    || 0),
            stayDmgAlly:     Number(params['corrupt_stayDmgAlly']      || 0),   stayDmgEnemy:    Number(params['corrupt_stayDmgEnemy']     || 0),
            stayHealAlly:    Number(params['corrupt_stayHealAlly']     || 0),   stayHealEnemy:   Number(params['corrupt_stayHealEnemy']    || 0),
            stayAnimId:      Number(params['corrupt_stayAnimId']       || 0)
        },
        datastream: {
            name: String(params['datastream_name'] || 'Data Stream Zone'),
            desc: String(params['datastream_desc'] || ''),
            char: String(params['datastream_char'] || ''), idx: Number(params['datastream_charIndex'] || 0), dur: Number(params['datastream_duration'] || 2),
            enterStateAlly:  _parseStates(params['datastream_enterStateAlly']), enterStateEnemy: _parseStates(params['datastream_enterStateEnemy']),
            enterHealAlly:   Number(params['datastream_enterHealAlly'] || 10),
            enterDmgAlly:    Number(params['datastream_enterDmgAlly']  || 0),   enterDmgEnemy:   Number(params['datastream_enterDmgEnemy'] || 0),
            stayDmgAlly:     Number(params['datastream_stayDmgAlly']   || 0),   stayDmgEnemy:    Number(params['datastream_stayDmgEnemy']  || 0),
            stayHealAlly:    Number(params['datastream_stayHealAlly']  || 0),   stayHealEnemy:   Number(params['datastream_stayHealEnemy'] || 0),
            stayAnimId:      Number(params['datastream_stayAnimId']    || 0)
        },
        null: {
            name: String(params['null_name'] || 'Null Zone'),
            desc: String(params['null_desc'] || ''),
            char: String(params['null_char'] || ''), idx: Number(params['null_charIndex'] || 0), dur: Number(params['null_duration'] || 4),
            enterStateAlly:  _parseStates(params['null_enterStateAlly']),       enterStateEnemy: _parseStates(params['null_enterStateEnemy']),
            enterHealAlly:   Number(params['null_enterHealAlly']        || 0),
            enterDmgAlly:    Number(params['null_enterDmgAlly']         || 0),   enterDmgEnemy:   Number(params['null_enterDmgEnemy']        || 0),
            stayDmgAlly:     Number(params['null_stayDmgAlly']          || 0),   stayDmgEnemy:    Number(params['null_stayDmgEnemy']         || 0),
            stayHealAlly:    Number(params['null_stayHealAlly']         || 0),   stayHealEnemy:   Number(params['null_stayHealEnemy']        || 0),
            stayAnimId:      Number(params['null_stayAnimId']           || 0)
        },
        overdrive: {
            name: String(params['overdrive_name'] || 'Overdrive Zone'),
            desc: String(params['overdrive_desc'] || ''),
            char: String(params['overdrive_char'] || ''), idx: Number(params['overdrive_charIndex'] || 0), dur: Number(params['overdrive_duration'] || 3),
            enterStateAlly:  _parseStates(params['overdrive_enterStateAlly']),  enterStateEnemy: _parseStates(params['overdrive_enterStateEnemy']),
            enterHealAlly:   Number(params['overdrive_enterHealAlly']  || 0),
            enterDmgAlly:    Number(params['overdrive_enterDmgAlly']   || 0),   enterDmgEnemy:   Number(params['overdrive_enterDmgEnemy']  || 0),
            stayDmgAlly:     Number(params['overdrive_stayDmgAlly']    || 5),   stayDmgEnemy:    Number(params['overdrive_stayDmgEnemy']   || 5),
            stayHealAlly:    Number(params['overdrive_stayHealAlly']   || 0),   stayHealEnemy:   Number(params['overdrive_stayHealEnemy']  || 0),
            stayAnimId:      Number(params['overdrive_stayAnimId']     || 0)
        }
    };

    //=========================================================================
    // Janela de info de zone (tooltip ao passar o cursor sobre o tile)
    //=========================================================================

    function Window_FieldZoneInfo() { this.initialize.apply(this, arguments); }
    Window_FieldZoneInfo.prototype = Object.create(Window_Base.prototype);
    Window_FieldZoneInfo.prototype.constructor = Window_FieldZoneInfo;

    Window_FieldZoneInfo.prototype.initialize = function (x, y) {
        Window_Base.prototype.initialize.call(this, x, y, 340, this.fittingHeight(2));
        this._zones     = [];
        this._descLines = [];
        this.openness   = 0;
    };

    Window_FieldZoneInfo.prototype._wrapText = function (text, maxWidth) {
        if (!text || text.trim() === '') return [];
        var bmp = new Bitmap(maxWidth, 36);
        bmp.fontSize = _infoFontSizeDesc;
        bmp.fontFace = this.standardFontFace();
        var words = text.split(' ');
        var lines = [];
        var line  = '';
        words.forEach(function (word) {
            var test = line ? line + ' ' + word : word;
            if (bmp.measureTextWidth(test) <= maxWidth) {
                line = test;
            } else {
                if (line) lines.push(line);
                line = word;
            }
        });
        if (line) lines.push(line);
        return lines;
    };

    // Última linha de parágrafo usa alinhamento esquerdo (padrão tipográfico).
    Window_FieldZoneInfo.prototype._drawJustified = function (text, y, cw, isLast) {
        var words = text.split(' ');
        if (isLast || words.length <= 1) {
            this.drawText(text, 0, y, cw, 'left');
            return;
        }
        var totalW = words.reduce(function (sum, w) {
            return sum + this.contents.measureTextWidth(w);
        }.bind(this), 0);
        var gap = (cw - totalW) / (words.length - 1);
        var cx  = 0;
        words.forEach(function (word) {
            this.drawText(word, Math.floor(cx), y, Math.ceil(cw - cx), 'left');
            cx += this.contents.measureTextWidth(word) + gap;
        }, this);
    };

    Window_FieldZoneInfo.prototype.setZones = function (zones) {
        this._zones = zones;
        var pad = this.standardPadding() * 2;
        var cw  = this.width - pad;
        var lhN = _infoFontSizeName  + 8;
        var lhT = _infoFontSizeTurns + 8;
        var lhD = _infoFontSizeDesc  + 8;

        var contentH = 0;
        this._descLines = zones.map(function (zone, i) {
            var cfg   = _cfgFor(zone.type);
            var lines = this._wrapText(cfg.desc, cw);
            if (i > 0) contentH += lhD; // separador entre zones
            contentH += lhN + lhT + lines.length * lhD;
            return lines;
        }, this);

        this.height = Math.max(contentH, lhN + lhT) + pad;
        this.createContents();
        this.refresh();
    };

    Window_FieldZoneInfo.prototype.refresh = function () {
        this.contents.clear();
        var cw  = this.contents.width;
        var lhN = _infoFontSizeName  + 8;
        var lhT = _infoFontSizeTurns + 8;
        var lhD = _infoFontSizeDesc  + 8;
        var y   = 0;

        this._zones.forEach(function (zone, i) {
            if (i > 0) y += lhD;
            var cfg    = _cfgFor(zone.type);
            var dLines = this._descLines[i] || [];

            this.contents.fontSize = _infoFontSizeName;
            this.changeTextColor(this.systemColor());
            this.drawText(cfg.name, 0, y, cw, 'center');
            this.resetTextColor();
            y += lhN;

            this.contents.fontSize = _infoFontSizeTurns;
            this.drawText(zone.turnsLeft + ' turno(s) restante(s)', 0, y, cw, 'center');
            y += lhT;

            this.contents.fontSize = _infoFontSizeDesc;
            dLines.forEach(function (line, li) {
                this._drawJustified(line, y, cw, li === dLines.length - 1);
                y += lhD;
            }, this);
        }, this);

        this.contents.fontSize = this.standardFontSize();
    };

    //=========================================================================
    // State machine — sequenciamento visual dos efeitos de estadia (v1.2)
    // Padrão baseado em SRPG_TurnEndEffects: fila de itens processados um a um
    // por frame via Scene_Map.update, com câmera, popup de HP e animação.
    //=========================================================================

    var _zefState   = 'idle'; // 'idle' | 'pending' | 'wait' | 'anim' | 'post'
    var _zefQueue   = [];     // { event, battler, hpChange, animId }
    var _zefCur     = null;   // item atual
    var _zefTimer   = 0;
    var _zefAnimMax = 0;
    var _zefRunning = false;  // bloqueia srpgInvokeEnemyCommand enquanto ativo
    var _zefCb      = null;   // callback ao esvaziar fila (tickTurns + srpgTurnEnd)

    // $gameTemp.setAutoMoveDestinationValid não pode ser usado aqui porque depende
    // de Game_Player.moveByInput(), que fica bloqueado na fase inimiga do SRPG
    // (canMove() retorna false). Usamos $gamePlayer.center() que chama setDisplayPos()
    // diretamente e reposiciona a câmera de forma segura em qualquer fase.
    var ZEF_CAMERA_WAIT = 20;
    var ZEF_ANIM_MAX    = 200;
    var ZEF_POST_WAIT   = 30;

    function _updateZoneEffectQueue() {
        if (_zefState === 'idle') return;

        //--- PENDING: pega próximo item ou encerra ---
        if (_zefState === 'pending') {
            if (_zefQueue.length === 0) {
                _zefState   = 'idle';
                _zefRunning = false;
                if (_zefCb) { var cb = _zefCb; _zefCb = null; cb(); }
                return;
            }
            _zefCur = _zefQueue.shift();
            // Descarta unidades mortas enquanto aguardavam na fila
            if (_zefCur.battler.isDead()) { _zefState = 'pending'; return; }
            // Centraliza câmera na unidade via setDisplayPos (sem depender de moveByInput)
            $gamePlayer.center(_zefCur.event.x, _zefCur.event.y);
            _zefTimer = ZEF_CAMERA_WAIT;
            _zefState = 'wait';
            return;
        }

        //--- WAIT: pausa breve após reposicionar câmera, depois aplica HP ---
        if (_zefState === 'wait') {
            if (--_zefTimer > 0) return;
            // Aplica HP e exibe popup
            var item    = _zefCur;
            var battler = item.battler;
            battler._result.clear();
            battler._result.used     = true;
            battler._result.hpDamage = item.hpChange; // positivo=dano, negativo=cura
            battler.gainHp(-item.hpChange);
            battler.startDamagePopup();
            // Animação opcional no evento do mapa
            if (item.animId > 0) {
                item.event.requestAnimation(item.animId);
                _zefAnimMax = ZEF_ANIM_MAX;
                _zefState   = 'anim';
            } else {
                _zefTimer = ZEF_POST_WAIT;
                _zefState = 'post';
            }
            return;
        }

        //--- ANIM: aguarda animação concluir ---
        if (_zefState === 'anim') {
            if (_zefAnimMax > 0 && _zefCur.event.isAnimationPlaying()) {
                _zefAnimMax--;
                return;
            }
            _zefTimer = ZEF_POST_WAIT;
            _zefState = 'post';
            return;
        }

        //--- POST: pausa breve antes do próximo ---
        if (_zefState === 'post') {
            if (--_zefTimer > 0) return;
            _zefState = 'pending';
        }
    }

    //=========================================================================
    // Helpers internos
    //=========================================================================

    function _zones() {
        if (!$gameSystem._fieldZones) $gameSystem._fieldZones = [];
        return $gameSystem._fieldZones;
    }

    function _nextId() {
        if (!$gameSystem._fieldZoneNextId) $gameSystem._fieldZoneNextId = 1;
        return $gameSystem._fieldZoneNextId++;
    }

    function _cfgFor(type) {
        return _cfg[type] || {
            char: '', idx: 0, dur: 3,
            enterStateAlly: [], enterStateEnemy: [],
            enterHealAlly: 0, enterDmgAlly: 0, enterDmgEnemy: 0,
            stayDmgAlly: 0, stayDmgEnemy: 0, stayHealAlly: 0, stayHealEnemy: 0,
            stayAnimId: 0
        };
    }

    // Converte "2,5,8" → [2,5,8]. "0" ou "" → [].
    function _parseStates(raw) {
        if (!raw || raw.trim() === '' || raw.trim() === '0') return [];
        return String(raw).split(',').map(function (s) { return Number(s.trim()); }).filter(function (n) { return n > 0; });
    }

    // Aplica dano ou cura via _result para que srpgShowResults exiba o valor correto.
    // amount > 0 = dano; amount < 0 = cura.
    function _applyHpChange(battler, amount) {
        if (amount === 0) return;
        battler._result.clear();
        battler._result.used     = true;
        battler._result.hpDamage = amount;
        battler.gainHp(-amount);
        battler.startDamagePopup();
        if (typeof battler.srpgShowResults === 'function') battler.srpgShowResults();
    }

    // Aplica o sprite de zona ao evento recém-spawado.
    function _applyZoneSprite(ev, cfg) {
        if (!ev) return;
        ev._characterName  = cfg.char;
        ev._characterIndex = cfg.idx;
        ev._priorityType   = 0;
        ev._opacity        = _defOpacity;
        ev._direction      = 2;
        ev._directionFix   = true;
        ev._walkAnime      = false;
        ev._stepAnime      = false;
        ev._through        = true;
    }

    //=========================================================================
    // API pública
    //=========================================================================

    SRPG_FieldZones.defaultDuration = function (type) {
        return _cfgFor(type).dur;
    };

    SRPG_FieldZones.getZonesAt = function (x, y) {
        return _zones().filter(function (z) { return z.x === x && z.y === y; });
    };

    SRPG_FieldZones.getZoneAt = function (x, y, type) {
        return _zones().filter(function (z) { return z.x === x && z.y === y && z.type === type; })[0] || null;
    };

    SRPG_FieldZones.createZone = function (x, y, type, ownerId, ownerIsActor, duration) {
        var list = _zones();

        // Bug 2 fix: verifica renovação ANTES de consumir o limite.
        var existing = SRPG_FieldZones.getZoneAt(x, y, type);
        if (existing) {
            existing.turnsLeft = (duration !== undefined) ? duration : SRPG_FieldZones.defaultDuration(type);
            return existing;
        }

        while (list.length >= _maxZones) {
            SRPG_FieldZones.removeZone(list[0].id);
        }

        var dur = (duration !== undefined) ? duration : SRPG_FieldZones.defaultDuration(type);
        var cfg = _cfgFor(type);
        var spawnedId = null;

        if ($dataSpawnMap && $gameMap) {
            $gameMap.spawnEvent(_templateId, x, y);
            spawnedId = $gameMap._lastSpawnEventId || null;
            if (spawnedId !== null) {
                _applyZoneSprite($gameMap.event(spawnedId), cfg);
            }
        }

        var zone = {
            id:           _nextId(),
            type:         type,
            x:            x,
            y:            y,
            turnsLeft:    dur,
            ownerId:      ownerId,
            ownerIsActor: ownerIsActor,
            eventId:      spawnedId,
            level:        1
        };

        list.push(zone);
        return zone;
    };

    SRPG_FieldZones.removeZone = function (zoneId) {
        var list = _zones();
        var idx  = -1;
        for (var i = 0; i < list.length; i++) {
            if (list[i].id === zoneId) { idx = i; break; }
        }
        if (idx < 0) return;

        var zone = list[idx];
        if (zone.eventId !== null && $gameMap && $gameMap.event(zone.eventId)) {
            $gameMap.unspawnEvent(zone.eventId);
            if (SceneManager._scene && SceneManager._scene._spriteset &&
                    typeof SceneManager._scene._spriteset.unspawnEvent === 'function') {
                SceneManager._scene._spriteset.unspawnEvent(zone.eventId);
            }
        }
        list.splice(idx, 1);
    };

    SRPG_FieldZones.removeAllZones = function () {
        var ids = _zones().map(function (z) { return z.id; });
        for (var i = 0; i < ids.length; i++) {
            SRPG_FieldZones.removeZone(ids[i]);
        }
        $gameSystem._fieldZones = [];
    };

    // Remove todas as zonas de um tipo específico (ou todos os tipos se type === 'all')
    // no tile (x, y). Usado pela notetag <srpgDestroyZone>.
    SRPG_FieldZones.destroyZonesAt = function (x, y, type) {
        var targets = SRPG_FieldZones.getZonesAt(x, y).filter(function (z) {
            return type === 'all' || z.type === type;
        });
        targets.forEach(function (z) { SRPG_FieldZones.removeZone(z.id); });
    };

    SRPG_FieldZones.tickTurns = function () {
        var expired = [];
        _zones().forEach(function (z) {
            z.turnsLeft -= 1;
            if (z.turnsLeft <= 0) expired.push(z.id);
        });
        for (var i = 0; i < expired.length; i++) {
            SRPG_FieldZones.removeZone(expired[i]);
        }
    };

    // Re-spawna sprites de zonas cujo eventId não existe mais no mapa (após save/load).
    SRPG_FieldZones.respawnAllSprites = function () {
        if (!$dataSpawnMap || !$gameMap) return;
        _zones().forEach(function (zone) {
            if (zone.eventId !== null && $gameMap.event(zone.eventId)) return;
            var cfg = _cfgFor(zone.type);
            $gameMap.spawnEvent(_templateId, zone.x, zone.y);
            var newId = $gameMap._lastSpawnEventId || null;
            zone.eventId = newId;
            if (newId !== null) {
                _applyZoneSprite($gameMap.event(newId), cfg);
            }
        });
    };

    // Aplica efeitos de entrada (onEnter) quando uma unidade se move para um tile com zona.
    // Chamado apenas quando a posição mudou em relação ao pré-movimento.
    SRPG_FieldZones.applyOnEnter = function (event, x, y) {
        var zones = SRPG_FieldZones.getZonesAt(x, y);
        if (!zones.length) return;

        var battlerArray = $gameSystem.EventToUnit(event.eventId());
        if (!battlerArray) return;

        var isActor = battlerArray[0] === 'actor';
        var battler = battlerArray[1];
        if (!battler || battler.isDead()) return;

        zones.forEach(function (zone) {
            var cfg = _cfgFor(zone.type);

            var stateIds = isActor ? cfg.enterStateAlly : cfg.enterStateEnemy;
            stateIds.forEach(function (stateId) {
                if (!battler.isStateAffected(stateId)) battler.addState(stateId);
            });

            if (isActor && cfg.enterHealAlly > 0) {
                _applyHpChange(battler, -Math.max(1, Math.floor(battler.mhp * cfg.enterHealAlly / 100)));
            }

            var enterDmgPct = isActor ? cfg.enterDmgAlly : cfg.enterDmgEnemy;
            if (enterDmgPct > 0) {
                _applyHpChange(battler, Math.max(1, Math.floor(battler.mhp * enterDmgPct / 100)));
            }
        });
    };

    // Cria zones no range de unidades que possuem states com <SRPGAuraZone: tipo, duração>.
    // Chamado no fim de turno, antes de tickTurns. Zones existentes do mesmo tipo
    // na mesma tile são ignorados (duração independente — não renova).
    SRPG_FieldZones.applyAuraZones = function () {
        $gameMap.events().forEach(function (emitterEvent) {
            var arr = $gameSystem.EventToUnit(emitterEvent.eventId());
            if (!arr) return;
            var isActor = arr[0] === 'actor';
            var battler = arr[1];
            if (!battler || battler.isDead()) return;

            var ex = emitterEvent.posX();
            var ey = emitterEvent.posY();
            var ownerId = isActor ? battler.actorId() : battler.enemyId();

            battler.states().forEach(function (state) {
                if (!state || !state.meta.SRPGAuraZone) return;

                var parts   = String(state.meta.SRPGAuraZone).split(',');
                var zType   = parts[0].trim();
                var zDur    = parseInt(parts[1]) || 3;
                var range   = parseInt(state.meta.SRPGAuraRange) || 2;

                for (var dx = -range; dx <= range; dx++) {
                    for (var dy = -range; dy <= range; dy++) {
                        if (Math.abs(dx) + Math.abs(dy) > range) continue;
                        var tx = ex + dx;
                        var ty = ey + dy;
                        if (!$gameMap.isValid(tx, ty)) continue;
                        if (!SRPG_FieldZones.getZoneAt(tx, ty, zType)) {
                            SRPG_FieldZones.createZone(tx, ty, zType, ownerId, isActor, zDur);
                        }
                    }
                }
            });
        });
    };

    // Constrói fila visual para efeitos de estadia.
    // HP NÃO é aplicado aqui — ocorre dentro da state machine (_updateZoneEffectQueue).
    // Estados são aplicados imediatamente (não precisam de pausa visual).
    SRPG_FieldZones.applyOnStay = function () {
        _zefQueue = []; // garante queue limpa a cada aplicação
        var list = _zones();
        if (!list.length) return;

        $gameMap.events().forEach(function (event) {
            var battlerArray = $gameSystem.EventToUnit(event.eventId());
            if (!battlerArray) return;

            var isActor = battlerArray[0] === 'actor';
            var battler = battlerArray[1];
            if (!battler || battler.isDead()) return;

            var zones = SRPG_FieldZones.getZonesAt(event.posX(), event.posY());
            zones.forEach(function (zone) {
                var cfg = _cfgFor(zone.type);

                // Estados aplicados imediatamente
                var stateIds = isActor ? cfg.enterStateAlly : cfg.enterStateEnemy;
                stateIds.forEach(function (stateId) {
                    if (!battler.isStateAffected(stateId)) battler.addState(stateId);
                });

                // HP → fila visual (positivo = dano, negativo = cura)
                var dmgPct = isActor ? cfg.stayDmgAlly : cfg.stayDmgEnemy;
                if (dmgPct > 0) {
                    _zefQueue.push({
                        event:    event,
                        battler:  battler,
                        hpChange: Math.max(1, Math.floor(battler.mhp * dmgPct / 100)),
                        animId:   cfg.stayAnimId
                    });
                }

                var healPct = isActor ? cfg.stayHealAlly : cfg.stayHealEnemy;
                if (healPct > 0) {
                    _zefQueue.push({
                        event:    event,
                        battler:  battler,
                        hpChange: -Math.max(1, Math.floor(battler.mhp * healPct / 100)),
                        animId:   cfg.stayAnimId
                    });
                }
            });
        });
    };

    //=========================================================================
    // Game_System — inicialização e limpeza ao encerrar SRPG
    //=========================================================================

    var _GS_initialize = Game_System.prototype.initialize;
    Game_System.prototype.initialize = function () {
        _GS_initialize.call(this);
        this._fieldZones      = [];
        this._fieldZoneNextId = 1;
    };

    var _GS_endSRPG = Game_System.prototype.endSRPG;
    Game_System.prototype.endSRPG = function () {
        // Limpa state machine antes de remover zonas
        _zefState   = 'idle';
        _zefQueue   = [];
        _zefCur     = null;
        _zefRunning = false;
        _zefCb      = null;
        SRPG_FieldZones.removeAllZones();
        _GS_endSRPG.call(this);
    };

    //=========================================================================
    // Captura de posição pré-movimento — srpgMakeMoveTable é chamado antes de
    // TODA movimentação (ator manual, auto-ator e inimigo via AI).
    //=========================================================================

    var _GS_srpgMakeMoveTable = Game_System.prototype.srpgMakeMoveTable;
    Game_System.prototype.srpgMakeMoveTable = function (event) {
        $gameTemp._srpgZonePreMovePos = { x: event.posX(), y: event.posY() };
        _GS_srpgMakeMoveTable.call(this, event);
    };

    //=========================================================================
    // Tick de turno — inicia sequência visual de estadia; tickTurns e a
    // transição de fase real (_GS_srpgTurnEnd) só ocorrem após o último efeito.
    //=========================================================================

    var _GS_srpgTurnEnd = Game_System.prototype.srpgTurnEnd;
    Game_System.prototype.srpgTurnEnd = function () {
        if (_zefRunning) return; // já processando, não re-entrar

        try {
            SRPG_FieldZones.applyOnStay(); // constrói _zefQueue, não aplica HP
        } catch (e) {
            console.error('[ZEF] Erro em applyOnStay:', e);
        }

        if (_zefQueue.length > 0) {
            var self = this;
            _zefCb = function () {
                SRPG_FieldZones.applyAuraZones();
                SRPG_FieldZones.tickTurns();
                try {
                    _GS_srpgTurnEnd.call(self);
                } catch (e) {
                    console.error('[ZEF] Erro em _GS_srpgTurnEnd (callback):', e);
                }
            };
            _zefRunning = true;
            _zefState   = 'pending';
        } else {
            SRPG_FieldZones.applyAuraZones();
            SRPG_FieldZones.tickTurns();
            try {
                _GS_srpgTurnEnd.call(this);
            } catch (e) {
                console.error('[ZEF] Erro em _GS_srpgTurnEnd (direto):', e);
            }
        }
    };

    //=========================================================================
    // Bloqueio: impede que srpgInvokeEnemyCommand re-chame srpgTurnEnd enquanto
    // a state machine ainda está processando efeitos de zona.
    //=========================================================================

    var _SM_srpgInvokeEnemyCommand = Scene_Map.prototype.srpgInvokeEnemyCommand;
    Scene_Map.prototype.srpgInvokeEnemyCommand = function () {
        if (_zefRunning) return;
        _SM_srpgInvokeEnemyCommand.call(this);
    };

    //=========================================================================
    // Janela de info: criação e atualização por frame
    //=========================================================================

    var _SM_createAllWindows = Scene_Map.prototype.createAllWindows;
    Scene_Map.prototype.createAllWindows = function () {
        _SM_createAllWindows.call(this);
        this._fieldZoneInfoWindow = new Window_FieldZoneInfo(0, 0);
        this.addWindow(this._fieldZoneInfoWindow);
        this._fzInfoLastX = null;
        this._fzInfoLastY = null;
    };

    Scene_Map.prototype._updateFieldZoneInfo = function () {
        var win = this._fieldZoneInfoWindow;
        if (!win) return;

        if (!$gameSystem.isSRPGMode() ||
                $gameSystem.isBattlePhase()    !== 'actor_phase' ||
                $gameSystem.isSubBattlePhase() !== 'normal') {
            if (win.isOpen()) win.close();
            return;
        }

        var cx = $gamePlayer.posX();
        var cy = $gamePlayer.posY();

        if (cx !== this._fzInfoLastX || cy !== this._fzInfoLastY) {
            this._fzInfoLastX = cx;
            this._fzInfoLastY = cy;
            var zones = SRPG_FieldZones.getZonesAt(cx, cy);
            if (zones.length > 0) {
                win.setZones(zones);
                if (!win.isOpen() && !win.isOpening()) win.open();
            } else {
                if (win.isOpen() && !win.isClosing()) win.close();
            }
        }

        if (win.isOpen() || win.isOpening()) {
            var cursorSX = $gamePlayer.screenX();
            if (cursorSX < win.width + 8) {
                win.x = Graphics.boxWidth - win.width;
            } else {
                win.x = 0;
            }
            win.y = Math.floor((Graphics.boxHeight - win.height) / 2);
        }
    };

    //=========================================================================
    // Loop de atualização da state machine via Scene_Map.update
    //=========================================================================

    var _SM_update = Scene_Map.prototype.update;
    Scene_Map.prototype.update = function () {
        window._ZEF_UPDATE = Date.now();
        window._ZEF_STATE  = _zefState;
        window._ZEF_RUN    = _zefRunning;
        try {
            _SM_update.call(this);
        } catch (e) {
            console.error('[ZEF] Erro em _SM_update (srpgTurnEnd?):', e);
        }
        this._updateFieldZoneInfo();
        if (!_zefRunning) return;
        try {
            _updateZoneEffectQueue();
        } catch (e) {
            console.error('[ZEF] Erro na state machine:', e);
            _zefState   = 'idle';
            _zefRunning = false;
            if (_zefCb) { var cb = _zefCb; _zefCb = null; cb(); }
        }
    };

    //=========================================================================
    // Restore de sprites após save/load mid-battle.
    //=========================================================================

    var _SM_onMapLoaded = Scene_Map.prototype.onMapLoaded;
    Scene_Map.prototype.onMapLoaded = function () {
        _SM_onMapLoaded.call(this);
        if ($gameSystem.isSRPGMode && $gameSystem.isSRPGMode()) {
            SRPG_FieldZones.respawnAllSprites();
        }
    };

    //=========================================================================
    // Notetag de skill — captura pendências em srpgBattleStart.
    //=========================================================================

    var _SM_srpgBattleStart = Scene_Map.prototype.srpgBattleStart;
    Scene_Map.prototype.srpgBattleStart = function (actionArray, targetArray) {
        var skill       = actionArray[1].action(0) && actionArray[1].action(0).item();
        var targetEvent = $gameTemp.targetEvent();
        var activeEvent = $gameTemp.activeEvent();

        if (skill && targetEvent) {
            var ownerId      = actionArray[0] === 'actor' ? actionArray[1].actorId() : actionArray[1].enemyId();
            var ownerIsActor = actionArray[0] === 'actor';

            if (skill.meta.srpgCreateZone) {
                var parts  = String(skill.meta.srpgCreateZone).split(',').map(function (s) { return s.trim(); });
                var zType  = parts[0];
                var isSelf = false;
                var zDur   = undefined;

                for (var i = 1; i < parts.length; i++) {
                    if (parts[i].toLowerCase() === 'self') {
                        isSelf = true;
                    } else {
                        var n = Number(parts[i]);
                        if (!isNaN(n) && n > 0) zDur = n;
                    }
                }

                $gameTemp._srpgPendingZone = {
                    x:            isSelf && activeEvent ? activeEvent.posX() : targetEvent.posX(),
                    y:            isSelf && activeEvent ? activeEvent.posY() : targetEvent.posY(),
                    type:         zType,
                    duration:     zDur,
                    ownerId:      ownerId,
                    ownerIsActor: ownerIsActor
                };
            }

            if (skill.meta.srpgDestroyZone) {
                $gameTemp._srpgPendingDestroyZone = {
                    x:    targetEvent.posX(),
                    y:    targetEvent.posY(),
                    type: String(skill.meta.srpgDestroyZone).trim()
                };
            }
        }

        _SM_srpgBattleStart.call(this, actionArray, targetArray);
    };

    //=========================================================================
    // srpgAfterAction — executa criação/destruição de zona e efeitos de entrada
    //=========================================================================

    var _SM_srpgAfterAction = Scene_Map.prototype.srpgAfterAction;
    Scene_Map.prototype.srpgAfterAction = function () {
        if ($gameTemp._srpgPendingZone) {
            var pending = $gameTemp._srpgPendingZone;
            $gameTemp._srpgPendingZone = null;

            SRPG_FieldZones.createZone(
                pending.x, pending.y, pending.type,
                pending.ownerId, pending.ownerIsActor, pending.duration
            );
        }

        if ($gameTemp._srpgPendingDestroyZone) {
            var dp = $gameTemp._srpgPendingDestroyZone;
            $gameTemp._srpgPendingDestroyZone = null;
            SRPG_FieldZones.destroyZonesAt(dp.x, dp.y, dp.type);
        }

        var activeEvent = $gameTemp.activeEvent();
        var pre = $gameTemp._srpgZonePreMovePos;
        if (activeEvent && pre) {
            var cx = activeEvent.posX();
            var cy = activeEvent.posY();
            if (pre.x !== cx || pre.y !== cy) {
                SRPG_FieldZones.applyOnEnter(activeEvent, cx, cy);
            }
            $gameTemp._srpgZonePreMovePos = null;
        }

        _SM_srpgAfterAction.call(this);
    };

})();
