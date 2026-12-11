/*:
 * @plugindesc Exibe "Lvl. Max." quando a skill está no nível máximo (compatível com YEP_SkillMasteryLevels).
 * @author Walter + ChatGPT
 *
 * @help
 * Basta colocar este plugin ABAIXO do YEP_SkillMasteryLevels.
 */

(function() {

  const _drawSkillMasteryLevel = Window_Base.prototype.drawSkillMasteryLevel;

  Window_Base.prototype.drawSkillMasteryLevel = function(skill, x, y, width) {
    // pegar nível atual
    const level = this._actor.skillMasteryLevel(skill);

    // se o plugin não deveria mostrar lvl 0, não mostra nada
    if (level <= 0 && !Yanfly.Param.SMLShowLevel0) return;

    // checar se a skill chegou no máximo
    const isMax = this._actor.isMaxedSkillMasteryLevel(skill);

    // texto customizado
    let text = "";
    if (isMax) {
      text = "Lv. Max.";
    } else {
      const fmt = Yanfly.Param.SMLTextFmt;
      text = fmt.format(Yanfly.Util.toGroup(level));
    }

    // copiar configurações visuais do plugin original
    this.resetFontSettings();
    this.contents.fontSize = Yanfly.Param.SMLTextSize;
    this.changeTextColor(this.textColor(Yanfly.Param.SMLLevelColor));

    const align = Yanfly.Param.SMLTextAlign;
    const offsetY = Yanfly.Param.SMLTextOffsetY;

    this.drawText(text, x + 2, y + offsetY, Window_Base._iconWidth, align);

    this.resetFontSettings();
  };

})();