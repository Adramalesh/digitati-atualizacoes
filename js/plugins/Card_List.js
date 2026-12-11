(function() {

    //=============================================================================
    // Window_CardChecklist
    //=============================================================================
    function Window_CardChecklist() {
        this.initialize.apply(this, arguments);
    }

    Window_CardChecklist.prototype = Object.create(Window_Selectable.prototype);
    Window_CardChecklist.prototype.constructor = Window_CardChecklist;

    Window_CardChecklist.prototype.initialize = function(itemIds) {
        itemIds = Array.isArray(itemIds) ? itemIds : [];
        var width = 400;
        var height = this.fittingHeight(Math.min(itemIds.length, 8)); // Máximo de 8 itens visíveis por vez
        var x = (Graphics.boxWidth - width) / 2;
        var y = (Graphics.boxHeight - height) / 2;
        Window_Selectable.prototype.initialize.call(this, x, y, width, height);
        this._itemIds = itemIds;
        this.refresh();
        this.select(0);
        this.activate();
    };

    Window_CardChecklist.prototype.maxItems = function() {
        return this._itemIds ? this._itemIds.length : 0;
    };

    Window_CardChecklist.prototype.itemHeight = function() {
        return 36; // Defina a altura correta dos itens (o mesmo valor usado no cálculo da altura da janela)
    };

    Window_CardChecklist.prototype.maxCols = function() {
        return 1; // Configura para 1 coluna
    };

    Window_CardChecklist.prototype.refresh = function() {
        this.createContents();
        this.drawAllItems();
    };

    Window_CardChecklist.prototype.drawItem = function(index) {
        let itemId = this._itemIds[index];
        let item = $dataItems[itemId];
        if (item) {
            let hasItem = $gameParty.hasItem(item);
            let rect = this.itemRect(index);
            let itemCount = $gameParty.numItems(item); // Obtém a quantidade do item
            
            this.changePaintOpacity(hasItem);
            this.drawText(item.name, rect.x, rect.y, rect.width - 50, 'left'); // Nome do item
            this.drawText(itemCount, rect.x, rect.y, rect.width, 'right'); // Quantidade do item
            this.changePaintOpacity(true);
        }
    };

    //=============================================================================
    // Window_CardChecklist
    //=============================================================================
    function Window_BoostPackTitle() {
        this.initialize.apply(this, arguments);
    }
    
    Window_BoostPackTitle.prototype = Object.create(Window_Base.prototype);
    Window_BoostPackTitle.prototype.constructor = Window_BoostPackTitle;
    
    Window_BoostPackTitle.prototype.initialize = function(x, y, width) {
        var height = this.fittingHeight(1); // Apenas uma linha de altura
        Window_Base.prototype.initialize.call(this, x, y - height, width, height);
        this.drawText("Boost Pack", 0, 0, width, 'center'); // Texto centralizado
    };
    //=============================================================================
    // Scene_CardChecklist
    //=============================================================================

    function Scene_CardChecklist() {
        this.initialize.apply(this, arguments);
    }
    
    Scene_CardChecklist.prototype = Object.create(Scene_MenuBase.prototype);
    Scene_CardChecklist.prototype.constructor = Scene_CardChecklist;

    Scene_CardChecklist.prototype.initialize = function() {
        Scene_MenuBase.prototype.initialize.call(this);
    };

    Scene_CardChecklist.prototype.create = function() {
        Scene_MenuBase.prototype.create.call(this);
        this.createCardChecklistWindow();
    };

    Scene_CardChecklist.prototype.createCardChecklistWindow = function() {
        let itemIds = $gameVariables.value(160);
    
        // Criar a janela de checklist primeiro para usar suas coordenadas
        this._cardChecklistWindow = new Window_CardChecklist(itemIds);
        this.addWindow(this._cardChecklistWindow);
    
        // Criar a janela de título exatamente acima da checklist
        let x = this._cardChecklistWindow.x;
        let y = this._cardChecklistWindow.y;
        let width = this._cardChecklistWindow.width;
        
        this._boostPackTitleWindow = new Window_BoostPackTitle(x, y, width);
        this.addWindow(this._boostPackTitleWindow);
    
        // Ativar checklist
        this._cardChecklistWindow.select(0);
        this._cardChecklistWindow.activate();
    };

    Scene_CardChecklist.prototype.update = function() {
        Scene_MenuBase.prototype.update.call(this);  // Chame o update da classe pai
        // Se a tecla 'ok' ou 'cancel' for pressionada, finaliza a checklist
        if (Input.isTriggered('ok') || Input.isTriggered('cancel')) {
            SoundManager.playOk();
            this.srpgCardCheckListFinish();
        }
    };

    Scene_CardChecklist.prototype.srpgCardCheckListFinish = function() {
        //$gameSystem._isChecklistOpen = false;
        this._cardChecklistWindow.close();
        SceneManager.pop();
    };
    
   //=============================================================================
    // Game_System
    //=============================================================================
    Game_System.prototype.showCardChecklistScene = function(itemIds) {
        SceneManager.push(Scene_CardChecklist);
        SceneManager._scene._cardChecklistWindow = new Window_CardChecklist(itemIds);
    };

    PluginManager.registerCommand('CardChecklist', 'openScene', args => {
        let itemIds = JSON.parse(args.itemIds).map(Number);
        $gameSystem.showCardChecklistScene(itemIds);
    });
})();
