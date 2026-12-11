//=============================================================================
/*:
 * @param Variável EXP
 * @parent ---Janela de Experiência---
 * @type number
 * @desc Variável usada para a quantidade de EXP compartilhada.
 * @default 20
 * 
 * @param Estado Permitido
 * @parent ---Janela de Experiência---
 * @type number
 * @desc Estado que permite o Drive Compartilhado.
 * @default 213
 * 
 * @param Estado Bloqueado
 * @parent ---Janela de Experiência---
 * @type number
 * @desc Estado que bloqueia o Drive Compartilhado.
 * @default 214
 * 
 * @param Gauge Ticks
 * @parent ---Janela de Experiência---
 * @type number
 * @min 0
 * @desc This is how many ticks will occur before the gained EXP
 * gauge is full. Each tick is 4 frames.
 * @default 15
 */
//=============================================================================

(function() {
    const parameters = PluginManager.parameters('SRPG_DriveCompartilhado');
    const expVar = Number(parameters['Variável EXP'] || 20);
    const allowedState = Number(parameters['Estado Permitido'] || 213);
    const blockedState = Number(parameters['Estado Bloqueado'] || 214);
    const vaGaugeTicks = Number(parameters['Gauge Ticks']) || 15;

    //=============================================================================
    // Game_System
    //=============================================================================
    Game_System.prototype.startDriveSharedScene = function() {
        const eligibleActors = this.getEligibleActors();
        if (eligibleActors.length === 0) return;
        this._drivePhase = true;
        SceneManager.push(Scene_DriveShared);
    };

    Game_System.prototype.getEligibleActors = function() {
        var allActors = Object.values($gameActors._data).filter(actor => actor instanceof Game_Actor);
        return allActors.filter(actor => actor.isStateAffected(allowedState) && !actor.isStateAffected(blockedState));
    };

    Game_System.prototype.srpgDriveFinish = function() {
        const actors = this.getEligibleActors();
    actors.forEach(actor => {
        actor.removeState(94);      // 🔥 ESSENCIAL
        actor.clearDriveData();     // 🔥 LIMPA DADOS
    });

    SceneManager.pop();
    this._drivePhase = false;
};

    Game_System.prototype.prepareDrivePreLevel = function() {
        // Obter atores elegíveis usando o método getEligibleActors
        const eligibleActors = this.getEligibleActors();
        
        // Preparar dados para cada ator elegível
        this._leveledActors = [];
        eligibleActors.forEach(function(actor) {
            if (!actor) return;
            
            // Armazenar os dados do ator antes da batalha
            actor._preDriveLv = actor._level;
            actor._preDriveParams = [
                actor.mhp, actor.mmp, actor.atk, actor.def, actor.agi, actor.luk
            ];
            
            // Armazenar estados e habilidades do ator
            actor._preDriveStates = actor.states().map(state => state.id);
            actor._preDriveSkills = actor.skills().map(skill => skill.id);
        });
    };
      
    Game_System.prototype.prepareDrivePostLevel = function() {
        // Obter atores elegíveis usando o método getEligibleActors
        const eligibleActors = this.getEligibleActors();
        
        eligibleActors.forEach(function(actor) {
            if (!actor) return;
    
            // Se o nível não mudou, não faz nada
            if (actor._preDriveLv === actor._level) return;
            
            // Adicionar ao array de atores que subiram de nível
            this._leveledActors.push(actor);
    
            // Armazenar os dados pós-batalha
            actor._postVictoryParams = [
                actor.mhp, actor.mmp, actor.atk, actor.def, actor.agi, actor.luk
            ];
    
            // Restaurar ou fazer qualquer outro ajuste nas habilidades e estados
            actor._postVictoryStates = actor.states().map(state => state.id);
            actor._postVictorySkills = actor.skills().map(skill => skill.id);
        }, this);
    };
    
    //=============================================================================
    //Game_Actor
    //=============================================================================

    Game_Actor.prototype.clearDriveData = function() {
        this._preDriveExp = undefined;
        this._preDriveLv = undefined;
        this._expGained = undefined;
        this._postDriveLv = undefined;
        this._driveSkills = undefined;
        this._driveSharedApplied = undefined;
        this._preDriveParams = undefined;
        this._postDriveParams = undefined;
  };

  //=============================================================================
    // Window_DriveTitle
    //=============================================================================
    function Window_DriveTitle() {
        this.initialize.apply(this, arguments);
    }
    
    Window_DriveTitle.prototype = Object.create(Window_Base.prototype);
    Window_DriveTitle.prototype.constructor = Window_DriveTitle;
    
    Window_DriveTitle.prototype.initialize = function() {
        const width = Graphics.boxWidth * 0.3;
        const height = this.fittingHeight(1);
        const x = (Graphics.boxWidth - width) / 2;
        const y = (Graphics.boxHeight - height) / 2 - 120; // Ajuste para ficar acima da outra janela
    
        Window_Base.prototype.initialize.call(this, x, y, width, height);
        this.refresh();
    };
    
    Window_DriveTitle.prototype.refresh = function() {
        this.contents.clear();
        this.drawText("Drive Compartilhado", 0, 0, this.contents.width, "center");
    };

    //=============================================================================
    // Window_DriveShared
    //=============================================================================
    function Window_DriveShared() {
        this.initialize.apply(this, arguments);
    }

    Window_DriveShared.prototype = Object.create(Window_Selectable.prototype);
    Window_DriveShared.prototype.constructor = Window_DriveShared;

    Window_DriveShared.prototype.initialize = function() {
        this._expGained = $gameVariables.value(expVar);
        this._targetActor = this.eligibleActors()[0] || null;
        const width = Graphics.boxWidth * 0.7; // Largura fixa (70% da tela)
        this._visibleActorCount = this._targetActor ? 1 : 0;
        const faceHeight = Window_Base._faceHeight; // Altura do rosto do ator
        const padding = this.standardPadding() * 2; // Espaçamento interno da janela
        const height = (faceHeight * this._visibleActorCount) + padding; // Ajusta altura para encaixar o rosto
        const x = (Graphics.boxWidth - width) / 2; // Centraliza horizontalmente
        const y = (Graphics.boxHeight - height) / 2; // Centraliza verticalmente
        Window_Selectable.prototype.initialize.call(this, x, y, width, height);
        if (this._targetActor && this._targetActor.faceName()) {
            var faceBitmap = ImageManager.reserveFace(this._targetActor.faceName());
            faceBitmap.addLoadListener(this.refresh.bind(this));
        }
        this.defineTickSound();
        this.applyDriveToActor();
        this.refresh();
        AudioManager.playSe(this._tickSound);
        this._tick = 0; // Controla o progresso da animação
        this.openness = 0;
        //this.open();
    };

    Window_DriveShared.prototype.applyDriveToActor = function() {
        const actor = this._targetActor;
        if (!actor || actor._driveSharedApplied) return;
        const expAmount = Math.round($gameVariables.value(expVar) * (actor.sparam(9) + actor.exc));
        $gameSystem.prepareDrivePreLevel();
        actor._preDriveExp = actor.currentExp();
        actor._preDriveLv = actor._level;
        actor._drivePhase = true;
        $gameSystem._drivePhase = true;
        actor._driveSkills = [];
        actor.changeExp(actor.currentExp() + expAmount, false);
        actor._expGained = actor.currentExp() - actor._preDriveExp;
        actor._postDriveLv = actor._level;
        actor.addState(94);
        actor._driveSharedApplied = true;
        $gameSystem.prepareDrivePostLevel();
    };

    Window_DriveShared.prototype.maxItems = function() {
        return this._targetActor ? 1 : 0;
    };
      
    Window_DriveShared.prototype.lineHeight = function() {
        return this.standardFontSize() + 8;
    };

    Window_DriveShared.prototype.itemHeight = function() {
        var driveHeight = this.height - this.padding * 2;
        var visibleCount = Math.max(1, this._visibleActorCount || this.maxItems());
        var driveHeight = Math.floor(driveHeight / visibleCount);
        var driveHeight = Math.max(driveHeight, this.lineHeight() * 2);
        return driveHeight;
    };

    Window_DriveShared.prototype.defineTickSound = function() {
        this._tickSound = {
            name:   "Absorb2",  // Nome do efeito sonoro
            volume: 90,         // Volume do efeito sonoro
            pitch:  100,        // Pitch do efeito sonoro
            pan:    0           // Pan do efeito sonoro
        };
    };

    Window_DriveShared.prototype.update = function() {
        Window_Selectable.prototype.update.call(this);
        if (this.openness >= 255) this.updateTicks();
    };

    Window_DriveShared.prototype.updateTicks = function() {
        if (this._tick >= vaGaugeTicks) return; // Garante que não passe do limite
        if (Graphics.frameCount % 4 !== 0) return; // Controla a velocidade da animação
    
        this._tick++; // Incrementa a animação a cada chamada válida
    
        this.drawAllGauges(); // Atualiza a barra para refletir a mudança de _tick
    };

    Window_DriveShared.prototype.drawAllGauges = function() {
        if (this._targetActor) {
            this.drawItemGauge(this._targetActor, 0);
        }
    };

    Window_DriveShared.prototype.eligibleActors = function() {
        return $gameSystem.getEligibleActors();
    };

    Window_DriveShared.prototype.drawItem = function(index) {
        if (index !== 0) return;
        if (!this._targetActor) return;
        this.drawActorProfile(this._targetActor, index);
    };

    Window_DriveShared.prototype.drawActorProfile = function(actor, index) {
        var rect = this.itemRect(index);
        var fw = Window_Base._faceWidth;
        var fh = Window_Base._faceHeight;
        this.drawActorFace(actor, rect.x + 1, rect.y + 1, fw, fh);
    };

    Window_DriveShared.prototype.drawItemGauge = function(actor, index) {
        if (!actor) return;
      
        const rect = this.gaugeRect(index); // Retorna a posição correta no layout
        this.clearGaugeRect(index);
      
        // Desenha a barra de experiência
        this.changeTextColor(this.normalColor());
        this.drawActorName(actor, rect.x + 2, rect.y);
        this.drawLevel(actor, rect);
        this.drawExpGauge(actor, rect);
        this.drawExpValues(actor, rect);
        this.drawExpGained(actor, rect);
      };

      Window_DriveShared.prototype.gaugeRect = function(index) {
        const rect = this.itemRect(index);
        const fw = Window_Base._faceWidth;
      
        rect.x += fw + this.standardPadding();
        rect.width -= fw + this.standardPadding();
      
        return rect;
      };

      Window_DriveShared.prototype.clearGaugeRect = function(index) {
        var rect = this.gaugeRect(index);
        this.contents.clearRect(rect.x, rect.y, rect.width, rect.height);
    };

    Window_DriveShared.prototype.drawLevel = function(actor, rect) {
        this.changeTextColor(this.normalColor());
        var text = actor._preDriveLv;
        if (this.actorExpRate(actor) >= 1.0) {
          text = actor._postDriveLv;
        }
        this.drawText(text, rect.x + 2, rect.y, rect.width - 4, 'right');
        var ww = rect.width - 4 - this.textWidth('0' + actor.maxLevel());
        this.changeTextColor(this.systemColor());
        this.drawText(TextManager.levelA, rect.x + 2, rect.y, ww, 'right');
    };

    Window_DriveShared.prototype.actorExpRate = function(actor) {
        var actorLv = actor._preDriveLv;
        if (actorLv === actor.maxLevel()) return 1.0; // Se já está no nível máximo, retorna 100%
        
        var gainedExp = actor._expGained * (this._tick / vaGaugeTicks); // Distribui a EXP gradualmente
        var nowExp = actor._preDriveExp - actor.expForLevel(actorLv) + gainedExp;
        var nextExp = actor.expForLevel(actorLv + 1) - actor.expForLevel(actorLv);
        
        return Math.min(nowExp / nextExp, 1.0); // Garante que nunca passe de 100%
    };

    Window_DriveShared.prototype.drawExpGauge = function(actor, rect) {
        const spacing = 15;
        var rate = this.actorExpRate(actor);
        if (rate >= 1.0) {
          var color1 = this.textColor(30);
          var color2 = this.textColor(31);
        } else {
          var color1 = this.textColor(14);
          var color2 = this.textColor(6);
        }
        var wy = rect.y + this.lineHeight() + spacing; // Aumento do espaço entre nome/nível e a barra de EXP
        this.drawGauge(rect.x, wy, rect.width, rate, color1, color2);
    };

    Window_DriveShared.prototype.drawExpValues = function(actor, rect) {
        const spacing = 15;
        var wy = rect.y + this.lineHeight() + spacing;
        var actorLv = actor._preDriveLv;
        var text = '';
        if (actorLv === actor.maxLevel()) {
          text = 'Nível Máximo!';
        } else {
          var bonusExp = Math.floor(actor._expGained * this._tick / vaGaugeTicks);
          var nowExp = actor._preDriveExp - actor.expForLevel(actorLv) + bonusExp;
          var nextExp = actor.expForLevel(actorLv + 1) - actor.expForLevel(actorLv);
          if (nowExp >= nextExp) {
            text = 'Subiu de Nível!';
          } else {
            text = this.formatNumber(Math.max(0, parseInt(nextExp - nowExp, 10)));
          }
        }
        this.changeTextColor(this.normalColor());
        this.drawText(text, rect.x + 2, wy, rect.width - 4, 'right');
    };

    Window_DriveShared.prototype.formatNumber = function(value) {
        return Number(value).toLocaleString();
    };
    
    Window_DriveShared.prototype.drawExpGained = function(actor, rect) {
        const spacing = 30;
        var wy = rect.y + this.lineHeight() * 2 + spacing;
        if (wy >= rect.y + rect.height) return;
        this.changeTextColor(this.systemColor());
        this.drawText('Experiência ganha:', rect.x + 2, wy, rect.width - 4,
          'left');
        var expText = String(actor._expGained);
        this.changeTextColor(this.normalColor());
        this.drawText(expText, rect.x + 2, wy, rect.width - 4, 'right');

        var bonusRate = Math.round((actor.sparam(9) + actor.exc - 1) * 100);
        if (bonusRate > 0) {
            var bonusWy = wy + this.lineHeight();
            if (bonusWy < rect.y + rect.height) {
                this.changeTextColor(this.powerUpColor());
                this.drawText('+' + bonusRate + '% de bônus', rect.x + 2, bonusWy, rect.width - 4, 'right');
                this.resetTextColor();
            }
        }
    };

    Window_DriveShared.prototype.isReady = function() {
        return this._tick >= vaGaugeTicks;
    };

    //=============================================================================
    // Scene_DriveShared
    //=============================================================================
    function Scene_DriveShared() {
        this.initialize.apply(this, arguments);
    }

    Scene_DriveShared.prototype = Object.create(Scene_MenuBase.prototype);
    Scene_DriveShared.prototype.constructor = Scene_DriveShared;

    Scene_DriveShared.prototype.initialize = function() {
        Scene_MenuBase.prototype.initialize.call(this);
      };

    Scene_DriveShared.prototype.update = function() {
        Scene_MenuBase.prototype.update.call(this);
        if (Input.isTriggered('ok') || Input.isTriggered('cancel')) {
            SoundManager.playOk();
            this.srpgDriveFinish();
        }
    };

    Scene_DriveShared.prototype.srpgDriveFinish = function() {
        this._driveWindow.close();
        $gameSystem.srpgDriveFinish();
      };

    Scene_DriveShared.prototype.create = function() {
        Scene_MenuBase.prototype.create.call(this);
        this.createTitleWindow();
        this.createSharedWindow();
    };

    Scene_DriveShared.prototype.createTitleWindow = function() {
        this._titleWindow = new Window_DriveTitle();
        this.addWindow(this._titleWindow);
    };

    Scene_DriveShared.prototype.createSharedWindow = function() {
        this._driveWindow = new Window_DriveShared();
        this.addWindow(this._driveWindow);
        this._driveWindow.open();
    };

})();
