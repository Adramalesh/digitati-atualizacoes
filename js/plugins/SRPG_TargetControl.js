/**
 * @plugindesc Customiza alvos válidos para habilidades específicas no SRPG_core.js
 * @version 1.6
 * @author Desenvolvido por [Seu Nome]
 *
 * @help
 * Este plugin permite que habilidades sejam configuradas para atingir apenas
 * determinados tipos de atores ou inimigos e também com base em estados específicos.
 *
 * Uso:
 * No campo de notas da habilidade, adicione:
 *   <targetType:actor> - Para que a habilidade só possa ser usada em atores.
 *   <targetType:enemy> - Para que a habilidade só possa ser usada em inimigos.
 *   <targetType:all>   - Para permitir que a habilidade seja usada em qualquer tipo (padrão).
 *   <targetState:X>    - Para que a habilidade só possa ser usada se o alvo tiver o estado X.
 *   <targetState:X, Y> - ... se o alvo tiver QUALQUER UM dos estados (X ou Y).
 *   <targetState:X & Y> - ... se o alvo tiver TODOS os estados (X e Y).
 *
 * Se nenhuma dessas tags for adicionada, a habilidade funcionará como projetada originalmente.
 *
 * A checagem acontece no canUse (com o alvo escolhido): o cursor não bloqueia
 * o alvo; sem o estado, a ação é cancelada ao executar.
 *
 * Para outros plugins/ferramentas:
 *   battler.meetsTargetStates(skill) - true se o battler passa no <targetState>
 *   da habilidade (ou se ela não tem a tag).
 *
 * Compatibilidade:
 * Este plugin foi projetado para funcionar com SRPG_core.js. Certifique-se
 * de carregá-lo após o SRPG_core.js na lista de plugins.
 *
 * v1.6 - <targetState> aceita lista: "X, Y" = qualquer um, "X & Y" = todos.
 */

(function() {
    // "155" / "155, 209" (qualquer um) / "155 & 209" (todos)
    function parseTargetStates(text) {
        const raw = text === true ? '' : String(text || '');
        const ids = (raw.match(/\d+/g) || []).map(Number).filter(function(id) { return id > 0; });
        return { ids: ids, all: /&/.test(raw) };
    }

    // O battler passa no <targetState> da habilidade?
    Game_BattlerBase.prototype.meetsTargetStates = function(skill) {
        if (!skill || !skill.meta.targetState) {
            return true;
        }
        const rule = parseTargetStates(skill.meta.targetState);
        if (!rule.ids.length) {
            return false; // Tag sem número de estado: nenhum alvo passa (como antes)
        }
        const battler = this;
        const has = function(id) { return battler.isStateAffected(id); };
        return rule.all ? rule.ids.every(has) : rule.ids.some(has);
    };

    // Extensão para verificar o tipo de alvo permitido
    Game_BattlerBase.prototype.isCustomTargetValid = function(skill, target) {
        if (!target || !(target.isActor || target.isEnemy)) {
            return false; // Retorna falso se o alvo não for um batalhador (ator ou inimigo)
        }

        // Se nenhuma tag customizada for encontrada, retorna verdadeiro para comportamento padrão
        if (!skill.meta.targetType && !skill.meta.targetState) {
            return true;
        }

        const targetType = skill.meta.targetType || "all";

        // Verifica o tipo de alvo
        if (targetType === "actor" && !target.isActor()) {
            return false;
        } else if (targetType === "enemy" && !target.isEnemy()) {
            return false;
        }

        if (!skill.meta.targetState) {
            return true;
        }

        // Verifica se o alvo é um evento
        if (target.eventId) { // Verifica se o alvo é um evento (tem a função eventId)
            const eventUnit = $gameSystem.EventToUnit(target.eventId());
            if (eventUnit && eventUnit[1] && !eventUnit[1].meetsTargetStates(skill)) {
                return false;
            }
        } else if (!target.meetsTargetStates(skill)) {
            // Batalhador (ator ou inimigo) sem o(s) estado(s) necessário(s)
            return false;
        }

        return true;
    };

    // Sobrescrevendo o método de verificação de habilidade utilizável
    const _Game_BattlerBase_canUse = Game_BattlerBase.prototype.canUse;
    Game_BattlerBase.prototype.canUse = function(skill) {
        if ($gameSystem.isSRPGMode() === true) {
            if (!skill) {
                return false;
            }

            // Verifica se a habilidade é usada no próprio usuário
            const target = skill.scope === 11 ? this : $gameTemp.targetEvent();
            if (target && !this.isCustomTargetValid(skill, target)) {
                return false;
            }
        }

        return _Game_BattlerBase_canUse.call(this, skill);
    };
})();
