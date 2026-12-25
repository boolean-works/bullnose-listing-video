import { claudeEnabled, claudeModel } from "./claude"

export function switches() {
  return { claude: claudeEnabled(), model: claudeEnabled() ? claudeModel() : null }
}
