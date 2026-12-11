/*:
 * @target MV
 * @plugindesc Extensão para SRPG_Core que utiliza MOG_EventIndicators para exibir vantagens e desvantagens elementares sobre os inimigos.
 * @author SeuNome
 * 
 * @param Advantage Image
 * @text Imagem de Vantagem
 * @desc Nome da imagem para indicar vantagem elementar. Deve estar em img/eventindicators/.
 * @default Advantage
 * 
 * @param Disadvantage Image
 * @text Imagem de Desvantagem
 * @desc Nome da imagem para indicar desvantagem elementar. Deve estar em img/eventindicators/.
 * @default Disadvantage
 * 
 * @help
 * Este plugin estende o SRPG_Core para exibir vantagens e desvantagens elementares
 * sobre os inimigos durante a seleção de alvo, utilizando o MOG_EventIndicators.
 * 
 * Requisitos:
 * - SRPG_Core
 * - MOG_EventIndicators
 * 
 * Coloque as imagens configuradas em img/eventindicators do seu projeto.
 * As imagens desaparecem automaticamente ao sair da seleção de alvo.
 */

(function() {
    var parameters = PluginManager.parameters('SRPG_ElementAdvantage');
    var advantageImage = String(parameters['Advantage Image'] || 'Advantage');
    var disadvantageImage = String(parameters['Disadvantage Image'] || 'Disadvantage');

    // Verifica resistências e fraquezas ao selecionar o alvo
    Game_System.prototype.checkElementAdvantage = function() {
        // Remove imagens existentes antes de verificar novamente
        this.clearElementAdvantageIndicators();
    
        // Verifica se está no subestado de seleção de alvo
        if (this.isSubBattlePhase() === 'actor_target') {
            //console.log("[DEBUG] Entrando no subestado 'actor_target'.");
            const activeEvent = $gameTemp.activeEvent();
            const action = activeEvent ? $gameSystem.EventToUnit(activeEvent.eventId())[1].action(0) : null;
    
            if (action && action.item()) {
                const item = action.item();
                const elementId = item.damage.elementId; // Obtém o elemento da ação
    
                //console.log(`[DEBUG] Elemento do item: ${elementId}`);
    
                // Itera sobre todos os eventos no mapa
                $gameMap.events().forEach(event => {
                    const battlerArray = $gameSystem.EventToUnit(event.eventId());
                    if (battlerArray && battlerArray[0] === 'enemy') {
                        const enemy = battlerArray[1];
    
                        // Verifica se o inimigo está morto
                        if (enemy.isDead()) {
                            //console.log(`[DEBUG] Inimigo ${event.eventId()} está morto. Nenhum indicador será exibido.`);
                            return; // Pula este inimigo
                        }
    
                        // Obtém a taxa de resistência ao elemento
                        const rate = enemy.elementRate(elementId);
    
                        //console.log(`[DEBUG] Evento ${event.eventId()} - Taxa de resistência: ${rate}`);
    
                        // Determina a vantagem/desvantagem com base na taxa
                        if (rate > 1) {
                            this.showElementAdvantageIndicator(event, advantageImage);
                        } else if (rate < 1) {
                            this.showElementAdvantageIndicator(event, disadvantageImage);
                        }
                    }
                });
            } else {
                //console.log("[DEBUG] Nenhuma ação ativa encontrada.");
            }
        }
    };

    // Exibe um indicador sobre o evento
    Game_System.prototype.showElementAdvantageIndicator = function(event, imageName) {
        try {
            // Usa o nome exato configurado
            const command = `indicator : ${event.eventId()} : 0 : ${imageName} : 10 : 0`;
            $gameMap._interpreter.pluginCommand("indicator", command.split(" : "));

             // Comando para aplicar o efeito de flutuação
            const floatCommand = `float_indicator : ${event.eventId()}`;
            $gameMap._interpreter.pluginCommand("float_indicator", floatCommand.split(" : "));
        } catch (e) {
            //console.error(`[ERROR] Falha ao exibir indicador: ${e.message}`);
        }
    };

    // Remove os indicadores de vantagem/desvantagem
    Game_System.prototype.clearElementAdvantageIndicators = function() {
        $gameMap.events().forEach(event => {
            try {
                const command = `clear_indicator : ${event.eventId()}`;
                $gameMap._interpreter.pluginCommand("clear_indicator", command.split(" : "));
            } catch (e) {
                console.error(`[ERROR] Falha ao limpar indicador: ${e.message}`);
            }
        });
    };

    // Chama a verificação ao atualizar o subestado
    const _SRPG_Game_System_setSubBattlePhase = Game_System.prototype.setSubBattlePhase;
    Game_System.prototype.setSubBattlePhase = function(phase) {
        _SRPG_Game_System_setSubBattlePhase.call(this, phase);

        // Verifica vantagem/desvantagem ao entrar no subestado de seleção de alvo
        if (phase === 'actor_target') {
            this.checkElementAdvantage();
        } else {
            // Remove indicadores ao sair da seleção de alvo
            this.clearElementAdvantageIndicators();
        }
    };
})();
